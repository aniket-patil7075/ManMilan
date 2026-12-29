import { Response, Router } from 'express';
import { MessageType } from '@prisma/client';
import multer from 'multer';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { deleteMediaFromSupabase, uploadMediaToSupabase } from '../lib/supabase';
import { AuthenticatedRequest, requireAuth } from '../middleware/auth';
import { ApiError } from '../middleware/errorHandler';
import { validateBody } from '../middleware/validate';
import { sendPushToUsers } from '../services/push.service';

const router = Router();

const MAX_CHAT_ATTACHMENT_BYTES = 15 * 1024 * 1024;
const ALLOWED_DOC_MIMES = new Set([
  'application/pdf',
  'text/plain',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
]);

const attachmentUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_CHAT_ATTACHMENT_BYTES },
  fileFilter: (_req, file, cb) => {
    const mime = (file.mimetype || '').toLowerCase();
    const isAllowed =
      mime.startsWith('image/') ||
      mime.startsWith('audio/') ||
      ALLOWED_DOC_MIMES.has(mime) ||
      mime === 'application/octet-stream';
    if (!isAllowed) {
      cb(new ApiError(400, 'Unsupported file type for chat attachment'));
      return;
    }
    cb(null, true);
  },
});

const sendMessageSchema = z.object({
  content: z.string().min(1).max(2000),
});

const ensureConversationSchema = z.object({
  partnerUserId: z.string().min(1),
});

function resolveAttachmentType(mimeType: string, requestedType?: string): MessageType {
  const normalizedReq = typeof requestedType === 'string' ? requestedType.toUpperCase() : '';
  const mime = mimeType.toLowerCase();

  if (normalizedReq === 'AUDIO' || mime.startsWith('audio/')) {
    return MessageType.AUDIO;
  }
  if (normalizedReq === 'IMAGE' || mime.startsWith('image/')) {
    return MessageType.IMAGE;
  }
  return MessageType.DOCUMENT;
}

function defaultAttachmentLabel(
  type: MessageType,
  originalName: string
): string {
  if (type === MessageType.IMAGE) return '📷 Photo';
  if (type === MessageType.AUDIO) return '🎤 Voice message';
  return `📄 ${originalName}`;
}

async function createAndNotifyConversationMessage(params: {
  conversationId: string;
  senderId: string;
  content: string;
  type?: MessageType;
  attachmentUrl?: string | null;
  storagePath?: string | null;
  attachmentName?: string | null;
  attachmentMime?: string | null;
  attachmentSize?: number | null;
  durationMs?: number | null;
}) {
  const { conversationId, senderId, content } = params;

  const conversation = await prisma.conversation.findUnique({
    where: { id: conversationId },
  });

  if (
    !conversation ||
    (conversation.participantOneId !== senderId && conversation.participantTwoId !== senderId)
  ) {
    throw new ApiError(404, 'Conversation not found');
  }

  const recipientId =
    conversation.participantOneId === senderId
      ? conversation.participantTwoId
      : conversation.participantOneId;

  const existingBlock = await prisma.report.findFirst({
    where: {
      reason: 'BLOCKED_USER',
      status: 'OPEN',
      OR: [
        { reporterId: senderId, reportedUserId: recipientId },
        { reporterId: recipientId, reportedUserId: senderId },
      ],
    },
  });

  if (existingBlock) {
    throw new ApiError(403, 'Messaging is unavailable because a block is active');
  }

  const [isRecipientMutedSender, senderProfile, senderUser, recipientProfile] = await Promise.all([
    prisma.mutedUser.findUnique({
      where: {
        userId_mutedUserId: {
          userId: recipientId,
          mutedUserId: senderId,
        },
      },
      select: { id: true },
    }),
    prisma.profile.findUnique({
      where: { userId: senderId },
      select: { displayName: true },
    }),
    prisma.user.findUnique({
      where: { id: senderId },
      select: { isVerified: true },
    }),
    prisma.profile.findUnique({
      where: { userId: recipientId },
      select: { messageAlerts: true, verifiedMessagesOnly: true },
    }),
  ]);

  if (recipientProfile?.verifiedMessagesOnly && !senderUser?.isVerified) {
    throw new ApiError(403, 'This member only accepts messages from verified profiles');
  }

  const shouldNotifyRecipient =
    !isRecipientMutedSender && (recipientProfile?.messageAlerts ?? true);

  const pushTitle = senderProfile?.displayName
    ? `Message from ${senderProfile.displayName}`
    : 'New Message';
  const previewBody = content.trim().slice(0, 100);

  const message = await prisma.$transaction(async tx => {
    const created = await tx.message.create({
      data: {
        conversationId,
        senderId,
        content: content.trim(),
        type: params.type ?? MessageType.TEXT,
        attachmentUrl: params.attachmentUrl ?? null,
        storagePath: params.storagePath ?? null,
        attachmentName: params.attachmentName ?? null,
        attachmentMime: params.attachmentMime ?? null,
        attachmentSize: params.attachmentSize ?? null,
        durationMs: params.durationMs ?? null,
      },
    });

    await tx.conversation.update({
      where: { id: conversationId },
      data: { lastMessageAt: new Date() },
    });

    if (shouldNotifyRecipient) {
      await tx.notification.create({
        data: {
          userId: recipientId,
          type: 'MESSAGE',
          title: pushTitle,
          body: previewBody,
          data: { conversationId, senderId },
        },
      });
    }

    return created;
  });

  if (shouldNotifyRecipient) {
    void sendPushToUsers({
      userIds: [recipientId],
      title: pushTitle,
      body: previewBody,
      data: { type: 'MESSAGE', conversationId, senderId },
    }).catch(() => {});
  }

  return message;
}

