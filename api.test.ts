import request from 'supertest';
import { Express } from 'express';
import { PrismaClient } from '@prisma/client';
import { TestHelper, AuthTests, CourseTests, QuizTests, TransactionTests, AdminTests, SecurityTests, IntegrationTests } from './testHelpers';

const prisma = new PrismaClient();

// Mock app setup (you'll need to import your actual app)
let app: Express;

describe('RSE Academy API Tests', () => {
  beforeAll(async () => {
    // Setup test database
    await prisma.$connect();
  });

  afterAll(async () => {
    // Cleanup
    await TestHelper.cleanup();
    await prisma.$disconnect();
  });

  beforeEach(async () => {
    // Clean up before each test
    await TestHelper.cleanup();
  });

  describe('Authentication Tests', () => {
    test('should login successfully with valid credentials', async () => {
      await AuthTests.testLogin(app);
    });

    test('should register new student successfully', async () => {
      await AuthTests.testRegister(app);
    });

    test('should reject invalid login credentials', async () => {
      await AuthTests.testInvalidLogin(app);
    });

    test('should require authentication for protected routes', async () => {
      await SecurityTests.testUnauthorizedAccess(app);
    });

    test('should reject invalid tokens', async () => {
      await SecurityTests.testInvalidToken(app);
    });
  });

  describe('Course Management Tests', () => {
    test('should get all courses', async () => {
      await CourseTests.testGetCourses(app);
    });

    test('should create course as teacher', async () => {
      await CourseTests.testCreateCourse(app);
    });

    test('should purchase course as student', async () => {
      await CourseTests.testPurchaseCourse(app);
    });

    test('should not allow unauthorized course creation', async () => {
      const courseData = {
        title: 'Unauthorized Course',
        description: 'This should fail',
        price: 100,
        categoryId: 'cat-1',
        subjectId: 'sub-1',
        materials: []
      };

      const response = await request(app)
        .post('/api/courses')
        .send(courseData);

      expect(response.status).toBe(401);
    });
  });

  describe('Quiz System Tests', () => {
    test('should create quiz as teacher', async () => {
      await QuizTests.testCreateQuiz(app);
    });

    test('should submit quiz attempt as student', async () => {
      await QuizTests.testSubmitQuiz(app);
    });

    test('should not allow unauthorized quiz creation', async () => {
      const quizData = {
        title: 'Unauthorized Quiz',
        timeLimit: 30,
        questions: []
      };

      const response = await request(app)
        .post('/api/quizzes')
        .send(quizData);

      expect(response.status).toBe(401);
    });
  });

  describe('Transaction Tests', () => {
    test('should redeem financial code', async () => {
      await TransactionTests.testRedeemCode(app);
    });

    test('should get user transactions', async () => {
      await TransactionTests.testGetTransactions(app);
    });

    test('should not allow unauthorized transaction access', async () => {
      const response = await request(app)
        .get('/api/transactions');

      expect(response.status).toBe(401);
    });
  });

  describe('Admin Tests', () => {
    test('should get all users as admin', async () => {
      await AdminTests.testGetUsers(app);
    });

    test('should generate financial code as admin', async () => {
      await AdminTests.testGenerateFinancialCode(app);
    });

    test('should not allow non-admin access to admin routes', async () => {
      const student = await TestHelper.createTestUser('STUDENT');
      const token = TestHelper.generateToken(student.id);

      const response = await request(app)
        .get('/api/users')
        .set('Authorization', `Bearer ${token}`);

      expect(response.status).toBe(403);
    });
  });

  describe('Security Tests', () => {
    test('should enforce rate limiting', async () => {
      await SecurityTests.testRateLimit(app);
    });

    test('should validate input data', async () => {
      const invalidData = {
        email: 'invalid-email',
        password: '123' // Too short
      };

      const response = await request(app)
        .post('/api/auth/register')
        .send(invalidData);

      expect(response.status).toBe(400);
    });

    test('should sanitize malicious input', async () => {
      const maliciousData = {
        name: '<script>alert("xss")</script>',
        email: 'test@example.com',
        password: 'password123',
        preferredCategoryId: 'cat-1',
        studentPhoneNumber: '01234567890',
        parentPhoneNumber: '01098765432',
        parentAnotherPhoneNumber: '01123456789'
      };

      const response = await request(app)
        .post('/api/auth/register')
        .send(maliciousData);

      expect(response.status).toBe(201);
      // Verify script tags are removed
      expect(response.body.user.name).not.toContain('<script>');
    });
  });

  describe('Integration Tests', () => {
    test('should complete full user flow', async () => {
      await IntegrationTests.testCompleteUserFlow(app);
    });

    test('should handle concurrent requests', async () => {
      const promises = [];
      
      for (let i = 0; i < 5; i++) {
        promises.push(
          request(app)
            .get('/api/courses')
        );
      }

      const responses = await Promise.all(promises);
      
      responses.forEach(response => {
        expect(response.status).toBe(200);
        expect(response.body.success).toBe(true);
      });
    });
  });

  describe('Performance Tests', () => {
    test('should respond to health check quickly', async () => {
      const start = Date.now();
      
      const response = await request(app)
        .get('/health');
      
      const duration = Date.now() - start;
      
      expect(response.status).toBe(200);
      expect(duration).toBeLessThan(1000); // Should respond within 1 second
    });

    test('should handle large course lists efficiently', async () => {
      // Create multiple courses
      const teacher = await TestHelper.createTestUser('TEACHER');
      
      for (let i = 0; i < 10; i++) {
        await TestHelper.createTestCourse(teacher.id);
      }

      const start = Date.now();
      
      const response = await request(app)
        .get('/api/courses');
      
      const duration = Date.now() - start;
      
      expect(response.status).toBe(200);
      expect(response.body.courses.length).toBeGreaterThanOrEqual(10);
      expect(duration).toBeLessThan(2000); // Should respond within 2 seconds
    });
  });

  describe('Error Handling Tests', () => {
    test('should handle database connection errors gracefully', async () => {
      // This would require mocking database connection
      // For now, we'll test with invalid data
      const response = await request(app)
        .post('/api/courses')
        .send({}); // Empty data should cause validation error

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
    });

    test('should return proper error format', async () => {
      const response = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'nonexistent@example.com',
          password: 'wrongpassword'
        });

      expect(response.status).toBe(401);
      expect(response.body).toHaveProperty('success', false);
      expect(response.body).toHaveProperty('message');
      expect(response.body).toHaveProperty('code');
    });
  });
});

