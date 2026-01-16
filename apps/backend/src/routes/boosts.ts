/**
 * Boost Routes for SOL-based Token Promotion
 *
 * Endpoints:
 * - POST /api/boosts/create
 *   Input: { mintAddress, durationHours }
 *   Creates pending boost record, returns payment details
 *
 * - POST /api/boosts/confirm
 *   Input: { boostId, signature }
 *   Verifies SOL payment transaction, activates boost
 *
 * Background verifier automatically confirms boosts by scanning treasury transactions.
 */

import { FastifyPluginAsync } from 'fastify'
import { z } from 'zod'
import { createBoostService, BoostService } from '../services/boost'
import { handleError } from '../utils/errors'

// Validation schemas
const BoostCreateSchema = z.object({
  mintAddress: z.string().min(32).max(44),
  durationHours: z.number().min(1).max(168), // 1 hour to 1 week
})

const BoostConfirmSchema = z.object({
  boostId: z.string().min(1),
  signature: z.string().min(64).max(100),
})

export const boostRoutes: FastifyPluginAsync = async (fastify) => {
  // Initialize boost service
  const treasuryAddress = process.env.TREASURY_ADDRESS
  if (!treasuryAddress) {
    throw new Error('TREASURY_ADDRESS environment variable is required')
  }

  const boostService = createBoostService(
    process.env.SOLANA_RPC_URL || 'https://api.mainnet-beta.solana.com',
    treasuryAddress
  )

  // Start background verifier
  boostService.runVerifierLoop()

  // POST /boosts/create
  fastify.post('/create', {
    schema: {
      body: BoostCreateSchema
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
      const boostData = request.body as z.infer<typeof BoostCreateSchema>

      const result = await boostService.createBoost(boostData, userId)

      return result
    } catch (error: any) {
      return handleError(error, reply)
    }
  })

  // POST /boosts/confirm
  fastify.post('/confirm', {
    schema: {
      body: BoostConfirmSchema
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
      const confirmData = request.body as z.infer<typeof BoostConfirmSchema>

      const result = await boostService.confirmBoost(confirmData, userId)

      return result
    } catch (error: any) {
      return handleError(error, reply)
    }
  })

  // GET /boosts/pricing
  fastify.get('/pricing', async (request, reply) => {
    try {
      const pricing = boostService.getBoostPricing()
      return pricing
    } catch (error: any) {
      return handleError(error, reply)
    }
  })

  // GET /boosts/active
  fastify.get('/active', async (request, reply) => {
    try {
      const { prisma } = await import('@orbital/db')

      const activeBoosts = await prisma.boost.findMany({
        where: {
          status: 'active',
          endsAt: { gt: new Date() },
        },
        include: {
          token: {
            select: {
              id: true,
              mintAddress: true,
              symbol: true,
              name: true,
              logoUrl: true,
            },
          },
        },
        orderBy: {
          endsAt: 'asc', // Soonest expiring first
        },
      })

      return {
        boosts: activeBoosts.map(boost => ({
          id: boost.id,
          token: boost.token,
          amountSol: boost.amountSol,
          startsAt: boost.startsAt,
          endsAt: boost.endsAt,
          timeRemaining: Math.max(0, boost.endsAt.getTime() - Date.now()),
        })),
      }
    } catch (error: any) {
      return handleError(error, reply)
    }
  })
}