import {
  BillingCycle,
  PlanTier,
  Prisma,
  SubscriptionStatus,
  UserSubscription,
} from '@prisma/client';
import { prisma } from '../lib/prisma';
import { ApiError } from '../middleware/errorHandler';
import { sendPushToUsers } from './push.service';
import {
  processReferralRewardOnPackageActivationInTx,
  ReferralPushNotification,
} from './referral.service';
import { debitWalletInTx, ensureWalletInTx } from './wallet.service';

export type ApiPlanTier = 'free' | 'premium' | 'vip';
export type ApiBillingCycle = 'monthly' | 'three_months' | 'six_months' | 'yearly';

export interface SerializedSubscription {
  id: string;
  planId: ApiPlanTier;
  billingCycle: ApiBillingCycle;
  status: SubscriptionStatus;
  amountPaid: number;
  paymentMethod: string | null;
  startsAt: string;
  expiresAt: string | null;
  cancelledAt: string | null;
  createdAt: string;
}

export interface PlanSummary {
  planId: ApiPlanTier;
  billingCycle: ApiBillingCycle;
  activatedAt: string | null;
  expiresAt: string | null;
  activeSubscription: SerializedSubscription | null;
  scheduledSubscriptions: SerializedSubscription[];
  history: SerializedSubscription[];
}

const DB_TIER_FROM_API: Record<ApiPlanTier, PlanTier> = {
  free: 'FREE',
  premium: 'PREMIUM',
  vip: 'VIP',
};

const API_TIER_FROM_DB: Record<PlanTier, ApiPlanTier> = {
  FREE: 'free',
  PREMIUM: 'premium',
  VIP: 'vip',
};

const DB_CYCLE_FROM_API: Record<ApiBillingCycle, BillingCycle> = {
  monthly: 'MONTHLY',
  three_months: 'THREE_MONTHS',
  six_months: 'SIX_MONTHS',
  yearly: 'YEARLY',
};

const API_CYCLE_FROM_DB: Record<BillingCycle, ApiBillingCycle> = {
  MONTHLY: 'monthly',
  THREE_MONTHS: 'three_months',
  SIX_MONTHS: 'six_months',
  YEARLY: 'yearly',
};

const TIER_RANK: Record<PlanTier, number> = {
  FREE: 0,
  PREMIUM: 1,
  VIP: 2,
};

const TIER_LABEL: Record<PlanTier, string> = {
  FREE: 'Free',
  PREMIUM: 'Premium',
  VIP: 'VIP',
};

const CYCLE_MONTHS: Record<BillingCycle, number> = {
  MONTHLY: 1,
  THREE_MONTHS: 3,
  SIX_MONTHS: 6,
  YEARLY: 12,
};

const PLAN_PRICES: Record<Exclude<PlanTier, 'FREE'>, Record<BillingCycle, number>> = {
  PREMIUM: {
    MONTHLY: 499,
    THREE_MONTHS: 1199,
    SIX_MONTHS: 1999,
    YEARLY: 2999,
  },
  VIP: {
    MONTHLY: 999,
    THREE_MONTHS: 2399,
    SIX_MONTHS: 3999,
    YEARLY: 5999,
  },
};

function addMonths(baseDate: Date, months: number): Date {
  const result = new Date(baseDate.getTime());
  const targetMonth = result.getUTCMonth() + months;
  const day = result.getUTCDate();
  result.setUTCDate(1);
  result.setUTCMonth(targetMonth);
  const maxDay = new Date(
    Date.UTC(result.getUTCFullYear(), result.getUTCMonth() + 1, 0)
  ).getUTCDate();
  result.setUTCDate(Math.min(day, maxDay));
  return result;
}

function serializeSubscription(sub: UserSubscription): SerializedSubscription {
  return {
    id: sub.id,
    planId: API_TIER_FROM_DB[sub.planTier],
    billingCycle: API_CYCLE_FROM_DB[sub.billingCycle],
    status: sub.status,
    amountPaid: sub.amountPaid,
    paymentMethod: sub.paymentMethod,
    startsAt: sub.startsAt.toISOString(),
    expiresAt: sub.expiresAt ? sub.expiresAt.toISOString() : null,
    cancelledAt: sub.cancelledAt ? sub.cancelledAt.toISOString() : null,
    createdAt: sub.createdAt.toISOString(),
  };
}

