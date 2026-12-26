import { Response, Router } from 'express';
import { prisma } from '../lib/prisma';
import { AuthenticatedRequest, requireAuth } from '../middleware/auth';
import { ApiError } from '../middleware/errorHandler';

const router = Router();

router.get('/', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  const mutedList = await prisma.mutedUser.findMany({
    where: { userId: req.auth!.userId },
    include: {
      mutedUser: {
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

  res.json({ success: true, data: mutedList });
});

router.post('/:targetUserId', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  const targetUserId = String(req.params.targetUserId);
  const currentUserId = req.auth!.userId;

  if (targetUserId === currentUserId) {
    throw new ApiError(400, 'You cannot mute your own account');
  }

  const targetUser = await prisma.user.findUnique({
    where: { id: targetUserId },
    select: { id: true },
  });

  if (!targetUser) {
    throw new ApiError(404, 'User not found');
  }

  const muted = await prisma.mutedUser.upsert({
    where: {
      userId_mutedUserId: {
        userId: currentUserId,
        mutedUserId: targetUserId,
      },
    },
    update: {},
    create: {
      userId: currentUserId,
      mutedUserId: targetUserId,
    },
    include: {
      mutedUser: {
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
  });

  res.status(201).json({
    success: true,
    message: 'User muted successfully',
    data: muted,
  });
});

router.delete('/:targetUserId', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  const targetUserId = String(req.params.targetUserId);
  const currentUserId = req.auth!.userId;

  await prisma.mutedUser.deleteMany({
    where: {
      userId: currentUserId,
      mutedUserId: targetUserId,
    },
  });

  res.json({
    success: true,
    message: 'User unmuted successfully',
  });
});

export default router;
