import { Response, Router } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { AuthenticatedRequest, requireAdmin, requireAuth } from '../middleware/auth';
import { ApiError } from '../middleware/errorHandler';
import { validateBody } from '../middleware/validate';
import { sendPushToUsers } from '../services/push.service';
import { getOrCreateReferralConfig } from '../services/referral.service';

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

const referralSettingsSchema = z.object({
  isEnabled: z.boolean().optional(),
  referrerRewardAmount: z.number().int().min(0).max(50000).optional(),
  referredRewardAmount: z.number().int().min(0).max(50000).optional(),
});

const referralActionSchema = z.object({
  status: z.enum(['REJECTED']),
  rejectionReason: z.string().max(300).optional(),
});

const DASHBOARD_RANGE_DAYS = {
  '7d': 7,
  '30d': 30,
  '90d': 90,
} as const;

type DashboardRangeKey = keyof typeof DASHBOARD_RANGE_DAYS;

function resolveDashboardRange(raw?: unknown): {
  key: DashboardRangeKey;
  days: number;
  bucketDays: number;
} {
  if (raw === '7d') return { key: '7d', days: 7, bucketDays: 1 };
  if (raw === '90d') return { key: '90d', days: 90, bucketDays: 7 };
  return { key: '30d', days: 30, bucketDays: 2 };
}

function buildTimeSeries(
  days: number,
  bucketDays: number,
  userDates: Date[],
  matchDates: Date[],
  messageDates: Date[],
  subscriptions: Array<{ createdAt: Date; amountPaid: number }>
) {
  const now = new Date();
  const endDay = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1).getTime();
  const startDay = endDay - days * 86_400_000;
  const bucketCount = Math.ceil(days / bucketDays);
  const bucketMs = bucketDays * 86_400_000;

  const buckets = Array.from({ length: bucketCount }, (_, index) => {
    const bucketStart = new Date(startDay + index * bucketMs);
    const label = bucketStart.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
    });
    return {
      label,
      isoDate: bucketStart.toISOString().slice(0, 10),
      signups: 0,
      matches: 0,
      messages: 0,
      revenue: 0,
      _startMs: bucketStart.getTime(),
      _endMs: bucketStart.getTime() + bucketMs,
    };
  });

  const findBucketIndex = (date: Date) => {
    const ts = date.getTime();
    if (ts < startDay || ts >= endDay) return -1;
    const idx = Math.floor((ts - startDay) / bucketMs);
    return Math.min(bucketCount - 1, Math.max(0, idx));
  };

  for (const d of userDates) {
    const idx = findBucketIndex(d);
    if (idx >= 0) buckets[idx].signups += 1;
  }
  for (const d of matchDates) {
    const idx = findBucketIndex(d);
    if (idx >= 0) buckets[idx].matches += 1;
  }
  for (const d of messageDates) {
    const idx = findBucketIndex(d);
    if (idx >= 0) buckets[idx].messages += 1;
  }
  for (const sub of subscriptions) {
    const idx = findBucketIndex(sub.createdAt);
    if (idx >= 0) buckets[idx].revenue += sub.amountPaid;
  }

  return buckets.map(({ _startMs: _s, _endMs: _e, ...rest }) => rest);
}