async function syncUserSubscriptions(
  tx: Prisma.TransactionClient,
  userId: string,
  now: Date
): Promise<void> {
  // 1. Mark any ACTIVE or SCHEDULED plan whose expiry timestamp has passed as EXPIRED
  await tx.userSubscription.updateMany({
    where: {
      userId,
      status: { in: ['ACTIVE', 'SCHEDULED'] },
      expiresAt: { lte: now },
    },
    data: {
      status: 'EXPIRED',
    },
  });

  // 2. If there is no longer an ACTIVE subscription, promote the earliest SCHEDULED one whose startsAt <= now
  const activeCount = await tx.userSubscription.count({
    where: { userId, status: 'ACTIVE' },
  });

  if (activeCount === 0) {
    const dueScheduled = await tx.userSubscription.findFirst({
      where: {
        userId,
        status: 'SCHEDULED',
        startsAt: { lte: now },
      },
      orderBy: { startsAt: 'asc' },
    });

    if (dueScheduled) {
      await tx.userSubscription.update({
        where: { id: dueScheduled.id },
        data: { status: 'ACTIVE' },
      });
    }
  }
}

async function buildPlanSummary(
  tx: Prisma.TransactionClient,
  userId: string
): Promise<PlanSummary> {
  const [activeSub, scheduledSubs, historySubs] = await Promise.all([
    tx.userSubscription.findFirst({
      where: { userId, status: 'ACTIVE' },
      orderBy: { startsAt: 'desc' },
    }),
    tx.userSubscription.findMany({
      where: { userId, status: 'SCHEDULED' },
      orderBy: { startsAt: 'asc' },
    }),
    tx.userSubscription.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: 20,
    }),
  ]);

  const serializedActive = activeSub ? serializeSubscription(activeSub) : null;

  return {
    planId: serializedActive ? serializedActive.planId : 'free',
    billingCycle: serializedActive ? serializedActive.billingCycle : 'monthly',
    activatedAt: serializedActive ? serializedActive.startsAt : null,
    expiresAt: serializedActive ? serializedActive.expiresAt : null,
    activeSubscription: serializedActive,
    scheduledSubscriptions: scheduledSubs.map(serializeSubscription),
    history: historySubs.map(serializeSubscription),
  };
}

export async function getCurrentUserPlanSummary(userId: string): Promise<PlanSummary> {
  const now = new Date();
  return prisma.$transaction(
    async tx => {
      await syncUserSubscriptions(tx, userId, now);
      return buildPlanSummary(tx, userId);
    },
    { maxWait: 10000, timeout: 20000 }
  );
}

export type ActivatePlanMode =
  | 'ACTIVATED_IMMEDIATELY'
  | 'UPGRADED_IMMEDIATELY'
  | 'SCHEDULED_AFTER_CURRENT'
  | 'SWITCHED_TO_FREE';

export interface ActivatePlanResult {
  mode: ActivatePlanMode;
  message: string;
  summary: PlanSummary;
  wallet: {
    balance: number;
    availableBalance: number;
  };
}

async function resolvePaymentAndCreatePaidSubscriptionInTx(
  tx: Prisma.TransactionClient,
  params: {
    userId: string;
    planTier: Exclude<PlanTier, 'FREE'>;
    billingCycle: BillingCycle;
    status: 'ACTIVE' | 'SCHEDULED';
    startsAt: Date;
    expiresAt: Date;
    paymentMethod?: string;
    useWallet?: boolean;
  }
) {
  const planPrice = PLAN_PRICES[params.planTier][params.billingCycle];
  const requestedMethod = (params.paymentMethod || 'upi').trim().toLowerCase();

  let walletAmountUsed = 0;
  let finalMethod = requestedMethod;

  if (requestedMethod === 'wallet' || params.useWallet) {
    const wallet = await ensureWalletInTx(tx, params.userId);
    if (requestedMethod === 'wallet') {
      if (wallet.availableBalance < planPrice) {
        throw new ApiError(
          400,
          `Insufficient wallet balance. Available ₹${wallet.availableBalance}, required ₹${planPrice}.`
        );
      }
      walletAmountUsed = planPrice;
      finalMethod = 'wallet';
    } else if (wallet.availableBalance > 0) {
      walletAmountUsed = Math.min(wallet.availableBalance, planPrice);
      finalMethod = walletAmountUsed >= planPrice ? 'wallet' : `wallet+${requestedMethod}`;
    }
  }

  const created = await tx.userSubscription.create({
    data: {
      userId: params.userId,
      planTier: params.planTier,
      billingCycle: params.billingCycle,
      status: params.status,
      amountPaid: planPrice,
      walletAmountUsed,
      paymentMethod: finalMethod,
      startsAt: params.startsAt,
      expiresAt: params.expiresAt,
    },
  });

  if (walletAmountUsed > 0) {
    await debitWalletInTx(tx, {
      userId: params.userId,
      amount: walletAmountUsed,
      source: 'PACKAGE_PURCHASE',
      description: `Activated ${TIER_LABEL[params.planTier]} plan using wallet balance`,
      referenceId: created.id,
      idempotencyKey: `sub_purchase:${created.id}`,
    });
  }

  const referralNotifications = await processReferralRewardOnPackageActivationInTx(tx, {
    userId: params.userId,
    subscriptionId: created.id,
    planLabel: TIER_LABEL[params.planTier],
  });

  return { created, referralNotifications, walletAmountUsed };
}

