import { Response, Router } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { AuthenticatedRequest, requireAuth } from '../middleware/auth';
import { ApiError } from '../middleware/errorHandler';
import { validateBody } from '../middleware/validate';

const router = Router();

const sendMessageSchema = z.object({
  content: z.string().min(1).max(2000),
});

router.get('/conversations', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  const userId = req.auth!.userId;

  const conversations = await prisma.conversation.findMany({
    where: {
      OR: [{ participantOneId: userId }, { participantTwoId: userId }],
    },
    include: {
      participantOne: {
        select: {
          id: true,
          isVerified: true,
          profile: {
            select: { displayName: true, avatarUrl: true, isOnline: true, occupation: true },
          },
        },
      },
      participantTwo: {
        select: {
          id: true,
          isVerified: true,
          profile: {
            select: { displayName: true, avatarUrl: true, isOnline: true, occupation: true },
          },
        },
      },
      messages: {
        orderBy: { createdAt: 'desc' },
        take: 1,
      },
    },
    orderBy: { lastMessageAt: 'desc' },
  });

  const formatted = conversations.map(conv => {
    const partner = conv.participantOneId === userId ? conv.participantTwo : conv.participantOne;
    return {
      id: conv.id,
      lastMessageAt: conv.lastMessageAt,
      lastMessage: conv.messages[0] || null,
      partner,
    };
  });

  res.json({ success: true, data: formatted });
});

router.get(
  '/conversations/:id/messages',
  requireAuth,
  async (req: AuthenticatedRequest, res: Response) => {
    const conversationId = String(req.params.id);
    const userId = req.auth!.userId;

    const conversation = await prisma.conversation.findUnique({
      where: { id: conversationId },
    });

    if (
      !conversation ||
      (conversation.participantOneId !== userId && conversation.participantTwoId !== userId)
    ) {
      throw new ApiError(404, 'Conversation not found');
    }

    const messages = await prisma.message.findMany({
      where: { conversationId },
      orderBy: { createdAt: 'asc' },
      take: 100,
    });

    res.json({ success: true, data: messages });
  }
);

router.post(
  '/conversations/:id/messages',
  requireAuth,
  validateBody(sendMessageSchema),
  async (req: AuthenticatedRequest, res: Response) => {
    const conversationId = String(req.params.id);
    const userId = req.auth!.userId;
    const { content } = req.body as z.infer<typeof sendMessageSchema>;

    const conversation = await prisma.conversation.findUnique({
      where: { id: conversationId },
    });

    if (
      !conversation ||
      (conversation.participantOneId !== userId && conversation.participantTwoId !== userId)
    ) {
      throw new ApiError(404, 'Conversation not found');
    }

    const recipientId =
      conversation.participantOneId === userId
        ? conversation.participantTwoId
        : conversation.participantOneId;

    const [message] = await prisma.$transaction([
      prisma.message.create({
        data: {
          conversationId,
          senderId: userId,
          content: content.trim(),
        },
      }),
      prisma.conversation.update({
        where: { id: conversationId },
        data: { lastMessageAt: new Date() },
      }),
      prisma.notification.create({
        data: {
          userId: recipientId,
          type: 'MESSAGE',
          title: 'New Message',
          body: content.trim().slice(0, 100),
          data: { conversationId, senderId: userId },
        },
      }),
    ]);

    res.status(201).json({ success: true, data: message });
  }
);

router.patch(
  '/conversations/:id/read',
  requireAuth,
  async (req: AuthenticatedRequest, res: Response) => {
    const conversationId = String(req.params.id);
    const userId = req.auth!.userId;

    await prisma.message.updateMany({
      where: {
        conversationId,
        senderId: { not: userId },
        isRead: false,
      },
      data: {
        isRead: true,
        readAt: new Date(),
      },
    });

    res.json({ success: true, message: 'Messages marked as read' });
  }
);

export default router;
