import axios, { AxiosInstance } from 'axios'
import FormData from 'form-data'

export interface PinataUploadResult {
  ipfsHash: string
  gatewayUrl: string
}

export class PinataService {
  private client: AxiosInstance
  private gatewayBase: string

  constructor(jwt: string, gatewayBase?: string) {
    this.client = axios.create({
      baseURL: 'https://api.pinata.cloud',
      headers: {
        Authorization: `Bearer ${jwt}`,
      },
    })

    this.gatewayBase = gatewayBase || 'https://gateway.pinata.cloud/ipfs'
  }

  async uploadFile(
    buffer: Buffer,
    filename: string,
    contentType: string
  ): Promise<PinataUploadResult> {
    const formData = new FormData()
    formData.append('file', buffer, {
      filename,
      contentType,
    })

    // Optional: Add metadata
    formData.append('pinataMetadata', JSON.stringify({
      name: filename,
    }))

    // Optional: Add options
    formData.append('pinataOptions', JSON.stringify({
      cidVersion: 1,
    }))

    try {
      const response = await this.client.post('/pinning/pinFileToIPFS', formData, {
        headers: {
          ...formData.getHeaders(),
        },
        maxBodyLength: Infinity,
        maxContentLength: Infinity,
      })

      const { IpfsHash } = response.data

      return {
        ipfsHash: IpfsHash,
        gatewayUrl: `${this.gatewayBase}/${IpfsHash}`,
      }
    } catch (error: any) {
      throw new Error(`Failed to upload file to Pinata: ${error.message}`)
    }
  }

  async uploadJson(obj: Record<string, any>): Promise<PinataUploadResult> {
    try {
      const response = await this.client.post('/pinning/pinJSONToIPFS', {
        pinataContent: obj,
        pinataMetadata: {
          name: 'token-metadata.json',
        },
      })

      const { IpfsHash } = response.data

      return {
        ipfsHash: IpfsHash,
        gatewayUrl: `${this.gatewayBase}/${IpfsHash}`,
      }
    } catch (error: any) {
      throw new Error(`Failed to upload JSON to Pinata: ${error.message}`)
    }
  }

  getIpfsUri(ipfsHash: string): string {
    return `ipfs://${ipfsHash}`
  }

  getGatewayUrl(ipfsHash: string): string {
    return `${this.gatewayBase}/${ipfsHash}`
  }
}

// Factory function
export const createPinataService = (jwt: string, gatewayBase?: string): PinataService => {
  return new PinataService(jwt, gatewayBase)
}