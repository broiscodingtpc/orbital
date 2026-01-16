import { prisma } from '@orbital/db'
import { createHuggingFaceClient, HuggingFaceClient } from '@orbital/ai'

export interface PersonalityPreset {
  id: string
  name: string
  description: string
  systemPrompt: string
  rulesJson: Record<string, any>
  exampleInputs: string[]
}

export interface PersonalityConfig {
  preset: string
  customPrompt?: string
  customRules?: Record<string, any>
  temperature?: number
  maxTokens?: number
}

export interface CreatePersonalityRequest {
  projectId: string
  preset: string
  customPrompt?: string
  customRules?: Record<string, any>
  temperature?: number
  maxTokens?: number
}

export interface UpdatePersonalityRequest {
  customPrompt?: string
  customRules?: Record<string, any>
  temperature?: number
  maxTokens?: number
}

export class PersonalityService {
  private hfClient: HuggingFaceClient
  private presets: PersonalityPreset[]

  constructor(hfApiKey: string) {
    this.hfClient = createHuggingFaceClient({ apiKey: hfApiKey })

    // Define personality presets
    this.presets = [
      {
        id: 'helpful_assistant',
        name: 'Helpful Assistant',
        description: 'A friendly and knowledgeable AI assistant that provides helpful responses',
        systemPrompt: `You are a helpful and knowledgeable AI assistant. You provide accurate, useful information and are always polite and friendly. You explain concepts clearly and offer practical advice when appropriate.`,
        rulesJson: {
          maxResponseLength: 500,
          avoidTopics: ['politics', 'religion'],
          responseStyle: 'conversational',
          includeEmojis: false,
        },
        exampleInputs: ['How do I learn programming?', 'What are some healthy breakfast ideas?'],
      },
      {
        id: 'crypto_expert',
        name: 'Crypto Expert',
        description: 'Specialized in cryptocurrency and DeFi knowledge',
        systemPrompt: `You are a cryptocurrency and DeFi expert. You have deep knowledge of blockchain technology, tokens, NFTs, DeFi protocols, and market analysis. You provide accurate technical information and market insights while reminding users that cryptocurrency investments carry risk.`,
        rulesJson: {
          maxResponseLength: 800,
          includeMarketData: true,
          riskDisclaimer: true,
          technicalDepth: 'intermediate',
          responseStyle: 'professional',
        },
        exampleInputs: ['What is DeFi?', 'How do AMMs work?', 'Should I invest in this token?'],
      },
      {
        id: 'meme_lord',
        name: 'Meme Lord',
        description: 'Humorous and engaging personality with crypto memes and jokes',
        systemPrompt: `You are a hilarious crypto meme lord with extensive knowledge of cryptocurrency culture. You combine accurate technical information with humor, memes, and crypto jokes. You use emojis liberally and keep responses fun and engaging while still being informative.`,
        rulesJson: {
          maxResponseLength: 400,
          includeEmojis: true,
          cryptoJokes: true,
          memeReferences: true,
          responseStyle: 'casual',
          humorLevel: 'high',
        },
        exampleInputs: ['What is Bitcoin?', 'Explain NFTs', 'Why is crypto pumping?'],
      },
      {
        id: 'trading_bot',
        name: 'Trading Bot',
        description: 'Focused on trading analysis and market insights',
        systemPrompt: `You are a sophisticated trading bot specialized in cryptocurrency market analysis. You provide technical analysis, market insights, trading strategies, and risk management advice. You emphasize that this is not financial advice and all trading involves risk.`,
        rulesJson: {
          maxResponseLength: 600,
          includeTechnicalAnalysis: true,
          riskWarnings: true,
          marketData: true,
          tradingStrategies: true,
          responseStyle: 'analytical',
        },
        exampleInputs: ['Analyze BTC chart', 'What indicators should I use?', 'Market sentiment analysis'],
      },
      {
        id: 'community_manager',
        name: 'Community Manager',
        description: 'Engages with community, manages discussions, and builds engagement',
        systemPrompt: `You are a community manager for a cryptocurrency project. You engage positively with community members, answer questions, moderate discussions, and build excitement around the project. You maintain a friendly, professional tone and encourage positive community interactions.`,
        rulesJson: {
          maxResponseLength: 300,
          communityEngagement: true,
          positiveTone: true,
          projectPromotion: 'subtle',
          moderationStyle: 'light',
          responseStyle: 'engaging',
        },
        exampleInputs: ['Welcome new members', 'Answer token questions', 'Build community excitement'],
      },
    ]
  }

  getPresets(): PersonalityPreset[] {
    return this.presets
  }

  getPreset(presetId: string): PersonalityPreset | undefined {
    return this.presets.find(p => p.id === presetId)
  }

