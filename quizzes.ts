import { Router } from 'express';
import { PrismaClient } from '@prisma/client';

const router = Router();
const prisma = new PrismaClient();

// Health check endpoint
router.get('/health', (req, res) => {
  res.json({ status: 'OK', service: 'quizzes' });
});

// Get all quizzes
router.get('/', async (req, res) => {
  try {
    const quizzes = await prisma.quiz.findMany({
      include: {
        course: {
          select: {
            id: true,
            title: true
          }
        },
        questions: {
          select: {
            id: true,
            question: true,
            options: true,
            correctAnswer: true,
            points: true
          }
        }
      }
    });

    res.json({
      success: true,
      data: quizzes
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to fetch quizzes'
    });
  }
});

// Get quiz by ID
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    const quiz = await prisma.quiz.findUnique({
      where: { id },
      include: {
        course: {
          select: {
            id: true,
            title: true
          }
        },
        questions: {
          select: {
            id: true,
            question: true,
            options: true,
            correctAnswer: true,
            points: true,
            explanation: true
          }
        }
      }
    });

    if (!quiz) {
      return res.status(404).json({
        success: false,
        message: 'Quiz not found'
      });
    }

    res.json({
      success: true,
      data: quiz
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to fetch quiz'
    });
  }
});

// Create quiz
router.post('/', async (req, res) => {
  try {
    const { title, courseId, timeLimit, questions } = req.body;

    const quiz = await prisma.quiz.create({
      data: {
        title,
        courseId,
        timeLimit: parseInt(timeLimit),
        questions: {
          create: questions.map((q: any) => ({
            question: q.question,
            options: q.options,
            correctAnswer: q.correctAnswer,
            points: q.points || 1,
            explanation: q.explanation
          }))
        }
      },
      include: {
        course: {
          select: {
            id: true,
            title: true
          }
        },
        questions: true
      }
    });

    res.status(201).json({
      success: true,
      message: 'Quiz created successfully',
      data: quiz
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to create quiz'
    });
  }
});

// Submit quiz attempt
router.post('/:id/attempt', async (req, res) => {
  try {
    const { id } = req.params;
    const { userId, answers } = req.body;

    // Get quiz with questions
    const quiz = await prisma.quiz.findUnique({
      where: { id },
      include: {
        questions: true
      }
    });

    if (!quiz) {
      return res.status(404).json({
        success: false,
        message: 'Quiz not found'
      });
    }

    // Calculate score
    let totalScore = 0;
    let correctAnswers = 0;

    quiz.questions.forEach((question) => {
      const userAnswer = answers[question.id];
      if (userAnswer === question.correctAnswer) {
        totalScore += question.points;
        correctAnswers++;
      }
    });

    const percentage = (totalScore / quiz.questions.reduce((sum, q) => sum + q.points, 0)) * 100;

    // Create quiz attempt
    const attempt = await prisma.quizAttempt.create({
      data: {
        quizId: id,
        userId,
        answers: answers,
        score: totalScore,
        percentage: percentage,
        passed: percentage >= (quiz.passPercentage || 70)
      }
    });

    res.json({
      success: true,
      message: 'Quiz submitted successfully',
      data: {
        attempt,
        score: totalScore,
        percentage: percentage,
        passed: percentage >= (quiz.passPercentage || 70),
        correctAnswers,
        totalQuestions: quiz.questions.length
      }
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to submit quiz'
    });
  }
});

export default router;