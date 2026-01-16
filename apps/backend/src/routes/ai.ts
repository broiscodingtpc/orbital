import { FastifyPluginAsync } from 'fastify'
import { z } from 'zod'
import { HuggingFaceClient, createHuggingFaceClient } from '@orbital/ai'
import { createPersonalityService } from '../services/personality'

const generateTextSchema = z.object({
  prompt: z.string().min(1),
  model: z.string().optional(),
  maxLength: z.number().optional(),
  temperature: z.number().min(0).max(1).optional(),
})

const generateImageSchema = z.object({
  prompt: z.string().min(1),
  model: z.string().optional(),
  width: z.number().optional(),
  height: z.number().optional(),
})

const analyzeSentimentSchema = z.object({
  text: z.string().min(1),
})

export const aiRoutes: FastifyPluginAsync = async (fastify) => {
  // Initialize HuggingFace client
  let hfClient: HuggingFaceClient | null = null

  const getHFClient = () => {
    if (!hfClient) {
      const apiKey = process.env.HUGGINGFACE_API_KEY
      if (!apiKey) {
        throw new Error('HUGGINGFACE_API_KEY not configured')
      }
      hfClient = createHuggingFaceClient({ apiKey })
    }
    return hfClient
  }

  // Generate text
  fastify.post('/generate-text', {
    schema: {
      body: generateTextSchema
    },
    preHandler: fastify.auth([async (request) => {
      try {
        await request.jwtVerify()
      } catch (err) {
        throw new Error('Unauthorized')
      }
    }])
  }, async (request) => {
    const { prompt, model, maxLength, temperature } = request.body as z.infer<typeof generateTextSchema>

    try {
      const client = getHFClient()
      const result = await client.generateText({
        inputs: prompt,
        model: model || 'microsoft/DialoGPT-medium',
        parameters: {
          max_length: maxLength || 100,
          temperature: temperature || 0.7,
        }
      })

      return {
        text: result.generated_text,
        conversation: result.conversation
      }
    } catch (error) {
      throw new Error(`Text generation failed: ${error}`)
    }
  })

  // Generate image
  fastify.post('/generate-image', {
    schema: {
      body: generateImageSchema
    },
    preHandler: fastify.auth([async (request) => {
      try {
        await request.jwtVerify()
      } catch (err) {
        throw new Error('Unauthorized')
      }
    }])
  }, async (request) => {
    const { prompt, model, width, height } = request.body as z.infer<typeof generateImageSchema>

    try {
      const client = getHFClient()
      const result = await client.generateImage({
        inputs: prompt,
        model: model || 'stabilityai/stable-diffusion-2-1',
        parameters: {
          width: width || 512,
          height: height || 512,
        }
      })

      return {
        imageUrl: result.url,
        blob: result.blob // In practice, you'd upload this to storage
      }
    } catch (error) {
      throw new Error(`Image generation failed: ${error}`)
    }
  })

  // Analyze sentiment
  fastify.post('/analyze-sentiment', {
    schema: {
      body: analyzeSentimentSchema
    },
    preHandler: fastify.auth([async (request) => {
      try {
        await request.jwtVerify()
      } catch (err) {
        throw new Error('Unauthorized')
      }
    }])
  }, async (request) => {
    const { text } = request.body as z.infer<typeof analyzeSentimentSchema>

    try {
      const client = getHFClient()
      const result = await client.analyzeSentiment([text])

      return result[0] // Return first result since we only sent one text
    } catch (error) {
      throw new Error(`Sentiment analysis failed: ${error}`)
    }
  })

  // Question answering
  fastify.post('/question-answering', {
    schema: {
      body: z.object({
        question: z.string().min(1),
        context: z.string().min(1)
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
    const { question, context } = request.body as { question: string; context: string }

    try {
      const client = getHFClient()
      const result = await client.answerQuestion(question, context)

      return result
    } catch (error) {
      throw new Error(`Question answering failed: ${error}`)
    }
  })

  // Text classification
  fastify.post('/classify-text', {
    schema: {
      body: z.object({
        text: z.string().min(1),
        labels: z.array(z.string()).min(1)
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
    const { text, labels } = request.body as { text: string; labels: string[] }

    try {
      const client = getHFClient()
      const result = await client.classifyText([text], undefined, {
        candidate_labels: labels
      })

      return result[0] // Return first result
    } catch (error) {
      throw new Error(`Text classification failed: ${error}`)
    }
  })

  // Translation
  fastify.post('/translate', {
    schema: {
      body: z.object({
        text: z.string().min(1),
        sourceLang: z.string().default('en'),
        targetLang: z.string().default('fr')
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
    const { text, sourceLang, targetLang } = request.body as {
      text: string;
      sourceLang: string;
      targetLang: string;
    }

    try {
      const client = getHFClient()
      const result = await client.translate([text], `Helsinki-NLP/opus-mt-${sourceLang}-${targetLang}`)

      return result[0] // Return first result
    } catch (error) {
      throw new Error(`Translation failed: ${error}`)
    }
  })
}