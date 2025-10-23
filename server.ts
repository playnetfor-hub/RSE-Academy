import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { createServer } from 'http';
import { Server } from 'socket.io';
import dotenv from 'dotenv';
import { PrismaClient } from '@prisma/client';
import compression from 'compression';
import { setupSwagger } from './config/swagger';

// Import routes
import authRoutes from './routes/auth';
import userRoutes from './routes/users';
import courseRoutes from './routes/courses';
import quizRoutes from './routes/quizzes';
import transactionRoutes from './routes/transactions';
import chatRoutes from './routes/chat';
import adminRoutes from './routes/admin';
import uploadRoutes from './routes/upload';

// Import middleware
import { errorHandler } from './middleware/errorHandler';
import { setupSocketHandlers } from './services/socketService';
import { requestLogger, errorLogger } from './services/loggerService';
import { securityHeaders, corsOptions, sanitizeInput, requestId, responseTime } from '// Load and validate environment variables
dotenv.config();
import { validateEnvironment, getEnvironmentInfo } from './envValidation';

// Validate environment before starting the server
const envConfig = validateEnvironment(); variables
dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// Initialize Prisma
export const prisma = new PrismaClient();

// Rate limiting
const limiter = rateLimit({
  windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS || '900000'), // 15 minutes
  max: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS || '100'), // limit each IP to 100 requests per windowMs
  message: 'Too many requests from this IP, please try again later.',
  standardHeaders: true,
  legacyHeaders: false,
});

// Middleware
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
      fontSrc: ["'self'", "https://fonts.gstatic.com"],
      imgSrc: ["'self'", "data:", "https:", "blob:"],
      scriptSrc: ["'self'"],
      connectSrc: ["'self'", "ws:", "wss:"],
      frameSrc: ["'none'"],
      objectSrc: ["'none'"],
      mediaSrc: ["'self'"],
      manifestSrc: ["'self'"],
      workerSrc: ["'self'", "blob:"],
      childSrc: ["'self'", "blob:"],
      formAction: ["'self'"],
      frameAncestors: ["'none'"],
      baseUri: ["'self'"],
      upgradeInsecureRequests: []
    }
  },
  crossOriginEmbedderPolicy: false,
  hsts: {
    maxAge: 31536000,
    includeSubDomains: true,
    preload: true
  }
}));

app.use(cors(corsOptions));
app.use(limiter);
app.use(compression());
app.use(requestId);
app.use(responseTime);
app.use(sanitizeInput);
app.use(requestLogger);
app.use(express.json({ limi// Health check endpoint
app.get('/health', async (req: express.Request, res: express.Response) => {
  try {
    // Check database connection
    let databaseStatus = 'OK';
    try {
      await prisma.$queryRaw`SELECT 1`;
    } catch (error) {
      databaseStatus = 'ERROR';
      console.error('Database health check failed:', error);
    }

    // Check Cloudinary configuration
    const cloudinaryStatus = (
      process.env.CLOUDINARY_CLOUD_NAME && 
      process.env.CLOUDINARY_API_KEY && 
      process.env.CLOUDINARY_API_SECRET
    ) ? 'OK' : 'NOT_CONFIGURED';

    const healthInfo = {
      status: databaseStatus === 'OK' ? 'OK' : 'DEGRADED',
      timestamp: new Date().toISOString(),
      environment: process.env.NODE_ENV,
      version: '1.0.0',
      uptime: process.uptime(),
      services: {
        database: databaseStatus,
        cloudinary: cloudinaryStatus,
        redis: 'OK' // Could add Redis health check if needed
      },
      configuration: getEnvironmentInfo()
    };

    const statusCode = healthInfo.status === 'OK' ? 200 : 503;
    res.status(statusCode).json(healthInfo);
  } catch (error) {
    console.error('Health check error:', error);
    res.status(503).json({
      status: 'ERROR',
      timestamp: new Date().toISOString(),
      error: 'Health check failed'
    });
  }
});ment: process.env.NODE_ENV,
    version: '1.0.0',
    uptime: process.uptime()
  });
});

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/courses', courseRoutes);
app.use('/api/quizzes', quizRoutes);
app.use('/api/transactions', transactionRoutes);
app.use('/api/chat', chatRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/upload', uploadRoutes);

// Setup Swagger documentation
setupSwagger(app);

// Error handling middleware
app.use(errorLogger);
app.use(errorHandler);

// 404 handler
app.use('*', (req: express.Request, res: express.Response) => {
  res.status(404).json({ 
    success: false, 
    message: 'Route not found',
    path: req.originalUrl
  });
});

// Graceful shutdown
process.on('SIGINT', async () => {
  console.log('Shutting down gracefully...');
  await prisma.$disconnect();
  process.exit(0);
});

process.on('SIGTERM', async () => {
  console.log('Shutting down gracefully...');
  await prisma.$disconnect();
  process.exit(0);
});

// For Vercel deployment, export the app
export default app;

// Only start server if not in Vercel environment
if (process.env.NODE_ENV !== 'production' || !process.env.VERCEL) {
  const server = createServer(app);
  
  // Setup Socket.IO only for non-Vercel environments
  const io = new Server(server, {
    cors: {
      origin: process.env.FRONTEND_URL || "https://rse-academy.vercel.app",
      methods: ["GET", "POST"]
    }
  });

  // Setup Socket.IO handlers
  setupSocketHandlers(io);

  server.listen(PORT, () => {
    console.log(`🚀 Server running on port ${PORT}`);
    console.log(`📊 Environment: ${process.env.NODE_ENV}`);
    console.log(`🌐 CORS enabled for: ${process.env.FRONTEND_URL || "https://rse-academy.vercel.app"}`);
    console.log(`📚 API Documentation: http://localhost:${PORT}/api-docs`);
  });
}