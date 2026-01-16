import { FastifyPluginAsync } from 'fastify'
import { z } from 'zod'
import nacl from 'tweetnacl'
import { prisma } from '@orbital/db'

const loginSchema = z.object({
  walletAddress: z.string(),
  signature: z.string(),
  message: z.string(),
  timestamp: z.number(),
})

const LoginRequestSchema = z.object({
  body: loginSchema
})

export const authRoutes: FastifyPluginAsync = async (fastify) => {
  // Wallet signature login
  fastify.post('/login', {
    schema: {
      body: loginSchema
    }
  }, async (request, reply) => {
    const { walletAddress, signature, message, timestamp } = request.body as z.infer<typeof loginSchema>

    // Verify timestamp (prevent replay attacks)
    const now = Date.now()
    const fiveMinutes = 5 * 60 * 1000
    if (now - timestamp > fiveMinutes) {
      return reply.code(400).send({ error: 'Signature expired' })
    }

    // Verify signature
    try {
      const messageBytes = new TextEncoder().encode(message)
      const signatureBytes = Buffer.from(signature, 'hex')
      const publicKeyBytes = Buffer.from(walletAddress, 'hex')

      const isValid = nacl.sign.detached.verify(
        messageBytes,
        signatureBytes,
        publicKeyBytes
      )

      if (!isValid) {
        return reply.code(401).send({ error: 'Invalid signature' })
      }
    } catch (error) {
      return reply.code(400).send({ error: 'Invalid signature format' })
    }

    // Find or create user
    let user = await prisma.user.findUnique({
      where: { walletAddress }
    })

    if (!user) {
      user = await prisma.user.create({
        data: { walletAddress }
      })
    }

    // Create session
    const session = await prisma.session.create({
      data: {
        userId: user.id,
        token: fastify.jwt.sign({ userId: user.id, walletAddress }),
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) // 7 days
      }
    })

    // Set cookie
    reply.setCookie('token', session.token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 7 * 24 * 60 * 60 // 7 days
    })

    return {
      user: {
        id: user.id,
        walletAddress: user.walletAddress
      },
      token: session.token
    }
  })

  // Logout
  fastify.post('/logout', async (request, reply) => {
    const token = request.cookies.token
    if (token) {
      await prisma.session.deleteMany({
        where: { token }
      })
    }

    reply.clearCookie('token')
    return { success: true }
  })

  // Get current user
  fastify.get('/me', {
    preHandler: fastify.auth([async (request) => {
      try {
        await request.jwtVerify()
      } catch (err) {
        throw new Error('Unauthorized')
      }
    }])
  }, async (request) => {
    const { userId } = request.user as { userId: string }

    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: {
        tokens: true,
        sessions: {
          where: {
            expiresAt: {
              gt: new Date()
            }
          }
        }
      }
    })

    if (!user) {
      throw new Error('User not found')
    }

    return {
      id: user.id,
      walletAddress: user.walletAddress,
      tokens: user.tokens,
      sessions: user.sessions
    }
  })

  // Refresh token
  fastify.post('/refresh', async (request, reply) => {
    const token = request.cookies.token
    if (!token) {
      return reply.code(401).send({ error: 'No token provided' })
    }

    try {
      const decoded = fastify.jwt.verify(token) as { userId: string }
      const session = await prisma.session.findFirst({
        where: {
          token,
          expiresAt: {
            gt: new Date()
          }
        }
      })

      if (!session) {
        return reply.code(401).send({ error: 'Invalid token' })
      }

      // Create new session
      const newSession = await prisma.session.create({
        data: {
          userId: decoded.userId,
          token: fastify.jwt.sign({ userId: decoded.userId }),
          expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
        }
      })

      reply.setCookie('token', newSession.token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'strict',
        maxAge: 7 * 24 * 60 * 60
      })

      return { token: newSession.token }
    } catch (error) {
      return reply.code(401).send({ error: 'Invalid token' })
    }
  })
}