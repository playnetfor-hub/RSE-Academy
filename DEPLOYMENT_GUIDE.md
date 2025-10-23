# 🚀 RSE Academy - Professional Deployment Guide

## 📋 Table of Contents
1. [Prerequisites](#prerequisites)
2. [Environment Setup](#environment-setup)
3. [Database Configuration](#database-configuration)
4. [Production Deployment](#production-deployment)
5. [SSL Certificate Setup](#ssl-certificate-setup)
6. [Monitoring & Logging](#monitoring--logging)
7. [Backup & Recovery](#backup--recovery)
8. [Scaling & Performance](#scaling--performance)
9. [Security Hardening](#security-hardening)
10. [Maintenance & Updates](#maintenance--updates)

## Prerequisites

### System Requirements
- **OS**: Ubuntu 20.04+ / CentOS 8+ / Debian 11+
- **RAM**: Minimum 4GB, Recommended 8GB+
- **CPU**: Minimum 2 cores, Recommended 4+ cores
- **Storage**: Minimum 50GB SSD
- **Network**: Stable internet connection

### Software Requirements
- Docker 20.10+
- Docker Compose 2.0+
- Git
- SSL Certificate (Let's Encrypt recommended)

## Environment Setup

### 1. Server Preparation

```bash
# Update system
sudo apt update && sudo apt upgrade -y

# Install Docker
curl -fsSL https://get.docker.com -o get-docker.sh
sudo sh get-docker.sh
sudo usermod -aG docker $USER

# Install Docker Compose
sudo curl -L "https://github.com/docker/compose/releases/latest/download/docker-compose-$(uname -s)-$(uname -m)" -o /usr/local/bin/docker-compose
sudo chmod +x /usr/local/bin/docker-compose

# Install Git
sudo apt install git -y

# Create application directory
sudo mkdir -p /opt/rse-academy
sudo chown $USER:$USER /opt/rse-academy
cd /opt/rse-academy
```

### 2. Clone Repository

```bash
git clone <your-repository-url> .
cd backend
```

### 3. Environment Configuration

Create production environment file:

```bash
cp env.example .env.production
```

Edit `.env.production` with your production values:

```env
# Application
NODE_ENV=production
PORT=5000

# Database
POSTGRES_DB=rse_academy_prod
POSTGRES_USER=rse_admin
POSTGRES_PASSWORD=your_secure_password_here
POSTGRES_PORT=5432

# Redis
REDIS_PASSWORD=your_redis_password_here
REDIS_PORT=6379

# JWT
JWT_SEC# Cloudinary
CLOUDINARY_CLOUD_NAME=djxtfnmkl
CLOUDINARY_API_KEY=569152561414327
CLOUDINARY_API_SECRET=EMXoIcZLbSzAiI54u4u9TcAQ6PED_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret

# Email
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your_email@gmail.com
SMTP_PASS=your_app_password

# Frontend
FRONTEND_URL=https://rse-academy.vercel.app
ALLOWED_ORIGINS=https://yourdomain.com,https://www.yourdomain.com

# Security
REQUIRE_EMAIL_VERIFICATION=true
LOG_LEVEL=info

# Monitoring
GRAFANA_PASSWORD=your_grafana_password
```

## Database Configuration

### 1. PostgreSQL Optimization

Create `postgresql.conf`:

```conf
# Memory settings
shared_buffers = 256MB
effective_cache_size = 1GB
work_mem = 4MB
maintenance_work_mem = 64MB

# Checkpoint settings
checkpoint_completion_target = 0.9
wal_buffers = 16MB
default_statistics_target = 100

# Query optimization
random_page_cost = 1.1
effective_io_concurrency = 200

# Logging
log_destination = 'stderr'
logging_collector = on
log_directory = 'pg_log'
log_filename = 'postgresql-%Y-%m-%d_%H%M%S.log'
log_rotation_age = 1d
log_rotation_size = 100MB
log_min_duration_statement = 1000
log_line_prefix = '%t [%p]: [%l-1] user=%u,db=%d,app=%a,client=%h '

# Security
ssl = on
ssl_cert_file = 'server.crt'
ssl_key_file = 'server.key'
```

### 2. Redis Configuration

Create `redis.conf`:

```conf
# Basic settings
bind 0.0.0.0
port 6379
timeout 300
tcp-keepalive 60

# Memory management
maxmemory 512mb
maxmemory-policy allkeys-lru

# Persistence
save 900 1
save 300 10
save 60 10000

# Security
requirepass your_redis_password_here

# Logging
loglevel notice
logfile /var/log/redis/redis-server.log

# Performance
tcp-backlog 511
databases 16
```

## Production Deployment

### 1. SSL Certificate Setup

```bash
# Install Certbot
sudo apt install certbot -y

# Generate SSL certificate
sudo certbot certonly --standalone -d yourdomain.com -d www.yourdomain.com

# Copy certificates to nginx directory
sudo mkdir -p ssl
sudo cp /etc/letsencrypt/live/yourdomain.com/fullchain.pem ssl/cert.pem
sudo cp /etc/letsencrypt/live/yourdomain.com/privkey.pem ssl/key.pem
sudo chown $USER:$USER ssl/*
```

### 2. Deploy Application

```bash
# Build and start services
docker-compose -f docker-compose.prod.yml --env-file .env.production up -d

# Run database migrations
docker-compose -f docker-compose.prod.yml exec backend npx prisma migrate deploy

# Seed initial data
docker-compose -f docker-compose.prod.yml exec backend npm run db:seed

# Verify deployment
docker-compose -f docker-compose.prod.yml ps
```

### 3. Verify Deployment

```bash
# Check application health
curl -f https://yourdomain.com/health

# Check logs
docker-compose -f docker-compose.prod.yml logs backend

# Check database connection
docker-compose -f docker-compose.prod.yml exec backend npx prisma db pull
```

## Monitoring & Logging

### 1. Access Monitoring Dashboards

- **Grafana**: https://yourdomain.com:3000 (admin/your_grafana_password)
- **Prometheus**: https://yourdomain.com:9090

### 2. Log Management

```bash
# View application logs
docker-compose -f docker-compose.prod.yml logs -f backend

# View nginx logs
docker-compose -f docker-compose.prod.yml logs -f nginx

# View database logs
docker-compose -f docker-compose.prod.yml logs -f postgres
```

### 3. Performance Monitoring

```bash
# Check system resources
docker stats

# Check database performance
docker-compose -f docker-compose.prod.yml exec backend npm run db:analyze

# Check cache performance
docker-compose -f docker-compose.prod.yml exec backend npm run cache:stats
```

## Backup & Recovery

### 1. Database Backup

```bash
#!/bin/bash
# backup-db.sh

DATE=$(date +%Y%m%d_%H%M%S)
BACKUP_DIR="/opt/rse-academy/backups"
mkdir -p $BACKUP_DIR

# Create database backup
docker-compose -f docker-compose.prod.yml exec -T postgres pg_dump -U rse_admin rse_academy_prod > $BACKUP_DIR/db_backup_$DATE.sql

# Compress backup
gzip $BACKUP_DIR/db_backup_$DATE.sql

# Keep only last 7 days of backups
find $BACKUP_DIR -name "db_backup_*.sql.gz" -mtime +7 -delete

echo "Database backup completed: db_backup_$DATE.sql.gz"
```

### 2. File Backup

```bash
#!/bin/bash
# backup-files.sh

DATE=$(date +%Y%m%d_%H%M%S)
BACKUP_DIR="/opt/rse-academy/backups"
mkdir -p $BACKUP_DIR

# Backup uploads
tar -czf $BACKUP_DIR/uploads_backup_$DATE.tar.gz uploads/

# Backup logs
tar -czf $BACKUP_DIR/logs_backup_$DATE.tar.gz logs/

# Keep only last 30 days of file backups
find $BACKUP_DIR -name "*_backup_*.tar.gz" -mtime +30 -delete

echo "File backup completed"
```

### 3. Automated Backups

```bash
# Add to crontab
crontab -e

# Add these lines:
0 2 * * * /opt/rse-academy/backend/backup-db.sh
0 3 * * * /opt/rse-academy/backend/backup-files.sh
```

### 4. Recovery Procedures

```bash
# Restore database
gunzip -c backups/db_backup_YYYYMMDD_HHMMSS.sql.gz | docker-compose -f docker-compose.prod.yml exec -T postgres psql -U rse_admin -d rse_academy_prod

# Restore files
tar -xzf backups/uploads_backup_YYYYMMDD_HHMMSS.tar.gz
tar -xzf backups/logs_backup_YYYYMMDD_HHMMSS.tar.gz
```

## Scaling & Performance

### 1. Horizontal Scaling

```yaml
# docker-compose.scale.yml
version: '3.8'
services:
  backend:
    deploy:
      replicas: 3
      resources:
        limits:
          memory: 1G
          cpus: '0.5'
        reservations:
          memory: 512M
          cpus: '0.25'
      restart_policy:
        condition: on-failure
        delay: 5s
        max_attempts: 3
```

### 2. Load Balancing

```bash
# Scale backend services
docker-compose -f docker-compose.prod.yml up -d --scale backend=3
```

### 3. Database Optimization

```bash
# Run database optimization
docker-compose -f docker-compose.prod.yml exec backend npm run db:optimize

# Analyze query performance
docker-compose -f docker-compose.prod.yml exec backend npm run db:analyze
```

## Security Hardening

### 1. Firewall Configuration

```bash
# Install UFW
sudo apt install ufw -y

# Configure firewall
sudo ufw default deny incoming
sudo ufw default allow outgoing
sudo ufw allow ssh
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp
sudo ufw enable
```

### 2. SSL Certificate Auto-Renewal

```bash
# Add to crontab
crontab -e

# Add this line:
0 12 * * * /usr/bin/certbot renew --quiet && docker-compose -f /opt/rse-academy/backend/docker-compose.prod.yml restart nginx
```

### 3. Security Updates

```bash
# Create update script
cat > update-system.sh << 'EOF'
#!/bin/bash
sudo apt update && sudo apt upgrade -y
docker-compose -f docker-compose.prod.yml pull
docker-compose -f docker-compose.prod.yml up -d
EOF

chmod +x update-system.sh
```

## Maintenance & Updates

### 1. Application Updates

```bash
# Pull latest changes
git pull origin main

# Rebuild and restart
docker-compose -f docker-compose.prod.yml down
docker-compose -f docker-compose.prod.yml build --no-cache
docker-compose -f docker-compose.prod.yml up -d

# Run migrations
docker-compose -f docker-compose.prod.yml exec backend npx prisma migrate deploy
```

### 2. Database Maintenance

```bash
# Weekly maintenance script
cat > weekly-maintenance.sh << 'EOF'
#!/bin/bash
echo "Starting weekly maintenance..."

# Vacuum database
docker-compose -f docker-compose.prod.yml exec postgres psql -U rse_admin -d rse_academy_prod -c "VACUUM ANALYZE;"

# Clean old logs
docker-compose -f docker-compose.prod.yml exec backend npm run logs:cleanup

# Optimize cache
docker-compose -f docker-compose.prod.yml exec backend npm run cache:optimize

echo "Weekly maintenance completed"
EOF

chmod +x weekly-maintenance.sh
```

### 3. Health Checks

```bash
# Health check script
cat > health-check.sh << 'EOF'
#!/bin/bash
echo "Checking application health..."

# Check if containers are running
if ! docker-compose -f docker-compose.prod.yml ps | grep -q "Up"; then
    echo "ERROR: Some containers are not running"
    exit 1
fi

# Check application endpoint
if ! curl -f https://yourdomain.com/health > /dev/null 2>&1; then
    echo "ERROR: Application health check failed"
    exit 1
fi

# Check database connection
if ! docker-compose -f docker-compose.prod.yml exec backend npx prisma db pull > /dev/null 2>&1; then
    echo "ERROR: Database connection failed"
    exit 1
fi

echo "All health checks passed"
EOF

chmod +x health-check.sh
```

## Troubleshooting

### Common Issues

1. **Container won't start**
   ```bash
   docker-compose -f docker-compose.prod.yml logs backend
   ```

2. **Database connection issues**
   ```bash
   docker-compose -f docker-compose.prod.yml exec postgres psql -U rse_admin -d rse_academy_prod
   ```

3. **SSL certificate issues**
   ```bash
   sudo certbot certificates
   ```

4. **Performance issues**
   ```bash
   docker stats
   docker-compose -f docker-compose.prod.yml exec backend npm run db:analyze
   ```

### Emergency Procedures

1. **Rollback to previous version**
   ```bash
   git checkout <previous-commit>
   docker-compose -f docker-compose.prod.yml up -d
   ```

2. **Emergency maintenance mode**
   ```bash
   # Create maintenance page
   echo "Site under maintenance" > maintenance.html
   # Update nginx to serve maintenance page
   ```

## Support & Documentation

- **API Documentation**: https://yourdomain.com/api-docs
- **Monitoring**: https://yourdomain.com:3000
- **Logs**: `/opt/rse-academy/backend/logs/`

## 🎉 Deployment Complete!

Your RSE Academy platform is now running in production with:
- ✅ High availability and scalability
- ✅ SSL encryption and security
- ✅ Monitoring and logging
- ✅ Automated backups
- ✅ Performance optimization
- ✅ Professional maintenance procedures

**Your platform is ready to serve thousands of users! 🚀**
