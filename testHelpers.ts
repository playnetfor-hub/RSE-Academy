import request from 'supertest';
import { Express } from 'express';
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

const prisma = new PrismaClient();

export class TestHelper {
  static async createTestUser(role: 'ADMIN' | 'TEACHER' | 'STUDENT' = 'STUDENT') {
    const hashedPassword = await bcrypt.hash('password123', 12);
    
    const user = await prisma.user.create({
      data: {
        name: `Test ${role}`,
        email: `test${role.toLowerCase()}@example.com`,
        password: hashedPassword,
        role,
        isActive: true,
        isEmailVerified: true,
        balance: role === 'STUDENT' ? 1000 : 0,
        subjectIds: role === 'TEACHER' ? ['sub-1'] : [],
        commissionRate: role === 'TEACHER' ? 0.7 : undefined
      }
    });

    return user;
  }

  static generateToken(userId: string): string {
    return jwt.sign(
      { userId },
      process.env.JWT_SECRET || 'test-secret',
      { expiresIn: '1h' }
    );
  }

  static async createTestCourse(teacherId: string) {
    const course = await prisma.course.create({
      data: {
        title: 'Test Course',
        description: 'Test course description',
        price: 100,
        categoryId: 'cat-1',
        subjectId: 'sub-1',
        teacherId,
        isPublished: true,
        materials: {
          create: [
            {
              title: 'Test Material',
              type: 'VIDEO',
              content: 'https://example.com/video'
            }
          ]
        }
      }
    });

    return course;
  }

  static async createTestQuiz(teacherId: string) {
    const quiz = await prisma.quiz.create({
      data: {
        title: 'Test Quiz',
        teacherId,
        timeLimit: 30,
        questions: {
          create: [
            {
              question: 'What is 2+2?',
              options: ['3', '4', '5', '6'],
              correctAnswer: '4'
            }
          ]
        }
      }
    });

    return quiz;
  }

  static async cleanup() {
    await prisma.auditLog.deleteMany();
    await prisma.notification.deleteMany();
    await prisma.review.deleteMany();
    await prisma.courseAnalytics.deleteMany();
    await prisma.quizAttempt.deleteMany();
    await prisma.courseProgress.deleteMany();
    await prisma.enrollment.deleteMany();
    await prisma.courseMaterial.deleteMany();
    await prisma.course.deleteMany();
    await prisma.quizQuestion.deleteMany();
    await prisma.quiz.deleteMany();
    await prisma.transaction.deleteMany();
    await prisma.financialCode.deleteMany();
    await prisma.depositRequest.deleteMany();
    await prisma.withdrawalRequest.deleteMany();
    await prisma.chatMessage.deleteMany();
    await prisma.chatConversation.deleteMany();
    await prisma.userSession.deleteMany();
    await prisma.user.deleteMany();
  }
}

export class AuthTests {
  static async testLogin(app: Express) {
    const user = await TestHelper.createTestUser('STUDENT');
    
    const response = await request(app)
      .post('/api/auth/login')
      .send({
        email: user.email,
        password: 'password123'
      });

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.token).toBeDefined();
    expect(response.body.user.id).toBe(user.id);

    await TestHelper.cleanup();
  }

  static async testRegister(app: Express) {
    const userData = {
      name: 'New Student',
      email: 'newstudent@example.com',
      password: 'password123',
      preferredCategoryId: 'cat-1',
      studentPhoneNumber: '01234567890',
      parentPhoneNumber: '01098765432',
      parentAnotherPhoneNumber: '01123456789'
    };

    const response = await request(app)
      .post('/api/auth/register')
      .send(userData);

    expect(response.status).toBe(201);
    expect(response.body.success).toBe(true);
    expect(response.body.token).toBeDefined();
    expect(response.body.user.email).toBe(userData.email);

    await TestHelper.cleanup();
  }

  static async testInvalidLogin(app: Express) {
    const response = await request(app)
      .post('/api/auth/login')
      .send({
        email: 'nonexistent@example.com',
        password: 'wrongpassword'
      });

    expect(response.status).toBe(401);
    expect(response.body.success).toBe(false);

    await TestHelper.cleanup();
  }
}

export class CourseTests {
  static async testGetCourses(app: Express) {
    const response = await request(app)
      .get('/api/courses');

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(Array.isArray(response.body.courses)).toBe(true);
  }

  static async testCreateCourse(app: Express) {
    const teacher = await TestHelper.createTestUser('TEACHER');
    const token = TestHelper.generateToken(teacher.id);

    const courseData = {
      title: 'New Course',
      description: 'Course description',
      price: 200,
      categoryId: 'cat-1',
      subjectId: 'sub-1',
      materials: [
        {
          title: 'Material 1',
          type: 'VIDEO',
          content: 'https://example.com/video'
        }
      ]
    };

    const response = await request(app)
      .post('/api/courses')
      .set('Authorization', `Bearer ${token}`)
      .send(courseData);

    expect(response.status).toBe(201);
    expect(response.body.success).toBe(true);
    expect(response.body.course.title).toBe(courseData.title);

    await TestHelper.cleanup();
  }

  static async testPurchaseCourse(app: Express) {
    const student = await TestHelper.createTestUser('STUDENT');
    const teacher = await TestHelper.createTestUser('TEACHER');
    const course = await TestHelper.createTestCourse(teacher.id);
    const token = TestHelper.generateToken(student.id);

    const response = await request(app)
      .post(`/api/courses/${course.id}/purchase`)
      .set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);

    // Verify enrollment was created
    const enrollment = await prisma.enrollment.findFirst({
      where: { userId: student.id, courseId: course.id }
    });
    expect(enrollment).toBeDefined();

    await TestHelper.cleanup();
  }
}

export class QuizTests {
  static async testCreateQuiz(app: Express) {
    const teacher = await TestHelper.createTestUser('TEACHER');
    const token = TestHelper.generateToken(teacher.id);

    const quizData = {
      title: 'Test Quiz',
      timeLimit: 30,
      questions: [
        {
          question: 'What is the capital of Egypt?',
          options: ['Cairo', 'Alexandria', 'Luxor', 'Aswan'],
          correctAnswer: 'Cairo'
        }
      ]
    };

    const response = await request(app)
      .post('/api/quizzes')
      .set('Authorization', `Bearer ${token}`)
      .send(quizData);

    expect(response.status).toBe(201);
    expect(response.body.success).toBe(true);
    expect(response.body.quiz.title).toBe(quizData.title);

    await TestHelper.cleanup();
  }

  static async testSubmitQuiz(app: Express) {
    const student = await TestHelper.createTestUser('STUDENT');
    const teacher = await TestHelper.createTestUser('TEACHER');
    const quiz = await TestHelper.createTestQuiz(teacher.id);
    const token = TestHelper.generateToken(student.id);

    const attemptData = {
      answers: ['4'],
      score: 1,
      totalQuestions: 1
    };

    const response = await request(app)
      .post(`/api/quizzes/${quiz.id}/submit`)
      .set('Authorization', `Bearer ${token}`)
      .send(attemptData);

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);

    await TestHelper.cleanup();
  }
}

export class TransactionTests {
  static async testRedeemCode(app: Express) {
    const student = await TestHelper.createTestUser('STUDENT');
    const token = TestHelper.generateToken(student.id);

    // Create a financial code
    const code = await prisma.financialCode.create({
      data: {
        code: 'TEST-CODE-123',
        value: 100,
        isUsed: false
      }
    });

    const response = await request(app)
      .post('/api/transactions/redeem-code')
      .set('Authorization', `Bearer ${token}`)
      .send({ code: code.code });

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);

    // Verify code was marked as used
    const updatedCode = await prisma.financialCode.findUnique({
      where: { id: code.id }
    });
    expect(updatedCode?.isUsed).toBe(true);

    await TestHelper.cleanup();
  }

  static async testGetTransactions(app: Express) {
    const student = await TestHelper.createTestUser('STUDENT');
    const token = TestHelper.generateToken(student.id);

    // Create a test transaction
    await prisma.transaction.create({
      data: {
        userId: student.id,
        userName: student.name,
        type: 'PURCHASE',
        amount: 100,
        description: 'Test transaction'
      }
    });

    const response = await request(app)
      .get('/api/transactions')
      .set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(Array.isArray(response.body.transactions)).toBe(true);

    await TestHelper.cleanup();
  }
}

export class AdminTests {
  static async testGetUsers(app: Express) {
    const admin = await TestHelper.createTestUser('ADMIN');
    const token = TestHelper.generateToken(admin.id);

    const response = await request(app)
      .get('/api/users')
      .set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(Array.isArray(response.body.users)).toBe(true);

    await TestHelper.cleanup();
  }

  static async testGenerateFinancialCode(app: Express) {
    const admin = await TestHelper.createTestUser('ADMIN');
    const token = TestHelper.generateToken(admin.id);

    const response = await request(app)
      .post('/api/admin/financial-codes/generate')
      .set('Authorization', `Bearer ${token}`)
      .send({ value: 50 });

    expect(response.status).toBe(201);
    expect(response.body.success).toBe(true);
    expect(response.body.code).toBeDefined();

    await TestHelper.cleanup();
  }
}

export class SecurityTests {
  static async testUnauthorizedAccess(app: Express) {
    const response = await request(app)
      .get('/api/users');

    expect(response.status).toBe(401);
    expect(response.body.success).toBe(false);
  }

  static async testInvalidToken(app: Express) {
    const response = await request(app)
      .get('/api/users')
      .set('Authorization', 'Bearer invalid-token');

    expect(response.status).toBe(401);
    expect(response.body.success).toBe(false);
  }

  static async testRateLimit(app: Express) {
    const promises = [];
    
    for (let i = 0; i < 10; i++) {
      promises.push(
        request(app)
          .post('/api/auth/login')
          .send({
            email: 'test@example.com',
            password: 'wrongpassword'
          })
      );
    }

    const responses = await Promise.all(promises);
    const rateLimitedResponses = responses.filter(r => r.status === 429);
    
    expect(rateLimitedResponses.length).toBeGreaterThan(0);
  }
}

export class IntegrationTests {
  static async testCompleteUserFlow(app: Express) {
    // 1. Register a new student
    const registerResponse = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Integration Test Student',
        email: 'integration@example.com',
        password: 'password123',
        preferredCategoryId: 'cat-1',
        studentPhoneNumber: '01234567890',
        parentPhoneNumber: '01098765432',
        parentAnotherPhoneNumber: '01123456789'
      });

    expect(registerResponse.status).toBe(201);
    const studentToken = registerResponse.body.token;

    // 2. Create a teacher and course
    const teacher = await TestHelper.createTestUser('TEACHER');
    const course = await TestHelper.createTestCourse(teacher.id);

    // 3. Purchase the course
    const purchaseResponse = await request(app)
      .post(`/api/courses/${course.id}/purchase`)
      .set('Authorization', `Bearer ${studentToken}`);

    expect(purchaseResponse.status).toBe(200);

    // 4. Get enrolled courses
    const enrolledResponse = await request(app)
      .get('/api/courses/my/enrolled')
      .set('Authorization', `Bearer ${studentToken}`);

    expect(enrolledResponse.status).toBe(200);
    expect(enrolledResponse.body.enrollments.length).toBeGreaterThan(0);

    await TestHelper.cleanup();
  }
}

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
