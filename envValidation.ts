import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

interface EnvironmentConfig {
  NODE_ENV: string;
  PORT: string;
  DATABASE_URL: string;
  JWT_SECRET: string;
  JWT_EXPIRES_IN: string;
  CLOUDINARY_CLOUD_NAME: string;
  CLOUDINARY_API_KEY: string;
  CLOUDINARY_API_SECRET: string;
  FRONTEND_URL: string;
  ALLOWED_ORIGINS: string;
  RATE_LIMIT_WINDOW_MS: string;
  RATE_LIMIT_MAX_REQUESTS: string;
  LOG_LEVEL: string;
}

const requiredEnvVars: (keyof EnvironmentConfig)[] = [
  'DATABASE_URL',
  'JWT_SECRET',
  'CLOUDINARY_CLOUD_NAME',
  'CLOUDINARY_API_KEY',
  'CLOUDINARY_API_SECRET',
  'FRONTEND_URL'
];

const defaultValues: Partial<EnvironmentConfig> = {
  NODE_ENV: 'development',
  PORT: '5000',
  JWT_EXPIRES_IN: '7d',
  ALLOWED_ORIGINS: 'https://rse-academy.vercel.app,http://localhost:5173',
  RATE_LIMIT_WINDOW_MS: '900000',
  RATE_LIMIT_MAX_REQUESTS: '100',
  LOG_LEVEL: 'info'
};

export function validateEnvironment(): EnvironmentConfig {
  const errors: string[] = [];
  const warnings: string[] = [];

  // Check for required environment variables
  for (const envVar of requiredEnvVars) {
    if (!process.env[envVar]) {
      errors.push(`Missing required environment variable: ${envVar}`);
    }
  }

  // Validate specific environment variables
  if (process.env.JWT_SECRET && process.env.JWT_SECRET.length < 32) {
    warnings.push('JWT_SECRET should be at least 32 characters long for security');
  }

  if (process.env.DATABASE_URL && !process.env.DATABASE_URL.startsWith('postgresql://') && !process.env.DATABASE_URL.startsWith('postgres://') && !process.env.DATABASE_URL.startsWith('https://')) {
    warnings.push('DATABASE_URL should be a valid PostgreSQL connection string or Supabase URL');
  }

  if (process.env.PORT && isNaN(Number(process.env.PORT))) {
    errors.push('PORT must be a valid number');
  }

  if (process.env.RATE_LIMIT_WINDOW_MS && isNaN(Number(process.env.RATE_LIMIT_WINDOW_MS))) {
    errors.push('RATE_LIMIT_WINDOW_MS must be a valid number');
  }

  if (process.env.RATE_LIMIT_MAX_REQUESTS && isNaN(Number(process.env.RATE_LIMIT_MAX_REQUESTS))) {
    errors.push('RATE_LIMIT_MAX_REQUESTS must be a valid number');
  }

  // Validate Cloudinary configuration
  if (process.env.CLOUDINARY_CLOUD_NAME && process.env.CLOUDINARY_CLOUD_NAME.length < 3) {
    warnings.push('CLOUDINARY_CLOUD_NAME seems too short');
  }

  if (process.env.CLOUDINARY_API_KEY && process.env.CLOUDINARY_API_KEY.length < 10) {
    warnings.push('CLOUDINARY_API_KEY seems too short');
  }

  if (process.env.CLOUDINARY_API_SECRET && process.env.CLOUDINARY_API_SECRET.length < 20) {
    warnings.push('CLOUDINARY_API_SECRET seems too short');
  }

  // Validate URLs
  if (process.env.FRONTEND_URL) {
    try {
      new URL(process.env.FRONTEND_URL);
    } catch {
      errors.push('FRONTEND_URL must be a valid URL');
    }
  }

  // Print warnings
  if (warnings.length > 0) {
    console.warn('⚠️  Environment Configuration Warnings:');
    warnings.forEach(warning => console.warn(`   - ${warning}`));
  }

  // Throw errors if any
  if (errors.length > 0) {
    console.error('❌ Environment Configuration Errors:');
    errors.forEach(error => console.error(`   - ${error}`));
    throw new Error(`Environment validation failed with ${errors.length} error(s)`);
  }

  // Build configuration object with defaults
  const config: EnvironmentConfig = {
    NODE_ENV: process.env.NODE_ENV || defaultValues.NODE_ENV!,
    PORT: process.env.PORT || defaultValues.PORT!,
    DATABASE_URL: process.env.DATABASE_URL!,
    JWT_SECRET: process.env.JWT_SECRET!,
    JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || defaultValues.JWT_EXPIRES_IN!,
    CLOUDINARY_CLOUD_NAME: process.env.CLOUDINARY_CLOUD_NAME!,
    CLOUDINARY_API_KEY: process.env.CLOUDINARY_API_KEY!,
    CLOUDINARY_API_SECRET: process.env.CLOUDINARY_API_SECRET!,
    FRONTEND_URL: process.env.FRONTEND_URL!,
    ALLOWED_ORIGINS: process.env.ALLOWED_ORIGINS || defaultValues.ALLOWED_ORIGINS!,
    RATE_LIMIT_WINDOW_MS: process.env.RATE_LIMIT_WINDOW_MS || defaultValues.RATE_LIMIT_WINDOW_MS!,
    RATE_LIMIT_MAX_REQUESTS: process.env.RATE_LIMIT_MAX_REQUESTS || defaultValues.RATE_LIMIT_MAX_REQUESTS!,
    LOG_LEVEL: process.env.LOG_LEVEL || defaultValues.LOG_LEVEL!
  };

  console.log('✅ Environment validation passed');
  return config;
}

export function getEnvironmentInfo() {
  return {
    nodeEnv: process.env.NODE_ENV || 'development',
    port: process.env.PORT || '5000',
    hasDatabase: !!process.env.DATABASE_URL,
    hasCloudinary: !!(process.env.CLOUDINARY_CLOUD_NAME && process.env.CLOUDINARY_API_KEY && process.env.CLOUDINARY_API_SECRET),
    hasJwtSecret: !!process.env.JWT_SECRET,
    frontendUrl: process.env.FRONTEND_URL || 'not set',
    logLevel: process.env.LOG_LEVEL || 'info'
  };
}