// Performance benchmark tests
describe('Performance Benchmarks', () => {
  test('API response time benchmark', async () => {
    const iterations = 100;
    const times: number[] = [];

    for (let i = 0; i < iterations; i++) {
      const start = Date.now();
      
      await request(app)
        .get('/api/courses');
      
      times.push(Date.now() - start);
    }

    const avgTime = times.reduce((a, b) => a + b, 0) / times.length;
    const maxTime = Math.max(...times);
    const minTime = Math.min(...times);

    console.log(`Average response time: ${avgTime}ms`);
    console.log(`Max response time: ${maxTime}ms`);
    console.log(`Min response time: ${minTime}ms`);

    expect(avgTime).toBeLessThan(500); // Average should be under 500ms
    expect(maxTime).toBeLessThan(2000); // Max should be under 2 seconds
  });

  test('Database query performance', async () => {
    // Create test data
    const teacher = await TestHelper.createTestUser('TEACHER');
    await TestHelper.createTestCourse(teacher.id);

    const start = Date.now();
    
    const courses = await prisma.course.findMany({
      include: {
        teacher: true,
        materials: true,
        _count: {
          select: {
            enrollments: true
          }
        }
      }
    });
    
    const duration = Date.now() - start;

    expect(courses.length).toBeGreaterThan(0);
    expect(duration).toBeLessThan(100); // Database query should be under 100ms
  });
});

// Load testing
describe('Load Tests', () => {
  test('should handle multiple concurrent users', async () => {
    const concurrentUsers = 50;
    const promises = [];

    for (let i = 0; i < concurrentUsers; i++) {
      promises.push(
        request(app)
          .get('/api/courses')
      );
    }

    const responses = await Promise.all(promises);
    
    const successCount = responses.filter(r => r.status === 200).length;
    const errorCount = responses.filter(r => r.status !== 200).length;

    console.log(`Successful requests: ${successCount}/${concurrentUsers}`);
    console.log(`Failed requests: ${errorCount}/${concurrentUsers}`);

    expect(successCount).toBeGreaterThan(concurrentUsers * 0.95); // 95% success rate
  });
});

export default {
  TestHelper,
  AuthTests,
  CourseTests,
  QuizTests,
  TransactionTests,
  AdminTests,
  SecurityTests,
  IntegrationTests
};
