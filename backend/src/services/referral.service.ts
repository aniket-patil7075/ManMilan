import { Prisma, ReferralConfig, ReferralStatus } from '@prisma/client';
import { prisma } from '../lib/prisma';
import { ApiError } from '../middleware/errorHandler';
import { creditWalletInTx } from './wallet.service';

const REFERRAL_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export interface ReferralPushNotification {
  userId: string;
  title: string;
  body: string;
  route: string;
}

function randomCodeSuffix(length = 6): string {
  let out = '';
  for (let i = 0; i < length; i++) {
    out += REFERRAL_ALPHABET[Math.floor(Math.random() * REFERRAL_ALPHABET.length)];
  }
  return out;
}

export async function generateUniqueReferralCode(tx: Prisma.TransactionClient): Promise<string> {
  for (let attempt = 0; attempt < 12; attempt++) {
    const candidate = `MM${randomCodeSuffix(6)}`;
    const existing = await tx.user.findUnique({
      where: { referralCode: candidate },
      select: { id: true },
    });
    if (!existing) {
      return candidate;
    }
  }
  return `MM${Date.now().toString(36).slice(-6).toUpperCase()}`;
}

export async function ensureUserReferralCode(userId: string): Promise<string> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, referralCode: true },
  });
  if (!user) {
    throw new ApiError(404, 'User not found');
  }
  if (user.referralCode) {
    return user.referralCode;
  }
  const code = await prisma.$transaction(tx => generateUniqueReferralCode(tx));
  const updated = await prisma.user.update({
    where: { id: userId },
    data: { referralCode: code },
    select: { referralCode: true },
  });
  return updated.referralCode || code;
}

export async function getOrCreateReferralConfig(
  tx: Prisma.TransactionClient | typeof prisma = prisma
): Promise<ReferralConfig> {
  return tx.referralConfig.upsert({
    where: { id: 'default' },
    update: {},
    create: {
      id: 'default',
      isEnabled: true,
      referrerRewardAmount: 50,
      referredRewardAmount: 30,
    },
  });
}

export async function applyReferralCodeOnRegistrationInTx(
  tx: Prisma.TransactionClient,
  params: {
    newUserId: string;
    newUserName: string;
    rawReferralCode: string;
  }
): Promise<{
  referrerId: string;
  referralId: string;
  notifications: ReferralPushNotification[];
}> {
  const normalizedCode = params.rawReferralCode.trim().toUpperCase();
  if (!normalizedCode) {
    throw new ApiError(400, 'Referral code cannot be empty');
  }

  const config = await getOrCreateReferralConfig(tx);
  if (!config.isEnabled) {
    throw new ApiError(400, 'Referral program is currently paused');
  }

  const referrer = await tx.user.findUnique({
    where: { referralCode: normalizedCode },
    select: {
      id: true,
      isActive: true,
      isBanned: true,
      profile: { select: { displayName: true } },
    },
  });

  if (!referrer || !referrer.isActive || referrer.isBanned) {
    throw new ApiError(400, 'Invalid or inactive referral code');
  }

  if (referrer.id === params.newUserId) {
    throw new ApiError(400, 'Self-referral is not allowed');
  }

  await tx.user.update({
    where: { id: params.newUserId },
    data: { referredByUserId: referrer.id },
  });

  const referral = await tx.referral.create({
    data: {
      referrerId: referrer.id,
      referredUserId: params.newUserId,
      referralCodeUsed: normalizedCode,
      status: ReferralStatus.PENDING,
    },
  });

  const referrerName = referrer.profile?.displayName || 'a ManMilan member';
  const referrerTitle = 'New Referral Sign-Up!';
  const referrerBody = `${params.newUserName} registered using your referral code (${normalizedCode}). You'll earn ₹${config.referrerRewardAmount} once they activate their first paid plan.`;
  const referredTitle = 'Referral Applied Successfully';
  const referredBody = `Welcome via ${referrerName}! Activate your first paid membership plan to receive ₹${config.referredRewardAmount} in your ManMilan Wallet.`;

  await tx.notification.createMany({
    data: [
      {
        userId: referrer.id,
        type: 'SYSTEM',
        title: referrerTitle,
        body: referrerBody,
        data: { referralId: referral.id, route: '/referral' },
      },
      {
        userId: params.newUserId,
        type: 'SYSTEM',
        title: referredTitle,
        body: referredBody,
        data: { referralId: referral.id, route: '/plans' },
      },
    ],
  });

  return {
    referrerId: referrer.id,
    referralId: referral.id,
    notifications: [
      { userId: referrer.id, title: referrerTitle, body: referrerBody, route: '/referral' },
      { userId: params.newUserId, title: referredTitle, body: referredBody, route: '/plans' },
    ],
  };
}

