/**
 * Trade Routes for Token Trading
 *
 * Endpoints:
 * - GET /api/trade/quote - Get trading quote
 * - POST /api/trade/build - Build unsigned trade transaction
 * - POST /api/trade/confirm - Confirm trade after signature
 */

import { FastifyPluginAsync } from 'fastify'
import { z } from 'zod'
import { createTradeService, TradeService } from '../services/trade'
import { handleError } from '../utils/errors'

// Validation schemas
const QuoteQuerySchema = z.object({
  mint: z.string().min(32).max(44),
  side: z.enum(['buy', 'sell']),
  amount: z.number().positive(),
})

const BuildTradeSchema = z.object({
  mint: z.string().min(32).max(44),
  side: z.enum(['buy', 'sell']),
  amount: z.number().positive(),
  wallet: z.string().min(32).max(44),
})

const ConfirmTradeSchema = z.object({
  mint: z.string().min(32).max(44),
  signature: z.string().min(64).max(100),
  side: z.enum(['buy', 'sell']),
  amountIn: z.number().positive(),
  amountOut: z.number().positive(),
  price: z.number().positive(),
})

export const tradeRoutes: FastifyPluginAsync = async (fastify) => {
  // Initialize trade service
  const tradeService = createTradeService(
    process.env.SOLANA_RPC_URL || 'https://api.mainnet-beta.solana.com'
  )

  // GET /trade/quote
  fastify.get('/quote', {
    schema: {
      querystring: QuoteQuerySchema
    }
  }, async (request, reply) => {
    try {
      const quoteData = request.query as z.infer<typeof QuoteQuerySchema>
      const quote = await tradeService.getQuote(quoteData)

      return quote
    } catch (error: any) {
      return handleError(error, reply)
    }
  })

  // POST /trade/build
  fastify.post('/build', {
    schema: {
      body: BuildTradeSchema
    },
    preHandler: fastify.auth([async (request) => {
      try {
        await request.jwtVerify()
      } catch (err) {
        throw new Error('Unauthorized')
      }
    }]),
  }, async (request, reply) => {
    try {
      const buildData = request.body as z.infer<typeof BuildTradeSchema>
      const result = await tradeService.buildTradeTransaction(buildData)

      return result
    } catch (error: any) {
      return handleError(error, reply)
    }
  })

  // POST /trade/confirm
  fastify.post('/confirm', {
    schema: {
      body: ConfirmTradeSchema
    },
    preHandler: fastify.auth([async (request) => {
      try {
        await request.jwtVerify()
      } catch (err) {
        throw new Error('Unauthorized')
      }
    }]),
  }, async (request, reply) => {
    try {
      const { userId } = request.user as { userId: string }
      const confirmData = request.body as z.infer<typeof ConfirmTradeSchema>

      // In production, verify the signature on-chain here
      // For demo, we'll just save the trade

      await tradeService.saveTrade(
        confirmData.mint,
        confirmData.signature,
        confirmData.side,
        confirmData.amountIn,
        confirmData.amountOut,
        confirmData.price,
        userId // Using userId as buyerWallet for demo
      )

      return { success: true }
    } catch (error: any) {
      return handleError(error, reply)
    }
  })
}