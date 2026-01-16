import { FastifyPluginAsync } from 'fastify'
import { z } from 'zod'
import { TokenLauncher, createConnection, keypairFromBase58 } from '@orbital/solana'
import { prisma } from '@orbital/db'

const createTokenSchema = z.object({
  name: z.string().min(1).max(32),
  symbol: z.string().min(1).max(10),
  description: z.string().optional(),
  decimals: z.number().min(0).max(9).default(9),
  initialSupply: z.number().min(1).default(1000000),
})

const CreateTokenRequestSchema = z.object({
  body: createTokenSchema
})

export const tokenRoutes: FastifyPluginAsync = async (fastify) => {
  // Create/launch token
  fastify.post('/', {
    schema: {
      body: createTokenSchema
    },
    preHandler: fastify.auth([async (request) => {
      try {
        await request.jwtVerify()
      } catch (err) {
        throw new Error('Unauthorized')
      }
    }])
  }, async (request) => {
    const { userId } = request.user as { userId: string }
    const { name, symbol, description, decimals, initialSupply } = request.body as z.infer<typeof createTokenSchema>

    // Get user
    const user = await prisma.user.findUnique({
      where: { id: userId }
    })

    if (!user) {
      throw new Error('User not found')
    }

    // Create connection
    const connection = createConnection(process.env.SOLANA_RPC_URL)

    // For demo purposes, we'll use a hardcoded keypair
    // In production, you'd want to use a proper key management system
    const secretKey = process.env.SOLANA_SECRET_KEY
    if (!secretKey) {
      throw new Error('SOLANA_SECRET_KEY not configured')
    }

    const payerKeypair = keypairFromBase58(secretKey)

    // Launch token
    const tokenLauncher = new TokenLauncher(connection, payerKeypair)

    try {
      const result = await tokenLauncher.launchToken({
        name,
        symbol,
        description,
        decimals,
        initialSupply,
      })

      // Save to database
      const token = await prisma.token.create({
        data: {
          name,
          symbol,
          description,
          imageUrl: null, // Could be added later
          mintAddress: result.mintAddress,
          userId,
        }
      })

      return {
        token,
        transactionSignature: result.transactionSignature
      }
    } catch (error) {
      throw new Error(`Token launch failed: ${error}`)
    }
  })

  // Get user tokens
  fastify.get('/', {
    preHandler: fastify.auth([async (request) => {
      try {
        await request.jwtVerify()
      } catch (err) {
        throw new Error('Unauthorized')
      }
    }])
  }, async (request) => {
    const { userId } = request.user as { userId: string }

    const tokens = await prisma.token.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' }
    })

    return tokens
  })

  // Get token by ID
  fastify.get('/:id', {
    preHandler: fastify.auth([async (request) => {
      try {
        await request.jwtVerify()
      } catch (err) {
        throw new Error('Unauthorized')
      }
    }])
  }, async (request) => {
    const { userId } = request.user as { userId: string }
    const { id } = request.params as { id: string }

    const token = await prisma.token.findFirst({
      where: {
        id,
        userId
      }
    })

    if (!token) {
      throw new Error('Token not found')
    }

    return token
  })

  // Update token metadata
  fastify.put('/:id', {
    schema: {
      body: z.object({
        name: z.string().min(1).max(32).optional(),
        symbol: z.string().min(1).max(10).optional(),
        description: z.string().optional(),
        imageUrl: z.string().url().optional(),
      })
    },
    preHandler: fastify.auth([async (request) => {
      try {
        await request.jwtVerify()
      } catch (err) {
        throw new Error('Unauthorized')
      }
    }])
  }, async (request) => {
    const { userId } = request.user as { userId: string }
    const { id } = request.params as { id: string }
    const updates = request.body as any

    const token = await prisma.token.updateMany({
      where: {
        id,
        userId
      },
      data: updates
    })

    if (token.count === 0) {
      throw new Error('Token not found')
    }

    return { success: true }
  })
}