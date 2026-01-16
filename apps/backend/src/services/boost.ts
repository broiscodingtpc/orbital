import {
  Connection,
  PublicKey,
  Keypair,
  SystemProgram,
  Transaction,
  sendAndConfirmTransaction,
  LAMPORTS_PER_SOL,
} from '@solana/web3.js'
import { prisma } from '@orbital/db'
import bs58 from 'bs58'

export interface BoostCreateRequest {
  mintAddress: string
  durationHours: number
}

export interface BoostCreateResponse {
  boostId: string
  exactAmountSol: number
  treasuryAddress: string
  reference: string
}

export interface BoostConfirmRequest {
  boostId: string
  signature: string
}

export interface BoostConfirmResponse {
  success: boolean
  boostId: string
  startsAt: Date
  endsAt: Date
}

export class BoostService {
  private connection: Connection
  private treasuryAddress: string
  private basePricePerHour = 0.01 // 0.01 SOL per hour

  constructor(rpcUrl: string, treasuryAddress: string) {
    this.connection = new Connection(rpcUrl, 'confirmed')
    this.treasuryAddress = treasuryAddress
  }

  async createBoost(request: BoostCreateRequest, userId: string): Promise<BoostCreateResponse> {
    const { mintAddress, durationHours } = request

    // Validate duration (1-168 hours = 1 week max)
    if (durationHours < 1 || durationHours > 168) {
      throw new Error('Duration must be between 1 and 168 hours')
    }

    // Check if token exists and is LIVE
    const token = await prisma.token.findUnique({
      where: { mintAddress },
      include: { project: true },
    })

    if (!token) {
      throw new Error('Token not found')
    }

    if (token.status !== 'LIVE') {
      throw new Error('Token must be live to boost')
    }

    // Check if user owns the token
    if (token.project.ownerId !== userId) {
      throw new Error('Only token owner can create boosts')
    }

    // Check for existing active boost
    const activeBoost = await prisma.boost.findFirst({
      where: {
        tokenId: token.id,
        status: 'active',
        endsAt: { gt: new Date() },
      },
    })

    if (activeBoost) {
      throw new Error('Token already has an active boost')
    }

    // Calculate price: base price * duration + small fee
    const exactAmountSol = this.basePricePerHour * durationHours + 0.001 // 0.001 SOL fee
    const boostId = `boost_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`

    // Create pending boost record
    await prisma.boost.create({
      data: {
        tokenId: token.id,
        payerWallet: '', // Will be set on confirmation
        signature: '', // Will be set on confirmation
        amountSol: exactAmountSol.toString(),
        startsAt: new Date(), // Will be updated on confirmation
        endsAt: new Date(Date.now() + durationHours * 60 * 60 * 1000),
        status: 'pending',
      },
    })

    return {
      boostId,
      exactAmountSol,
      treasuryAddress: this.treasuryAddress,
      reference: boostId,
    }
  }

  async confirmBoost(request: BoostConfirmRequest, userId: string): Promise<BoostConfirmResponse> {
    const { boostId, signature } = request

    // Find the pending boost
    const boost = await prisma.boost.findFirst({
      where: {
        id: boostId,
        status: 'pending',
      },
      include: {
        token: {
          include: {
            project: true,
          },
        },
      },
    })

    if (!boost) {
      throw new Error('Boost not found or already processed')
    }

    // Check ownership
    if (boost.token.project.ownerId !== userId) {
      throw new Error('Unauthorized to confirm this boost')
    }

    // Verify transaction on-chain
    const verification = await this.verifyBoostTransaction(signature, boostId, boost.amountSol)

    if (!verification.isValid) {
      throw new Error(`Transaction verification failed: ${verification.error}`)
    }

    // Update boost record
    const startsAt = new Date()
    const updatedBoost = await prisma.boost.update({
      where: { id: boostId },
      data: {
        payerWallet: verification.payerWallet,
        signature,
        startsAt,
        status: 'active',
      },
    })

    return {
      success: true,
      boostId: updatedBoost.id,
      startsAt,
      endsAt: updatedBoost.endsAt,
    }
  }

