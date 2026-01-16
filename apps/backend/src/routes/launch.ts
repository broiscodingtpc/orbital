/**
 * Launch Routes for Token Creation Flow
 *
 * Two-phase token launch process:
 * 1. Prepare: Build unsigned transactions, create DB entries
 * 2. Confirm: Verify on-chain signatures, update status
 *
 * Endpoints:
 * - POST /api/launch/prepare
 *   Input: Project + token details + uploaded asset refs
 *   Creates Project + Token in DB with PENDING status
 *   Returns launchId + mintAddress + unsigned transactions
 *
 * - POST /api/launch/confirm
 *   Input: launchId + on-chain transaction signatures
 *   Verifies signatures, updates DB to LIVE status
 */

import { FastifyPluginAsync } from 'fastify'
import { z } from 'zod'
import { createLaunchService, LaunchService } from '../services/launch'
import { handleError, createValidationError } from '../utils/errors'

// Validation schemas
const LaunchPrepareSchema = z.object({
  // Project fields
  name: z.string().min(1).max(100),
  description: z.string().optional(),
  links: z.array(z.object({
    label: z.string().min(1),
    url: z.string().url(),
  })).optional(),

  // Token fields
  tokenName: z.string().min(1).max(32),
  tokenSymbol: z.string().min(1).max(10),
  tokenDescription: z.string().min(1).max(1000),
  decimals: z.number().min(0).max(9).default(9),
  initialSupply: z.number().min(1).max(1000000000), // 1B max

  // Asset references from upload
  logoIpfs: z.string().min(1),
  logoGatewayUrl: z.string().url(),
  bannerIpfs: z.string().optional(),
  bannerGatewayUrl: z.string().url().optional(),

  // User wallet
  walletAddress: z.string().min(32).max(44), // Solana address length
})

const LaunchConfirmSchema = z.object({
  launchId: z.string().min(1),
  signatures: z.array(z.string().min(64).max(100)), // Transaction signatures
})

export const launchRoutes: FastifyPluginAsync = async (fastify) => {
  // Initialize launch service
  const launchService = createLaunchService(
    process.env.SOLANA_RPC_URL || 'https://api.mainnet-beta.solana.com',
    process.env.PINATA_JWT || '',
    process.env.PINATA_GATEWAY_BASE
  )

  // POST /launch/prepare
  fastify.post('/prepare', {
    schema: {
      body: LaunchPrepareSchema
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
      const launchData = request.body as z.infer<typeof LaunchPrepareSchema>

      const result = await launchService.prepareLaunch(launchData, userId)

      return result
    } catch (error: any) {
      return handleError(error, reply)
    }
  })

  // POST /launch/confirm
  fastify.post('/confirm', {
    schema: {
      body: LaunchConfirmSchema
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
      const confirmData = request.body as z.infer<typeof LaunchConfirmSchema>

      const result = await launchService.confirmLaunch(confirmData, userId)

      return result
    } catch (error: any) {
      return handleError(error, reply)
    }
  })

  // GET /launch/:launchId/status
  fastify.get('/:launchId/status', {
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
      const { launchId } = request.params as { launchId: string }

      const { prisma } = await import('@orbital/db')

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
        return reply.code(404).send({ error: 'Launch not found' })
      }

      return {
        launchId: token.id,
        status: token.status,
        projectId: token.projectId,
        tokenId: token.id,
        mintAddress: token.mintAddress,
        symbol: token.symbol,
        name: token.name,
        createdAt: token.createdAt,
      }
    } catch (error: any) {
      return handleError(error, reply)
    }
  })
}