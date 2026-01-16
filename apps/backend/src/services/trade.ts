import {
  Connection,
  PublicKey,
  VersionedTransaction,
  TransactionMessage,
  ComputeBudgetProgram,
  SystemProgram,
} from '@solana/web3.js'
import { prisma } from '@orbital/db'

export interface QuoteRequest {
  mint: string
  side: 'buy' | 'sell'
  amount: number // Amount in tokens for buy, SOL for sell
}

export interface QuoteResponse {
  inputAmount: number
  outputAmount: number
  price: number
  fee: number
  slippage: number
  minimumReceived?: number
}

export interface BuildTradeRequest {
  mint: string
  side: 'buy' | 'sell'
  amount: number
  wallet: string
}

export interface BuildTradeResponse {
  transactionBase64: string
  quote: QuoteResponse
}

export class TradeService {
  private connection: Connection

  constructor(rpcUrl: string) {
    this.connection = new Connection(rpcUrl, 'confirmed')
  }

  async getQuote(request: QuoteRequest): Promise<QuoteResponse> {
    const { mint, side, amount } = request

    // Validate token exists and is live
    const token = await prisma.token.findUnique({
      where: { mintAddress: mint },
      include: {
        priceSnapshots: {
          orderBy: { timestamp: 'desc' },
          take: 1,
        },
      },
    })

    if (!token || token.status !== 'LIVE') {
      throw new Error('Token not found or not available for trading')
    }

    // Get current price from latest snapshot
    const currentPrice = token.priceSnapshots[0]?.price
    if (!currentPrice) {
      throw new Error('No price data available for this token')
    }

    const price = parseFloat(currentPrice)
    const feeRate = 0.001 // 0.1% fee
    const slippageRate = 0.005 // 0.5% slippage

    let inputAmount: number
    let outputAmount: number
    let fee: number

    if (side === 'buy') {
      // Buying tokens with SOL
      // amount = tokens to buy
      outputAmount = amount
      const grossSolAmount = (amount * price) / (1 - feeRate)
      inputAmount = grossSolAmount
      fee = grossSolAmount * feeRate
    } else {
      // Selling tokens for SOL
      // amount = SOL to receive
      inputAmount = amount / (1 - feeRate) // Adjust for fee
      outputAmount = (amount / price) * (1 - feeRate)
      fee = amount * feeRate
    }

    const slippage = side === 'buy'
      ? outputAmount * slippageRate
      : inputAmount * slippageRate

    const minimumReceived = side === 'buy'
      ? outputAmount - slippage
      : amount - fee - slippage

    return {
      inputAmount,
      outputAmount,
      price,
      fee,
      slippage,
      minimumReceived,
    }
  }

  async buildTradeTransaction(request: BuildTradeRequest): Promise<BuildTradeResponse> {
    const { mint, side, amount, wallet } = request

    // Get quote first
    const quote = await this.getQuote({ mint, side, amount })

    // Validate token exists
    const token = await prisma.token.findUnique({
      where: { mintAddress: mint },
    })

    if (!token) {
      throw new Error('Token not found')
    }

    const userPublicKey = new PublicKey(wallet)
    const recentBlockhash = await this.connection.getLatestBlockhash()

    // Build transaction based on side
    let instructions: any[] = []

    if (side === 'buy') {
      // For buy: Transfer SOL to treasury (simplified AMM simulation)
      // In production, this would interact with actual AMM program
      const treasuryAddress = process.env.TREASURY_ADDRESS
      if (!treasuryAddress) {
        throw new Error('Treasury address not configured')
      }

      const treasuryPublicKey = new PublicKey(treasuryAddress)
      const transferAmount = Math.floor(quote.inputAmount * 1_000_000_000) // Convert to lamports

      instructions.push(
        ComputeBudgetProgram.setComputeUnitLimit({
          units: 100_000,
        }),
        SystemProgram.transfer({
          fromPubkey: userPublicKey,
          toPubkey: treasuryPublicKey,
          lamports: transferAmount,
        })
      )
    } else {
      // For sell: This would require token transfer instructions
      // Simplified for demo - in production would interact with AMM
      throw new Error('Sell transactions not implemented in demo')
    }

    const message = new TransactionMessage({
      payerKey: userPublicKey,
      recentBlockhash: recentBlockhash.blockhash,
      instructions,
    }).compileToV0Message()

    const transaction = new VersionedTransaction(message)
    const transactionBase64 = Buffer.from(transaction.serialize()).toString('base64')

    return {
      transactionBase64,
      quote,
    }
  }

  async saveTrade(
    mint: string,
    signature: string,
    side: 'buy' | 'sell',
    amountIn: number,
    amountOut: number,
    price: number,
    buyerWallet: string
  ): Promise<void> {
    // Find token
    const token = await prisma.token.findUnique({
      where: { mintAddress: mint },
      select: { id: true },
    })

    if (!token) {
      throw new Error('Token not found')
    }

    // Save trade record
    await prisma.trade.create({
      data: {
        tokenId: token.id,
        signature,
        side,
        amountIn: amountIn.toString(),
        amountOut: amountOut.toString(),
        price: price.toString(),
        buyerWallet,
      },
    })

    // Update price snapshot (simplified - in production would be more sophisticated)
    await prisma.priceSnapshot.create({
      data: {
        tokenId: token.id,
        timestamp: new Date(),
        price: price.toString(),
        volume: amountIn.toString(), // Simplified
        liquidity: '1000000', // Mock liquidity
        marketCap: '5000000', // Mock market cap
      },
    })
  }
}

// Factory function
export const createTradeService = (rpcUrl: string): TradeService => {
  return new TradeService(rpcUrl)
}