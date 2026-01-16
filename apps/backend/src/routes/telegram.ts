import { FastifyPluginAsync } from 'fastify'
import { z } from 'zod'
import { createTelegramBotService, TelegramBotService } from '../services/telegram'
import { handleError } from '../utils/errors'

const createBotSchema = z.object({
  projectId: z.string().min(1),
  botToken: z.string().min(1),
  personalityId: z.string().optional(),
})

const updateBotSchema = z.object({
  personalityId: z.string().optional(),
  status: z.enum(['active', 'inactive', 'suspended']).optional(),
  rateLimitPerMinute: z.number().min(1).max(100).optional(),
})

const sendMessageSchema = z.object({
  chatId: z.union([z.string(), z.number()]),
  text: z.string().min(1),
})

export const telegramRoutes: FastifyPluginAsync = async (fastify) => {
  // Initialize telegram bot service
  const hfApiKey = process.env.HUGGINGFACE_API_KEY
  if (!hfApiKey) {
    throw new Error('HUGGINGFACE_API_KEY environment variable is required')
  }

  const telegramService = createTelegramBotService(hfApiKey)

  // Start all active bots on server startup
  const startActiveBots = async () => {
    try {
      const activeBots = await telegramService.getActiveBots()
      for (const bot of activeBots) {
        await telegramService.startBot(bot)
      }
      console.log(`Started ${activeBots.length} active Telegram bots`)
    } catch (error) {
      console.error('Failed to start active bots:', error)
    }
  }

  // Start bots after a short delay to ensure DB is ready
  setTimeout(startActiveBots, 2000)

  // POST /bots/create
  fastify.post('/bots/create', {
    schema: {
      body: createBotSchema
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
      const { projectId, botToken, personalityId } = request.body as z.infer<typeof createBotSchema>

      // Verify project ownership
      const { prisma } = await import('@orbital/db')
      const project = await prisma.project.findFirst({
        where: {
          id: projectId,
          ownerId: userId,
        },
      })

      if (!project) {
        throw new Error('Project not found or unauthorized')
      }

      const botConfig = await telegramService.createBot(projectId, botToken, personalityId)

      return {
        success: true,
        bot: {
          id: botConfig.id,
          projectId: botConfig.projectId,
          botUsername: botConfig.botUsername,
          status: botConfig.status,
          personalityId: botConfig.personalityId,
          createdAt: new Date(),
        },
      }
    } catch (error: any) {
      return handleError(error, reply)
    }
  })

  // GET /bots/project/:projectId
  fastify.get('/bots/project/:projectId', {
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
      const { projectId } = request.params as { projectId: string }

      // Verify project ownership
      const { prisma } = await import('@orbital/db')
      const project = await prisma.project.findFirst({
        where: {
          id: projectId,
          ownerId: userId,
        },
      })

      if (!project) {
        throw new Error('Project not found or unauthorized')
      }

      const bots = await prisma.telegramBot.findMany({
        where: { projectId },
        include: {
          personality: {
            select: {
              id: true,
              preset: true,
              systemPrompt: true,
            },
          },
        },
        orderBy: { createdAt: 'desc' },
      })

      return { bots }
    } catch (error: any) {
      return handleError(error, reply)
    }
  })

  // PUT /bots/:botId
  fastify.put('/bots/:botId', {
    schema: {
      body: updateBotSchema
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
      const { botId } = request.params as { botId: string }
      const updates = request.body as z.infer<typeof updateBotSchema>

      // Verify bot ownership through project
      const { prisma } = await import('@orbital/db')
      const bot = await prisma.telegramBot.findFirst({
        where: { id: botId },
        include: {
          project: true,
        },
      })

      if (!bot || bot.project.ownerId !== userId) {
        throw new Error('Bot not found or unauthorized')
      }

      await telegramService.updateBotConfig(botId, updates)

      // Update database
      await prisma.telegramBot.update({
        where: { id: botId },
        data: {
          personalityId: updates.personalityId,
          status: updates.status,
        },
      })

      return { success: true }
    } catch (error: any) {
      return handleError(error, reply)
    }
  })

  // DELETE /bots/:botId
  fastify.delete('/bots/:botId', {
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
      const { botId } = request.params as { botId: string }

      // Verify bot ownership through project
      const { prisma } = await import('@orbital/db')
      const bot = await prisma.telegramBot.findFirst({
        where: { id: botId },
        include: {
          project: true,
        },
      })

      if (!bot || bot.project.ownerId !== userId) {
        throw new Error('Bot not found or unauthorized')
      }

      await telegramService.deleteBot(botId)

      return { success: true }
    } catch (error: any) {
      return handleError(error, reply)
    }
  })

  // POST /bots/:botId/send
  fastify.post('/bots/:botId/send', {
    schema: {
      body: sendMessageSchema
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
      const { botId } = request.params as { botId: string }
      const { chatId, text } = request.body as z.infer<typeof sendMessageSchema>

      // Verify bot ownership through project
      const { prisma } = await import('@orbital/db')
      const bot = await prisma.telegramBot.findFirst({
        where: { id: botId },
        include: {
          project: true,
        },
      })

      if (!bot || bot.project.ownerId !== userId) {
        throw new Error('Bot not found or unauthorized')
      }

      await telegramService.sendMessage(botId, chatId.toString(), text)

      return { success: true }
    } catch (error: any) {
      return handleError(error, reply)
    }
  })
}