import { Response, Router } from 'express';
import { prisma } from '../lib/prisma';
import { AuthenticatedRequest, requireAuth } from '../middleware/auth';
import {
  ensureUserReferralCode,
  getOrCreateReferralConfig,
} from '../services/referral.service';

const router = Router();

router.get('/me', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  const userId = req.auth!.userId;

  const [referralCode, config, referrals] = await Promise.all([
    ensureUserReferralCode(userId),
    getOrCreateReferralConfig(),
    prisma.referral.findMany({
      where: { referrerId: userId },
      include: {
        referredUser: {
          select: {
            id: true,
            createdAt: true,
            profile: {
              select: {
                displayName: true,
                fullName: true,
                profileCode: true,
                avatarUrl: true,
              },
            },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
      take: 100,
    }),
  ]);

  const totalReferrals = referrals.length;
  const successfulReferrals = referrals.filter(r => r.status === 'REWARDED').length;
  const pendingReferrals = referrals.filter(
    r => r.status === 'PENDING' || r.status === 'QUALIFIED'
  ).length;
  const totalRewardsEarned = referrals
    .filter(r => r.status === 'REWARDED')
    .reduce((sum, r) => sum + r.referrerReward, 0);

  res.json({
    success: true,
    data: {
      referralCode,
      referralLink: `https://manmilan.app/register?ref=${referralCode}`,
      appShareLink: `manmilan://register?ref=${referralCode}`,
      config: {
        isEnabled: config.isEnabled,
        referrerRewardAmount: config.referrerRewardAmount,
        referredRewardAmount: config.referredRewardAmount,
      },
      stats: {
        totalReferrals,
        successfulReferrals,
        pendingReferrals,
        totalRewardsEarned,
      },
      referrals: referrals.map(item => ({
        id: item.id,
        referredUserId: item.referredUserId,
        referredUserName:
          item.referredUser.profile?.displayName ||
          item.referredUser.profile?.fullName ||
          'ManMilan Member',
        referredProfileCode: item.referredUser.profile?.profileCode || null,
        referredAvatarUrl: item.referredUser.profile?.avatarUrl || null,
        registeredAt: item.createdAt,
        qualifiedAt: item.qualifiedAt,
        rewardedAt: item.rewardedAt,
        status: item.status,
        rewardAmount: item.status === 'REWARDED' ? item.referrerReward : 0,
      })),
    },
  });
});

router.get('/validate/:code', async (req, res: Response) => {
  const code = String(req.params.code || '').trim().toUpperCase();
  if (!code) {
    res.json({ success: true, data: { valid: false, isEnabled: true } });
    return;
  }

  const [config, referrer] = await Promise.all([
    getOrCreateReferralConfig(),
    prisma.user.findUnique({
      where: { referralCode: code },
      select: {
        id: true,
        isActive: true,
        isBanned: true,
        profile: { select: { displayName: true } },
      },
    }),
  ]);

  const valid = Boolean(config.isEnabled && referrer && referrer.isActive && !referrer.isBanned);

  res.json({
    success: true,
    data: {
      valid,
      isEnabled: config.isEnabled,
      referrerName: valid ? referrer?.profile?.displayName || 'ManMilan Member' : null,
      referredRewardAmount: config.referredRewardAmount,
    },
  });
});

export default router;
