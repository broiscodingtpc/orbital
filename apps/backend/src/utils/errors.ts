import { FastifyReply } from 'fastify'

export class AppError extends Error {
  constructor(
    public statusCode: number,
    message: string,
    public isOperational = true
  ) {
    super(message)
    this.name = this.constructor.name
    Error.captureStackTrace(this, this.constructor)
  }
}

export const handleError = (error: any, reply: FastifyReply) => {
  if (error instanceof AppError) {
    return reply.code(error.statusCode).send({
      error: error.message,
      statusCode: error.statusCode
    })
  }

  // Log unexpected errors
  console.error('Unexpected error:', error)

  // Don't leak error details in production
  const isDevelopment = process.env.NODE_ENV === 'development'

  return reply.code(500).send({
    error: isDevelopment ? error.message : 'Internal server error',
    statusCode: 500
  })
}

export const createValidationError = (message: string) => {
  return new AppError(400, message)
}

export const createUnauthorizedError = (message = 'Unauthorized') => {
  return new AppError(401, message)
}

export const createForbiddenError = (message = 'Forbidden') => {
  return new AppError(403, message)
}

export const createNotFoundError = (message = 'Not found') => {
  return new AppError(404, message)
}