/**
 * Triggers qualification and wallet reward credits when a referred user activates
 * their first eligible paid membership package. Guarded by conditional status update
 * and wallet idempotency keys to strictly prevent duplicate credits.
 */
export async function processReferralRewardOnPackageActivationInTx(
  tx: Prisma.TransactionClient,
  params: {
    userId: string;
    subscriptionId: string;
    planLabel: string;
  }
): Promise<ReferralPushNotification[]> {
  const referral = await tx.referral.findUnique({
    where: { referredUserId: params.userId },
    include: {
      referrer: {
        select: {
          id: true,
          isActive: true,
          isBanned: true,
          profile: { select: { displayName: true } },
        },
      },
      referredUser: {
        select: {
          id: true,
          isActive: true,
          isBanned: true,
          profile: { select: { displayName: true } },
        },
      },
    },
  });

  if (!referral || referral.status !== ReferralStatus.PENDING) {
    return [];
  }

  if (referral.referrerId === referral.referredUserId) {
    await tx.referral.update({
      where: { id: referral.id },
      data: {
        status: ReferralStatus.REJECTED,
        rejectionReason: 'Self-referral rejected',
      },
    });
    return [];
  }

  // Ensure this is strictly the referred user's FIRST eligible paid package & fetch config in parallel
  const [priorPaidCount, config] = await Promise.all([
    tx.userSubscription.count({
      where: {
        userId: params.userId,
        id: { not: params.subscriptionId },
        planTier: { in: ['PREMIUM', 'VIP'] },
      },
    }),
    getOrCreateReferralConfig(tx),
  ]);

  if (priorPaidCount > 0) {
    await tx.referral.update({
      where: { id: referral.id },
      data: {
        status: ReferralStatus.REJECTED,
        rejectionReason: 'User had an earlier paid membership before qualification',
      },
    });
    return [];
  }

  if (!config.isEnabled) {
    return [];
  }

  if (!referral.referrer.isActive || referral.referrer.isBanned) {
    await tx.referral.update({
      where: { id: referral.id },
      data: {
        status: ReferralStatus.REJECTED,
        rejectionReason: 'Referrer account is inactive or banned',
      },
    });
    return [];
  }

  const now = new Date();
  const referrerReward = Math.max(0, config.referrerRewardAmount);
  const referredReward = Math.max(0, config.referredRewardAmount);

  // Atomic conditional claim from PENDING -> QUALIFIED
  const claimed = await tx.referral.updateMany({
    where: {
      id: referral.id,
      status: ReferralStatus.PENDING,
    },
    data: {
      status: ReferralStatus.QUALIFIED,
      qualifyingSubscriptionId: params.subscriptionId,
      qualifiedAt: now,
      referrerReward,
      referredReward,
    },
  });

  if (claimed.count !== 1) {
    return [];
  }

  const referredDisplayName = referral.referredUser.profile?.displayName || 'Your referral';
  const referrerDisplayName = referral.referrer.profile?.displayName || 'your referrer';

  if (referrerReward > 0) {
    await creditWalletInTx(tx, {
      userId: referral.referrerId,
      amount: referrerReward,
      source: 'REFERRAL',
      description: `Referral bonus: ${referredDisplayName} activated ${params.planLabel} plan`,
      referenceId: referral.id,
      idempotencyKey: `referral:${referral.id}:referrer`,
    });
  }

  if (referredReward > 0) {
    await creditWalletInTx(tx, {
      userId: referral.referredUserId,
      amount: referredReward,
      source: 'REFERRAL',
      description: `Welcome referral reward via ${referrerDisplayName} (${params.planLabel} plan)`,
      referenceId: referral.id,
      idempotencyKey: `referral:${referral.id}:referred`,
    });
  }

  await tx.referral.update({
    where: { id: referral.id },
    data: {
      status: ReferralStatus.REWARDED,
      rewardedAt: now,
    },
  });

  const notifications: ReferralPushNotification[] = [
    {
      userId: referral.referrerId,
      title: 'Referral Qualified & Credited!',
      body: `${referredDisplayName} activated their first ${params.planLabel} plan. ₹${referrerReward} has been credited to your ManMilan Wallet.`,
      route: '/wallet',
    },
    {
      userId: referral.referredUserId,
      title: 'Referral Reward Credited!',
      body: `Your first ${params.planLabel} plan activated! ₹${referredReward} welcome reward has been added to your ManMilan Wallet.`,
      route: '/wallet',
    },
  ];

  await tx.notification.createMany({
    data: notifications.map(n => ({
      userId: n.userId,
      type: 'SYSTEM',
      title: n.title,
      body: n.body,
      data: { referralId: referral.id, route: n.route },
    })),
  });

  return notifications;
}