async function cleanupStoredAttachments(paths: Array<string | null | undefined>): Promise<void> {
  const validPaths = paths.filter((p): p is string => Boolean(p));
  if (validPaths.length === 0) return;
  await Promise.allSettled(validPaths.map(p => deleteMediaFromSupabase(p)));
}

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
            select: {
              displayName: true,
              avatarUrl: true,
              isOnline: true,
              showOnlineStatus: true,
              occupation: true,
            },
          },
        },
      },
      participantTwo: {
        select: {
          id: true,
          isVerified: true,
          profile: {
            select: {
              displayName: true,
              avatarUrl: true,
              isOnline: true,
              showOnlineStatus: true,
              occupation: true,
            },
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

  const blockRows = await prisma.report.findMany({
    where: {
      reason: 'BLOCKED_USER',
      status: 'OPEN',
      OR: [{ reporterId: userId }, { reportedUserId: userId }],
    },
    select: { reporterId: true, reportedUserId: true },
  });
  const blockedByMeSet = new Set(
    blockRows.filter(b => b.reporterId === userId).map(b => b.reportedUserId)
  );
  const blockedAnySet = new Set(
    blockRows.flatMap(b => [b.reporterId, b.reportedUserId]).filter(uid => uid !== userId)
  );

  const formatted = conversations.map(conv => {
    const partner = conv.participantOneId === userId ? conv.participantTwo : conv.participantOne;
    const isBlocked = blockedAnySet.has(partner.id);
    const partnerVisibleOnline = Boolean(
      !isBlocked && partner.profile?.isOnline && partner.profile?.showOnlineStatus
    );

    return {
      id: conv.id,
      lastMessageAt: conv.lastMessageAt,
      lastMessage: conv.messages[0] || null,
      partner: {
        ...partner,
        profile: partner.profile
          ? {
              displayName: partner.profile.displayName,
              avatarUrl: partner.profile.avatarUrl,
              isOnline: partnerVisibleOnline,
              occupation: partner.profile.occupation,
            }
          : null,
      },
      isBlockedByMe: blockedByMeSet.has(partner.id),
      isBlocked,
    };
  });

  res.json({ success: true, data: formatted });
});

router.post(
  '/conversations',
  requireAuth,
  validateBody(ensureConversationSchema),
  async (req: AuthenticatedRequest, res: Response) => {
    const userId = req.auth!.userId;
    const { partnerUserId } = req.body as z.infer<typeof ensureConversationSchema>;

    if (partnerUserId === userId) {
      throw new ApiError(400, 'Cannot create a conversation with yourself');
    }

    const partnerUser = await prisma.user.findUnique({
      where: { id: partnerUserId },
      select: {
        id: true,
        isVerified: true,
        profile: {
          select: {
            displayName: true,
            avatarUrl: true,
            isOnline: true,
            showOnlineStatus: true,
            occupation: true,
          },
        },
      },
    });

    if (!partnerUser) {
      throw new ApiError(404, 'User not found');
    }

    const [p1, p2] = [userId, partnerUserId].sort();
    let conversation = await prisma.conversation.findUnique({
      where: {
        participantOneId_participantTwoId: {
          participantOneId: p1,
          participantTwoId: p2,
        },
      },
      include: {
        messages: {
          orderBy: { createdAt: 'desc' },
          take: 1,
        },
      },
    });

    const blockRows = await prisma.report.findMany({
      where: {
        reason: 'BLOCKED_USER',
        status: 'OPEN',
        OR: [
          { reporterId: userId, reportedUserId: partnerUserId },
          { reporterId: partnerUserId, reportedUserId: userId },
        ],
      },
      select: { reporterId: true },
    });

    const isBlocked = blockRows.length > 0;
    const isBlockedByMe = blockRows.some(b => b.reporterId === userId);

    if (!conversation) {
      if (isBlocked) {
        throw new ApiError(403, 'Messaging is unavailable because a block is active');
      }
      conversation = await prisma.conversation.create({
        data: {
          participantOneId: p1,
          participantTwoId: p2,
        },
        include: {
          messages: {
            orderBy: { createdAt: 'desc' },
            take: 1,
          },
        },
      });
    }

    const partnerVisibleOnline = Boolean(
      !isBlocked && partnerUser.profile?.isOnline && partnerUser.profile?.showOnlineStatus
    );

    res.status(200).json({
      success: true,
      data: {
        id: conversation.id,
        lastMessageAt: conversation.lastMessageAt,
        lastMessage: conversation.messages[0] || null,
        partner: {
          id: partnerUser.id,
          isVerified: partnerUser.isVerified,
          profile: partnerUser.profile
            ? {
                displayName: partnerUser.profile.displayName,
                avatarUrl: partnerUser.profile.avatarUrl,
                isOnline: partnerVisibleOnline,
                occupation: partnerUser.profile.occupation,
              }
            : null,
        },
        isBlockedByMe,
        isBlocked,
      },
    });
  }
);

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

    const message = await createAndNotifyConversationMessage({
      conversationId,
      senderId: userId,
      content,
      type: MessageType.TEXT,
    });

    res.status(201).json({ success: true, data: message });
  }
);

