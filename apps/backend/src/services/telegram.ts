import { Telegraf, Context, Markup } from 'telegraf'
import { prisma } from '@orbital/db'
import { createPersonalityService, PersonalityService } from './personality'
import crypto from 'crypto'

export interface TelegramBotConfig {
  id: string
  projectId: string
  botTokenEncrypted: string
  botUsername: string
  status: 'active' | 'inactive' | 'suspended'
  personalityId?: string
  rateLimitPerMinute: number
}

export interface TelegramMessage {
  chatId: string
  userId: string
  username?: string
  message: string
  timestamp: Date
}

export class TelegramBotService {
  private bots: Map<string, Telegraf<Context>> = new Map()
  private rateLimits: Map<string, Map<string, number[]>> = new Map() // chatId -> userId -> timestamps
  private personalityService: PersonalityService

  constructor(hfApiKey: string) {
    this.personalityService = createPersonalityService(hfApiKey)
  }

  // Encryption utilities for bot tokens
  private encryptToken(token: string): string {
    const algorithm = 'aes-256-cbc'
    const key = process.env.ENCRYPTION_KEY || 'default-key-change-in-production'
    const iv = crypto.randomBytes(16)

    const cipher = crypto.createCipheriv(algorithm, Buffer.from(key), iv)
    let encrypted = cipher.update(token, 'utf8', 'hex')
    encrypted += cipher.final('hex')

    return iv.toString('hex') + ':' + encrypted
  }

  private decryptToken(encryptedToken: string): string {
    const algorithm = 'aes-256-cbc'
    const key = process.env.ENCRYPTION_KEY || 'default-key-change-in-production'

    const [ivHex, encrypted] = encryptedToken.split(':')
    const iv = Buffer.from(ivHex, 'hex')

    const decipher = crypto.createDecipheriv(algorithm, Buffer.from(key), iv)
    let decrypted = decipher.update(encrypted, 'hex', 'utf8')
    decrypted += decipher.final('utf8')

    return decrypted
  }

  async createBot(
    projectId: string,
    botToken: string,
    personalityId?: string
  ): Promise<TelegramBotConfig> {
    // Verify project exists
    const project = await prisma.project.findUnique({
      where: { id: projectId },
    })

    if (!project) {
      throw new Error('Project not found')
    }

    // Encrypt the bot token
    const encryptedToken = this.encryptToken(botToken)

    // Create bot in database
    const bot = await prisma.telegramBot.create({
      data: {
        projectId,
        botTokenEncrypted: encryptedToken,
        botUsername: 'bot', // Will be updated when bot starts
        status: 'active',
      },
    })

    // If personality provided, verify it belongs to the project
    if (personalityId) {
      const personality = await prisma.personality.findFirst({
        where: {
          id: personalityId,
          projectId,
        },
      })

      if (!personality) {
        throw new Error('Personality not found or does not belong to this project')
      }
    }

    const botConfig: TelegramBotConfig = {
      id: bot.id,
      projectId: bot.projectId,
      botTokenEncrypted: bot.botTokenEncrypted,
      botUsername: bot.botUsername,
      status: bot.status as 'active' | 'inactive' | 'suspended',
      personalityId,
      rateLimitPerMinute: 10, // Default rate limit
    }

    // Start the bot
    await this.startBot(botConfig)

    return botConfig
  }

  async startBot(config: TelegramBotConfig): Promise<void> {
    const decryptedToken = this.decryptToken(config.botTokenEncrypted)

    const bot = new Telegraf(decryptedToken)
    const botId = config.id

    // Store bot instance
    this.bots.set(botId, bot)

    // Initialize rate limiting for this bot
    this.rateLimits.set(botId, new Map())

    // Basic command handlers
    bot.start((ctx) => {
      ctx.reply(
        `Hello! I'm an AI-powered bot. Type /help to see available commands.`,
        Markup.keyboard([
          ['/help', '/personality'],
          ['/stats', '/settings']
        ]).resize()
      )
    })

    bot.help((ctx) => {
      ctx.reply(
        `*Available Commands:*\n` +
        `/help - Show this help message\n` +
        `/personality - View current personality\n` +
        `/stats - Bot statistics\n` +
        `/settings - Bot settings\n\n` +
        `You can also chat with me normally and I'll respond based on my personality!`,
        { parse_mode: 'Markdown' }
      )
    })

    bot.command('personality', async (ctx) => {
      if (config.personalityId) {
        try {
          const personality = await this.personalityService.getPersonality(
            config.projectId, // We need to get the user ID, this is a simplification
            config.personalityId
          )
          ctx.reply(
            `*Current Personality:* ${personality.presetInfo?.name || 'Custom'}\n\n` +
            `*Description:* ${personality.presetInfo?.description || 'Custom personality'}\n\n` +
            `System Prompt: ${personality.systemPrompt.substring(0, 200)}...`,
            { parse_mode: 'Markdown' }
          )
        } catch (error) {
          ctx.reply('Unable to load personality information.')
        }
      } else {
        ctx.reply('No personality configured for this bot.')
      }
    })

    bot.command('stats', async (ctx) => {
      // Simple stats - in production this would track more metrics
      const chatId = ctx.chat.id.toString()
      const rateLimitMap = this.rateLimits.get(botId)?.get(chatId) || []
      const recentMessages = rateLimitMap.filter(timestamp =>
        Date.now() - timestamp < 60000 // Last minute
      ).length

      ctx.reply(
        `*Bot Statistics:*\n` +
        `Messages in last minute: ${recentMessages}\n` +
        `Rate limit: ${config.rateLimitPerMinute}/minute\n` +
        `Status: ${config.status}`,
        { parse_mode: 'Markdown' }
      )
    })

    // Handle text messages with AI personality
    bot.on('text', async (ctx) => {
      const chatId = ctx.chat.id.toString()
      const userId = ctx.from.id.toString()

      // Check rate limit
      if (!this.checkRateLimit(botId, chatId, userId, config.rateLimitPerMinute)) {
        await ctx.reply('Rate limit exceeded. Please wait before sending another message.')
        return
      }

      // Record message for rate limiting
      this.recordMessage(botId, chatId, userId)

      // Skip commands
      if (ctx.message.text.startsWith('/')) {
        return
      }

      // Handle AI conversation if personality is configured
      if (config.personalityId) {
        try {
          const response = await this.personalityService.generateResponse(
            config.personalityId,
            ctx.message.text
          )

          // Apply personality rules
          const personality = await prisma.personality.findUnique({
            where: { id: config.personalityId },
          })

          if (personality) {
            const rules = personality.rulesJson

            // Apply max length limit
            let finalResponse = response
            if (rules.maxResponseLength) {
              finalResponse = response.substring(0, rules.maxResponseLength)
              if (response.length > rules.maxResponseLength) {
                finalResponse += '...'
              }
            }

            await ctx.reply(finalResponse)
          }
        } catch (error) {
          console.error('AI response error:', error)
          await ctx.reply('Sorry, I encountered an error processing your message. Please try again.')
        }
      } else {
        await ctx.reply('Hello! I received your message but don\'t have a personality configured yet.')
      }
    })

    // Start the bot
    await bot.launch()
    console.log(`Bot ${botId} started successfully`)

    // Update bot username in database
    try {
      const botInfo = await bot.telegram.getMe()
      await prisma.telegramBot.update({
        where: { id: config.id },
        data: { botUsername: botInfo.username || 'unknown' },
      })
    } catch (error) {
      console.error('Failed to update bot username:', error)
    }
  }