export async function activateUserPlan(params: {
  userId: string;
  planId: ApiPlanTier;
  billingCycle: ApiBillingCycle;
  paymentMethod?: string;
  useWallet?: boolean;
}): Promise<ActivatePlanResult> {
  const now = new Date();
  const targetTier = DB_TIER_FROM_API[params.planId];
  const targetCycle = DB_CYCLE_FROM_API[params.billingCycle];
  const durationMonths = CYCLE_MONTHS[targetCycle];
  let pushPayload: { title: string; body: string } | null = null;
  let referralPushQueue: ReferralPushNotification[] = [];

  const result = await prisma.$transaction<ActivatePlanResult>(
    async tx => {
    await syncUserSubscriptions(tx, params.userId, now);

    if (targetTier === 'FREE') {
      await tx.userSubscription.updateMany({
        where: {
          userId: params.userId,
          status: { in: ['ACTIVE', 'SCHEDULED'] },
        },
        data: {
          status: 'CANCELLED',
          cancelledAt: now,
          expiresAt: now,
        },
      });

      const [summary, wallet] = await Promise.all([
        buildPlanSummary(tx, params.userId),
        ensureWalletInTx(tx, params.userId),
      ]);
      return {
        mode: 'SWITCHED_TO_FREE',
        message: 'Switched to the Free plan.',
        summary,
        wallet: {
          balance: wallet.balance,
          availableBalance: wallet.availableBalance,
        },
      };
    }

    const [currentActive, scheduledList] = await Promise.all([
      tx.userSubscription.findFirst({
        where: { userId: params.userId, status: 'ACTIVE' },
        orderBy: { startsAt: 'desc' },
      }),
      tx.userSubscription.findMany({
        where: { userId: params.userId, status: 'SCHEDULED' },
        orderBy: { startsAt: 'asc' },
      }),
    ]);

    // Case 1: No paid plan currently active -> Activate immediately
    if (!currentActive || currentActive.planTier === 'FREE') {
      const expiresAt = addMonths(now, durationMonths);
      const { referralNotifications } = await resolvePaymentAndCreatePaidSubscriptionInTx(tx, {
        userId: params.userId,
        planTier: targetTier,
        billingCycle: targetCycle,
        status: 'ACTIVE',
        startsAt: now,
        expiresAt,
        paymentMethod: params.paymentMethod,
        useWallet: params.useWallet,
      });
      referralPushQueue = referralNotifications;

      const pushTitle = `${TIER_LABEL[targetTier]} Plan Activated`;
      const pushBody = `Your ManMilan ${TIER_LABEL[targetTier]} membership is active until ${expiresAt.toDateString()}.`;
      await tx.notification.create({
        data: {
          userId: params.userId,
          type: 'SYSTEM',
          title: pushTitle,
          body: pushBody,
        },
      });
      pushPayload = { title: pushTitle, body: pushBody };

      const [summary, wallet] = await Promise.all([
        buildPlanSummary(tx, params.userId),
        ensureWalletInTx(tx, params.userId),
      ]);
      return {
        mode: 'ACTIVATED_IMMEDIATELY',
        message: `${TIER_LABEL[targetTier]} plan is now active!`,
        summary,
        wallet: {
          balance: wallet.balance,
          availableBalance: wallet.availableBalance,
        },
      };
    }

    // Case 2: Upgrade (e.g. Premium -> VIP) -> Activate VIP immediately & expire existing Premium
    if (TIER_RANK[targetTier] > TIER_RANK[currentActive.planTier]) {
      await tx.userSubscription.update({
        where: { id: currentActive.id },
        data: {
          status: 'EXPIRED',
          expiresAt: now,
        },
      });

      const vipExpiresAt = addMonths(now, durationMonths);
      const { referralNotifications } = await resolvePaymentAndCreatePaidSubscriptionInTx(tx, {
        userId: params.userId,
        planTier: targetTier,
        billingCycle: targetCycle,
        status: 'ACTIVE',
        startsAt: now,
        expiresAt: vipExpiresAt,
        paymentMethod: params.paymentMethod,
        useWallet: params.useWallet,
      });
      referralPushQueue = referralNotifications;

      // If any lower/scheduled subscriptions were queued behind the expired plan, push their window after VIP
      let tailCursor = vipExpiresAt;
      for (const scheduled of scheduledList) {
        const schedMonths = CYCLE_MONTHS[scheduled.billingCycle];
        const nextEnd = addMonths(tailCursor, schedMonths);
        await tx.userSubscription.update({
          where: { id: scheduled.id },
          data: {
            startsAt: tailCursor,
            expiresAt: nextEnd,
          },
        });
        tailCursor = nextEnd;
      }

      const pushTitle = `${TIER_LABEL[targetTier]} Upgraded Instantly`;
      const pushBody = `Your previous ${TIER_LABEL[currentActive.planTier]} plan expired and ${TIER_LABEL[targetTier]} is now active until ${vipExpiresAt.toDateString()}.`;
      await tx.notification.create({
        data: {
          userId: params.userId,
          type: 'SYSTEM',
          title: pushTitle,
          body: pushBody,
        },
      });
      pushPayload = { title: pushTitle, body: pushBody };

      const [summary, wallet] = await Promise.all([
        buildPlanSummary(tx, params.userId),
        ensureWalletInTx(tx, params.userId),
      ]);
      return {
        mode: 'UPGRADED_IMMEDIATELY',
        message: `${TIER_LABEL[targetTier]} activated immediately and your previous ${TIER_LABEL[currentActive.planTier]} plan has expired.`,
        summary,
        wallet: {
          balance: wallet.balance,
          availableBalance: wallet.availableBalance,
        },
      };
    }

    // Case 3: User has VIP and buys Premium (or same-tier renewal) -> Queue to start after active/queued plan expires
    let queueStart = currentActive.expiresAt ?? now;
    for (const scheduled of scheduledList) {
      if (scheduled.expiresAt && scheduled.expiresAt > queueStart) {
        queueStart = scheduled.expiresAt;
      }
    }

    const queueEnd = addMonths(queueStart, durationMonths);
    const { referralNotifications } = await resolvePaymentAndCreatePaidSubscriptionInTx(tx, {
      userId: params.userId,
      planTier: targetTier,
      billingCycle: targetCycle,
      status: 'SCHEDULED',
      startsAt: queueStart,
      expiresAt: queueEnd,
      paymentMethod: params.paymentMethod,
      useWallet: params.useWallet,
    });
    referralPushQueue = referralNotifications;

    const pushTitle = `${TIER_LABEL[targetTier]} Plan Scheduled`;
    const pushBody = `Your ${TIER_LABEL[targetTier]} plan will start automatically on ${queueStart.toDateString()} after your current ${TIER_LABEL[currentActive.planTier]} plan expires.`;
    await tx.notification.create({
      data: {
        userId: params.userId,
        type: 'SYSTEM',
        title: pushTitle,
        body: pushBody,
      },
    });
    pushPayload = { title: pushTitle, body: pushBody };

    const [summary, wallet] = await Promise.all([
      buildPlanSummary(tx, params.userId),
      ensureWalletInTx(tx, params.userId),
    ]);
    return {
      mode: 'SCHEDULED_AFTER_CURRENT' as const,
      message: `${TIER_LABEL[targetTier]} is scheduled to start on ${queueStart.toDateString()} right after your ${TIER_LABEL[currentActive.planTier]} plan expires.`,
      summary,
      wallet: {
        balance: wallet.balance,
        availableBalance: wallet.availableBalance,
      },
    };
  },
  { maxWait: 10000, timeout: 20000 }
  );

  if (pushPayload) {
    const resolvedPush: { title: string; body: string } = pushPayload;
    void sendPushToUsers({
      userIds: [params.userId],
      title: resolvedPush.title,
      body: resolvedPush.body,
      data: { type: 'SYSTEM', route: '/plans' },
    }).catch(() => {});
  }

  for (const refPush of referralPushQueue) {
    void sendPushToUsers({
      userIds: [refPush.userId],
      title: refPush.title,
      body: refPush.body,
      data: { type: 'SYSTEM', route: refPush.route },
    }).catch(() => {});
  }

  return result;
}

