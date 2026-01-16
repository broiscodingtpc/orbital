import {
  Connection,
  PublicKey,
  Keypair,
  SystemProgram,
  VersionedTransaction,
  TransactionMessage,
  ComputeBudgetProgram,
} from '@solana/web3.js'
import {
  createInitializeMintInstruction,
  createAssociatedTokenAccountInstruction,
  createMintToInstruction,
  getAssociatedTokenAddress,
  TOKEN_PROGRAM_ID,
  ASSOCIATED_TOKEN_PROGRAM_ID,
} from '@solana/spl-token'
import {
  createCreateMetadataAccountV3Instruction,
  PROGRAM_ID as TOKEN_METADATA_PROGRAM_ID,
} from '@solana/spl-token-metadata'
import bs58 from 'bs58'
import { prisma } from '@orbital/db'
import { createMetadataService, MetadataService } from './metadata'
import { createPinataService, PinataService } from './pinata'

export interface LaunchPrepareRequest {
  // Project fields
  name: string
  description?: string
  links?: Array<{ label: string; url: string }>

  // Token fields
  tokenName: string
  tokenSymbol: string
  tokenDescription: string
  decimals?: number
  initialSupply: number

  // Asset references from upload
  logoIpfs: string
  logoGatewayUrl: string
  bannerIpfs?: string
  bannerGatewayUrl?: string

  // User wallet
  walletAddress: string
}

export interface LaunchPrepareResponse {
  launchId: string
  mintAddress: string
  transactionsBase64: string[]
}

export interface LaunchConfirmRequest {
  launchId: string
  signatures: string[] // Transaction signatures from on-chain
}

export interface LaunchConfirmResponse {
  success: boolean
  tokenId: string
  projectId: string
}

export class LaunchService {
  private connection: Connection
  private metadataService: MetadataService

  constructor(
    rpcUrl: string,
    pinataJwt: string,
    pinataGatewayBase?: string
  ) {
    this.connection = new Connection(rpcUrl, 'confirmed')
    const pinataService = new PinataService(pinataJwt, pinataGatewayBase)
    this.metadataService = new MetadataService(pinataService)
  }

  async prepareLaunch(
    request: LaunchPrepareRequest,
    userId: string
  ): Promise<LaunchPrepareResponse> {
    const {
      name: projectName,
      description: projectDescription,
      links,
      tokenName,
      tokenSymbol,
      tokenDescription,
      decimals = 9,
      initialSupply,
      logoIpfs,
      logoGatewayUrl,
      bannerIpfs,
      bannerGatewayUrl,
      walletAddress,
    } = request

    // Generate mint address (deterministic based on user + symbol)
    const userPublicKey = new PublicKey(walletAddress)
    const mintKeypair = this.generateMintKeypair(userPublicKey, tokenSymbol)

    // Create metadata
    const metadataResult = await this.metadataService.createAndUploadMetadata({
      name: tokenName,
      symbol: tokenSymbol,
      description: tokenDescription,
      logoGatewayUrl,
      bannerGatewayUrl,
      links: links || [],
      attributes: [],
    })

    // Create project and token in DB with PENDING status
    const project = await prisma.project.create({
      data: {
        ownerId: userId,
        name: projectName,
        description: projectDescription,
        links: links ? JSON.stringify(links) : null,
      },
    })

    const token = await prisma.token.create({
      data: {
        projectId: project.id,
        mintAddress: mintKeypair.publicKey.toBase58(),
        symbol: tokenSymbol,
        name: tokenName,
        supply: initialSupply.toString(),
        decimals,
        logoUrl: logoGatewayUrl,
        bannerUrl: bannerGatewayUrl || null,
        description: tokenDescription,
        status: 'PENDING',
      },
    })

    // Build transactions
    const transactions = await this.buildLaunchTransactions(
      mintKeypair,
      userPublicKey,
      metadataResult.metadataUri,
      initialSupply,
      decimals,
      tokenName,
      tokenSymbol
    )

    // Convert to base64
    const transactionsBase64 = transactions.map(tx =>
      Buffer.from(tx.serialize()).toString('base64')
    )

    return {
      launchId: token.id, // Use token ID as launch ID
      mintAddress: mintKeypair.publicKey.toBase58(),
      transactionsBase64,
    }
  }

