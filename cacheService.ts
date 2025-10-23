import Redis from 'ioredis';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

// Redis configuration
const redis = new Redis({
  host: process.env.REDIS_HOST || 'localhost',
  port: parseInt(process.env.REDIS_PORT || '6379'),
  password: process.env.REDIS_PASSWORD,
  retryDelayOnFailover: 100,
  enableReadyCheck: false,
  maxRetriesPerRequest: null,
  lazyConnect: true,
  connectTimeout: 10000,
  commandTimeout: 5000,
});

// Cache configuration
const CACHE_TTL = {
  SHORT: 300,    // 5 minutes
  MEDIUM: 1800,  // 30 minutes
  LONG: 3600,    // 1 hour
  VERY_LONG: 86400, // 24 hours
};

export class CacheService {
  private static instance: CacheService;
  private redis: Redis;

  constructor() {
    this.redis = redis;
  }

  static getInstance(): CacheService {
    if (!CacheService.instance) {
      CacheService.instance = new CacheService();
    }
    return CacheService.instance;
  }

  // Generic cache methods
  async get<T>(key: string): Promise<T | null> {
    try {
      const value = await this.redis.get(key);
      return value ? JSON.parse(value) : null;
    } catch (error) {
      console.error('Cache get error:', error);
      return null;
    }
  }

  async set(key: string, value: any, ttl: number = CACHE_TTL.MEDIUM): Promise<void> {
    try {
      await this.redis.setex(key, ttl, JSON.stringify(value));
    } catch (error) {
      console.error('Cache set error:', error);
    }
  }

  async del(key: string): Promise<void> {
    try {
      await this.redis.del(key);
    } catch (error) {
      console.error('Cache delete error:', error);
    }
  }

  async delPattern(pattern: string): Promise<void> {
    try {
      const keys = await this.redis.keys(pattern);
      if (keys.length > 0) {
        await this.redis.del(...keys);
      }
    } catch (error) {
      console.error('Cache delete pattern error:', error);
    }
  }

  // User-specific cache methods
  async getUser(userId: string): Promise<any | null> {
    return this.get(`user:${userId}`);
  }

  async setUser(userId: string, user: any, ttl: number = CACHE_TTL.MEDIUM): Promise<void> {
    await this.set(`user:${userId}`, user, ttl);
  }

  async invalidateUser(userId: string): Promise<void> {
    await this.del(`user:${userId}`);
    await this.delPattern(`user:${userId}:*`);
  }

  // Course-specific cache methods
  async getCourse(courseId: string): Promise<any | null> {
    return this.get(`course:${courseId}`);
  }

  async setCourse(courseId: string, course: any, ttl: number = CACHE_TTL.LONG): Promise<void> {
    await this.set(`course:${courseId}`, course, ttl);
  }

  async getCourses(filters: any = {}): Promise<any[] | null> {
    const key = `courses:${JSON.stringify(filters)}`;
    return this.get(key);
  }

  async setCourses(filters: any, courses: any[], ttl: number = CACHE_TTL.MEDIUM): Promise<void> {
    const key = `courses:${JSON.stringify(filters)}`;
    await this.set(key, courses, ttl);
  }

  async invalidateCourse(courseId: string): Promise<void> {
    await this.del(`course:${courseId}`);
    await this.delPattern(`courses:*`);
  }

  // Quiz-specific cache methods
  async getQuiz(quizId: string): Promise<any | null> {
    return this.get(`quiz:${quizId}`);
  }

  async setQuiz(quizId: string, quiz: any, ttl: number = CACHE_TTL.LONG): Promise<void> {
    await this.set(`quiz:${quizId}`, quiz, ttl);
  }

  async invalidateQuiz(quizId: string): Promise<void> {
    await this.del(`quiz:${quizId}`);
  }

  // Session cache methods
  async getSession(sessionId: string): Promise<any | null> {
    return this.get(`session:${sessionId}`);
  }

  async setSession(sessionId: string, session: any, ttl: number = CACHE_TTL.LONG): Promise<void> {
    await this.set(`session:${sessionId}`, session, ttl);
  }

  async invalidateSession(sessionId: string): Promise<void> {
    await this.del(`session:${sessionId}`);
  }

  // Analytics cache methods
  async getAnalytics(key: string): Promise<any | null> {
    return this.get(`analytics:${key}`);
  }

  async setAnalytics(key: string, data: any, ttl: number = CACHE_TTL.SHORT): Promise<void> {
    await this.set(`analytics:${key}`, data, ttl);
  }

  // Rate limiting cache methods
  async getRateLimit(key: string): Promise<number> {
    const value = await this.redis.get(`rate_limit:${key}`);
    return value ? parseInt(value) : 0;
  }

  async setRateLimit(key: string, count: number, ttl: number): Promise<void> {
    await this.redis.setex(`rate_limit:${key}`, ttl, count.toString());
  }

  async incrementRateLimit(key: string, ttl: number): Promise<number> {
    const multi = this.redis.multi();
    multi.incr(`rate_limit:${key}`);
    multi.expire(`rate_limit:${key}`, ttl);
    const results = await multi.exec();
    return results ? results[0][1] as number : 0;
  }

