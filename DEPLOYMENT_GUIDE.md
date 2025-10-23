# RSE Academy Backend Deployment Guide

This comprehensive guide covers the deployment of the RSE Academy backend API to various platforms with the updated credentials and configuration.

## 🚀 Quick Start

The backend is now configured with production credentials:
- **Database**: Supabase PostgreSQL (`https://wvopkxcbxzoutlhlctvp.supabase.co`)
- **Frontend**: Vercel (`https://rse-academy.vercel.app`)
- **File Storage**: Cloudinary (`djxtfnmkl`)

## 📋 Prerequisites

- Node.js 18+ installed
- Access to the configured Supabase database
- Cloudinary account configured
- Frontend deployed at `https://rse-academy.vercel.app`

## ⚙️ Environment Configuration

### Production Environment Variables (Already Configured)

```env
# Application
NODE_ENV=production
PORT=5000

# Database (Supabase)
DATABASE_URL=https://wvopkxcbxzoutlhlctvp.supabase.co

# Authentication
JWT_SECRET=9e161e0c1cbd5fbd99f4fcaf385bb272058f9fe72835fa6936d7fcdb8cb7cde2
JWT_EXPIRES_IN=7d

# File Storage (Cloudinary)
CLOUDINARY_CLOUD_NAME=djxtfnmkl
CLOUDINARY_API_KEY=569152561414327
CLOUDINARY_API_SECRET=EMXoIcZLbSzAiI54u4u9TcAQ6PE

# Frontend Integration
FRONTEND_URL=https://rse-academy.vercel.app
ALLOWED_ORIGINS=https://rse-academy.vercel.app

# Security & Performance
LOG_LEVEL=info
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100
```

### Environment Validation

The backend now includes automatic environment validation:

```bash
# Validate environment configuration
npm run env:validate
```

## 🏠 Local Development

1. **Install dependencies:**
```bash
npm install
```

2. **Set up environment:**
```bash
cp .env.production .env
# Edit .env for local development if needed
```

3. **Initialize database:**
```bash
npm run db:generate
npm run db:migrate
npm run db:seed
```

4. **Start development server:**
```bash
npm run dev
```

5. **Verify health:**
```bash
npm run health:check
# Or visit: http://localhost:5000/health
```

## 🌐 Production Deployment

### 1. Vercel (Recommended for this setup)

Vercel is ideal for this configuration as it integrates seamlessly with the existing frontend.

#### Automatic Deployment:

1. **Connect Repository:**
   - Link your GitHub repository to Vercel
   - Vercel will auto-detect the Node.js project

2. **Environment Variables:**
   Set these in Vercel Dashboard → Project Settings → Environment Variables:
   ```
   NODE_ENV=production
   DATABASE_URL=https://wvopkxcbxzoutlhlctvp.supabase.co
   JWT_SECRET=9e161e0c1cbd5fbd99f4fcaf385bb272058f9fe72835fa6936d7fcdb8cb7cde2
   CLOUDINARY_CLOUD_NAME=djxtfnmkl
   CLOUDINARY_API_KEY=569152561414327
   CLOUDINARY_API_SECRET=EMXoIcZLbSzAiI54u4u9TcAQ6PE
   FRONTEND_URL=https://rse-academy.vercel.app
   ALLOWED_ORIGINS=https://rse-academy.vercel.app
   ```

3. **Deploy:**
   ```bash
   npm run vercel:deploy
   ```

#### Manual Deployment:

```bash
# Install Vercel CLI
npm i -g vercel

# Login and deploy
vercel login
vercel --prod
```

### 2. Railway

Perfect for the Supabase + Node.js stack:

1. **Connect Repository:**
   - Import project from GitHub
   - Railway auto-detects Node.js

2. **Environment Variables:**
   Add all production variables in Railway dashboard

3. **Custom Domain:**
   - Add your domain in Railway settings
   - Update `FRONTEND_URL` and `ALLOWED_ORIGINS` accordingly

### 3. Render

Great alternative with PostgreSQL support:

1. **Create Web Service:**
   - Connect GitHub repository
   - Build Command: `npm run build`
   - Start Command: `npm run start:prod`

2. **Environment Variables:**
   Set all production variables in Render dashboard

### 4. DigitalOcean App Platform

1. **Create App:**
   - Import from GitHub
   - Configure build settings

2. **Environment:**
   - Add all environment variables
   - Set health check to `/health`

### 5. Docker Deployment

#### Local Docker:
```bash
# Start all services
npm run docker:run

# View backend logs
npm run docker:logs

# Stop services
npm run docker:stop
```

#### Production Docker:
```bash
# Build production image
docker build -f Dockerfile.prod -t rse-academy-backend .

# Run with production environment
docker run -d \
  --name rse-academy-backend \
  -p 5000:5000 \
  --env-file .env.production \
  rse-academy-backend
```

## 🗄️ Database Management

### Supabase Configuration (Current Setup)

The database is already configured with Supabase. To manage:

1. **Access Supabase Dashboard:**
   - URL: `https://wvopkxcbxzoutlhlctvp.supabase.co`
   - Use your Supabase credentials

2. **Run Migrations:**
   ```bash
   npm run db:migrate:prod
   ```

3. **Generate Prisma Client:**
   ```bash
   npm run db:generate
   ```

### Database Maintenance

```bash
# Reset database (development only)
npm run db:reset

# Push schema changes
npm run db:push

# Open Prisma Studio
npm run db:studio
```

## 📁 File Storage (Cloudinary)