router.get('/dashboard', async (req: AuthenticatedRequest, res: Response) => {
  const { key: rangeKey, days, bucketDays } = resolveDashboardRange(req.query.range);
  const rangeStart = new Date(Date.now() - days * 86_400_000);
  const todayStart = new Date(Date.now() - 86_400_000);

  const [
    totalUsers,
    verifiedUsers,
    bannedUsers,
    activeLast24h,
    onlineNow,
    totalInterests,
    acceptedMatches,
    pendingInterests,
    declinedInterests,
    openReports,
    reviewingReports,
    resolvedReports,
    openSupportTickets,
    inProgressSupportTickets,
    resolvedSupportTickets,
    totalMessages,
    recentUsers,
    profilesByGender,
    profileAgg,
    topCityRows,
    activeSubscriptions,
    allRevenueAgg,
    periodUsers,
    periodMatches,
    periodMessages,
    periodSubscriptions,
  ] = await Promise.all([
    prisma.user.count({ where: { role: 'USER' } }),
    prisma.user.count({ where: { role: 'USER', isVerified: true } }),
    prisma.user.count({ where: { role: 'USER', isBanned: true } }),
    prisma.user.count({ where: { role: 'USER', lastActiveAt: { gte: todayStart } } }),
    prisma.profile.count({ where: { isOnline: true } }),
    prisma.matchInterest.count(),
    prisma.matchInterest.count({ where: { status: 'ACCEPTED' } }),
    prisma.matchInterest.count({ where: { status: 'PENDING' } }),
    prisma.matchInterest.count({ where: { status: { in: ['DECLINED', 'WITHDRAWN'] } } }),
    prisma.report.count({ where: { status: 'OPEN', reason: { not: 'BLOCKED_USER' } } }),
    prisma.report.count({ where: { status: 'REVIEWING', reason: { not: 'BLOCKED_USER' } } }),
    prisma.report.count({
      where: { status: { in: ['RESOLVED', 'DISMISSED'] }, reason: { not: 'BLOCKED_USER' } },
    }),
    prisma.supportTicket.count({ where: { status: 'OPEN' } }),
    prisma.supportTicket.count({ where: { status: 'IN_PROGRESS' } }),
    prisma.supportTicket.count({ where: { status: { in: ['RESOLVED', 'CLOSED'] } } }),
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
    prisma.profile.aggregate({
      _avg: { completenessScore: true },
    }),
    prisma.profile.groupBy({
      by: ['currentCity'],
      where: { currentCity: { not: null } },
      _count: { _all: true },
      orderBy: { _count: { currentCity: 'desc' } },
      take: 6,
    }),
    prisma.userSubscription.groupBy({
      by: ['planTier'],
      where: { status: 'ACTIVE' },
      _count: { _all: true },
    }),
    prisma.userSubscription.aggregate({
      _sum: { amountPaid: true },
    }),
    prisma.user.findMany({
      where: { role: 'USER', createdAt: { gte: rangeStart } },
      select: { createdAt: true },
    }),
    prisma.matchInterest.findMany({
      where: { status: 'ACCEPTED', createdAt: { gte: rangeStart } },
      select: { createdAt: true },
    }),
    prisma.message.findMany({
      where: { createdAt: { gte: rangeStart } },
      select: { createdAt: true },
    }),
    prisma.userSubscription.findMany({
      where: { createdAt: { gte: rangeStart } },
      select: { createdAt: true, amountPaid: true, planTier: true },
    }),
  ]);

  const paidActiveCount = activeSubscriptions
    .filter(s => s.planTier === 'PREMIUM' || s.planTier === 'VIP')
    .reduce((acc, s) => acc + s._count._all, 0);
  const activeTierMap = new Map(activeSubscriptions.map(s => [s.planTier, s._count._all]));
  const vipCount = activeTierMap.get('VIP') || 0;
  const premiumCount = activeTierMap.get('PREMIUM') || 0;
  const freeCount = Math.max(0, totalUsers - vipCount - premiumCount);

  const periodRevenue = periodSubscriptions.reduce((acc, s) => acc + s.amountPaid, 0);
  const activitySeries = buildTimeSeries(
    days,
    bucketDays,
    periodUsers.map(u => u.createdAt),
    periodMatches.map(m => m.createdAt),
    periodMessages.map(m => m.createdAt),
    periodSubscriptions
  );

  res.json({
    success: true,
    data: {
      range: rangeKey,
      metrics: {
        totalUsers,
        verifiedUsers,
        pendingVerification: Math.max(0, totalUsers - verifiedUsers),
        bannedUsers,
        activeLast24h,
        onlineNow,
        totalInterests,
        acceptedMatches,
        pendingInterests,
        matchAcceptanceRate:
          totalInterests > 0 ? Math.round((acceptedMatches / totalInterests) * 100) : 0,
        openReports: openReports + reviewingReports,
        openSupportTickets: openSupportTickets + inProgressSupportTickets,
        totalMessages,
        paidSubscribers: paidActiveCount,
        totalRevenue: allRevenueAgg._sum.amountPaid || 0,
        periodRevenue,
        newUsersInPeriod: periodUsers.length,
        newMatchesInPeriod: periodMatches.length,
        newMessagesInPeriod: periodMessages.length,
        avgCompletenessScore: Math.round(profileAgg._avg.completenessScore || 0),
      },
      activitySeries,
      planBreakdown: [
        { tier: 'VIP', count: vipCount },
        { tier: 'Premium', count: premiumCount },
        { tier: 'Free', count: freeCount },
      ],
      matchFunnel: {
        sent: totalInterests,
        pending: pendingInterests,
        accepted: acceptedMatches,
        closed: declinedInterests,
      },
      moderationStats: {
        openReports,
        reviewingReports,
        resolvedReports,
        openSupportTickets,
        inProgressSupportTickets,
        resolvedSupportTickets,
      },
      topCities: topCityRows
        .filter(c => Boolean(c.currentCity))
        .map(c => ({
          city: c.currentCity as string,
          count: c._count._all,
        })),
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

router.get('/referrals', async (req: AuthenticatedRequest, res: Response) => {
  const status = typeof req.query.status === 'string' ? req.query.status : 'ALL';

  const [config, totalCount, rewardedCount, pendingCount, rewardSumAgg, referrals] =
    await Promise.all([
      getOrCreateReferralConfig(),
      prisma.referral.count(),
      prisma.referral.count({ where: { status: 'REWARDED' } }),
      prisma.referral.count({ where: { status: { in: ['PENDING', 'QUALIFIED'] } } }),
      prisma.referral.aggregate({
        where: { status: 'REWARDED' },
        _sum: { referrerReward: true, referredReward: true },
      }),
      prisma.referral.findMany({
        where:
          status !== 'ALL'
            ? { status: status as 'PENDING' | 'QUALIFIED' | 'REWARDED' | 'REJECTED' }
            : undefined,
        include: {
          referrer: {
            select: {
              id: true,
              email: true,
              phone: true,
              referralCode: true,
              profile: {
                select: { displayName: true, profileCode: true, avatarUrl: true },
              },
            },
          },
          referredUser: {
            select: {
              id: true,
              email: true,
              phone: true,
              profile: {
                select: { displayName: true, profileCode: true, avatarUrl: true },
              },
            },
          },
        },
        orderBy: { createdAt: 'desc' },
        take: 100,
      }),
    ]);

  const totalRewardsDistributed =
    (rewardSumAgg._sum.referrerReward || 0) + (rewardSumAgg._sum.referredReward || 0);

  res.json({
    success: true,
    data: {
      config: {
        isEnabled: config.isEnabled,
        referrerRewardAmount: config.referrerRewardAmount,
        referredRewardAmount: config.referredRewardAmount,
        updatedAt: config.updatedAt,
      },
      stats: {
        totalReferrals: totalCount,
        successfulReferrals: rewardedCount,
        pendingReferrals: pendingCount,
        totalRewardsDistributed,
      },
      referrals,
    },
  });
});

router.patch(
  '/referrals/settings',
  validateBody(referralSettingsSchema),
  async (req: AuthenticatedRequest, res: Response) => {
    const body = req.body as z.infer<typeof referralSettingsSchema>;
    await getOrCreateReferralConfig();

    const updated = await prisma.referralConfig.update({
      where: { id: 'default' },
      data: {
        ...(body.isEnabled !== undefined ? { isEnabled: body.isEnabled } : {}),
        ...(body.referrerRewardAmount !== undefined
          ? { referrerRewardAmount: body.referrerRewardAmount }
          : {}),
        ...(body.referredRewardAmount !== undefined
          ? { referredRewardAmount: body.referredRewardAmount }
          : {}),
      },
    });

    res.json({
      success: true,
      message:
        'Referral settings updated. New reward amounts apply only to not-yet-qualified referrals.',
      data: updated,
    });
  }
);

router.get('/referrals/:id', async (req: AuthenticatedRequest, res: Response) => {
  const referralId = String(req.params.id);

  const referral = await prisma.referral.findUnique({
    where: { id: referralId },
    include: {
      referrer: {
        select: {
          id: true,
          email: true,
          phone: true,
          referralCode: true,
          wallet: { select: { balance: true, availableBalance: true } },
          profile: {
            select: { displayName: true, fullName: true, profileCode: true, avatarUrl: true },
          },
        },
      },
      referredUser: {
        select: {
          id: true,
          email: true,
          phone: true,
          createdAt: true,
          wallet: { select: { balance: true, availableBalance: true } },
          profile: {
            select: { displayName: true, fullName: true, profileCode: true, avatarUrl: true },
          },
        },
      },
    },
  });

  if (!referral) {
    throw new ApiError(404, 'Referral record not found');
  }

  const qualifyingSubscription = referral.qualifyingSubscriptionId
    ? await prisma.userSubscription.findUnique({
        where: { id: referral.qualifyingSubscriptionId },
        select: {
          id: true,
          planTier: true,
          billingCycle: true,
          amountPaid: true,
          walletAmountUsed: true,
          paymentMethod: true,
          startsAt: true,
        },
      })
    : null;

  res.json({
    success: true,
    data: {
      ...referral,
      qualifyingSubscription,
    },
  });
});

router.patch(
  '/referrals/:id',
  validateBody(referralActionSchema),
  async (req: AuthenticatedRequest, res: Response) => {
    const referralId = String(req.params.id);
    const { status, rejectionReason } = req.body as z.infer<typeof referralActionSchema>;

    const existing = await prisma.referral.findUnique({ where: { id: referralId } });
    if (!existing) {
      throw new ApiError(404, 'Referral record not found');
    }

    if (existing.status === 'REWARDED') {
      throw new ApiError(400, 'Cannot reject a referral whose rewards have already been credited');
    }

    const updated = await prisma.referral.update({
      where: { id: referralId },
      data: {
        status,
        rejectionReason: rejectionReason?.trim() || 'Marked invalid by administrator',
      },
    });

    res.json({ success: true, data: updated });
  }
);

export default router;