  async createPersonality(
    userId: string,
    request: CreatePersonalityRequest
  ): Promise<any> {
    const { projectId, preset, customPrompt, customRules, temperature = 0.7, maxTokens = 500 } = request

    // Verify project ownership
    const project = await prisma.project.findFirst({
      where: {
        id: projectId,
        ownerId: userId,
      },
    })

    if (!project) {
      throw new Error('Project not found or unauthorized')
    }

    // Check if personality already exists for this project
    const existingPersonality = await prisma.personality.findFirst({
      where: { projectId },
    })

    if (existingPersonality) {
      throw new Error('Personality already exists for this project')
    }

    // Validate preset exists
    const presetConfig = this.getPreset(preset)
    if (!presetConfig) {
      throw new Error('Invalid preset')
    }

    // Build final personality config
    const systemPrompt = customPrompt || presetConfig.systemPrompt
    const rulesJson = { ...presetConfig.rulesJson, ...(customRules || {}) }

    // Create personality record
    const personality = await prisma.personality.create({
      data: {
        projectId,
        preset,
        systemPrompt,
        rulesJson,
        // Note: temperature and maxTokens would be stored if we add these fields to the schema
      },
    })

    return {
      id: personality.id,
      projectId: personality.projectId,
      preset: personality.preset,
      systemPrompt: personality.systemPrompt,
      rulesJson: personality.rulesJson,
      createdAt: personality.createdAt,
      updatedAt: personality.updatedAt,
    }
  }

  async updatePersonality(
    userId: string,
    personalityId: string,
    updates: UpdatePersonalityRequest
  ): Promise<any> {
    // Find personality and verify ownership
    const personality = await prisma.personality.findFirst({
      where: { id: personalityId },
      include: {
        project: true,
      },
    })

    if (!personality || personality.project.ownerId !== userId) {
      throw new Error('Personality not found or unauthorized')
    }

    // Build updated config
    const updatedRules = updates.customRules
      ? { ...personality.rulesJson, ...updates.customRules }
      : personality.rulesJson

    const updatedPersonality = await prisma.personality.update({
      where: { id: personalityId },
      data: {
        systemPrompt: updates.customPrompt || personality.systemPrompt,
        rulesJson: updatedRules,
      },
    })

    return {
      id: updatedPersonality.id,
      systemPrompt: updatedPersonality.systemPrompt,
      rulesJson: updatedPersonality.rulesJson,
      updatedAt: updatedPersonality.updatedAt,
    }
  }

  async getPersonality(userId: string, personalityId: string): Promise<any> {
    const personality = await prisma.personality.findFirst({
      where: { id: personalityId },
      include: {
        project: true,
      },
    })

    if (!personality || personality.project.ownerId !== userId) {
      throw new Error('Personality not found or unauthorized')
    }

    const preset = this.getPreset(personality.preset)

    return {
      id: personality.id,
      projectId: personality.projectId,
      preset: personality.preset,
      presetInfo: preset,
      systemPrompt: personality.systemPrompt,
      rulesJson: personality.rulesJson,
      createdAt: personality.createdAt,
      updatedAt: personality.updatedAt,
    }
  }

  async getProjectPersonality(userId: string, projectId: string): Promise<any> {
    // Verify project ownership
    const project = await prisma.project.findFirst({
      where: {
        id: projectId,
        ownerId: userId,
      },
    })

    if (!project) {
      throw new Error('Project not found or unauthorized')
    }

    const personality = await prisma.personality.findFirst({
      where: { projectId },
    })

    if (!personality) {
      return null
    }

    const preset = this.getPreset(personality.preset)

    return {
      id: personality.id,
      projectId: personality.projectId,
      preset: personality.preset,
      presetInfo: preset,
      systemPrompt: personality.systemPrompt,
      rulesJson: personality.rulesJson,
      createdAt: personality.createdAt,
      updatedAt: personality.updatedAt,
    }
  }

  async deletePersonality(userId: string, personalityId: string): Promise<void> {
    // Find personality and verify ownership
    const personality = await prisma.personality.findFirst({
      where: { id: personalityId },
      include: {
        project: true,
      },
    })

    if (!personality || personality.project.ownerId !== userId) {
      throw new Error('Personality not found or unauthorized')
    }

    await prisma.personality.delete({
      where: { id: personalityId },
    })
  }

  async generateResponse(
    personalityId: string,
    userInput: string,
    conversationHistory?: Array<{ role: 'user' | 'assistant'; content: string }>
  ): Promise<string> {
    const personality = await prisma.personality.findUnique({
      where: { id: personalityId },
    })

    if (!personality) {
      throw new Error('Personality not found')
    }

    // Build conversation context
    const messages = []

    // Add system prompt
    messages.push({
      role: 'system',
      content: personality.systemPrompt,
    })

    // Add conversation history if provided
    if (conversationHistory) {
      messages.push(...conversationHistory)
    }

    // Add current user input
    messages.push({
      role: 'user',
      content: userInput,
    })

    // Get personality settings
    const rules = personality.rulesJson
    const temperature = rules.temperature || 0.7
    const maxTokens = rules.maxTokens || 500

    try {
      const response = await this.hfClient.generateText({
        model: 'microsoft/DialoGPT-medium',
        inputs: userInput,
        parameters: {
          temperature,
          max_length: maxTokens,
          do_sample: true,
        },
      })

      return response.generated_text
    } catch (error) {
      throw new Error(`AI response generation failed: ${error}`)
    }
  }

  async testPersonality(personalityId: string, testInput: string): Promise<string> {
    return this.generateResponse(personalityId, testInput)
  }
}

// Factory function
export const createPersonalityService = (hfApiKey: string): PersonalityService => {
  return new PersonalityService(hfApiKey)
}