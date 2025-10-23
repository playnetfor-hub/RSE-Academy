# RSE Academy Backend API

A comprehensive backend API for the RSE Academy learning platform built with Node.js, Express, TypeScript, and PostgreSQL.

## Features

- **Authentication & Authorization**: JWT-based authentication with role-based access control
- **User Management**: Admin, Teacher, and Student roles with different permissions
- **Course Management**: Create, update, delete courses with materials and quizzes
- **Quiz System**: Interactive quizzes with time limits and scoring
- **Financial System**: Balance management, deposit/withdrawal requests, financial codes
- **Real-time Chat**: WebSocket-based chat system between students and admins
- **File Upload**: Cloudinary integration for course materials and avatars
- **Database**: PostgreSQL with Prisma ORM for type-safe database operations

## Tech Stack

- **Runtime**: Node.js
- **Framework**: Express.js
- **Language**: TypeScript
- **Database**: PostgreSQL
- **ORM**: Prisma
- **Authentication**: JWT
- **File Upload**: Multer + Cloudinary
- **Real-time**: Socket.IO
- **Validation**: Express Validator
- **Security**: Helmet, CORS, Rate Limiting

## Prerequisites

- Node.js (v18 or higher)
- PostgreSQL (v13 or higher)
- Cloudinary account (for file uploads)

## Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd backend
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Set up environment variables**
   ```bash
   cp env.example .env
   ```
   
   Update the `.env` file with your configuration:
   ```env
   NODE_ENV=development
   PORT=5000
   
   # Database
   DATABASE_URL="https://wvopkxcbxzoutlhlctvp.supabase.co"
   
   # JWT
   JWT_SECRET=9e161e0c1cbd5fbd99f4fcaf385bb   # Cloudinary (for file uploads)
   CLOUDINAR   CLOUDINARY_API_SECRET=EMXoIcZLbSzAiI54u4u9TcAQ6PEAPI_KEY=your-api-key
   CLOUDINARY_API_SECRET=your-api-secret
   
   # Email Configuration
   SMTP_HOST=smtp.gmail.com
   SMTP_PORT=587
   SMTP_USER=your-email@gmail.com
   SMTP_PASS=your-app-password
   
   # Frontend URL
   FRONTEND_URL=https://rse-academy.vercel.app
   
   # Rate Limiting
   RATE_LIMIT_WINDOW_MS=900000
   RATE_LIMIT_MAX_REQUESTS=100
   ```

4. **Set up the database**
   ```bash
   # Generate Prisma client
   npm run db:generate
   
   # Run database migrations
   npm run db:migrate
   
   # Seed the database with initial data
   npm run db:seed
   ```

5. **Start the development server**
   ```bash
   npm run dev
   ```

The API will be available at `http://localhost:5000`

## API Documentation

### Authentication Endpoints

- `POST /api/auth/login` - User login
- `POST /api/auth/register` - Student registration
- `GET /api/auth/me` - Get current user
- `POST /api/auth/change-password` - Change password
- `POST /api/auth/logout` - Logout

### User Management

- `GET /api/users` - Get all users (Admin only)
- `GET /api/users/:id` - Get user by ID
- `PUT /api/users/:id` - Update user
- `DELETE /api/users/:id` - Delete user (Admin only)
- `GET /api/users/my/profile` - Get current user profile

### Course Management

- `GET /api/courses` - Get all courses with filters
- `GET /api/courses/:id` - Get single course
- `POST /api/courses` - Create course (Teacher/Admin)
- `PUT /api/courses/:id` - Update course (Teacher/Admin)
- `DELETE /api/courses/:id` - Delete course (Teacher/Admin)
- `POST /api/courses/:id/purchase` - Purchase course (Student)
- `GET /api/courses/my/enrolled` - Get enrolled courses (Student)

### Quiz System

- `GET /api/quizzes` - Get all quizzes
- `GET /api/quizzes/:id` - Get single quiz
- `POST /api/quizzes` - Create quiz (Teacher/Admin)
- `PUT /api/quizzes/:id` - Update quiz (Teacher/Admin)
- `DELETE /api/quizzes/:id` - Delete quiz (Teacher/Admin)
- `POST /api/quizzes/:id/submit` - Submit quiz attempt (Student)
- `GET /api/quizzes/my/attempts` - Get quiz attempts (Student)

### Financial System

- `GET /api/transactions` - Get user transactions
- `POST /api/transactions/redeem-code` - Redeem financial code (Student)
- `POST /api/transactions/deposit-request` - Submit deposit request (Student)
- `GET /api/transactions/deposit-requests` - Get deposit requests (Admin)
- `PUT /api/transactions/deposit-requests/:id/approve` - Approve deposit (Admin)
- `PUT /api/transactions/deposit-requests/:id/reject` - Reject deposit (Admin)
- `POST /api/transactions/withdrawal-request` - Submit withdrawal request (Teacher)
- `GET /api/transactions/withdrawal-requests` - Get withdrawal requests (Admin)
- `PUT /api/transactions/withdrawal-requests/:id/approve` - Approve withdrawal (Admin)
- `PUT /api/transactions/withdrawal-requests/:id/reject` - Reject withdrawal (Admin)

