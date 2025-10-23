import swaggerJsdoc from 'swagger-jsdoc';
import swaggerUi from 'swagger-ui-express';
import { Express } from 'express';

const options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'RSE Academy API',
      version: '1.0.0',
      description: 'Professional Learning Management System API',
      contact: {
        name: 'RSE Academy Support',
        email: 'support@rse-academy.com',
        url: 'https://rse-academy.com'
      },
      license: {
        name: 'MIT',
        url: 'https://opensource.org/licenses/MIT'
      }
    },
    servers: [
      {
        url: process.env.FRONTEND_URL || 'https://rse-academy.vercel.app',
        description: 'Development server'
      },
      {
        url: 'https://api.rse-academy.com',
        description: 'Production server'
      }
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT'
        },
        apiKey: {
          type: 'apiKey',
          in: 'header',
          name: 'X-API-Key'
        }
      },
      schemas: {
        User: {
          type: 'object',
          properties: {
            id: { type: 'string', example: 'user-123' },
            name: { type: 'string', example: 'Ahmed Mohamed' },
            email: { type: 'string', format: 'email', example: 'ahmed@example.com' },
            avatar: { type: 'string', format: 'uri', example: 'https://example.com/avatar.jpg' },
            role: { type: 'string', enum: ['ADMIN', 'TEACHER', 'STUDENT'], example: 'STUDENT' },
            isActive: { type: 'boolean', example: true },
            isEmailVerified: { type: 'boolean', example: true },
            balance: { type: 'number', format: 'float', example: 250.0 },
            createdAt: { type: 'string', format: 'date-time' },
            updatedAt: { type: 'string', format: 'date-time' }
          }
        },
        Course: {
          type: 'object',
          properties: {
            id: { type: 'string', example: 'course-123' },
            title: { type: 'string', example: 'Arabic Grammar Essentials' },
            description: { type: 'string', example: 'Comprehensive Arabic grammar course' },
            price: { type: 'number', format: 'float', example: 250.0 },
            difficulty: { type: 'string', enum: ['BEGINNER', 'INTERMEDIATE', 'ADVANCED'], example: 'BEGINNER' },
            language: { type: 'string', example: 'ar' },
            thumbnail: { type: 'string', format: 'uri' },
            duration: { type: 'integer', example: 120 },
            isPublished: { type: 'boolean', example: true },
            rating: { type: 'number', format: 'float', example: 4.5 },
            enrollmentCount: { type: 'integer', example: 150 },
            createdAt: { type: 'string', format: 'date-time' }
          }
        },
        Quiz: {
          type: 'object',
          properties: {
            id: { type: 'string', example: 'quiz-123' },
            title: { type: 'string', example: 'Arabic Grammar Quiz' },
            timeLimit: { type: 'integer', example: 30 },
            questions: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  id: { type: 'string' },
                  question: { type: 'string' },
                  options: { type: 'array', items: { type: 'string' } },
                  correctAnswer: { type: 'string' }
                }
              }
            }
          }
        },
        Transaction: {
          type: 'object',
          properties: {
            id: { type: 'string', example: 'txn-123' },
            userId: { type: 'string', example: 'user-123' },
            userName: { type: 'string', example: 'Ahmed Mohamed' },
            type: { type: 'string', enum: ['PURCHASE', 'REDEMPTION', 'COMMISSION', 'PAYOUT', 'ADJUSTMENT', 'PLATFORM_FEE'], example: 'PURCHASE' },
            amount: { type: 'number', format: 'float', example: 250.0 },
            description: { type: 'string', example: 'Course purchase' },
            createdAt: { type: 'string', format: 'date-time' }
          }
        },
        Error: {
          type: 'object',
          properties: {
            success: { type: 'boolean', example: false },
            message: { type: 'string', example: 'Error message' },
            code: { type: 'string', example: 'ERROR_CODE' },
            errors: {
              type: 'array',
              items: { type: 'string' }
            }
          }
        },
        Success: {
          type: 'object',
          properties: {
            success: { type: 'boolean', example: true },
            message: { type: 'string', example: 'Operation successful' },
            data: { type: 'object' }
          }
        }
      }
    },
    security: [
      {
        bearerAuth: []
      }
    ],
    tags: [
      {
        name: 'Authentication',
        description: 'User authentication and authorization'
      },
      {
        name: 'Users',
        description: 'User management operations'
      },
      {
        name: 'Courses',
        description: 'Course management and enrollment'
      },
      {
        name: 'Quizzes',
        description: 'Quiz system and attempts'
      },
      {
        name: 'Transactions',
        description: 'Financial transactions and payments'
      },
      {
        name: 'Chat',
        description: 'Real-time messaging system'
      },
      {
        name: 'Admin',
        description: 'Administrative operations'
      },
      {
        name: 'Upload',
        description: 'File upload operations'
      }
    ]
  },
  apis: ['./src/routes/*.ts'], // Path to the API files
};

const specs = swaggerJsdoc(options);

export const setupSwagger = (app: Express) => {
  // Swagger UI
  app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(specs, {
    explorer: true,
    customCss: '.swagger-ui .topbar { display: none }',
    customSiteTitle: 'RSE Academy API Documentation'
  }));

  // JSON endpoint
  app.get('/api-docs.json', (req, res) => {
    res.setHeader('Content-Type', 'application/json');
    res.send(specs);
  });
};

export default specs;