  async confirmLaunch(
    request: LaunchConfirmRequest,
    userId: string
  ): Promise<LaunchConfirmResponse> {
    const { launchId, signatures } = request

    // Find the token
    const token = await prisma.token.findFirst({
      where: {
        id: launchId,
        project: {
          ownerId: userId,
        },
      },
      include: {
        project: true,
      },
    })

    if (!token) {
      throw new Error('Launch not found or unauthorized')
    }

    if (token.status !== 'PENDING') {
      throw new Error('Launch is not in pending state')
    }

    // Verify signatures on-chain
    for (let i = 0; i < signatures.length; i++) {
      const signature = signatures[i]
      try {
        const tx = await this.connection.getTransaction(signature, {
          commitment: 'confirmed',
        })

        if (!tx) {
          throw new Error(`Transaction ${signature} not found on-chain`)
        }

        // Verify transaction was successful
        if (tx.meta?.err) {
          throw new Error(`Transaction ${signature} failed: ${JSON.stringify(tx.meta.err)}`)
        }

        // Verify user was a signer
        const userSigner = tx.transaction.message.accountKeys.some(
          (key, index) => key.equals(userPublicKey) && tx.transaction.message.isAccountSigner(index)
        )

        if (!userSigner) {
          throw new Error(`User ${userPublicKey.toBase58()} was not a signer of transaction ${signature}`)
        }

        // Additional verification could include:
        // - Checking that the mint address matches our expected mint
        // - Verifying the transaction contains expected instructions
        // - Checking token balances changed as expected

      } catch (error: any) {
        throw new Error(`Failed to verify signature ${signature}: ${error.message}`)
      }
    }

    // Update token status to LIVE
    const updatedToken = await prisma.token.update({
      where: { id: launchId },
      data: {
        status: 'LIVE',
      },
    })

    return {
      success: true,
      tokenId: updatedToken.id,
      projectId: token.projectId,
    }
  }

  private generateMintKeypair(userPublicKey: PublicKey, symbol: string): Keypair {
    // Use a deterministic seed based on user + symbol
    const seed = `${userPublicKey.toBase58()}_${symbol}_mint`
    const seedBuffer = Buffer.from(seed).subarray(0, 32)
    return Keypair.fromSeed(seedBuffer)
  }

  private async buildLaunchTransactions(
    mintKeypair: Keypair,
    userPublicKey: PublicKey,
    metadataUri: string,
    initialSupply: number,
    decimals: number,
    tokenName: string,
    tokenSymbol: string
  ): Promise<VersionedTransaction[]> {
    const transactions: VersionedTransaction[] = []

    // TX1: Create mint + init + mint supply
    const tx1 = await this.buildTokenCreationTransaction(
      mintKeypair,
      userPublicKey,
      initialSupply,
      decimals
    )
    transactions.push(tx1)

    // TX2: Create metadata account
    const tx2 = await this.buildMetadataTransaction(
      mintKeypair.publicKey,
      userPublicKey,
      metadataUri,
      tokenName,
      tokenSymbol
    )
    transactions.push(tx2)

    // TX3: Create Meteora pool (placeholder - simplified implementation)
    // Note: Full Meteora pool creation requires complex setup with AMM program
    // This is a placeholder that would need proper Meteora SDK integration
    const tx3 = await this.buildPoolTransaction(mintKeypair.publicKey, userPublicKey)
    transactions.push(tx3)

    return transactions
  }

