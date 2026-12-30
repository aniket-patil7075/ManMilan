import { create } from 'zustand';
import { STORAGE_KEYS } from '@/constants/storageKeys';
import { asyncStorage } from '@/services/storage/asyncStorage';
import {
  BILLING_OPTIONS,
  BillingCycle,
  getPlanAmount,
  PLANS_CATALOG,
  PlanTier,
} from '@/features/plans/data/plansCatalog';
import {
  BackendPlanSummary,
  BackendSubscriptionRecord,
  plansApi,
} from '@/services/api/manmilanApi';

interface StoredPlanState {
  planId: PlanTier;
  billingCycle: BillingCycle;
  activatedAt: string | null;
  expiresAt: string | null;
  activeSubscription: BackendSubscriptionRecord | null;
  scheduledSubscriptions: BackendSubscriptionRecord[];
  history: BackendSubscriptionRecord[];
}

interface SubscriptionState extends StoredPlanState {
  isSyncing: boolean;
  hydratePlan: () => Promise<void>;
  syncFromBackend: () => Promise<void>;
  selectPlan: (
    planId: PlanTier,
    billingCycle: BillingCycle,
    options?: { isAuthenticated?: boolean; paymentMethod?: string; useWallet?: boolean }
  ) => Promise<{
    message: string;
    mode?: string;
    wallet?: { balance: number; availableBalance: number };
  }>;
  expireActivePlan: (isAuthenticated?: boolean) => Promise<{ message: string }>;
  cancelScheduledPlan: (subscriptionId: string, isAuthenticated?: boolean) => Promise<void>;
  resetPlan: () => Promise<void>;
}

const DEFAULT_PLAN_STATE: StoredPlanState = {
  planId: 'free',
  billingCycle: 'monthly',
  activatedAt: null,
  expiresAt: null,
  activeSubscription: null,
  scheduledSubscriptions: [],
  history: [],
};

const TIER_RANK: Record<PlanTier, number> = {
  free: 0,
  premium: 1,
  vip: 2,
};

function addMonths(date: Date, months: number): Date {
  const next = new Date(date.getTime());
  const targetMonth = next.getUTCMonth() + months;
  const day = next.getUTCDate();
  next.setUTCDate(1);
  next.setUTCMonth(targetMonth);
  const maxDay = new Date(Date.UTC(next.getUTCFullYear(), next.getUTCMonth() + 1, 0)).getUTCDate();
  next.setUTCDate(Math.min(day, maxDay));
  return next;
}

function getCycleMonths(cycle: BillingCycle): number {
  return BILLING_OPTIONS.find(b => b.id === cycle)?.months ?? 1;
}

function applyLocalTransitions(state: StoredPlanState, now: Date): StoredPlanState {
  let active = state.activeSubscription;
  const history = [...state.history];
  const scheduled = [...state.scheduledSubscriptions];

  const markInHistory = (updated: BackendSubscriptionRecord) => {
    const idx = history.findIndex(item => item.id === updated.id);
    if (idx >= 0) {
      history[idx] = updated;
    } else {
      history.unshift(updated);
    }
  };

  if (active && active.expiresAt && new Date(active.expiresAt) <= now) {
    const expired: BackendSubscriptionRecord = { ...active, status: 'EXPIRED' };
    markInHistory(expired);
    active = null;
  }

  const remainingScheduled: BackendSubscriptionRecord[] = [];
  for (const item of scheduled) {
    if (item.expiresAt && new Date(item.expiresAt) <= now) {
      markInHistory({ ...item, status: 'EXPIRED' });
    } else if (!active && new Date(item.startsAt) <= now) {
      active = { ...item, status: 'ACTIVE' };
      markInHistory(active);
    } else {
      remainingScheduled.push(item);
    }
  }

  return {
    planId: active ? active.planId : 'free',
    billingCycle: active ? active.billingCycle : 'monthly',
    activatedAt: active ? active.startsAt : null,
    expiresAt: active ? active.expiresAt : null,
    activeSubscription: active,
    scheduledSubscriptions: remainingScheduled,
    history: history.slice(0, 20),
  };
}