router.post(
  '/conversations/:id/attachments',
  requireAuth,
  attachmentUpload.single('file'),
  async (req: AuthenticatedRequest, res: Response) => {
    const conversationId = String(req.params.id);
    const userId = req.auth!.userId;

    if (!req.file) {
      throw new ApiError(400, 'Attachment file is required');
    }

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

    const existingBlock = await prisma.report.findFirst({
      where: {
        reason: 'BLOCKED_USER',
        status: 'OPEN',
        OR: [
          { reporterId: userId, reportedUserId: recipientId },
          { reporterId: recipientId, reportedUserId: userId },
        ],
      },
      select: { id: true },
    });

    if (existingBlock) {
      throw new ApiError(403, 'Messaging is unavailable because a block is active');
    }

    const originalName = req.file.originalname || 'attachment';
    const mimeType = req.file.mimetype || 'application/octet-stream';
    const requestedType = typeof req.body?.type === 'string' ? req.body.type : undefined;
    const messageType = resolveAttachmentType(mimeType, requestedType);

    const rawDuration = Number(req.body?.durationMs);
    const durationMs =
      Number.isFinite(rawDuration) && rawDuration > 0 ? Math.round(rawDuration) : null;

    const caption =
      typeof req.body?.caption === 'string' && req.body.caption.trim().length > 0
        ? req.body.caption.trim().slice(0, 1000)
        : '';

    const uploaded = await uploadMediaToSupabase(
      req.file.buffer,
      originalName,
      mimeType,
      'chat-attachments'
    );

    const message = await createAndNotifyConversationMessage({
      conversationId,
      senderId: userId,
      content: caption || defaultAttachmentLabel(messageType, originalName),
      type: messageType,
      attachmentUrl: uploaded.url,
      storagePath: uploaded.storagePath,
      attachmentName: originalName,
      attachmentMime: mimeType,
      attachmentSize: req.file.size,
      durationMs,
    });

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

router.delete(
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

    const storedMessages = await prisma.message.findMany({
      where: { conversationId, storagePath: { not: null } },
      select: { storagePath: true },
    });

    await prisma.message.deleteMany({
      where: { conversationId },
    });

    void cleanupStoredAttachments(storedMessages.map(m => m.storagePath));

    res.json({ success: true, message: 'Chat history cleared' });
  }
);

router.delete(
  '/conversations/:id/messages/:messageId',
  requireAuth,
  async (req: AuthenticatedRequest, res: Response) => {
    const conversationId = String(req.params.id);
    const messageId = String(req.params.messageId);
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

    const message = await prisma.message.findFirst({
      where: { id: messageId, conversationId },
    });

    if (!message) {
      throw new ApiError(404, 'Message not found');
    }

    await prisma.message.delete({ where: { id: message.id } });
    if (message.storagePath) {
      void cleanupStoredAttachments([message.storagePath]);
    }

    res.json({ success: true, message: 'Message deleted' });
  }
);

router.delete(
  '/conversations/:id',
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

    const storedMessages = await prisma.message.findMany({
      where: { conversationId, storagePath: { not: null } },
      select: { storagePath: true },
    });

    await prisma.conversation.delete({
      where: { id: conversationId },
    });

    void cleanupStoredAttachments(storedMessages.map(m => m.storagePath));

    res.json({ success: true, message: 'Conversation deleted' });
  }
);

export default router;
