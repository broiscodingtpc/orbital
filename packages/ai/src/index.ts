import { HfInference } from '@huggingface/inference'
import axios from 'axios'
import { z } from 'zod'

// Configuration schemas
const HuggingFaceConfigSchema = z.object({
  apiKey: z.string().min(1),
  baseURL: z.string().url().optional(),
})

const TextGenerationOptionsSchema = z.object({
  model: z.string().default('microsoft/DialoGPT-medium'),
  inputs: z.string(),
  parameters: z.object({
    max_length: z.number().optional(),
    min_length: z.number().optional(),
    temperature: z.number().min(0).max(1).optional(),
    top_p: z.number().min(0).max(1).optional(),
    top_k: z.number().optional(),
    repetition_penalty: z.number().optional(),
    num_return_sequences: z.number().optional(),
  }).optional(),
  options: z.object({
    wait_for_model: z.boolean().optional(),
    use_cache: z.boolean().optional(),
  }).optional(),
})

const ImageGenerationOptionsSchema = z.object({
  model: z.string().default('stabilityai/stable-diffusion-2-1'),
  inputs: z.string(),
  parameters: z.object({
    negative_prompt: z.string().optional(),
    width: z.number().optional(),
    height: z.number().optional(),
    num_inference_steps: z.number().optional(),
    guidance_scale: z.number().optional(),
  }).optional(),
  options: z.object({
    wait_for_model: z.boolean().optional(),
    use_cache: z.boolean().optional(),
  }).optional(),
})

export type HuggingFaceConfig = z.infer<typeof HuggingFaceConfigSchema>
export type TextGenerationOptions = z.infer<typeof TextGenerationOptionsSchema>
export type ImageGenerationOptions = z.infer<typeof ImageGenerationOptionsSchema>

export interface TextGenerationResult {
  generated_text: string
  conversation?: {
    generated_responses: string[]
    past_user_inputs: string[]
  }
}

export interface ImageGenerationResult {
  url: string
  blob: Blob
}

// Main HuggingFace client wrapper
export class HuggingFaceClient {
  private client: HfInference

  constructor(config: HuggingFaceConfig) {
    const validatedConfig = HuggingFaceConfigSchema.parse(config)
    this.client = new HfInference(validatedConfig.apiKey, {
      baseURL: validatedConfig.baseURL,
    })
  }

  // Text generation methods
  async generateText(options: TextGenerationOptions): Promise<TextGenerationResult> {
    const validatedOptions = TextGenerationOptionsSchema.parse(options)

    try {
      const result = await this.client.textGeneration(validatedOptions)
      return result
    } catch (error) {
      throw new Error(`Text generation failed: ${error}`)
    }
  }

  async generateConversation(
    inputs: string,
    pastUserInputs: string[] = [],
    generatedResponses: string[] = []
  ): Promise<TextGenerationResult> {
    try {
      const result = await this.client.conversational({
        model: 'microsoft/DialoGPT-medium',
        inputs: {
          past_user_inputs: pastUserInputs,
          generated_responses: generatedResponses,
          text: inputs,
        },
      })
      return result
    } catch (error) {
      throw new Error(`Conversation generation failed: ${error}`)
    }
  }

  // Image generation methods
  async generateImage(options: ImageGenerationOptions): Promise<ImageGenerationResult> {
    const validatedOptions = ImageGenerationOptionsSchema.parse(options)

    try {
      const result = await this.client.textToImage(validatedOptions)
      return {
        url: URL.createObjectURL(result),
        blob: result,
      }
    } catch (error) {
      throw new Error(`Image generation failed: ${error}`)
    }
  }

  // Feature extraction
  async extractFeatures(
    model: string,
    inputs: string | string[],
    options: { wait_for_model?: boolean; use_cache?: boolean } = {}
  ): Promise<number[][]> {
    try {
      const result = await this.client.featureExtraction({
        model,
        inputs,
        options,
      })
      return result
    } catch (error) {
      throw new Error(`Feature extraction failed: ${error}`)
    }
  }

  // Question answering
  async answerQuestion(
    question: string,
    context: string,
    model: string = 'deepset/roberta-base-squad2'
  ): Promise<{ answer: string; score: number; start: number; end: number }> {
    try {
      const result = await this.client.questionAnswering({
        model,
        inputs: {
          question,
          context,
        },
      })
      return result
    } catch (error) {
      throw new Error(`Question answering failed: ${error}`)
    }
  }

  // Sentiment analysis
  async analyzeSentiment(
    inputs: string | string[],
    model: string = 'cardiffnlp/twitter-roberta-base-sentiment-latest'
  ): Promise<Array<{ label: string; score: number }>> {
    try {
      const result = await this.client.sentimentAnalysis({
        model,
        inputs,
      })
      return result
    } catch (error) {
      throw new Error(`Sentiment analysis failed: ${error}`)
    }
  }

  // Translation
  async translate(
    inputs: string | string[],
    model: string = 'Helsinki-NLP/opus-mt-en-fr'
  ): Promise<Array<{ translation_text: string }>> {
    try {
      const result = await this.client.translation({
        model,
        inputs,
      })
      return result
    } catch (error) {
      throw new Error(`Translation failed: ${error}`)
    }
  }

  // Text classification
  async classifyText(
    inputs: string | string[],
    model: string = 'facebook/bart-large-mnli',
    parameters: { candidate_labels: string[] }
  ): Promise<Array<{ sequence: string; labels: string[]; scores: number[] }>> {
    try {
      const result = await this.client.zeroShotClassification({
        model,
        inputs,
        parameters,
      })
      return result
    } catch (error) {
      throw new Error(`Text classification failed: ${error}`)
    }
  }
}

// Utility functions
export const createHuggingFaceClient = (config: HuggingFaceConfig): HuggingFaceClient => {
  return new HuggingFaceClient(config)
}

export const validateApiKey = async (apiKey: string): Promise<boolean> => {
  try {
    const response = await axios.get('https://huggingface.co/api/whoami-v2', {
      headers: {
        Authorization: `Bearer ${apiKey}`,
      },
    })
    return response.status === 200
  } catch {
    return false
  }
}