export async function expireCurrentUserPlan(userId: string): Promise<{
  message: string;
  summary: PlanSummary;
}> {
  const now = new Date();
  return prisma.$transaction(async tx => {
    await syncUserSubscriptions(tx, userId, now);

    const currentActive = await tx.userSubscription.findFirst({
      where: { userId, status: 'ACTIVE' },
      orderBy: { startsAt: 'desc' },
    });

    if (!currentActive) {
      throw new ApiError(400, 'No active paid plan found to expire');
    }

    await tx.userSubscription.update({
      where: { id: currentActive.id },
      data: {
        status: 'EXPIRED',
        expiresAt: now,
      },
    });

    // If a queued plan was waiting for the current plan to expire, start it now and rebase subsequent queued plans
    const scheduledList = await tx.userSubscription.findMany({
      where: { userId, status: 'SCHEDULED' },
      orderBy: { startsAt: 'asc' },
    });

    let promotedLabel: string | null = null;
    if (scheduledList.length > 0) {
      const [firstQueued, ...restQueued] = scheduledList;
      const firstEnd = addMonths(now, CYCLE_MONTHS[firstQueued.billingCycle]);
      await tx.userSubscription.update({
        where: { id: firstQueued.id },
        data: {
          status: 'ACTIVE',
          startsAt: now,
          expiresAt: firstEnd,
        },
      });
      promotedLabel = TIER_LABEL[firstQueued.planTier];

      let tail = firstEnd;
      for (const nextSub of restQueued) {
        const nextEnd = addMonths(tail, CYCLE_MONTHS[nextSub.billingCycle]);
        await tx.userSubscription.update({
          where: { id: nextSub.id },
          data: {
            startsAt: tail,
            expiresAt: nextEnd,
          },
        });
        tail = nextEnd;
      }
    }

    const summary = await buildPlanSummary(tx, userId);
    const message = promotedLabel
      ? `${TIER_LABEL[currentActive.planTier]} plan expired. Your scheduled ${promotedLabel} plan is now active!`
      : `${TIER_LABEL[currentActive.planTier]} plan expired. Your account is now on the Free plan.`;

    return { message, summary };
  });
}

