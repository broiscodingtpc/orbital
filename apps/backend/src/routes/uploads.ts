/**
 * Upload Routes for Token Asset Management
 *
 * Endpoints:
 * - POST /api/uploads/token-assets
 *   Upload and process token logo (required) and banner (optional) images
 *   - Multipart form data with 'logo' and optional 'banner' files
 *   - Validates file types (png/jpg/webp) and sizes (max 10MB each)
 *   - Resizes logo to 512x512px, banner to 1600x400px
 *   - Uploads optimized images to Pinata IPFS
 *   - Returns IPFS hashes and gateway URLs
 *
 * - POST /api/uploads/token-metadata
 *   Generate and upload token metadata JSON to IPFS
 *   - Requires logoGatewayUrl (from previous upload)
 *   - Optional bannerGatewayUrl, links array, attributes array
 *   - Creates standardized Solana token metadata
 *   - Returns metadata URI (ipfs://hash) and gateway URL
 */

import { FastifyPluginAsync } from 'fastify'
import { z } from 'zod'
import { ImageProcessor, ProcessedImage } from '../services/image-processor'
import { PinataService, createPinataService } from '../services/pinata'
import { MetadataService, createMetadataService } from '../services/metadata'
import { handleError, createValidationError } from '../utils/errors'

// Validation schemas
const TokenAssetsUploadSchema = z.object({
  logo: z.any(), // Multipart file
  banner: z.any().optional(), // Multipart file (optional)
})

const TokenMetadataSchema = z.object({
  name: z.string().min(1).max(32),
  symbol: z.string().min(1).max(10),
  description: z.string().min(1).max(1000),
  links: z.string().optional(), // JSON string of links array
  attributes: z.string().optional(), // JSON string of attributes array
})

export const uploadRoutes: FastifyPluginAsync = async (fastify) => {
  // Validate required environment variables
  const pinataJwt = process.env.PINATA_JWT
  if (!pinataJwt) {
    throw new Error('PINATA_JWT environment variable is required')
  }

  // Initialize services
  const pinataService = createPinataService(
    pinataJwt,
    process.env.PINATA_GATEWAY_BASE
  )
  const metadataService = createMetadataService(pinataService)

  // POST /uploads/token-assets
  fastify.post('/token-assets', {
    preHandler: fastify.auth([async (request) => {
      try {
        await request.jwtVerify()
      } catch (err) {
        throw new Error('Unauthorized')
      }
    }]),
  }, async (request, reply) => {
    try {
      const parts = request.parts()

      let logoFile: any = null
      let bannerFile: any = null

      for await (const part of parts) {
        if (part.type === 'file') {
          if (part.fieldname === 'logo') {
            logoFile = part
          } else if (part.fieldname === 'banner') {
            bannerFile = part
          }
        }
      }

      // Validate logo is present
      if (!logoFile) {
        throw createValidationError('Logo file is required')
      }

      // Process logo
      const logoBuffer = await logoFile.toBuffer()
      ImageProcessor.validateImage(logoBuffer, logoFile.mimetype, logoFile.filename)
      const processedLogo = await ImageProcessor.processLogo(logoBuffer, logoFile.filename)

      // Upload logo to IPFS
      const logoUpload = await pinataService.uploadFile(
        processedLogo.buffer,
        processedLogo.filename,
        processedLogo.contentType
      )

      let bannerUpload = null
      if (bannerFile) {
        // Process banner
        const bannerBuffer = await bannerFile.toBuffer()
        ImageProcessor.validateImage(bannerBuffer, bannerFile.mimetype, bannerFile.filename)
        const processedBanner = await ImageProcessor.processBanner(bannerBuffer, bannerFile.filename)

        // Upload banner to IPFS
        bannerUpload = await pinataService.uploadFile(
          processedBanner.buffer,
          processedBanner.filename,
          processedBanner.contentType
        )
      }

      return {
        logoIpfs: logoUpload.ipfsHash,
        logoGatewayUrl: logoUpload.gatewayUrl,
        ...(bannerUpload && {
          bannerIpfs: bannerUpload.ipfsHash,
          bannerGatewayUrl: bannerUpload.gatewayUrl,
        }),
      }
    } catch (error: any) {
      return handleError(error, reply)
    }
  })

  // POST /uploads/token-metadata
  fastify.post('/token-metadata', {
    schema: {
      body: TokenMetadataSchema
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
      const { name, symbol, description, links, attributes } = request.body as any

      // Parse optional JSON fields
      let parsedLinks: Array<{ label: string; url: string }> = []
      let parsedAttributes: Array<{ trait_type: string; value: string | number }> = []

      if (links) {
        try {
          parsedLinks = JSON.parse(links)
          if (!Array.isArray(parsedLinks)) {
            throw createValidationError('Links must be an array')
          }
        } catch (error) {
          throw createValidationError('Invalid links JSON format')
        }
      }

      if (attributes) {
        try {
          parsedAttributes = JSON.parse(attributes)
          if (!Array.isArray(parsedAttributes)) {
            throw createValidationError('Attributes must be an array')
          }
        } catch (error) {
          throw createValidationError('Invalid attributes JSON format')
        }
      }

      // Get logo and banner URLs from query params or request body
      const logoGatewayUrl = (request.body as any).logoGatewayUrl || (request.query as any).logoGatewayUrl
      const bannerGatewayUrl = (request.body as any).bannerGatewayUrl || (request.query as any).bannerGatewayUrl

      if (!logoGatewayUrl) {
        throw createValidationError('logoGatewayUrl is required')
      }

      // Create and upload metadata
      const result = await metadataService.createAndUploadMetadata({
        name,
        symbol,
        description,
        logoGatewayUrl,
        bannerGatewayUrl,
        links: parsedLinks,
        attributes: parsedAttributes,
      })

      return {
        metadataUri: result.metadataUri,
        metadataGatewayUrl: result.gatewayUrl,
        ipfsHash: result.ipfsHash,
      }
    } catch (error: any) {
      return handleError(error, reply)
    }
  })
}