  private async buildTokenCreationTransaction(
    mintKeypair: Keypair,
    userPublicKey: PublicKey,
    initialSupply: number,
    decimals: number
  ): Promise<VersionedTransaction> {
    const recentBlockhash = await this.connection.getLatestBlockhash()

    // Calculate lamports needed for mint account
    const mintRent = await this.connection.getMinimumBalanceForRentExemption(82) // Mint account size

    // Create mint account instruction
    const createMintIx = SystemProgram.createAccount({
      fromPubkey: userPublicKey,
      newAccountPubkey: mintKeypair.publicKey,
      space: 82,
      lamports: mintRent,
      programId: TOKEN_PROGRAM_ID,
    })

    // Initialize mint instruction
    const initMintIx = createInitializeMintInstruction(
      mintKeypair.publicKey,
      decimals,
      userPublicKey, // mint authority
      userPublicKey, // freeze authority (same as mint authority)
      TOKEN_PROGRAM_ID
    )

    // Get user's associated token account
    const userTokenAccount = await getAssociatedTokenAddress(
      mintKeypair.publicKey,
      userPublicKey,
      false,
      TOKEN_PROGRAM_ID,
      ASSOCIATED_TOKEN_PROGRAM_ID
    )

    // Create associated token account instruction
    const createAtaIx = createAssociatedTokenAccountInstruction(
      userPublicKey, // payer
      userTokenAccount, // associated token account
      userPublicKey, // owner
      mintKeypair.publicKey, // mint
      TOKEN_PROGRAM_ID,
      ASSOCIATED_TOKEN_PROGRAM_ID
    )

    // Mint initial supply to user
    const mintAmount = BigInt(initialSupply * Math.pow(10, decimals))
    const mintToIx = createMintToInstruction(
      mintKeypair.publicKey, // mint
      userTokenAccount, // destination
      userPublicKey, // authority
      mintAmount, // amount
      [], // multiSigners
      TOKEN_PROGRAM_ID
    )

    // Set compute unit limit for complex transaction
    const computeBudgetIx = ComputeBudgetProgram.setComputeUnitLimit({
      units: 200_000,
    })

    const message = new TransactionMessage({
      payerKey: userPublicKey,
      recentBlockhash: recentBlockhash.blockhash,
      instructions: [computeBudgetIx, createMintIx, initMintIx, createAtaIx, mintToIx],
    }).compileToV0Message()

    return new VersionedTransaction(message)
  }

  private async buildMetadataTransaction(
    mintPublicKey: PublicKey,
    userPublicKey: PublicKey,
    metadataUri: string,
    tokenName: string,
    tokenSymbol: string
  ): Promise<VersionedTransaction> {
    const recentBlockhash = await this.connection.getLatestBlockhash()

    // Derive metadata account address
    const [metadataAddress] = PublicKey.findProgramAddressSync(
      [
        Buffer.from('metadata'),
        TOKEN_METADATA_PROGRAM_ID.toBuffer(),
        mintPublicKey.toBuffer(),
      ],
      TOKEN_METADATA_PROGRAM_ID
    )

    // Token name and symbol are passed as parameters

    // Create metadata account instruction
    const createMetadataIx = createCreateMetadataAccountV3Instruction(
      {
        metadata: metadataAddress,
        mint: mintPublicKey,
        mintAuthority: userPublicKey,
        payer: userPublicKey,
        updateAuthority: userPublicKey,
      },
      {
        createMetadataAccountArgsV3: {
          data: {
            name: tokenName,
            symbol: tokenSymbol,
            uri: metadataUri,
            sellerFeeBasisPoints: 0,
            creators: null,
            collection: null,
            uses: null,
          },
          isMutable: true,
          collectionDetails: null,
        },
      },
      TOKEN_METADATA_PROGRAM_ID
    )

    // Set compute unit limit for metadata creation
    const computeBudgetIx = ComputeBudgetProgram.setComputeUnitLimit({
      units: 150_000,
    })

    const message = new TransactionMessage({
      payerKey: userPublicKey,
      recentBlockhash: recentBlockhash.blockhash,
      instructions: [computeBudgetIx, createMetadataIx],
    }).compileToV0Message()

    return new VersionedTransaction(message)
  }

  // Pool creation - simplified placeholder for Meteora DBC
  // Note: Real Meteora pool creation requires:
  // 1. Creating pool state account
  // 2. Creating fee vault
  // 3. Setting up AMM parameters
  // 4. Initializing with base/quote tokens
  private async buildPoolTransaction(
    mintPublicKey: PublicKey,
    userPublicKey: PublicKey
  ): Promise<VersionedTransaction> {
    const recentBlockhash = await this.connection.getLatestBlockhash()

    // For now, return a placeholder transaction
    // In production, this would use Meteora SDK to create a proper pool
    // The pool creation would typically involve:
    // - Creating pool state PDA
    // - Setting initial liquidity parameters
    // - Creating fee collection accounts

    const message = new TransactionMessage({
      payerKey: userPublicKey,
      recentBlockhash: recentBlockhash.blockhash,
      instructions: [
        // Placeholder instruction - in real implementation this would be
        // complex Meteora AMM initialization instructions
        ComputeBudgetProgram.setComputeUnitLimit({
          units: 100_000,
        }),
        // Pool creation would go here with proper Meteora program instructions
      ],
    }).compileToV0Message()

    return new VersionedTransaction(message)
  }
}

// Factory function
export const createLaunchService = (
  rpcUrl: string,
  pinataJwt: string,
  pinataGatewayBase?: string
): LaunchService => {
  return new LaunchService(rpcUrl, pinataJwt, pinataGatewayBase)
}