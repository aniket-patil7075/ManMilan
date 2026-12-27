import { Response, Router } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { AuthenticatedRequest, requireAuth } from '../middleware/auth';
import { ApiError } from '../middleware/errorHandler';
import { validateBody } from '../middleware/validate';
import { createNotificationAndPush } from '../services/push.service';

const router = Router();

const sendInterestSchema = z.object({
  receiverId: z.string().min(1),
  message: z.string().max(300).optional(),
});

const respondInterestSchema = z.object({
  status: z.enum(['ACCEPTED', 'DECLINED', 'WITHDRAWN']),
});

router.get('/interests/sent', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  const interests = await prisma.matchInterest.findMany({
    where: { senderId: req.auth!.userId },
    include: {
      receiver: {
        select: {
          id: true,
          isVerified: true,
          profile: true,
        },
      },
    },
    orderBy: { updatedAt: 'desc' },
  });

  res.json({ success: true, data: interests });
});

router.get('/interests/received', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  const interests = await prisma.matchInterest.findMany({
    where: { receiverId: req.auth!.userId },
    include: {
      sender: {
        select: {
          id: true,
          isVerified: true,
          profile: true,
        },
      },
    },
    orderBy: { updatedAt: 'desc' },
  });

  res.json({ success: true, data: interests });
});

router.post(
  '/interests',
  requireAuth,
  validateBody(sendInterestSchema),
  async (req: AuthenticatedRequest, res: Response) => {
    const { receiverId, message } = req.body as z.infer<typeof sendInterestSchema>;

    if (receiverId === req.auth!.userId) {
      throw new ApiError(400, 'You cannot send an interest to yourself');
    }

    const receiver = await prisma.user.findUnique({
      where: { id: receiverId },
      select: { id: true, isActive: true, isBanned: true },
    });

    if (!receiver || !receiver.isActive || receiver.isBanned) {
      throw new ApiError(404, 'Target profile is unavailable');
    }

    const existingBlock = await prisma.report.findFirst({
      where: {
        reason: 'BLOCKED_USER',
        status: 'OPEN',
        OR: [
          { reporterId: req.auth!.userId, reportedUserId: receiverId },
          { reporterId: receiverId, reportedUserId: req.auth!.userId },
        ],
      },
    });

    if (existingBlock) {
      throw new ApiError(403, 'Cannot send interest because a block is active');
    }

    const senderProfile = await prisma.profile.findUnique({
      where: { userId: req.auth!.userId },
      select: { displayName: true },
    });

    const interest = await prisma.matchInterest.upsert({
      where: {
        senderId_receiverId: {
          senderId: req.auth!.userId,
          receiverId,
        },
      },
      update: {
        status: 'PENDING',
        message: message ?? null,
      },
      create: {
        senderId: req.auth!.userId,
        receiverId,
        message: message ?? null,
      },
    });

    await createNotificationAndPush({
      userId: receiverId,
      type: 'INTEREST_RECEIVED',
      title: 'New Interest Received',
      body: `${senderProfile?.displayName || 'Someone'} expressed interest in your profile.`,
      data: { interestId: interest.id, senderId: req.auth!.userId },
    });

    res.status(201).json({ success: true, data: interest });
  }
);

router.patch(
  '/interests/:id',
  requireAuth,
  validateBody(respondInterestSchema),
  async (req: AuthenticatedRequest, res: Response) => {
    const interestId = String(req.params.id);
    const { status } = req.body as z.infer<typeof respondInterestSchema>;

    const interest = await prisma.matchInterest.findUnique({
      where: { id: interestId },
    });

    if (!interest) {
      throw new ApiError(404, 'Interest request not found');
    }

    if (status === 'WITHDRAWN' && interest.senderId !== req.auth!.userId) {
      throw new ApiError(403, 'Only the sender can withdraw an interest');
    }

    if (
      (status === 'ACCEPTED' || status === 'DECLINED') &&
      interest.receiverId !== req.auth!.userId
    ) {
      throw new ApiError(403, 'Only the receiver can accept or decline an interest');
    }

    const updated = await prisma.matchInterest.update({
      where: { id: interest.id },
      data: { status },
    });

    if (status === 'ACCEPTED') {
      const [p1, p2] = [interest.senderId, interest.receiverId].sort();
      await prisma.conversation.upsert({
        where: {
          participantOneId_participantTwoId: {
            participantOneId: p1,
            participantTwoId: p2,
          },
        },
        update: {},
        create: {
          participantOneId: p1,
          participantTwoId: p2,
        },
      });

      const receiverProfile = await prisma.profile.findUnique({
        where: { userId: interest.receiverId },
        select: { displayName: true },
      });

      await createNotificationAndPush({
        userId: interest.senderId,
        type: 'INTEREST_ACCEPTED',
        title: 'Interest Accepted!',
        body: `${receiverProfile?.displayName || 'A member'} accepted your interest. Start chatting now!`,
        data: { interestId: interest.id, partnerId: interest.receiverId },
      });
    }

    res.json({ success: true, data: updated });
  }
);

router.get('/shortlist', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  const list = await prisma.shortlist.findMany({
    where: { userId: req.auth!.userId },
    include: {
      target: {
        select: {
          id: true,
          isVerified: true,
          profile: true,
        },
      },
    },
    orderBy: { createdAt: 'desc' },
  });

  res.json({ success: true, data: list });
});

router.post(
  '/shortlist/:targetUserId',
  requireAuth,
  async (req: AuthenticatedRequest, res: Response) => {
    const targetUserId = String(req.params.targetUserId);

    const existing = await prisma.shortlist.findUnique({
      where: {
        userId_targetUserId: {
          userId: req.auth!.userId,
          targetUserId,
        },
      },
    });

    if (existing) {
      await prisma.shortlist.delete({ where: { id: existing.id } });
      res.json({ success: true, shortlisted: false });
      return;
    }

    await prisma.shortlist.create({
      data: {
        userId: req.auth!.userId,
        targetUserId,
      },
    });

    res.status(201).json({ success: true, shortlisted: true });
  }
);

router.get('/ignored', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  const list = await prisma.ignoredProfile.findMany({
    where: { userId: req.auth!.userId },
    include: {
      target: {
        select: {
          id: true,
          isVerified: true,
          profile: true,
        },
      },
    },
    orderBy: { createdAt: 'desc' },
  });

  res.json({ success: true, data: list });
});

router.post(
  '/ignore/:targetUserId',
  requireAuth,
  async (req: AuthenticatedRequest, res: Response) => {
    const targetUserId = String(req.params.targetUserId);
    const currentUserId = req.auth!.userId;

    if (targetUserId === currentUserId) {
      throw new ApiError(400, 'You cannot ignore your own profile');
    }

    const record = await prisma.ignoredProfile.upsert({
      where: {
        userId_targetUserId: {
          userId: currentUserId,
          targetUserId,
        },
      },
      update: {},
      create: {
        userId: currentUserId,
        targetUserId,
      },
    });

    res.status(201).json({
      success: true,
      ignored: true,
      data: record,
    });
  }
);

router.delete(
  '/ignore/:targetUserId',
  requireAuth,
  async (req: AuthenticatedRequest, res: Response) => {
    const targetUserId = String(req.params.targetUserId);
    await prisma.ignoredProfile.deleteMany({
      where: {
        userId: req.auth!.userId,
        targetUserId,
      },
    });

    res.json({ success: true, ignored: false });
  }
);

router.delete('/ignore', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  await prisma.ignoredProfile.deleteMany({
    where: { userId: req.auth!.userId },
  });

  res.json({ success: true, message: 'Skipped profiles cleared' });
});

export default router;
