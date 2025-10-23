import { Server, Socket } from 'socket.io';
import jwt from 'jsonwebtoken';
import { PrismaClient } from '@prisma/client';';

const prisma = new PrismaClient();

interface AuthenticatedSocket extends Socket {
  userId?: string;
  userRole?: string;
}

export const setupSocketHandlers = (io: Server) => {
  // Authentication middleware for Socket.IO
  io.use(async (socket: AuthenticatedSocket, next) => {
    try {
      const token = socket.handshake.auth.token || socket.handshake.headers.authorization?.replace('Bearer ', '');
      
      if (!token) {
        return next(new Error('Authentication error: No token provided'));
      }

      const decoded = jwt.verify(token, process.env.JWT_SECRET!) as any;
      
      // Verify user exists and is active
      const user = await prisma.user.findUnique({
        where: { id: decoded.userId },
        select: { id: true, role: true, isActive: true }
      });

      if (!user || !user.isActive) {
        return next(new Error('Authentication error: User not found or inactive'));
      }

      socket.userId = user.id;
      socket.userRole = user.role;
      next();
    } catch (error) {
      next(new Error('Authentication error: Invalid token'));
    }
  });

  io.on('connection', (socket: AuthenticatedSocket) => {
    console.log(`User ${socket.userId} connected to chat`);

    // Join user to their personal room
    socket.join(`user:${socket.userId}`);

    // Join admin users to admin room
    if (socket.userRole === 'ADMIN') {
      socket.join('admin');
    }

    // Handle joining conversation rooms
    socket.on('join_conversation', async (conversationId: string) => {
      try {
        // Verify user has access to this conversation
        const conversation = await prisma.chatConversation.findFirst({
          where: {
            id: conversationId,
            OR: [
              { userId: socket.userId },
              { assignedToAdminId: socket.userId },
              { userId: { in: await getAdminUserIds() } }
            ]
          }
        });

        if (!conversation) {
          socket.emit('error', { message: 'Access denied to conversation' });
          return;
        }

        socket.join(`conversation:${conversationId}`);
        socket.emit('joined_conversation', { conversationId });
      } catch (error) {
        socket.emit('error', { message: 'Failed to join conversation' });
      }
    });

    // Handle leaving conversation rooms
    socket.on('leave_conversation', (conversationId: string) => {
      socket.leave(`conversation:${conversationId}`);
      socket.emit('left_conversation', { conversationId });
    });

    // Handle sending messages
    socket.on('send_message', async (data: { conversationId: string; content: string; type?: string }) => {
      try {
        const { conversationId, content, type = 'TEXT' } = data;

        // Verify user has access to this conversation
        const conversation = await prisma.chatConversation.findFirst({
          where: {
            id: conversationId,
            OR: [
              { userId: socket.userId },
              { assignedToAdminId: socket.userId },
              { userId: { in: await getAdminUserIds() } }
            ]
          }
        });

        if (!conversation) {
          socket.emit('error', { message: 'Access denied to conversation' });
          return;
        }

        // Create message in database
        const message = await prisma.chatMessage.create({
          data: {
            conversationId,
            senderId: socket.userId!,
            content,
            type: type as any,
            readBy: [socket.userId!]
          },
          include: {
            sender: {
              select: {
                id: true,
                name: true,
                avatar: true,
                role: true
              }
            }
          }
        });

        // Emit message to all users in the conversation
        io.to(`conversation:${conversationId}`).emit('new_message', message);

        // Notify admins if it's a user message
        if (socket.userRole !== 'ADMIN') {
          io.to('admin').emit('user_message', {
            conversationId,
            message,
            userId: socket.userId
          });
        }

      } catch (error) {
        socket.emit('error', { message: 'Failed to send message' });
      }
    });

    // Handle typing indicators
    socket.on('typing_start', (conversationId: string) => {
      socket.to(`conversation:${conversationId}`).emit('user_typing', {
        userId: socket.userId,
        conversationId
      });
    });

    socket.on('typing_stop', (conversationId: string) => {
      socket.to(`conversation:${conversationId}`).emit('user_stopped_typing', {
        userId: socket.userId,
        conversationId
      });
    });

    // Handle message read status
    socket.on('mark_as_read', async (data: { conversationId: string; messageId: string }) => {
      try {
        const { conversationId, messageId } = data;

        await prisma.chatMessage.update({
          where: { id: messageId },
          data: {
            readBy: {
              push: socket.userId!
            }
          }
        });

        socket.to(`conversation:${conversationId}`).emit('message_read', {
          messageId,
          readBy: socket.userId
        });

      } catch (error) {
        socket.emit('error', { message: 'Failed to mark message as read' });
      }
    });

    // Handle user status updates
    socket.on('update_status', (status: 'online' | 'away' | 'busy') => {
      socket.broadcast.emit('user_status_update', {
        userId: socket.userId,
        status
      });
    });

    // Handle disconnection
    socket.on('disconnect', () => {
      console.log(`User ${socket.userId} disconnected from chat`);
      
      // Notify others that user went offline
      socket.broadcast.emit('user_offline', {
        userId: socket.userId
      });
    });
  });
};

// Helper function to get admin user IDs
async function getAdminUserIds(): Promise<string[]> {
  const admins = await prisma.user.findMany({
    where: { role: 'ADMIN' },
    select: { id: true }
  });
  return admins.map(admin => admin.id);
}