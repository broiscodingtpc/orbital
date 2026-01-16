import { PinataService, PinataUploadResult } from './pinata'

export interface TokenMetadata {
  name: string
  symbol: string
  description: string
  image: string // Gateway URL for logo
  banner?: string // Gateway URL for banner
  external_url?: string
  attributes?: Array<{
    trait_type: string
    value: string | number
  }>
  properties?: {
    files?: Array<{
      uri: string
      type: string
      cdn?: string
    }>
    category?: string
    creators?: Array<{
      address: string
      share: number
    }>
  }
  links?: Array<{
    label: string
    url: string
  }>
}

export interface MetadataResult extends PinataUploadResult {
  metadataUri: string
}

export class MetadataService {
  constructor(private pinataService: PinataService) {}

  buildTokenMetadata({
    name,
    symbol,
    description,
    logoGatewayUrl,
    bannerGatewayUrl,
    links = [],
    attributes = [],
  }: {
    name: string
    symbol: string
    description: string
    logoGatewayUrl: string
    bannerGatewayUrl?: string
    links?: Array<{ label: string; url: string }>
    attributes?: Array<{ trait_type: string; value: string | number }>
  }): TokenMetadata {
    const metadata: TokenMetadata = {
      name,
      symbol,
      description,
      image: logoGatewayUrl,
      attributes: [
        {
          trait_type: 'Symbol',
          value: symbol,
        },
        {
          trait_type: 'Name',
          value: name,
        },
        ...attributes,
      ],
      properties: {
        category: 'image',
        files: [
          {
            uri: logoGatewayUrl,
            type: 'image/webp',
          },
        ],
      },
    }

    // Add banner if provided
    if (bannerGatewayUrl) {
      metadata.banner = bannerGatewayUrl
      metadata.properties!.files!.push({
        uri: bannerGatewayUrl,
        type: 'image/webp',
      })
    }

    // Add links if provided
    if (links.length > 0) {
      metadata.links = links
    }

    return metadata
  }

  async uploadMetadata(metadata: TokenMetadata): Promise<MetadataResult> {
    const result = await this.pinataService.uploadJson(metadata)

    return {
      ...result,
      metadataUri: this.pinataService.getIpfsUri(result.ipfsHash),
    }
  }

  async createAndUploadMetadata(params: {
    name: string
    symbol: string
    description: string
    logoGatewayUrl: string
    bannerGatewayUrl?: string
    links?: Array<{ label: string; url: string }>
    attributes?: Array<{ trait_type: string; value: string | number }>
  }): Promise<MetadataResult> {
    const metadata = this.buildTokenMetadata(params)
    return this.uploadMetadata(metadata)
  }
}

// Factory function
export const createMetadataService = (pinataService: PinataService): MetadataService => {
  return new MetadataService(pinataService)
}