Cloudinary is configured with the provided credentials:

- **Cloud Name:** `djxtfnmkl`
- **Upload Folder:** `rse-academy`
- **Supported Formats:** Images, PDFs, Videos, Documents
- **Size Limit:** 50MB per file

### Cloudinary Dashboard Access:
- Login to Cloudinary with your account
- Verify the cloud name matches `djxtfnmkl`

## 🔒 Security Configuration

### CORS Setup
The backend is configured to allow requests from:
- `https://rse-academy.vercel.app` (production frontend)
- `http://localhost:5173` (development frontend)

### Rate Limiting
- **Window:** 15 minutes (900,000ms)
- **Max Requests:** 100 per IP per window

### Security Headers
- Helmet.js configured with CSP
- HSTS enabled
- XSS protection
- CORS properly configured

## 📊 Monitoring & Health Checks

### Health Check Endpoint

Access `/health` for comprehensive system status:

```bash
curl https://your-api-domain.com/health
```

**Response Example:**
```json
{
  "status": "OK",
  "timestamp": "2024-01-01T00:00:00.000Z",
  "services": {
    "database": "OK",
    "cloudinary": "OK",
    "redis": "OK"
  },
  "configuration": {
    "nodeEnv": "production",
    "hasDatabase": true,
    "hasCloudinary": true,
    "frontendUrl": "https://rse-academy.vercel.app"
  }
}
```

### Error Handling

Enhanced error handling includes:
- Structured error responses
- Request tracing with unique IDs
- Detailed logging (non-sensitive data only)
- Prisma error translation
- JWT error handling
- File upload error management

### Logging

Logs include:
- Request/response times
- Error details with stack traces (development)
- User actions (audit trail)
- Performance metrics
- Security events

## 🚀 Performance Optimization

### Database Optimization
- Connection pooling via Prisma
- Optimized queries with proper indexing
- Supabase handles scaling automatically

### Caching Strategy
- Redis integration ready (optional)
- Cloudinary CDN for files
- API response caching for expensive operations

### Security Best Practices
- Environment variable validation
- Secure JWT configuration
- Rate limiting per IP
- Input sanitization
- CORS restrictions

## 🔧 Troubleshooting

### Common Issues & Solutions

1. **Database Connection Failed**
   ```bash
   # Verify Supabase URL and credentials
   npm run env:validate
   
   # Check network connectivity
   curl -I https://wvopkxcbxzoutlhlctvp.supabase.co
   ```

2. **Cloudinary Upload Errors**
   ```bash
   # Verify credentials in dashboard
   # Check file size (max 50MB)
   # Ensure supported file format
   ```

3. **CORS Errors**
   ```bash
   # Verify ALLOWED_ORIGINS includes your frontend URL
   # Check for trailing slashes
   # Ensure HTTPS in production
   ```

4. **JWT Token Issues**
   ```bash
   # Verify JWT_SECRET length (minimum 32 chars)
   # Check token expiration settings
   # Ensure consistent secret across deployments
   ```

### Debug Commands

```bash
# Validate environment
npm run env:validate

# Check health status
npm run health:check

# View detailed logs
npm run docker:logs

# Test database connection
npm run db:studio
```

## 📈 Scaling Considerations

### Horizontal Scaling
- Multiple backend instances behind load balancer
- Shared Redis for session storage
- Database read replicas (Supabase Pro)

### Vertical Scaling
- Increase server resources
- Optimize database queries
- Implement advanced caching

### Monitoring Integration

Recommended monitoring services:
- **Sentry** for error tracking
- **LogRocket** for session replay
- **Uptime Robot** for availability monitoring
- **Vercel Analytics** for performance insights

## 🔄 CI/CD Pipeline

### GitHub Actions (Recommended)

```yaml
name: Deploy to Production
on:
  push:
    branches: [main]
jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
      - run: npm ci
      - run: npm run build
      - run: npm run test
      - uses: amondnet/vercel-action@v20
        with:
          vercel-token: ${{ secrets.VERCEL_TOKEN }}
          vercel-org-id: ${{ secrets.ORG_ID }}
          vercel-project-id: ${{ secrets.PROJECT_ID }}
          vercel-args: '--prod'
```

## 📞 Support & Maintenance

### Regular Maintenance Tasks

1. **Weekly:**
   - Check error logs
   - Monitor performance metrics
   - Verify backup integrity

2. **Monthly:**
   - Update dependencies
   - Review security logs
   - Optimize database performance

3. **Quarterly:**
   - Security audit
   - Performance review
   - Capacity planning

### Emergency Procedures

1. **Service Down:**
   - Check health endpoint
   - Verify environment variables
   - Check database connectivity
   - Review recent deployments

2. **High Error Rate:**
   - Check application logs
   - Verify external service status
   - Monitor resource usage

### Contact & Resources

- **Health Check:** `https://your-api-domain.com/health`
- **API Documentation:** `https://your-api-domain.com/api-docs`
- **Environment Guide:** `./ENVIRONMENT_SETUP.md`
- **Frontend Integration:** `./FRONTEND_INTEGRATION_GUIDE.md`

---

## ✅ Deployment Checklist

- [ ] Environment variables configured
- [ ] Database migrations applied
- [ ] Cloudinary credentials verified
- [ ] CORS origins updated
- [ ] Health check passing
- [ ] SSL/HTTPS enabled
- [ ] Monitoring configured
- [ ] Backup strategy implemented
- [ ] Error tracking setup
- [ ] Performance monitoring active