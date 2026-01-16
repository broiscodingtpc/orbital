import sharp from 'sharp'
import sanitize from 'sanitize-filename'

export interface ProcessedImage {
  buffer: Buffer
  filename: string
  contentType: string
  width: number
  height: number
}

export interface ImageProcessingOptions {
  maxWidth: number
  maxHeight: number
  quality?: number
  format?: 'jpeg' | 'png' | 'webp'
}

export class ImageProcessor {
  private static readonly ALLOWED_TYPES = [
    'image/jpeg',
    'image/jpg',
    'image/png',
    'image/webp'
  ]

  private static readonly MAX_FILE_SIZE = 10 * 1024 * 1024 // 10MB
  private static readonly LOGO_SIZE = { width: 512, height: 512 }
  private static readonly BANNER_SIZE = { width: 1600, height: 400 }

  static validateImage(buffer: Buffer, mimetype: string, originalName: string): void {
    // Check file type
    if (!this.ALLOWED_TYPES.includes(mimetype)) {
      throw new Error(`Invalid file type: ${mimetype}. Allowed: ${this.ALLOWED_TYPES.join(', ')}`)
    }

    // Check file size
    if (buffer.length > this.MAX_FILE_SIZE) {
      throw new Error(`File too large: ${buffer.length} bytes. Max: ${this.MAX_FILE_SIZE} bytes`)
    }

    // Basic image validation
    if (buffer.length < 100) {
      throw new Error('File too small to be a valid image')
    }
  }

  static async processLogo(buffer: Buffer, originalName: string): Promise<ProcessedImage> {
    const sanitizedName = this.sanitizeFilename(originalName)
    const filename = `logo_${Date.now()}_${sanitizedName}.webp`

    try {
      const processedBuffer = await sharp(buffer)
        .resize(this.LOGO_SIZE.width, this.LOGO_SIZE.height, {
          fit: 'cover',
          position: 'center',
        })
        .webp({ quality: 85 })
        .toBuffer()

      return {
        buffer: processedBuffer,
        filename,
        contentType: 'image/webp',
        width: this.LOGO_SIZE.width,
        height: this.LOGO_SIZE.height,
      }
    } catch (error: any) {
      throw new Error(`Failed to process logo: ${error.message}`)
    }
  }

  static async processBanner(buffer: Buffer, originalName: string): Promise<ProcessedImage> {
    const sanitizedName = this.sanitizeFilename(originalName)
    const filename = `banner_${Date.now()}_${sanitizedName}.webp`

    try {
      const processedBuffer = await sharp(buffer)
        .resize(this.BANNER_SIZE.width, this.BANNER_SIZE.height, {
          fit: 'cover',
          position: 'center',
        })
        .webp({ quality: 85 })
        .toBuffer()

      return {
        buffer: processedBuffer,
        filename,
        contentType: 'image/webp',
        width: this.BANNER_SIZE.width,
        height: this.BANNER_SIZE.height,
      }
    } catch (error: any) {
      throw new Error(`Failed to process banner: ${error.message}`)
    }
  }

  static sanitizeFilename(filename: string): string {
    // Remove path separators and sanitize
    const sanitized = sanitize(filename.replace(/[/\\]/g, '_'))

    // Ensure it has an extension
    if (!sanitized.includes('.')) {
      return sanitized
    }

    // Remove extension and return base name
    return sanitized.replace(/\.[^/.]+$/, '')
  }

  static async getImageInfo(buffer: Buffer): Promise<{ width: number; height: number; format: string }> {
    try {
      const metadata = await sharp(buffer).metadata()
      return {
        width: metadata.width || 0,
        height: metadata.height || 0,
        format: metadata.format || 'unknown',
      }
    } catch (error) {
      throw new Error('Invalid image file')
    }
  }
}