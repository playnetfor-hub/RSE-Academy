# Environment Setup Guide

This guide explains how to configure the RSE Academy backend environment variables and credentials.

## Required Environment Variables

### Database Configuration
- **DATABASE_URL**: Your PostgreSQL or Supabase database connection string
  - Format: `postgresql://user:password@host:port/database`
  - Supabase format: `https://your-project.supabase.co`
  - Current: `https://wvopkxcbxzoutlhlctvp.supabase.co`

### Authentication
- **JWT_SECRET**: Secret key for JWT token signing (minimum 32 characters)
  - Current: `9e161e0c1cbd5fbd99f4fcaf385bb272058f9fe72835fa6936d7fcdb8cb7cde2`
- **JWT_EXPIRES_IN**: Token expiration time (default: `7d`)

### File Storage (Cloudinary)
- **CLOUDINARY_CLOUD_NAME**: Your Cloudinary cloud name
  - Current: `djxtfnmkl`
- **CLOUDINARY_API_KEY**: Your Cloudinary API key
  - Current: `569152561414327`
- **CLOUDINARY_API_SECRET**: Your Cloudinary API secret
  - Current: `EMXoIcZLbSzAiI54u4u9TcAQ6PE`

### Frontend Integration
- **FRONTEND_URL**: Your frontend application URL
  - Current: `https://rse-academy.vercel.app`
- **ALLOWED_ORIGINS**: Comma-separated list of allowed CORS origins
  - Current: `https://rse-academy.vercel.app,http://localhost:5173`

## Optional Environment Variables

### Server Configuration
- **NODE_ENV**: Environment mode (`development`, `production`, `test`)
- **PORT**: Server port (default: `5000`)
- **LOG_LEVEL**: Logging level (`error`, `warn`, `info`, `debug`)

### Rate Limiting
- **RATE_LIMIT_WINDOW_MS**: Rate limit window in milliseconds (default: `900000` = 15 minutes)
- **RATE_LIMIT_MAX_REQUESTS**: Maximum requests per window (default: `100`)

### Redis (Optional)
- **REDIS_HOST**: Redis server host (default: `localhost`)
- **REDIS_PORT**: Redis server port (default: `6379`)
- **REDIS_PASSWORD**: Redis password (if required)

### Email (Optional)
- **SMTP_HOST**: SMTP server host
- **SMTP_PORT**: SMTP server port
- **SMTP_USER**: SMTP username
- **SMTP_PASS**: SMTP password

## Environment Files

### Development
Copy `env.example` to `.env` and update with your development credentials:
```bash
cp env.example .env
```

### Production
Use `.env.production` for production deployment or set environment variables directly in your hosting platform.

### Docker
Environment variables are configured in `docker-compose.yml` for local Docker deployment.

## Security Best Practices

1. **Never commit `.env` files** to version control
2. **Use strong JWT secrets** (minimum 32 characters, random)
3. **Restrict CORS origins** to only your frontend domains
4. **Use HTTPS** in production for all URLs
5. **Rotate secrets regularly** in production
6. **Use environment-specific configurations**

## Validation

The application includes automatic environment validation that will:
- Check for required variables
- Validate format and length of sensitive values
- Provide warnings for potential security issues
- Fail startup if critical variables are missing

## Troubleshooting

### Common Issues

1. **Database Connection Failed**
   - Verify DATABASE_URL is correct
   - Check network connectivity
   - Ensure database server is running

2. **Cloudinary Upload Errors**
   - Verify all Cloudinary credentials are correct
   - Check API key permissions
   - Ensure cloud name matches your account

3. **CORS Errors**
   - Add your frontend URL to ALLOWED_ORIGINS
   - Ensure FRONTEND_URL is correctly set
   - Check for trailing slashes in URLs

4. **JWT Token Issues**
   - Verify JWT_SECRET is at least 32 characters
   - Check token expiration settings
   - Ensure consistent secret across deployments

### Health Check

Access `/health` endpoint to verify:
- Database connectivity
- Environment configuration
- Service status

Example response:
```json
{
  "status": "OK",
  "timestamp": "2024-01-01T00:00:00.000Z",
  "services": {
    "database": "OK",
    "cloudinary": "OK"
  },
  "configuration": {
    "nodeEnv": "production",
    "hasDatabase": true,
    "hasCloudinary": true,
    "frontendUrl": "https://rse-academy.vercel.app"
  }
}
```

## Deployment Platforms

### Vercel
Set environment variables in Vercel dashboard under Project Settings → Environment Variables.

### Heroku
Use `heroku config:set` command or dashboard to set variables.

### Docker
Update `docker-compose.yml` or use `.env` file with Docker Compose.

### Railway/Render
Set variables in platform dashboard or use environment files.

## Support

If you encounter issues with environment configuration:
1. Check the application logs for specific error messages
2. Verify all required variables are set
3. Use the `/health` endpoint to diagnose issues
4. Ensure all URLs use HTTPS in production