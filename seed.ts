import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting database seeding...');

  // Create categories
  const categories = await Promise.all([
    prisma.courseCategory.create({
      data: {
        name: 'Arabic Language',
        description: 'Learn Arabic language fundamentals',
        color: '#3B82F6',
        icon: 'book',
        isActive: true,
        sortOrder: 1
      }
    }),
    prisma.courseCategory.create({
      data: {
        name: 'Islamic Studies',
        description: 'Islamic knowledge and teachings',
        color: '#10B981',
        icon: 'mosque',
        isActive: true,
        sortOrder: 2
      }
    }),
    prisma.courseCategory.create({
      data: {
        name: 'Quran Recitation',
        description: 'Learn to recite the Quran properly',
        color: '#F59E0B',
        icon: 'quran',
        isActive: true,
        sortOrder: 3
      }
    })
  ]);

  console.log('✅ Categories created');

  // Create admin user
  const admin = await prisma.user.create({
    data: {
      name: 'Admin User',
      email: 'admin@rse-academy.com',
      password: 'admin123', // In production, hash this password
      role: 'ADMIN',
      isActive: true,
      isEmailVerified: true
    }
  });

  console.log('✅ Admin user created');

  // Create teacher user
  const teacher = await prisma.user.create({
    data: {
      name: 'Ahmed Mohamed',
      email: 'teacher@rse-academy.com',
      password: 'teacher123', // In production, hash this password
      role: 'TEACHER',
      isActive: true,
      isEmailVerified: true,
      bio: 'Experienced Arabic teacher with 10+ years of experience',
      qualifications: 'Master\'s in Arabic Language',
      experience: '10 years',
      rating: 4.8,
      totalRatings: 150,
      isVerified: true
    }
  });

  console.log('✅ Teacher user created');

  // Create student user
  const student = await prisma.user.create({
    data: {
      name: 'Sara Ali',
      email: 'student@rse-academy.com',
      password: 'student123', // In production, hash this password
      role: 'STUDENT',
      isActive: true,
      isEmailVerified: true,
      balance: 500.0,
      dateOfBirth: new Date('1995-05-15'),
      gender: 'FEMALE',
      address: 'Cairo, Egypt',
      emergencyContact: 'Mohamed Ali',
      emergencyPhone: '+201234567890'
    }
  });

  console.log('✅ Student user created');

  // Create courses
  const courses = await Promise.all([
    prisma.course.create({
      data: {
        title: 'Arabic Grammar Essentials',
        description: 'Learn the fundamentals of Arabic grammar',
        shortDescription: 'Master Arabic grammar basics',
        price: 250.0,
        originalPrice: 300.0,
        difficulty: 'BEGINNER',
        language: 'ar',
        duration: 120,
        isPublished: true,
        isFeatured: true,
        tags: ['grammar', 'beginner', 'arabic'],
        prerequisites: ['Basic Arabic reading'],
        learningOutcomes: ['Understand Arabic sentence structure', 'Master basic grammar rules'],
        teacherId: teacher.id,
        categoryId: categories[0].id,
        rating: 4.5,
        totalRatings: 25,
        enrollmentCount: 150,
        completionRate: 85.0
      }
    }),
    prisma.course.create({
      data: {
        title: 'Quran Recitation Basics',
        description: 'Learn to recite the Quran with proper pronunciation',
        shortDescription: 'Master Quran recitation fundamentals',
        price: 200.0,
        originalPrice: 250.0,
        difficulty: 'BEGINNER',
        language: 'ar',
        duration: 90,
        isPublished: true,
        isFeatured: false,
        tags: ['quran', 'recitation', 'tajweed'],
        prerequisites: ['Arabic alphabet knowledge'],
        learningOutcomes: ['Proper Quran recitation', 'Basic Tajweed rules'],
        teacherId: teacher.id,
        categoryId: categories[2].id,
        rating: 4.8,
        totalRatings: 18,
        enrollmentCount: 120,
        completionRate: 90.0
      }
    })
  ]);

  console.log('✅ Courses created');

  // Create course materials
  await Promise.all([
    prisma.courseMaterial.create({
      data: {
        courseId: courses[0].id,
        title: 'Introduction to Arabic Grammar',
        description: 'Basic concepts of Arabic grammar',
        type: 'VIDEO',
        content: 'https://example.com/video1.mp4',
        duration: 30,
        sortOrder: 1,
        isDownloadable: true
      }
    }),
    prisma.courseMaterial.create({
      data: {
        courseId: courses[0].id,
        title: 'Arabic Sentence Structure',
        description: 'Understanding Arabic sentence patterns',
        type: 'VIDEO',
        content: 'https://example.com/video2.mp4',
        duration: 45,
        sortOrder: 2,
        isDownloadable: true
      }
    }),
    prisma.courseMaterial.create({
      data: {
        courseId: courses[1].id,
        title: 'Quran Recitation Rules',
        description: 'Basic rules for Quran recitation',
        type: 'VIDEO',
        content: 'https://example.com/quran1.mp4',
        duration: 25,
        sortOrder: 1,
        isDownloadable: false
      }
    })
  ]);

  console.log('✅ Course materials created');

  // Create quizzes
  const quiz = await prisma.quiz.create({
    data: {
      courseId: courses[0].id,
      title: 'Arabic Grammar Quiz',
      description: 'Test your knowledge of Arabic grammar',
      timeLimit: 30,
      passPercentage: 70,
      attemptsAllowed: 3,
      showResultsAfterAttempt: true,
      isPublished: true
    }
  });

  // Create quiz questions
  await Promise.all([
    prisma.quizQuestion.create({
      data: {
        quizId: quiz.id,
        question: 'What is the Arabic word for "book"?',
        options: ['كتاب', 'قلم', 'ورقة', 'مدرسة'],
        correctAnswer: 'كتاب',
        explanation: 'كتاب means book in Arabic',
        points: 1
      }
    }),
    prisma.quizQuestion.create({
      data: {
        quizId: quiz.id,
        question: 'Which is the correct Arabic sentence structure?',
        options: ['Subject-Verb-Object', 'Verb-Subject-Object', 'Object-Subject-Verb', 'All are correct'],
        correctAnswer: 'Verb-Subject-Object',
        explanation: 'Arabic typically follows Verb-Subject-Object structure',
        points: 2
      }
    })
  ]);

  console.log('✅ Quiz and questions created');

  // Create enrollment
  await prisma.enrollment.create({
    data: {
      userId: student.id,
      courseId: courses[0].id,
      progress: 25.0,
      status: 'IN_PROGRESS',
      lastAccessedAt: new Date()
    }
  });

  console.log('✅ Enrollment created');

  // Create platform balance
  await prisma.platformBalance.create({
    data: {
      totalRevenue: 0.0,
      totalPayouts: 0.0,
      currentBalance: 0.0,
      lastUpdated: new Date()
    }
  });

  console.log('✅ Platform balance created');

  console.log('🎉 Database seeding completed successfully!');
}

main()
  .catch((e) => {
    console.error('❌ Error during seeding:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });