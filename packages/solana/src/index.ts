import {
  Connection,
  PublicKey,
  Keypair,
  Transaction,
  SystemProgram,
  sendAndConfirmTransaction,
} from '@solana/web3.js'
import {
  createMint,
  getOrCreateAssociatedTokenAccount,
  mintTo,
  TOKEN_PROGRAM_ID,
} from '@solana/spl-token'
import bs58 from 'bs58'

// Connection utilities
export const createConnection = (rpcUrl: string = 'https://api.mainnet-beta.solana.com') => {
  return new Connection(rpcUrl, 'confirmed')
}

// Wallet utilities
export const getPublicKeyFromAddress = (address: string): PublicKey => {
  return new PublicKey(address)
}

export const validateSolanaAddress = (address: string): boolean => {
  try {
    new PublicKey(address)
    return true
  } catch {
    return false
  }
}

// Token launch helpers
export interface TokenLaunchConfig {
  name: string
  symbol: string
  description?: string
  decimals?: number
  initialSupply?: number
  freezeAuthority?: boolean
}

export interface TokenLaunchResult {
  mintAddress: string
  transactionSignature: string
}

export class TokenLauncher {
  private connection: Connection
  private payer: Keypair

  constructor(connection: Connection, payer: Keypair) {
    this.connection = connection
    this.payer = payer
  }

  async launchToken(config: TokenLaunchConfig): Promise<TokenLaunchResult> {
    const {
      name,
      symbol,
      decimals = 9,
      initialSupply = 1_000_000,
      freezeAuthority = false,
    } = config

    // Create mint account
    const mint = await createMint(
      this.connection,
      this.payer,
      this.payer.publicKey, // mint authority
      freezeAuthority ? this.payer.publicKey : null, // freeze authority
      decimals
    )

    // Create associated token account for the payer
    const tokenAccount = await getOrCreateAssociatedTokenAccount(
      this.connection,
      this.payer,
      mint,
      this.payer.publicKey
    )

    // Mint initial supply
    const mintSignature = await mintTo(
      this.connection,
      this.payer,
      mint,
      tokenAccount.address,
      this.payer.publicKey,
      initialSupply * Math.pow(10, decimals)
    )

    return {
      mintAddress: mint.toBase58(),
      transactionSignature: mintSignature,
    }
  }
}

// Transaction utilities
export const confirmTransaction = async (
  connection: Connection,
  signature: string,
  commitment: 'processed' | 'confirmed' | 'finalized' = 'confirmed'
): Promise<boolean> => {
  try {
    const result = await connection.confirmTransaction(signature, commitment)
    return !result.value.err
  } catch {
    return false
  }
}

// Balance utilities
export const getSolBalance = async (
  connection: Connection,
  publicKey: PublicKey
): Promise<number> => {
  const balance = await connection.getBalance(publicKey)
  return balance / 1_000_000_000 // Convert lamports to SOL
}

export const getTokenBalance = async (
  connection: Connection,
  tokenAccount: PublicKey
): Promise<number> => {
  const info = await connection.getTokenAccountBalance(tokenAccount)
  return parseFloat(info.value.uiAmountString || '0')
}

// Keypair utilities
export const generateKeypair = (): Keypair => {
  return Keypair.generate()
}

export const keypairFromSecretKey = (secretKey: Uint8Array): Keypair => {
  return Keypair.fromSecretKey(secretKey)
}

export const keypairFromBase58 = (base58String: string): Keypair => {
  const secretKey = bs58.decode(base58String)
  return Keypair.fromSecretKey(secretKey)
}

export const keypairToBase58 = (keypair: Keypair): string => {
  return bs58.encode(keypair.secretKey)
}

// Export commonly used types
export type { Connection, PublicKey, Keypair, Transaction }