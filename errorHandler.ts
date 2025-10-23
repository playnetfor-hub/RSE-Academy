import { Request, Response, NextFunction } from 'express';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

interface ErrorResponse {
  success: false;
  message: string;
  code: string;
  timestamp: string;
  path: string;
  requestId?: string;
  details?: any;
}

export const errorHandler = (
  error: any,
  req: Request,
  res: Response,
  next: NextFunction
) => {
  const requestId = (req as any).requestId;
  const timestamp = new Date().toISOString();
  const path = req.originalUrl;

  // Enhanced logging
  console.error(`[${timestamp}] Error ${requestId ? `[${requestId}]` : ''} on ${req.method} ${path}:`, {
    message: error.message,
    stack: error.stack,
    code: error.code,
    name: error.name,
    userId: (req as any).user?.id,
    ip: req.ip,
    userAgent: req.get('User-Agent')
  });:', error);
  const createErrorResponse = (
    status: number,
    message: string,
    code: string,
    details?: any
  ): ErrorResponse => ({
    success: false,
    message,
    code,
    timestamp,
    path,
    requestId,
    ...(details && { details })
  });

  // Prisma errors
  if (error.code === 'P2002') {
    return res.status(400).json(createErrorResponse(
      400,
      'A record with this information already exists',
      'DUPLICATE_RECORD',
      { field: error.meta?.target }
    ));
  }

  if (error.code === 'P2025') {
    return res.status(404).json(createErrorResponse(
      404,
      'Record not found',
      'RECORD_NOT_FOUND'
    ));
  }

  if (error.code === 'P2003') {
    return res.status(400).json(createErrorResponse(
      400,
      'Foreign key constraint failed',
      'FOREIGN_KEY_CONSTRAINT'
    ));
  }

  if (error.code === 'P2014') {
    return res.status(400).json(createErrorResponse(
      400,
      'Invalid ID provided',
      'INVALID_ID'
    ));
  }ND'
    });
    // JWT errors
  if (error.name === 'JsonWebTokenError') {
    return res.status(401).json(createErrorResponse(
      401,
      'Invalid token',
      'INVALID_TOKEN'
    ));
  }

  if (error.name === 'TokenExpiredError') {
    return res.status(401).json(createErrorResponse(
      401,
      'Token expired',
      'TOKEN_EXPIRED'
    ));
  }

  // Validation errors
  if (error.name === 'ValidationError') {
    return res.status(400).json(createErrorResponse(
      400,
      error.message,
      'VALIDATION_ERROR',
      error.details
    ));
  }

  // Express validator errors
  if (error.array && typeof error.array === 'function') {
    const validationErrors = error.array();
    return res.status(400).json(createErrorResponse(
      400,
      'Validation failed',
      'VALIDATION_ERROR',
      { errors: validationErrors }
    ));
  }

  // Multer errors (file upload)
  if (error.code === 'LIMIT_FILE_SIZE') {
    return res.status(400).json(createErrorResponse(
      400,
      'File too large',
      'FILE_TOO_LARGE'
    ));
  }

  if (error.code === 'LIMIT_UNEXPECTED_FILE') {
    return res.status(400).json(createErrorResponse(
      400,
      'Unexpected file field',
      'UNEXPECTED_FILE'
    ));
  }

  // Cloudinary errors
  if (error.name === 'CloudinaryError') {
    return res.status(400).json(createErrorResponse(
      400,
      'File upload failed',
      'UPLOAD_ERROR',
      { cloudinaryError: error.message }
    ));
  }

  // Rate limiting errors
  if (error.status === 429) {
    return res.status(429).json(createErrorResponse(
      429,
      'Too many requests',
      'RATE_LIMIT_EXCEEDED'
    ));
  }

  // CORS errors
  if (error.message && error.message.includes('CORS')) {
    return res.status(403).json(createErrorResponse(
      403,
      'CORS policy violation',
      'CORS_ERROR'
    ));
  }

  // Database connection errors
  if (error.code === 'ECONNREFUSED' || error.code === 'ENOTFOUND') {
    return res.status(503).json(createErrorResponse(
      503,
      'Database connection failed',
      'DATABASE_CONNECTION_ERROR'
    ));
  }

  // Default error
  const status = error.status || error.statusCode || 500;
  const message = process.env.NODE_ENV === 'production' 
    ? (status === 500 ? 'Internal server error' : error.message)
    : error.message || 'Internal server error';

  res.status(status).json(createErrorResponse(
    status,
    message,
    'INTERNAL_ERROR',
    process.env.NODE_ENV !== 'production' ? { stack: error.stack } : undefined
  ));er error',
    code: 'INTERNAL_ERROR'
  });
};