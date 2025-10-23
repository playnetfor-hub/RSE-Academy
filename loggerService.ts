import winston from 'winston';
import { Request, Response, NextFunction } from 'express';

// Create logger instance
export const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.errors({ stack: true }),
    winston.format.json()
  ),
  defaultMeta: { service: 'rse-academy-api' },
  transports: [
    new winston.transports.File({ filename: 'logs/error.log', level: 'error' }),
    new winston.transports.File({ filename: 'logs/combined.log' }),
  ],
});

// If we're not in production, log to the console as well
if (process.env.NODE_ENV !== 'production') {
  logger.add(new winston.transports.Console({
    format: winston.format.combine(
      winston.format.colorize(),
      winston.format.simple()
    )
  }));
}

// Request logging middleware
export const requestLogger = (req: Request, res: Response, next: NextFunction) => {
  const start = Date.now();
  
  res.on('finish', () => {
    const duration = Date.now() - start;
    const logData = {
      method: req.method,
      url: req.url,
      status: res.statusCode,
      duration: `${duration}ms`,
      ip: req.ip,
      userAgent: req.get('User-Agent'),
      requestId: (req as any).requestId,
      userId: (req as any).user?.id || 'anonymous'
    };

    if (res.statusCode >= 400) {
      logger.warn('HTTP Request', logData);
    } else {
      logger.info('HTTP Request', logData);
    }
  });

  next();
};

// Error logging middleware
export const errorLogger = (error: any, req: Request, res: Response, next: NextFunction) => {
  logger.error('Unhandled Error', {
    error: error.message,
    stack: error.stack,
    url: req.url,
    method: req.method,
    ip: req.ip,
    userAgent: req.get('User-Agent'),
    requestId: (req as any).requestId,
    userId: (req as any).user?.id || 'anonymous'
  });

  next(error);
};

// Log cleanup function (run periodically)
export const cleanupLogs = () => {
  const fs = require('fs');
  const path = require('path');
  
  const logDir = 'logs';
  const maxAge = 30 * 24 * 60 * 60 * 1000; // 30 days in milliseconds
  
  if (!fs.existsSync(logDir)) {
    return;
  }

  fs.readdir(logDir, (err: any, files: string[]) => {
    if (err) {
      logger.error('Error reading log directory', { error: err.message });
      return;
    }

    files.forEach((file: string) => {
      const filePath = path.join(logDir, file);
      fs.stat(filePath, (err: any, stats: any) => {
        if (err) {
          logger.error('Error reading log file stats', { error: err.message, file });
          return;
        }

        if (Date.now() - stats.mtime.getTime() > maxAge) {
          fs.unlink(filePath, (err: any) => {
            if (err) {
              logger.error('Error deleting old log file', { error: err.message, file });
            } else {
              logger.info('Deleted old log file', { file });
            }
          });
        }
      });
    });
  });
};

// Cache statistics logging
export const logCacheStats = (stats: any) => {
  logger.info('Cache Statistics', {
    hits: stats.hits,
    misses: stats.misses,
    hitRate: stats.hitRate,
    memoryUsage: stats.memoryUsage,
    timestamp: new Date().toISOString()
  });
};