  async stopBot(botId: string): Promise<void> {
    const bot = this.bots.get(botId)
    if (bot) {
      bot.stop()
      this.bots.delete(botId)
      this.rateLimits.delete(botId)
      console.log(`Bot ${botId} stopped`)
    }
  }

  async updateBotConfig(botId: string, updates: Partial<TelegramBotConfig>): Promise<void> {
    await prisma.telegramBot.update({
      where: { id: botId },
      data: {
        status: updates.status,
      },
    })

    // If status changed to inactive, stop the bot
    if (updates.status === 'inactive') {
      await this.stopBot(botId)
    } else if (updates.status === 'active') {
      // Restart if it was stopped
      const botConfig = await this.getBotConfig(botId)
      if (botConfig && !this.bots.has(botId)) {
        await this.startBot(botConfig)
      }
    }
  }

  async deleteBot(botId: string): Promise<void> {
    await this.stopBot(botId)
    await prisma.telegramBot.delete({
      where: { id: botId },
    })
  }

  private checkRateLimit(botId: string, chatId: string, userId: string, limitPerMinute: number): boolean {
    const rateLimitMap = this.rateLimits.get(botId)
    if (!rateLimitMap) return true

    const userMessages = rateLimitMap.get(`${chatId}:${userId}`) || []
    const now = Date.now()
    const oneMinuteAgo = now - 60000

    // Filter messages from the last minute
    const recentMessages = userMessages.filter(timestamp => timestamp > oneMinuteAgo)

    // Update the map
    rateLimitMap.set(`${chatId}:${userId}`, recentMessages)

    return recentMessages.length < limitPerMinute
  }

  private recordMessage(botId: string, chatId: string, userId: string): void {
    const rateLimitMap = this.rateLimits.get(botId)
    if (!rateLimitMap) return

    const key = `${chatId}:${userId}`
    const messages = rateLimitMap.get(key) || []
    messages.push(Date.now())

    // Keep only recent messages (last hour)
    const oneHourAgo = Date.now() - 3600000
    const recentMessages = messages.filter(timestamp => timestamp > oneHourAgo)

    rateLimitMap.set(key, recentMessages)
  }

  private async getBotConfig(botId: string): Promise<TelegramBotConfig | null> {
    const bot = await prisma.telegramBot.findUnique({
      where: { id: botId },
    })

    if (!bot) return null

    return {
      id: bot.id,
      projectId: bot.projectId,
      botTokenEncrypted: bot.botTokenEncrypted,
      botUsername: bot.botUsername,
      status: bot.status as 'active' | 'inactive' | 'suspended',
      rateLimitPerMinute: 10, // Could be configurable per bot
    }
  }

  async getActiveBots(): Promise<TelegramBotConfig[]> {
    const bots = await prisma.telegramBot.findMany({
      where: { status: 'active' },
    })

    return bots.map(bot => ({
      id: bot.id,
      projectId: bot.projectId,
      botTokenEncrypted: bot.botTokenEncrypted,
      botUsername: bot.botUsername,
      status: bot.status as 'active' | 'inactive' | 'suspended',
      rateLimitPerMinute: 10,
    }))
  }

  async sendMessage(botId: string, chatId: string, message: string): Promise<void> {
    const bot = this.bots.get(botId)
    if (!bot) {
      throw new Error('Bot not found or not active')
    }

    await bot.telegram.sendMessage(chatId, message)
  }
}

// Factory function
export const createTelegramBotService = (hfApiKey: string): TelegramBotService => {
  return new TelegramBotService(hfApiKey)
}