import { Telegraf, Context, Markup } from 'telegraf'
import { z } from 'zod'

// Types and schemas
const BotConfigSchema = z.object({
  token: z.string().min(1),
  username: z.string().min(1),
  userId: z.string().min(1),
  isActive: z.boolean().default(true),
})

const CommandHandlerSchema = z.object({
  command: z.string(),
  description: z.string(),
  handler: z.function().args(z.any()).returns(z.any()),
})

const InlineKeyboardSchema = z.object({
  text: z.string(),
  callback_data: z.string(),
})

export type BotConfig = z.infer<typeof BotConfigSchema>
export type CommandHandler = z.infer<typeof CommandHandlerSchema>
export type InlineKeyboard = z.infer<typeof InlineKeyboardSchema>

export interface MessageContext extends Context {
  botId: string
  userId: string
}

// Bot manager for multi-tenant support
export class TelegramBotManager {
  private bots: Map<string, Telegraf<Context>> = new Map()
  private commandHandlers: Map<string, Map<string, CommandHandler>> = new Map()
  private inlineKeyboards: Map<string, InlineKeyboard[]> = new Map()

  // Register a new bot
  registerBot(config: BotConfig): string {
    const validatedConfig = BotConfigSchema.parse(config)
    const botId = `${validatedConfig.userId}_${validatedConfig.username}`

    if (this.bots.has(botId)) {
      throw new Error(`Bot ${botId} is already registered`)
    }

    const bot = new Telegraf(validatedConfig.token)
    this.bots.set(botId, bot)
    this.commandHandlers.set(botId, new Map())

    // Set up basic middleware
    bot.use(async (ctx, next) => {
      // Add bot context
      ;(ctx as MessageContext).botId = botId
      ;(ctx as MessageContext).userId = validatedConfig.userId
      await next()
    })

    return botId
  }

  // Unregister a bot
  unregisterBot(botId: string): void {
    const bot = this.bots.get(botId)
    if (bot) {
      bot.stop()
      this.bots.delete(botId)
      this.commandHandlers.delete(botId)
      this.inlineKeyboards.delete(botId)
    }
  }

  // Add command handler
  addCommandHandler(botId: string, handler: CommandHandler): void {
    const validatedHandler = CommandHandlerSchema.parse(handler)

    if (!this.bots.has(botId)) {
      throw new Error(`Bot ${botId} is not registered`)
    }

    const bot = this.bots.get(botId)!
    const handlers = this.commandHandlers.get(botId)!

    // Register command with Telegraf
    bot.command(validatedHandler.command, validatedHandler.handler)
    handlers.set(validatedHandler.command, validatedHandler)
  }

  // Remove command handler
  removeCommandHandler(botId: string, command: string): void {
    if (!this.bots.has(botId)) {
      return
    }

    const handlers = this.commandHandlers.get(botId)!
    handlers.delete(command)
  }

  // Add inline keyboard
  addInlineKeyboard(botId: string, keyboards: InlineKeyboard[]): void {
    this.inlineKeyboards.set(botId, keyboards)
  }

  // Send message
  async sendMessage(
    botId: string,
    chatId: number | string,
    text: string,
    options: {
      reply_markup?: any
      parse_mode?: 'Markdown' | 'HTML'
      disable_web_page_preview?: boolean
    } = {}
  ): Promise<void> {
    const bot = this.bots.get(botId)
    if (!bot) {
      throw new Error(`Bot ${botId} is not registered`)
    }

    await bot.telegram.sendMessage(chatId, text, options)
  }

  // Send message with inline keyboard
  async sendMessageWithKeyboard(
    botId: string,
    chatId: number | string,
    text: string,
    keyboardId?: string
  ): Promise<void> {
    const keyboards = this.inlineKeyboards.get(botId) || []
    const keyboard = keyboardId
      ? keyboards.filter(k => k.callback_data.startsWith(keyboardId))
      : keyboards

    const replyMarkup = Markup.inlineKeyboard(
      keyboard.map(k => Markup.button.callback(k.text, k.callback_data))
    )

    await this.sendMessage(botId, chatId, text, {
      reply_markup: replyMarkup,
    })
  }

  // Handle callback queries
  onCallbackQuery(
    botId: string,
    callbackData: string,
    handler: (ctx: Context) => Promise<void>
  ): void {
    const bot = this.bots.get(botId)
    if (!bot) {
      throw new Error(`Bot ${botId} is not registered`)
    }

    bot.action(callbackData, handler)
  }

  // Handle text messages
  onText(botId: string, handler: (ctx: Context) => Promise<void>): void {
    const bot = this.bots.get(botId)
    if (!bot) {
      throw new Error(`Bot ${botId} is not registered`)
    }

    bot.on('text', handler)
  }

  // Start bot
  async startBot(botId: string): Promise<void> {
    const bot = this.bots.get(botId)
    if (!bot) {
      throw new Error(`Bot ${botId} is not registered`)
    }

    await bot.launch()
    console.log(`Bot ${botId} started successfully`)
  }

  // Stop bot
  stopBot(botId: string): void {
    const bot = this.bots.get(botId)
    if (bot) {
      bot.stop()
      console.log(`Bot ${botId} stopped`)
    }
  }

  // Stop all bots
  stopAllBots(): void {
    for (const [botId, bot] of this.bots) {
      bot.stop()
      console.log(`Bot ${botId} stopped`)
    }
  }

  // Get bot info
  async getBotInfo(botId: string): Promise<any> {
    const bot = this.bots.get(botId)
    if (!bot) {
      throw new Error(`Bot ${botId} is not registered`)
    }

    return await bot.telegram.getMe()
  }

  // Get registered bots
  getRegisteredBots(): string[] {
    return Array.from(this.bots.keys())
  }

  // Check if bot is active
  isBotActive(botId: string): boolean {
    return this.bots.has(botId)
  }
}

// Singleton instance
export const botManager = new TelegramBotManager()

// Utility functions
export const createInlineKeyboard = (buttons: InlineKeyboard[]): any => {
  return Markup.inlineKeyboard(
    buttons.map(button => Markup.button.callback(button.text, button.callback_data))
  )
}

export const escapeMarkdown = (text: string): string => {
  return text.replace(/[_*[\]()~`>#+\-=|{}.!]/g, '\\$&')
}

export const formatUserMention = (userId: number, name: string): string => {
  return `[${name}](tg://user?id=${userId})`
}

// Webhook utilities for production
export const createWebhookHandler = (botId: string) => {
  const bot = botManager['bots'].get(botId)
  if (!bot) {
    throw new Error(`Bot ${botId} is not registered`)
  }

  return bot.webhookCallback('/')
}