/**
 * Personality Routes for AI Personality Management
 *
 * Endpoints:
 * - GET /api/personality/presets - Get available personality presets
 * - POST /api/personality/create - Create personality for project
 * - GET /api/personality/:id - Get personality details
 * - PUT /api/personality/:id - Update personality
 * - DELETE /api/personality/:id - Delete personality
 * - POST /api/personality/:id/test - Test personality with input
 * - POST /api/personality/:id/generate - Generate AI response
 */

import { FastifyPluginAsync } from 'fastify'
import { z } from 'zod'
import { createPersonalityService, PersonalityService } from '../services/personality'
import { handleError } from '../utils/errors'

// Validation schemas
const CreatePersonalitySchema = z.object({
  projectId: z.string().min(1),
  preset: z.string().min(1),
  customPrompt: z.string().optional(),
  customRules: z.record(z.any()).optional(),
  temperature: z.number().min(0).max(1).optional(),
  maxTokens: z.number().min(1).max(2000).optional(),
})

const UpdatePersonalitySchema = z.object({
  customPrompt: z.string().optional(),
  customRules: z.record(z.any()).optional(),
  temperature: z.number().min(0).max(1).optional(),
  maxTokens: z.number().min(1).max(2000).optional(),
})

const GenerateResponseSchema = z.object({
  input: z.string().min(1),
  conversationHistory: z.array(z.object({
    role: z.enum(['user', 'assistant']),
    content: z.string(),
  })).optional(),
})

const TestPersonalitySchema = z.object({
  input: z.string().min(1),
})

export const personalityRoutes: FastifyPluginAsync = async (fastify) => {
  // Initialize personality service
  const hfApiKey = process.env.HUGGINGFACE_API_KEY
  if (!hfApiKey) {
    throw new Error('HUGGINGFACE_API_KEY environment variable is required')
  }

  const personalityService = createPersonalityService(hfApiKey)

  // GET /personality/presets
  fastify.get('/presets', async (request, reply) => {
    try {
      const presets = personalityService.getPresets()
      return { presets }
    } catch (error: any) {
      return handleError(error, reply)
    }
  })

  // POST /personality/create
  fastify.post('/create', {
    schema: {
      body: CreatePersonalitySchema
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
      const personalityData = request.body as z.infer<typeof CreatePersonalitySchema>

      const personality = await personalityService.createPersonality(userId, personalityData)
      return personality
    } catch (error: any) {
      return handleError(error, reply)
    }
  })

  // GET /personality/:id
  fastify.get('/:id', {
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
      const { id } = request.params as { id: string }

      const personality = await personalityService.getPersonality(userId, id)
      return personality
    } catch (error: any) {
      return handleError(error, reply)
    }
  })

  // PUT /personality/:id
  fastify.put('/:id', {
    schema: {
      body: UpdatePersonalitySchema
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
      const { id } = request.params as { id: string }
      const updates = request.body as z.infer<typeof UpdatePersonalitySchema>

      const personality = await personalityService.updatePersonality(userId, id, updates)
      return personality
    } catch (error: any) {
      return handleError(error, reply)
    }
  })

  // DELETE /personality/:id
  fastify.delete('/:id', {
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
      const { id } = request.params as { id: string }

      await personalityService.deletePersonality(userId, id)
      return { success: true }
    } catch (error: any) {
      return handleError(error, reply)
    }
  })

  // POST /personality/:id/test
  fastify.post('/:id/test', {
    schema: {
      body: TestPersonalitySchema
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
      const { id } = request.params as { id: string }
      const { input } = request.body as z.infer<typeof TestPersonalitySchema>

      const response = await personalityService.testPersonality(id, input)
      return { response }
    } catch (error: any) {
      return handleError(error, reply)
    }
  })

  // POST /personality/:id/generate
  fastify.post('/:id/generate', {
    schema: {
      body: GenerateResponseSchema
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
      const { id } = request.params as { id: string }
      const { input, conversationHistory } = request.body as z.infer<typeof GenerateResponseSchema>

      const response = await personalityService.generateResponse(id, input, conversationHistory)
      return { response }
    } catch (error: any) {
      return handleError(error, reply)
    }
  })

  // GET /personality/project/:projectId
  fastify.get('/project/:projectId', {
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

      const personality = await personalityService.getProjectPersonality(userId, projectId)
      return { personality }
    } catch (error: any) {
      return handleError(error, reply)
    }
  })
}