function summaryToState(summary: BackendPlanSummary): StoredPlanState {
  return {
    planId: summary.planId,
    billingCycle: summary.billingCycle,
    activatedAt: summary.activatedAt,
    expiresAt: summary.expiresAt,
    activeSubscription: summary.activeSubscription,
    scheduledSubscriptions: summary.scheduledSubscriptions,
    history: summary.history,
  };
}

export const useSubscriptionStore = create<SubscriptionState>((set, get) => ({
  ...DEFAULT_PLAN_STATE,
  isSyncing: false,

  hydratePlan: async () => {
    const saved = await asyncStorage
      .getItem<Partial<StoredPlanState>>(STORAGE_KEYS.USER_PLAN)
      .catch(() => null);
    if (saved && saved.planId) {
      const merged: StoredPlanState = {
        planId: saved.planId,
        billingCycle: saved.billingCycle || 'monthly',
        activatedAt: saved.activatedAt || null,
        expiresAt: saved.expiresAt || null,
        activeSubscription: saved.activeSubscription || null,
        scheduledSubscriptions: saved.scheduledSubscriptions || [],
        history: saved.history || [],
      };
      const synced = applyLocalTransitions(merged, new Date());
      set(synced);
    }
  },

  syncFromBackend: async () => {
    set({ isSyncing: true });
    try {
      const summary = await plansApi.getCurrentPlan();
      const next = summaryToState(summary);
      set({ ...next, isSyncing: false });
      await asyncStorage.setItem(STORAGE_KEYS.USER_PLAN, next).catch(() => {});
    } catch {
      set({ isSyncing: false });
    }
  },

  selectPlan: async (planId, billingCycle, options) => {
    const isAuthenticated = options?.isAuthenticated ?? false;
    const paymentMethod = options?.paymentMethod || 'upi';
    const useWallet = options?.useWallet ?? false;

    if (isAuthenticated) {
      set({ isSyncing: true });
      try {
        const result = await plansApi.activatePlan({
          planId,
          billingCycle,
          paymentMethod,
          useWallet,
        });
        const next = summaryToState(result.summary);
        set({ ...next, isSyncing: false });
        await asyncStorage.setItem(STORAGE_KEYS.USER_PLAN, next).catch(() => {});
        return { mode: result.mode, message: result.message, wallet: result.wallet };
      } catch (error) {
        set({ isSyncing: false });
        throw error;
      }
    }

    // Offline / guest fallback mirroring the exact server business rules
    const now = new Date();
    const current = applyLocalTransitions(get(), now);
    const months = getCycleMonths(billingCycle);
    const planDef = PLANS_CATALOG.find(p => p.id === planId);
    const amount = planDef ? getPlanAmount(planDef, billingCycle) : 0;

    if (planId === 'free') {
      const updatedHistory = current.history.map(item =>
        item.status === 'ACTIVE' || item.status === 'SCHEDULED'
          ? { ...item, status: 'CANCELLED' as const, cancelledAt: now.toISOString() }
          : item
      );
      const next: StoredPlanState = {
        ...DEFAULT_PLAN_STATE,
        history: updatedHistory,
      };
      set(next);
      await asyncStorage.setItem(STORAGE_KEYS.USER_PLAN, next).catch(() => {});
      return { mode: 'SWITCHED_TO_FREE', message: 'Switched to the Free plan.' };
    }

    const currentActive = current.activeSubscription;
    const recordId = `local_${now.getTime()}`;

    if (!currentActive || currentActive.planId === 'free') {
      const expiresAt = addMonths(now, months).toISOString();
      const newSub: BackendSubscriptionRecord = {
        id: recordId,
        planId,
        billingCycle,
        status: 'ACTIVE',
        amountPaid: amount,
        paymentMethod,
        startsAt: now.toISOString(),
        expiresAt,
        cancelledAt: null,
        createdAt: now.toISOString(),
      };
      const next: StoredPlanState = {
        planId,
        billingCycle,
        activatedAt: newSub.startsAt,
        expiresAt,
        activeSubscription: newSub,
        scheduledSubscriptions: current.scheduledSubscriptions,
        history: [newSub, ...current.history].slice(0, 20),
      };
      set(next);
      await asyncStorage.setItem(STORAGE_KEYS.USER_PLAN, next).catch(() => {});
      return {
        mode: 'ACTIVATED_IMMEDIATELY',
        message: `${planDef?.name || planId} is now active!`,
      };
    }

    if (TIER_RANK[planId] > TIER_RANK[currentActive.planId]) {
      const expiredActive: BackendSubscriptionRecord = {
        ...currentActive,
        status: 'EXPIRED',
        expiresAt: now.toISOString(),
      };
      const vipExpires = addMonths(now, months);
      const newVip: BackendSubscriptionRecord = {
        id: recordId,
        planId,
        billingCycle,
        status: 'ACTIVE',
        amountPaid: amount,
        paymentMethod,
        startsAt: now.toISOString(),
        expiresAt: vipExpires.toISOString(),
        cancelledAt: null,
        createdAt: now.toISOString(),
      };

      let tail = vipExpires;
      const shiftedScheduled = current.scheduledSubscriptions.map(sub => {
        const nextEnd = addMonths(tail, getCycleMonths(sub.billingCycle));
        const shifted = { ...sub, startsAt: tail.toISOString(), expiresAt: nextEnd.toISOString() };
        tail = nextEnd;
        return shifted;
      });

      const mergedHistory = [
        newVip,
        ...current.history.map(item => (item.id === expiredActive.id ? expiredActive : item)),
      ].slice(0, 20);

      const next: StoredPlanState = {
        planId,
        billingCycle,
        activatedAt: newVip.startsAt,
        expiresAt: newVip.expiresAt,
        activeSubscription: newVip,
        scheduledSubscriptions: shiftedScheduled,
        history: mergedHistory,
      };
      set(next);
      await asyncStorage.setItem(STORAGE_KEYS.USER_PLAN, next).catch(() => {});
      return {
        mode: 'UPGRADED_IMMEDIATELY',
        message: `${planDef?.name || 'VIP'} activated immediately and previous Premium plan has expired.`,
      };
    }

    // VIP active and user buys Premium -> queue after VIP expiry
    let queueStart = currentActive.expiresAt ? new Date(currentActive.expiresAt) : now;
    for (const item of current.scheduledSubscriptions) {
      if (item.expiresAt && new Date(item.expiresAt) > queueStart) {
        queueStart = new Date(item.expiresAt);
      }
    }
    const queueEnd = addMonths(queueStart, months);
    const scheduledSub: BackendSubscriptionRecord = {
      id: recordId,
      planId,
      billingCycle,
      status: 'SCHEDULED',
      amountPaid: amount,
      paymentMethod,
      startsAt: queueStart.toISOString(),
      expiresAt: queueEnd.toISOString(),
      cancelledAt: null,
      createdAt: now.toISOString(),
    };
    const next: StoredPlanState = {
      ...current,
      scheduledSubscriptions: [...current.scheduledSubscriptions, scheduledSub],
      history: [scheduledSub, ...current.history].slice(0, 20),
    };
    set(next);
    await asyncStorage.setItem(STORAGE_KEYS.USER_PLAN, next).catch(() => {});
    return {
      mode: 'SCHEDULED_AFTER_CURRENT',
      message: `${planDef?.name || planId} scheduled to start on ${queueStart.toDateString()} after your current plan expires.`,
    };
  },

  expireActivePlan: async isAuthenticated => {
    if (isAuthenticated) {
      set({ isSyncing: true });
      try {
        const result = await plansApi.expireCurrentPlan();
        const next = summaryToState(result.summary);
        set({ ...next, isSyncing: false });
        await asyncStorage.setItem(STORAGE_KEYS.USER_PLAN, next).catch(() => {});
        return { message: result.message };
      } catch (error) {
        set({ isSyncing: false });
        throw error;
      }
    }

    const now = new Date();
    const current = applyLocalTransitions(get(), now);
    if (!current.activeSubscription) {
      return { message: 'No active paid plan to expire.' };
    }

    const expired: BackendSubscriptionRecord = {
      ...current.activeSubscription,
      status: 'EXPIRED',
      expiresAt: now.toISOString(),
    };

    const [firstQueued, ...restQueued] = current.scheduledSubscriptions;
    let nextActive: BackendSubscriptionRecord | null = null;
    const nextScheduled: BackendSubscriptionRecord[] = [];

    if (firstQueued) {
      const firstEnd = addMonths(now, getCycleMonths(firstQueued.billingCycle));
      nextActive = {
        ...firstQueued,
        status: 'ACTIVE',
        startsAt: now.toISOString(),
        expiresAt: firstEnd.toISOString(),
      };
      let tail = firstEnd;
      for (const item of restQueued) {
        const end = addMonths(tail, getCycleMonths(item.billingCycle));
        nextScheduled.push({
          ...item,
          startsAt: tail.toISOString(),
          expiresAt: end.toISOString(),
        });
        tail = end;
      }
    }

    const nextHistory = current.history
      .map(item => {
        if (item.id === expired.id) return expired;
        if (nextActive && item.id === nextActive.id) return nextActive;
        return item;
      })
      .slice(0, 20);

    const next: StoredPlanState = {
      planId: nextActive ? nextActive.planId : 'free',
      billingCycle: nextActive ? nextActive.billingCycle : 'monthly',
      activatedAt: nextActive ? nextActive.startsAt : null,
      expiresAt: nextActive ? nextActive.expiresAt : null,
      activeSubscription: nextActive,
      scheduledSubscriptions: nextScheduled,
      history: nextHistory,
    };
    set(next);
    await asyncStorage.setItem(STORAGE_KEYS.USER_PLAN, next).catch(() => {});

    return {
      message: nextActive
        ? `Previous plan expired. Scheduled ${nextActive.planId.toUpperCase()} plan is now active!`
        : 'Current plan expired. Account is now on Free plan.',
    };
  },

  cancelScheduledPlan: async (subscriptionId, isAuthenticated) => {
    if (isAuthenticated) {
      set({ isSyncing: true });
      try {
        const result = await plansApi.cancelScheduledPlan(subscriptionId);
        const next = summaryToState(result.summary);
        set({ ...next, isSyncing: false });
        await asyncStorage.setItem(STORAGE_KEYS.USER_PLAN, next).catch(() => {});
        return;
      } catch (error) {
        set({ isSyncing: false });
        throw error;
      }
    }

    const now = new Date();
    const current = get();
    const filtered = current.scheduledSubscriptions.filter(s => s.id !== subscriptionId);
    let cursor = current.expiresAt ? new Date(current.expiresAt) : now;
    const repacked = filtered.map(sub => {
      const end = addMonths(cursor, getCycleMonths(sub.billingCycle));
      const updated = { ...sub, startsAt: cursor.toISOString(), expiresAt: end.toISOString() };
      cursor = end;
      return updated;
    });

    const next: StoredPlanState = {
      ...current,
      scheduledSubscriptions: repacked,
      history: current.history.map(h =>
        h.id === subscriptionId ? { ...h, status: 'CANCELLED', cancelledAt: now.toISOString() } : h
      ),
    };
    set(next);
    await asyncStorage.setItem(STORAGE_KEYS.USER_PLAN, next).catch(() => {});
  },

  resetPlan: async () => {
    set(DEFAULT_PLAN_STATE);
    await asyncStorage.removeItem(STORAGE_KEYS.USER_PLAN).catch(() => {});
  },
}));
