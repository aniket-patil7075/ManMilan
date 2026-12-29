import { Response, Router } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { AuthenticatedRequest, requireAdmin, requireAuth } from '../middleware/auth';
import { ApiError } from '../middleware/errorHandler';
import { validateBody } from '../middleware/validate';
import { sendPushToUsers } from '../services/push.service';

const router = Router();

router.use(requireAuth, requireAdmin);

const verifyUserSchema = z.object({
  isVerified: z.boolean(),
});

const statusUpdateSchema = z.object({
  isBanned: z.boolean().optional(),
  isActive: z.boolean().optional(),
  isSpotlight: z.boolean().optional(),
});

const reportActionSchema = z.object({
  status: z.enum(['OPEN', 'REVIEWING', 'RESOLVED', 'DISMISSED']),
  adminNote: z.string().max(500).optional(),
  banReportedUser: z.boolean().optional(),
});

const broadcastSchema = z.object({
  title: z.string().min(3).max(120),
  body: z.string().min(5).max(500),
});

const supportTicketActionSchema = z.object({
  status: z.enum(['OPEN', 'IN_PROGRESS', 'RESOLVED', 'CLOSED']),
  adminNote: z.string().max(1000).optional(),
});

router.get('/dashboard', async (_req: AuthenticatedRequest, res: Response) => {
  const [
    totalUsers,
    verifiedUsers,
    bannedUsers,
    totalInterests,
    acceptedMatches,
    openReports,
    totalMessages,
    recentUsers,
    profilesByGender,
  ] = await Promise.all([
    prisma.user.count({ where: { role: 'USER' } }),
    prisma.user.count({ where: { role: 'USER', isVerified: true } }),
    prisma.user.count({ where: { role: 'USER', isBanned: true } }),
    prisma.matchInterest.count(),
    prisma.matchInterest.count({ where: { status: 'ACCEPTED' } }),
    prisma.report.count({ where: { status: { in: ['OPEN', 'REVIEWING'] } } }),
    prisma.message.count(),
    prisma.user.findMany({
      where: { role: 'USER' },
      orderBy: { createdAt: 'desc' },
      take: 6,
      select: {
        id: true,
        email: true,
        phone: true,
        isVerified: true,
        isBanned: true,
        createdAt: true,
        profile: {
          select: {
            profileCode: true,
            displayName: true,
            occupation: true,
            currentCity: true,
            avatarUrl: true,
            completenessScore: true,
          },
        },
      },
    }),
    prisma.profile.groupBy({
      by: ['gender'],
      _count: { _all: true },
    }),
  ]);

  res.json({
    success: true,
    data: {
      metrics: {
        totalUsers,
        verifiedUsers,
        pendingVerification: Math.max(0, totalUsers - verifiedUsers),
        bannedUsers,
        totalInterests,
        acceptedMatches,
        openReports,
        totalMessages,
      },
      profilesByGender: profilesByGender.map(row => ({
        gender: row.gender,
        count: row._count._all,
      })),
      recentUsers,
    },
  });
});

router.get('/users', async (req: AuthenticatedRequest, res: Response) => {
  const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
  const filter = typeof req.query.filter === 'string' ? req.query.filter : 'all';

  const users = await prisma.user.findMany({
    where: {
      role: 'USER',
      ...(filter === 'verified' ? { isVerified: true } : {}),
      ...(filter === 'unverified' ? { isVerified: false } : {}),
      ...(filter === 'banned' ? { isBanned: true } : {}),
      ...(filter === 'spotlight' ? { profile: { isSpotlight: true } } : {}),
      ...(search
        ? {
            OR: [
              { email: { contains: search, mode: 'insensitive' } },
              { phone: { contains: search, mode: 'insensitive' } },
              {
                profile: {
                  OR: [
                    { displayName: { contains: search, mode: 'insensitive' } },
                    { profileCode: { contains: search, mode: 'insensitive' } },
                    { currentCity: { contains: search, mode: 'insensitive' } },
                    { occupation: { contains: search, mode: 'insensitive' } },
                  ],
                },
              },
            ],
          }
        : {}),
    },
    select: {
      id: true,
      email: true,
      phone: true,
      isVerified: true,
      isEmailVerified: true,
      isPhoneVerified: true,
      isActive: true,
      isBanned: true,
      lastActiveAt: true,
      createdAt: true,
      profile: {
        include: { photos: { orderBy: { sortOrder: 'asc' } } },
      },
    },
    orderBy: { createdAt: 'desc' },
    take: 100,
  });

  res.json({ success: true, data: users });
});

