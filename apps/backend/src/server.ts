import Fastify from 'fastify'
import cors from 'fastify-cors'
import jwt from 'fastify-jwt'
import cookie from '@fastify/cookie'
import multipart from '@fastify/multipart'
import rateLimit from '@fastify/rate-limit'
import { authRoutes } from './routes/auth'
import { tokenRoutes } from './routes/tokens'
import { telegramRoutes } from './routes/telegram'
import { aiRoutes } from './routes/ai'
import { uploadRoutes } from './routes/uploads'
import { launchRoutes } from './routes/launch'
import { explorerRoutes } from './routes/explorer'
import { boostRoutes } from './routes/boosts'
import { tradeRoutes } from './routes/trade'
import { personalityRoutes } from './routes/personality'
import { createIndexerService } from './services/indexer'

const fastify = Fastify({
  logger: true
})

// Register plugins
fastify.register(cors, {
  origin: process.env.FRONTEND_URL || 'http://localhost:3000',
  credentials: true
})

fastify.register(cookie)

fastify.register(multipart, {
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB
    files: 2, // logo + banner
  }
})

fastify.register(rateLimit, {
  max: 10, // 10 requests per window
  timeWindow: '1 minute',
  skipOnError: true,
  keyGenerator: (request) => {
    // Rate limit by user ID for authenticated routes
    return (request.user as any)?.userId || request.ip
  }
})

fastify.register(jwt, {
  secret: process.env.JWT_SECRET || 'your-secret-key',
  cookie: {
    cookieName: 'token',
    signed: false
  }
})

// Register routes
fastify.register(authRoutes, { prefix: '/api/auth' })
fastify.register(tokenRoutes, { prefix: '/api/tokens' })
fastify.register(telegramRoutes, { prefix: '/api/telegram' })
fastify.register(aiRoutes, { prefix: '/api/ai' })
fastify.register(uploadRoutes, { prefix: '/api/uploads' })
fastify.register(launchRoutes, { prefix: '/api/launch' })
fastify.register(explorerRoutes, { prefix: '/api/explorer' })
fastify.register(boostRoutes, { prefix: '/api/boosts' })
fastify.register(tradeRoutes, { prefix: '/api/trade' })
fastify.register(personalityRoutes, { prefix: '/api/personality' })

// Health check
fastify.get('/health', async () => {
  return { status: 'ok' }
})

// Start server
const start = async () => {
  try {
    // Start indexer service
    const indexerService = createIndexerService(
      process.env.SOLANA_RPC_URL || 'https://api.mainnet-beta.solana.com'
    )
    indexerService.start(60) // Run every 60 seconds

    // Graceful shutdown
    process.on('SIGTERM', () => {
      console.log('SIGTERM received, shutting down indexer...')
      indexerService.stop()
    })

    process.on('SIGINT', () => {
      console.log('SIGINT received, shutting down indexer...')
      indexerService.stop()
    })

    const port = parseInt(process.env.PORT || '3001')
    await fastify.listen({ port, host: '0.0.0.0' })
    console.log(`Server listening on port ${port}`)
  } catch (err) {
    fastify.log.error(err)
    process.exit(1)
  }
}

start()