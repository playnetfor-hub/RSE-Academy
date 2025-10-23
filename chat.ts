import { Router } from 'express';
import { PrismaClient } from '@prisma/client';

const router = Router();
const prisma = new PrismaClient();

// Health check endpoint
router.get('/health', (req, res) => {
  res.json({ status: 'OK', service: 'chat' });
});

// Get conversations for a user
router.get('/conversations/:userId', async (req, res) => {
  try {
    const { userId } = req.params;

    const conversations = await prisma.chatConversation.findMany({
      where: {
        OR: [
          { userId },
          { assignedToAdminId: userId }
        ]
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            avatar: true
          }
        },
        assignedToAdmin: {
          select: {
            id: true,
            name: true,
            avatar: true
          }
        },
        messages: {
          take: 1,
          orderBy: {
            createdAt: 'desc'
          },
          include: {
            sender: {
              select: {
                id: true,
                name: true,
                avatar: true
              }
            }
          }
        }
      },
      orderBy: {
        updatedAt: 'desc'
      }
    });

    res.json({
      success: true,
      data: conversations
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to fetch conversations'
    });
  }
});

// Get messages for a conversation
router.get('/messages/:conversationId', async (req, res) => {
  try {
    const { conversationId } = req.params;

    const messages = await prisma.chatMessage.findMany({
      where: { conversationId },
      include: {
        sender: {
          select: {
            id: true,
            name: true,
            avatar: true,
            role: true
          }
        }
      },
      orderBy: {
        createdAt: 'asc'
      }
    });

    res.json({
      success: true,
      data: messages
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to fetch messages'
    });
  }
});

// Create new conversation
router.post('/conversations', async (req, res) => {
  try {
    const { userId, subject } = req.body;

    const conversation = await prisma.chatConversation.create({
      data: {
        userId,
        subject: subject || 'General Inquiry'
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            avatar: true
          }
        }
      }
    });

    res.status(201).json({
      success: true,
      message: 'Conversation created successfully',
      data: conversation
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to create conversation'
    });
  }
});

// Send message
router.post('/messages', async (req, res) => {
  try {
    const { conversationId, senderId, content, type = 'TEXT' } = req.body;

    const message = await prisma.chatMessage.create({
      data: {
        conversationId,
        senderId,
        content,
        type: type as any,
        readBy: [senderId]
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

    res.status(201).json({
      success: true,
      message: 'Message sent successfully',
      data: message
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to send message'
    });
  }
});

// Mark messages as read
router.put('/messages/:messageId/read', async (req, res) => {
  try {
    const { messageId } = req.params;
    const { userId } = req.body;

    const message = await prisma.chatMessage.findUnique({
      where: { id: messageId }
    });

    if (!message) {
      return res.status(404).json({
        success: false,
        message: 'Message not found'
      });
    }

    const updatedMessage = await prisma.chatMessage.update({
      where: { id: messageId },
      data: {
        readBy: {
          push: userId
        }
      }
    });

    res.json({
      success: true,
      message: 'Message marked as read',
      data: updatedMessage
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to mark message as read'
    });
  }
});

export default router;