router.get('/users/:id', async (req: AuthenticatedRequest, res: Response) => {
  const userId = String(req.params.id);

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      email: true,
      phone: true,
      role: true,
      isVerified: true,
      isEmailVerified: true,
      isPhoneVerified: true,
      isActive: true,
      isBanned: true,
      lastActiveAt: true,
      createdAt: true,
      profile: { include: { photos: true } },
      _count: {
        select: {
          sentInterests: true,
          receivedInterests: true,
          reportsReceived: true,
        },
      },
    },
  });

  if (!user) {
    throw new ApiError(404, 'User not found');
  }

  res.json({ success: true, data: user });
});

router.patch(
  '/users/:id/verify',
  validateBody(verifyUserSchema),
  async (req: AuthenticatedRequest, res: Response) => {
    const userId = String(req.params.id);
    const { isVerified } = req.body as z.infer<typeof verifyUserSchema>;

    const updated = await prisma.user.update({
      where: { id: userId },
      data: { isVerified },
      select: { id: true, isVerified: true },
    });

    await prisma.notification.create({
      data: {
        userId,
        type: 'SYSTEM',
        title: isVerified ? 'Profile Verified!' : 'Verification Status Updated',
        body: isVerified
          ? 'Congratulations! Your ManMilan profile has been verified by our trust team.'
          : 'Your profile verification badge was removed pending re-verification.',
      },
    });

    res.json({ success: true, data: updated });
  }
);

router.patch(
  '/users/:id/status',
  validateBody(statusUpdateSchema),
  async (req: AuthenticatedRequest, res: Response) => {
    const userId = String(req.params.id);
    const { isBanned, isActive, isSpotlight } = req.body as z.infer<typeof statusUpdateSchema>;

    const user = await prisma.user.update({
      where: { id: userId },
      data: {
        ...(isBanned !== undefined ? { isBanned } : {}),
        ...(isActive !== undefined ? { isActive } : {}),
        ...(isSpotlight !== undefined
          ? {
              profile: {
                update: { isSpotlight },
              },
            }
          : {}),
      },
      include: { profile: true },
    });

    res.json({ success: true, data: user });
  }
);

router.get('/matches', async (req: AuthenticatedRequest, res: Response) => {
  const status = typeof req.query.status === 'string' ? req.query.status : 'ALL';

  const matches = await prisma.matchInterest.findMany({
    where:
      status !== 'ALL'
        ? { status: status as 'PENDING' | 'ACCEPTED' | 'DECLINED' | 'WITHDRAWN' }
        : undefined,
    include: {
      sender: {
        select: {
          id: true,
          isVerified: true,
          profile: {
            select: { displayName: true, profileCode: true, avatarUrl: true, currentCity: true },
          },
        },
      },
      receiver: {
        select: {
          id: true,
          isVerified: true,
          profile: {
            select: { displayName: true, profileCode: true, avatarUrl: true, currentCity: true },
          },
        },
      },
    },
    orderBy: { updatedAt: 'desc' },
    take: 100,
  });

  res.json({ success: true, data: matches });
});

router.get('/reports', async (req: AuthenticatedRequest, res: Response) => {
  const status = typeof req.query.status === 'string' ? req.query.status : 'ALL';

  const reports = await prisma.report.findMany({
    where:
      status !== 'ALL'
        ? { status: status as 'OPEN' | 'REVIEWING' | 'RESOLVED' | 'DISMISSED' }
        : undefined,
    include: {
      reporter: {
        select: {
          id: true,
          email: true,
          profile: { select: { displayName: true, profileCode: true } },
        },
      },
      reportedUser: {
        select: {
          id: true,
          email: true,
          isBanned: true,
          profile: { select: { displayName: true, profileCode: true, avatarUrl: true } },
        },
      },
    },
    orderBy: { createdAt: 'desc' },
    take: 100,
  });

  res.json({ success: true, data: reports });
});