### Chat System

- `GET /api/chat/conversations` - Get conversations
- `GET /api/chat/conversations/:id/messages` - Get conversation messages
- `POST /api/chat/conversations/:id/messages` - Send message
- `PUT /api/chat/conversations/:id/read` - Mark as read (Admin)
- `POST /api/chat/conversations` - Create conversation (Student)

### File Upload

- `POST /api/upload/course-material` - Upload course material (Teacher/Admin)
- `POST /api/upload/avatar` - Upload user avatar
- `POST /api/upload/deposit-image` - Upload deposit image (Student)

### Admin Management

- `GET /api/admin/categories` - Get course categories
- `POST /api/admin/categories` - Create category
- `PUT /api/admin/categories/:id` - Update category
- `DELETE /api/admin/categories/:id` - Delete category
- `GET /api/admin/subjects` - Get subjects
- `POST /api/admin/subjects` - Create subject
- `PUT /api/admin/subjects/:id` - Update subject
- `DELETE /api/admin/subjects/:id` - Delete subject
- `POST /api/admin/financial-codes/generate` - Generate financial code
- `GET /api/admin/financial-codes` - Get financial codes
- `DELETE /api/admin/financial-codes` - Clear financial codes
- `GET /api/admin/platform-balance` - Get platform balance
- `PUT /api/admin/platform-balance/clear` - Clear platform balance
- `PUT /api/admin/teachers/:id/commission` - Update teacher commission
- `POST /api/admin/teachers/:id/adjust-balance` - Adjust teacher balance

## WebSocket Events

### Client Events
- `join-conversation` - Join a chat conversation
- `leave-conversation` - Leave a chat conversation
- `send-message` - Send a message
- `typing-start` - Start typing indicator
- `typing-stop` - Stop typing indicator

### Server Events
- `joined-conversation` - Confirmation of joining conversation
- `left-conversation` - Confirmation of leaving conversation
- `new-message` - New message received
- `user-typing` - User is typing
- `user-stopped-typing` - User stopped typing
- `conversation-updated` - Conversation updated (Admin only)

## Database Schema

The database includes the following main entities:

- **Users**: Admin, Teacher, Student roles
- **CourseCategories**: Course categories with multilingual names
- **Subjects**: Subjects belonging to categories
- **Courses**: Courses with materials and quizzes
- **CourseMaterials**: Course content (videos, documents, PDFs)
- **Quizzes**: Interactive quizzes with questions
- **QuizQuestions**: Individual quiz questions
- **Enrollments**: Student course enrollments
- **CourseProgress**: Student progress tracking
- **QuizAttempts**: Student quiz attempts
- **Transactions**: Financial transactions
- **FinancialCodes**: Redeemable financial codes
- **DepositRequests**: Student deposit requests
- **WithdrawalRequests**: Teacher withdrawal requests
- **ChatConversations**: Chat conversations
- **ChatMessages**: Individual chat messages
- **PlatformBalance**: Platform financial balance

## Security Features

- JWT-based authentication
- Role-based access control
- Password hashing with bcrypt
- Rate limiting
- CORS protection
- Helmet security headers
- Input validation with express-validator
- File upload restrictions

## Development Scripts

- `npm run dev` - Start development server with hot reload
- `npm run build` - Build for production
- `npm start` - Start production server
- `npm run db:migrate` - Run database migrations
- `npm run db:generate` - Generate Prisma client
- `npm run db:studio` - Open Prisma Studio
- `npm run db:seed` - Seed database with initial data

## Production Deployment

### Environment Setup

1. Set `NODE_ENV=production`
2. Use a production PostgreSQL database
3. Set strong JWT secrets
4. Configure Cloudinary for file storage
5. Set up proper CORS origins
6. Configure rate limiting for production load

### Docker DeploymeDATABASE_URL=https://wvopkxcbxzoutlhlctvp.supabase.co
JWT_SECRDATABASE_URL=https://wvopkxcbxzoutlhlctvp.supabase.co
JWT_SECRET=9e161e0c1cbd5fbd99f4fcaf385bb272058f9fe72835fa6936d7fcdb8cb7cde2
JWT_EXPIRES_IN=7d
CLOUDINARY_CLOUD_NAME=djxtfnmkl
CLOUDINARY_API_KEY=569152561414327
CLOUDINARY_API_SECRET=EMXoIcZLbSzAiI54u4u9TcAQ6PE
FRONTEND_URL=https://rse-academy.vercel.apptgresql://user:password@host:port/database
JWT_SECRET=your-production-jwt-secret
JWT_EXPIRES_IN=7d
CLOUDINARY_CLOUD_NAME=your-cloud-name
CLOUDINARY_API_KEY=your-api-key
CLOUDINARY_API_SECRET=your-api-secret
FRONTEND_URL=https://your-frontend-domain.com
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100
```

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## License

This project is licensed under the MIT License.
