import { Router } from 'express';
import { PrismaClient } from '@prisma/client';

const router = Router();
const prisma = new PrismaClient();

// Health check endpoint
router.get('/health', (req, res) => {
  res.json({ status: 'OK', service: 'admin' });
});

// Get platform statistics
router.get('/stats', async (req, res) => {
  try {
    const [
      totalUsers,
      totalCourses,
      totalTransactions,
      totalRevenue,
      activeUsers,
      completedCourses
    ] = await Promise.all([
      prisma.user.count(),
      prisma.course.count(),
      prisma.transaction.count(),
      prisma.transaction.aggregate({
        _sum: { amount: true },
        where: { type: 'PURCHASE' }
      }),
      prisma.user.count({ where: { isActive: true } }),
      prisma.enrollment.count({ where: { status: 'COMPLETED' } })
    ]);

    res.json({
      success: true,
      data: {
        totalUsers,
        totalCourses,
        totalTransactions,
        totalRevenue: totalRevenue._sum.amount || 0,
        activeUsers,
        completedCourses
      }
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to fetch platform statistics'
    });
  }
});

// Get all users with pagination
router.get('/users', async (req, res) => {
  try {
    const { page = 1, limit = 10, role, search } = req.query;

    const where: any = {};
    
    if (role) {
      where.role = role;
    }
    
    if (search) {
      where.OR = [
        { name: { contains: search as string, mode: 'insensitive' } },
        { email: { contains: search as string, mode: 'insensitive' } }
      ];
    }

    const users = await prisma.user.findMany({
      where,
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        avatar: true,
        isActive: true,
        createdAt: true,
        lastLoginAt: true
      },
      skip: (Number(page) - 1) * Number(limit),
      take: Number(limit),
      orderBy: {
        createdAt: 'desc'
      }
    });

    const total = await prisma.user.count({ where });

    res.json({
      success: true,
      data: {
        users,
        pagination: {
          page: Number(page),
          limit: Number(limit),
          total,
          pages: Math.ceil(total / Number(limit))
        }
      }
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to fetch users'
    });
  }
});

// Get all courses with pagination
router.get('/courses', async (req, res) => {
  try {
    const { page = 1, limit = 10, status, search } = req.query;

    const where: any = {};
    
    if (status) {
      where.isPublished = status === 'published';
    }
    
    if (search) {
      where.title = { contains: search as string, mode: 'insensitive' };
    }

    const courses = await prisma.course.findMany({
      where,
      include: {
        teacher: {
          select: {
            id: true,
            name: true,
            avatar: true
          }
        },
        category: {
          select: {
            id: true,
            name: true,
            color: true
          }
        },
        _count: {
          select: {
            enrollments: true,
            materials: true,
            quizzes: true
          }
        }
      },
      skip: (Number(page) - 1) * Number(limit),
      take: Number(limit),
      orderBy: {
        createdAt: 'desc'
      }
    });

    const total = await prisma.course.count({ where });

    res.json({
      success: true,
      data: {
        courses,
        pagination: {
          page: Number(page),
          limit: Number(limit),
          total,
          pages: Math.ceil(total / Number(limit))
        }
      }
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to fetch courses'
    });
  }
});

// Get all transactions with pagination
router.get('/transactions', async (req, res) => {
  try {
    const { page = 1, limit = 10, type, startDate, endDate } = req.query;

    const where: any = {};
    
    if (type) {
      where.type = type;
    }
    
    if (startDate && endDate) {
      where.createdAt = {
        gte: new Date(startDate as string),
        lte: new Date(endDate as string)
      };
    }

    const transactions = await prisma.transaction.findMany({
      where,
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true
          }
        }
      },
      skip: (Number(page) - 1) * Number(limit),
      take: Number(limit),
      orderBy: {
        createdAt: 'desc'
      }
    });

    const total = await prisma.transaction.count({ where });

    res.json({
      success: true,
      data: {
        transactions,
        pagination: {
          page: Number(page),
          limit: Number(limit),
          total,
          pages: Math.ceil(total / Number(limit))
        }
      }
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to fetch transactions'
    });
  }
});

// Update user status
router.put('/users/:id/status', async (req, res) => {
  try {
    const { id } = req.params;
    const { isActive } = req.body;

    const user = await prisma.user.update({
      where: { id },
      data: { isActive },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        isActive: true
      }
    });

    res.json({
      success: true,
      message: 'User status updated successfully',
      data: user
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to update user status'
    });
  }
});

// Update course status
router.put('/courses/:id/status', async (req, res) => {
  try {
    const { id } = req.params;
    const { isPublished } = req.body;

    const course = await prisma.course.update({
      where: { id },
      data: { isPublished },
      select: {
        id: true,
        title: true,
        isPublished: true
      }
    });

    res.json({
      success: true,
      message: 'Course status updated successfully',
      data: course
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to update course status'
    });
  }
});

export default router;