router.patch(
  '/reports/:id',
  validateBody(reportActionSchema),
  async (req: AuthenticatedRequest, res: Response) => {
    const reportId = String(req.params.id);
    const { status, adminNote, banReportedUser } = req.body as z.infer<typeof reportActionSchema>;

    const report = await prisma.report.update({
      where: { id: reportId },
      data: {
        status,
        ...(adminNote !== undefined ? { adminNote } : {}),
      },
    });

    if (banReportedUser) {
      await prisma.user.update({
        where: { id: report.reportedUserId },
        data: { isBanned: true, isActive: false },
      });
    }

    res.json({ success: true, data: report });
  }
);

router.get('/support-tickets', async (req: AuthenticatedRequest, res: Response) => {
  const status = typeof req.query.status === 'string' ? req.query.status : 'ALL';
  const category = typeof req.query.category === 'string' ? req.query.category : 'ALL';

  const tickets = await prisma.supportTicket.findMany({
    where: {
      ...(status !== 'ALL'
        ? { status: status as 'OPEN' | 'IN_PROGRESS' | 'RESOLVED' | 'CLOSED' }
        : {}),
      ...(category !== 'ALL'
        ? { category: category as 'GENERAL' | 'ACCOUNT' | 'SAFETY' | 'BILLING' | 'BUG' }
        : {}),
    },
    include: {
      user: {
        select: {
          id: true,
          email: true,
          phone: true,
          profile: {
            select: {
              displayName: true,
              profileCode: true,
              avatarUrl: true,
            },
          },
        },
      },
    },
    orderBy: { createdAt: 'desc' },
    take: 100,
  });

  res.json({ success: true, data: tickets });
});

router.patch(
  '/support-tickets/:id',
  validateBody(supportTicketActionSchema),
  async (req: AuthenticatedRequest, res: Response) => {
    const ticketId = String(req.params.id);
    const { status, adminNote } = req.body as z.infer<typeof supportTicketActionSchema>;

    const existing = await prisma.supportTicket.findUnique({
      where: { id: ticketId },
    });

    if (!existing) {
      throw new ApiError(404, 'Support ticket not found');
    }

    const updated = await prisma.supportTicket.update({
      where: { id: ticketId },
      data: {
        status,
        ...(adminNote !== undefined ? { adminNote: adminNote.trim() || null } : {}),
        resolvedAt: status === 'RESOLVED' || status === 'CLOSED' ? new Date() : null,
      },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            phone: true,
            profile: {
              select: {
                displayName: true,
                profileCode: true,
                avatarUrl: true,
              },
            },
          },
        },
      },
    });

    if (status === 'RESOLVED' || adminNote?.trim()) {
      const notifTitle =
        status === 'RESOLVED' ? 'Support Request Resolved' : 'Update on Your Support Request';
      const notifBody =
        adminNote?.trim() || `Your support request "${updated.subject}" has been marked ${status}.`;

      await prisma.notification.create({
        data: {
          userId: updated.userId,
          type: 'SYSTEM',
          title: notifTitle,
          body: notifBody,
          data: { ticketId: updated.id, status: updated.status },
        },
      });

      void sendPushToUsers({
        userIds: [updated.userId],
        title: notifTitle,
        body: notifBody,
        data: { type: 'SYSTEM', ticketId: updated.id },
      }).catch(() => {});
    }

    res.json({ success: true, data: updated });
  }
);

router.post(
  '/notifications/broadcast',
  validateBody(broadcastSchema),
  async (req: AuthenticatedRequest, res: Response) => {
    const { title, body } = req.body as z.infer<typeof broadcastSchema>;

    const activeUsers = await prisma.user.findMany({
      where: { role: 'USER', isActive: true, isBanned: false },
      select: { id: true },
    });

    if (activeUsers.length > 0) {
      await prisma.notification.createMany({
        data: activeUsers.map(u => ({
          userId: u.id,
          type: 'SYSTEM' as const,
          title: title.trim(),
          body: body.trim(),
        })),
      });

      void sendPushToUsers({
        userIds: activeUsers.map(u => u.id),
        title: title.trim(),
        body: body.trim(),
        data: { type: 'SYSTEM' },
      }).catch(() => {});
    }

    res.status(201).json({
      success: true,
      message: `Broadcast sent to ${activeUsers.length} active members`,
      data: { recipients: activeUsers.length },
    });
  }
);

export default router;