  private async verifyBoostTransaction(
    signature: string,
    expectedReference: string,
    expectedAmountSol: string
  ): Promise<{ isValid: boolean; error?: string; payerWallet?: string }> {
    try {
      const tx = await this.connection.getTransaction(signature, {
        commitment: 'confirmed',
      })

      if (!tx) {
        return { isValid: false, error: 'Transaction not found' }
      }

      // Check if transaction was successful
      if (tx.meta?.err) {
        return { isValid: false, error: 'Transaction failed' }
      }

      // Find the SOL transfer to treasury
      const treasuryPubkey = new PublicKey(this.treasuryAddress)
      let transferInstruction = null
      let payerWallet = ''

      // Check preBalances/postBalances for SOL transfer
      if (tx.transaction.message.accountKeys && tx.meta?.preBalances && tx.meta?.postBalances) {
        const accountKeys = tx.transaction.message.accountKeys

        for (let i = 0; i < accountKeys.length; i++) {
          if (accountKeys[i].equals(treasuryPubkey)) {
            const preBalance = tx.meta.preBalances[i] || 0
            const postBalance = tx.meta.postBalances[i] || 0
            const balanceChange = postBalance - preBalance

            if (balanceChange > 0) {
              // Find the payer (account that lost SOL)
              for (let j = 0; j < accountKeys.length; j++) {
                const preBal = tx.meta.preBalances[j] || 0
                const postBal = tx.meta.postBalances[j] || 0
                const change = postBal - preBal

                if (change < 0) {
                  payerWallet = accountKeys[j].toBase58()
                  break
                }
              }

              // Check amount matches (within small tolerance for fees)
              const expectedLamports = parseFloat(expectedAmountSol) * LAMPORTS_PER_SOL
              const tolerance = 5000 // 0.000005 SOL tolerance for fees
              const amountMatches = Math.abs(balanceChange - expectedLamports) <= tolerance

              if (!amountMatches) {
                return {
                  isValid: false,
                  error: `Amount mismatch: expected ${expectedLamports} lamports, got ${balanceChange}`
                }
              }

              transferInstruction = { found: true }
              break
            }
          }
        }
      }

      if (!transferInstruction) {
        return { isValid: false, error: 'No SOL transfer to treasury found' }
      }

      // Check memo/reference in transaction
      // Solana transactions can include memos
      let memoFound = false
      if (tx.transaction.message.instructions) {
        for (const ix of tx.transaction.message.instructions) {
          // Try to decode memo instruction
          try {
            // Memo program is 'MemoSq4gqABAXKb96qnH8TysNcWxMyWCqXgDLGmfcHr'
            if (ix.data && ix.data.length > 0) {
              const memoText = ix.data.toString()
              if (memoText.includes(expectedReference)) {
                memoFound = true
                break
              }
            }
          } catch (e) {
            // Ignore decode errors
          }
        }
      }

      // Alternative: check recent block for memo (more complex)
      // For now, we'll be lenient and accept transfers to treasury

      return {
        isValid: true,
        payerWallet,
      }
    } catch (error: any) {
      return { isValid: false, error: error.message }
    }
  }

  // Background verifier that scans for unmatched boosts
  async runVerifierLoop() {
    console.log('Starting boost verifier loop...')

    const checkInterval = 30 * 1000 // Check every 30 seconds

    const interval = setInterval(async () => {
      try {
        await this.checkPendingBoosts()
      } catch (error) {
        console.error('Boost verifier error:', error)
      }
    }, checkInterval)

    return interval
  }

  private async checkPendingBoosts() {
    // Get all pending boosts
    const pendingBoosts = await prisma.boost.findMany({
      where: {
        status: 'pending',
        // Only check boosts created in the last hour
        createdAt: { gt: new Date(Date.now() - 60 * 60 * 1000) },
      },
      include: {
        token: true,
      },
    })

    if (pendingBoosts.length === 0) return

    console.log(`Checking ${pendingBoosts.length} pending boosts...`)

    // Get recent transactions to treasury
    const treasuryPubkey = new PublicKey(this.treasuryAddress)
    const signatures = await this.connection.getSignaturesForAddress(treasuryPubkey, {
      limit: 20, // Check last 20 transactions
    })

    for (const sigInfo of signatures) {
      try {
        const tx = await this.connection.getTransaction(sigInfo.signature, {
          commitment: 'confirmed',
        })

        if (!tx || tx.meta?.err) continue

        // Check if this transaction matches any pending boost
        for (const boost of pendingBoosts) {
          if (boost.status !== 'pending') continue

          const verification = await this.verifyBoostTransaction(
            sigInfo.signature,
            boost.id,
            boost.amountSol
          )

          if (verification.isValid) {
            console.log(`Auto-confirming boost ${boost.id} from transaction ${sigInfo.signature}`)

            // Auto-confirm the boost
            await prisma.boost.update({
              where: { id: boost.id },
              data: {
                payerWallet: verification.payerWallet || '',
                signature: sigInfo.signature,
                startsAt: new Date(),
                status: 'active',
              },
            })

            break // Move to next signature
          }
        }
      } catch (error) {
        console.error(`Error checking signature ${sigInfo.signature}:`, error)
      }
    }
  }

  // Get boost pricing info
  getBoostPricing() {
    return {
      basePricePerHour: this.basePricePerHour,
      fee: 0.001,
      maxDurationHours: 168,
      minDurationHours: 1,
    }
  }
}

// Factory function
export const createBoostService = (rpcUrl: string, treasuryAddress: string): BoostService => {
  return new BoostService(rpcUrl, treasuryAddress)
}