export async function cancelScheduledUserPlan(
  userId: string,
  subscriptionId: string
): Promise<PlanSummary> {
  const now = new Date();
  return prisma.$transaction(async tx => {
    await syncUserSubscriptions(tx, userId, now);

    const target = await tx.userSubscription.findFirst({
      where: { id: subscriptionId, userId, status: 'SCHEDULED' },
    });

    if (!target) {
      throw new ApiError(404, 'Scheduled plan not found');
    }

    await tx.userSubscription.update({
      where: { id: target.id },
      data: {
        status: 'CANCELLED',
        cancelledAt: now,
      },
    });

    // Re-pack remaining scheduled plans cleanly from active plan end
    const [activeSub, remainingScheduled] = await Promise.all([
      tx.userSubscription.findFirst({
        where: { userId, status: 'ACTIVE' },
        orderBy: { startsAt: 'desc' },
      }),
      tx.userSubscription.findMany({
        where: { userId, status: 'SCHEDULED' },
        orderBy: { startsAt: 'asc' },
      }),
    ]);

    let cursor = activeSub?.expiresAt ?? now;
    for (const sub of remainingScheduled) {
      const nextEnd = addMonths(cursor, CYCLE_MONTHS[sub.billingCycle]);
      await tx.userSubscription.update({
        where: { id: sub.id },
        data: {
          startsAt: cursor,
          expiresAt: nextEnd,
        },
      });
      cursor = nextEnd;
    }

    return buildPlanSummary(tx, userId);
  });
}