  // Cache warming methods
  async warmUserCache(userId: string): Promise<void> {
    try {
      const user = await prisma.user.findUnique({
        where: { id: userId },
        select: {
          id: true,
          name: true,
          email: true,
          avatar: true,
          role: true,
          isActive: true,
          isEmailVerified: true,
          balance: true,
          preferredCategoryId: true,
          studentPhoneNumber: true,
          parentPhoneNumber: true,
          parentAnotherPhoneNumber: true,
          subjectIds: true,
          commissionRate: true,
          rating: true,
          totalRatings: true,
          createdAt: true,
          updatedAt: true
        }
      });

      if (user) {
        await this.setUser(userId, user);
      }
    } catch (error) {
      console.error('Error warming user cache:', error);
    }
  }

  async warmCourseCache(courseId: string): Promise<void> {
    try {
      const course = await prisma.course.findUnique({
        where: { id: courseId },
        include: {
          category: true,
          subject: true,
          teacher: {
            select: {
              id: true,
              name: true,
              avatar: true,
              rating: true,
              totalRatings: true
            }
          },
          materials: true,
          quiz: {
            include: {
              questions: true
            }
          },
          _count: {
            select: {
              enrollments: true,
              reviews: true
            }
          }
        }
      });

      if (course) {
        await this.setCourse(courseId, course);
      }
    } catch (error) {
      console.error('Error warming course cache:', error);
    }
  }

  // Cache statistics
  async getStats(): Promise<any> {
    try {
      const info = await this.redis.info('memory');
      const keyspace = await this.redis.info('keyspace');
      
      return {
        memory: info,
        keyspace: keyspace,
        connected: this.redis.status === 'ready'
      };
    } catch (error) {
      console.error('Error getting cache stats:', error);
      return null;
    }
  }

  // Health check
  async healthCheck(): Promise<boolean> {
    try {
      await this.redis.ping();
      return true;
    } catch (error) {
      console.error('Cache health check failed:', error);
      return false;
    }
  }

  // Clear all cache
  async clearAll(): Promise<void> {
    try {
      await this.redis.flushall();
    } catch (error) {
      console.error('Error clearing cache:', error);
    }
  }
}

// Cache middleware for API responses
export const cacheMiddleware = (ttl: number = CACHE_TTL.MEDIUM, keyGenerator?: (req: any) => string) => {
  return async (req: any, res: any, next: any) => {
    const cache = CacheService.getInstance();
    
    // Generate cache key
    const cacheKey = keyGenerator ? keyGenerator(req) : `api:${req.method}:${req.originalUrl}`;
    
    try {
      // Try to get from cache
      const cachedData = await cache.get(cacheKey);
      
      if (cachedData) {
        res.setHeader('X-Cache', 'HIT');
        return res.json(cachedData);
      }
      
      // Store original send function
      const originalSend = res.send;
      
      // Override send function to cache response
      res.send = function(data: any) {
        // Cache the response
        cache.set(cacheKey, JSON.parse(data), ttl).catch(console.error);
        
        // Set cache header
        res.setHeader('X-Cache', 'MISS');
        
        // Call original send
        return originalSend.call(this, data);
      };
      
      next();
    } catch (error) {
      console.error('Cache middleware error:', error);
      next();
    }
  };
};

// Database query optimization
export class DatabaseOptimizer {
  static async optimizeQueries() {
    // Add database indexes for better performance
    const indexes = [
      'CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_users_email ON users(email);',
      'CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_users_role ON users(role);',
      'CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_users_active ON users("isActive");',
      'CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_courses_category ON courses("categoryId");',
      'CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_courses_teacher ON courses("teacherId");',
      'CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_courses_published ON courses("isPublished");',
      'CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_enrollments_user ON enrollments("userId");',
      'CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_enrollments_course ON enrollments("courseId");',
      'CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_transactions_user ON transactions("userId");',
      'CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_transactions_type ON transactions(type);',
      'CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_transactions_date ON transactions("createdAt");',
      'CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_audit_logs_user ON audit_logs("userId");',
      'CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_audit_logs_date ON audit_logs("createdAt");',
      'CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_notifications_user ON notifications("userId");',
      'CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_notifications_read ON notifications("isRead");',
    ];

    for (const index of indexes) {
      try {
        await prisma.$executeRawUnsafe(index);
        console.log(`Index created successfully: ${index.split(' ')[5]}`);
      } catch (error) {
        console.error(`Error creating index: ${error}`);
      }
    }
  }

  static async analyzePerformance() {
    try {
      // Get slow queries
      const slowQueries = await prisma.$queryRaw`
        SELECT query, mean_time, calls, total_time
        FROM pg_stat_statements
        WHERE mean_time > 1000
        ORDER BY mean_time DESC
        LIMIT 10;
      `;

      console.log('Slow queries:', slowQueries);

      // Get table sizes
      const tableSizes = await prisma.$queryRaw`
        SELECT schemaname, tablename, pg_size_pretty(pg_total_relation_size(schemaname||'.'||tablename)) as size
        FROM pg_tables
        WHERE schemaname = 'public'
        ORDER BY pg_total_relation_size(schemaname||'.'||tablename) DESC;
      `;

      console.log('Table sizes:', tableSizes);

      return { slowQueries, tableSizes };
    } catch (error) {
      console.error('Error analyzing performance:', error);
      return null;
    }
  }
}

export const cacheService = CacheService.getInstance();
export default cacheService;
