import { Response, Router } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { AuthenticatedRequest, requireAuth } from '../middleware/auth';
import { ApiError } from '../middleware/errorHandler';
import { validateBody } from '../middleware/validate';

const router = Router();

const createReportSchema = z.object({
  reportedUserId: z.string().min(1),
  reason: z.string().min(3).max(120),
  details: z.string().max(1000).optional(),
});

const BLOCK_REASON = 'BLOCKED_USER';

async function listBlockedForUser(userId: string) {
  return prisma.report.findMany({
    where: {
      reporterId: userId,
      reason: BLOCK_REASON,
      status: 'OPEN',
    },
    include: {
      reportedUser: {
        select: {
          id: true,
          profile: {
            select: {
              id: true,
              displayName: true,
              fullName: true,
              currentCity: true,
              avatarUrl: true,
            },
          },
        },
      },
    },
    orderBy: { createdAt: 'desc' },
    take: 100,
  });
}

router.get('/blocked', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  const blocked = await listBlockedForUser(req.auth!.userId);
  res.json({ success: true, data: blocked });
});

router.get('/mine', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  const reports = await prisma.report.findMany({
    where: { reporterId: req.auth!.userId, status: 'OPEN' },
    include: {
      reportedUser: {
        select: {
          id: true,
          profile: {
            select: {
              id: true,
              displayName: true,
              fullName: true,
              currentCity: true,
              avatarUrl: true,
            },
          },
        },
      },
    },
    orderBy: { createdAt: 'desc' },
    take: 50,
  });

  res.json({ success: true, data: reports });
});

router.post('/block/:targetUserId', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  const targetUserId = String(req.params.targetUserId);
  const currentUserId = req.auth!.userId;

  if (targetUserId === currentUserId) {
    throw new ApiError(400, 'You cannot block your own account');
  }

  const targetUser = await prisma.user.findUnique({
    where: { id: targetUserId },
    select: { id: true },
  });

  if (!targetUser) {
    throw new ApiError(404, 'User not found');
  }

  const existing = await prisma.report.findFirst({
    where: {
      reporterId: currentUserId,
      reportedUserId: targetUserId,
      reason: BLOCK_REASON,
      status: 'OPEN',
    },
  });

  const blockRecord =
    existing ||
    (await prisma.$transaction(async tx => {
      await tx.shortlist.deleteMany({
        where: {
          OR: [
            { userId: currentUserId, targetUserId },
            { userId: targetUserId, targetUserId: currentUserId },
          ],
        },
      });

      await tx.matchInterest.updateMany({
        where: {
          OR: [
            { senderId: currentUserId, receiverId: targetUserId },
            { senderId: targetUserId, receiverId: currentUserId },
          ],
          status: { in: ['PENDING', 'ACCEPTED'] },
        },
        data: { status: 'DECLINED' },
      });

      return tx.report.create({
        data: {
          reporterId: currentUserId,
          reportedUserId: targetUserId,
          reason: BLOCK_REASON,
          details:
            typeof req.body?.details === 'string'
              ? req.body.details.trim()
              : 'Blocked by user',
        },
      });
    }));

  res.status(201).json({
    success: true,
    message: 'User blocked successfully',
    data: blockRecord,
  });
});

router.delete('/block/:targetUserId', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  const targetUserId = String(req.params.targetUserId);
  const currentUserId = req.auth!.userId;

  await prisma.report.deleteMany({
    where: {
      reporterId: currentUserId,
      reportedUserId: targetUserId,
      reason: BLOCK_REASON,
    },
  });

  res.json({
    success: true,
    message: 'User unblocked successfully',
  });
});

router.post(
  '/',
  requireAuth,
  validateBody(createReportSchema),
  async (req: AuthenticatedRequest, res: Response) => {
    const { reportedUserId, reason, details } = req.body as z.infer<typeof createReportSchema>;

    if (reportedUserId === req.auth!.userId) {
      throw new ApiError(400, 'You cannot report your own account');
    }

    const report = await prisma.report.create({
      data: {
        reporterId: req.auth!.userId,
        reportedUserId,
        reason: reason.trim(),
        details: details?.trim() ?? null,
      },
    });

    res.status(201).json({
      success: true,
      message: 'Report submitted for safety review',
      data: report,
    });
  }
);

export default router;
