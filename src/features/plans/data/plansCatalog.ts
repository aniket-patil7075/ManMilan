export type PlanTier = 'free' | 'premium' | 'vip';
export type BillingCycle = 'monthly' | 'three_months' | 'six_months' | 'yearly';

export interface BillingOptionConfig {
  id: BillingCycle;
  label: string;
  shortPeriod: string;
  billingLabel: string;
  months: number;
  savingsBadge?: string;
}

export const BILLING_OPTIONS: BillingOptionConfig[] = [
  {
    id: 'monthly',
    label: 'Monthly',
    shortPeriod: '/ month',
    billingLabel: 'Billed Monthly (1 Month)',
    months: 1,
  },
  {
    id: 'three_months',
    label: '3 Months',
    shortPeriod: '/ 3 mos',
    billingLabel: 'Billed Every 3 Months',
    months: 3,
    savingsBadge: 'Save 20%',
  },
  {
    id: 'six_months',
    label: '6 Months',
    shortPeriod: '/ 6 mos',
    billingLabel: 'Billed Every 6 Months',
    months: 6,
    savingsBadge: 'Save 33%',
  },
  {
    id: 'yearly',
    label: 'Yearly',
    shortPeriod: '/ year',
    billingLabel: 'Billed Yearly (12 Months)',
    months: 12,
    savingsBadge: 'Save 50%',
  },
];

export interface PlanDefinition {
  id: PlanTier;
  name: string;
  tagline: string;
  badge?: string;
  prices: Record<BillingCycle, number>;
  accentColor: string;
  features: string[];
}

export const PLANS_CATALOG: PlanDefinition[] = [
  {
    id: 'free',
    name: 'Free',
    tagline: 'Essential matchmaking to get started',
    prices: {
      monthly: 0,
      three_months: 0,
      six_months: 0,
      yearly: 0,
    },
    accentColor: '#6B7280',
    features: [
      'Create profile & upload photos',
      'Browse daily recommended matches',
      'Send up to 5 interests per day',
      'Shortlist favorite profiles',
    ],
  },
  {
    id: 'premium',
    name: 'Premium',
    tagline: 'Unlimited connections & direct conversations',
    badge: 'Most Popular',
    prices: {
      monthly: 499,
      three_months: 1199,
      six_months: 1999,
      yearly: 2999,
    },
    accentColor: '#FD4C82',
    features: [
      'Everything in Free plan',
      'Unlimited interests & direct chat',
      'View verified Phone & Email on accepted matches',
      'All advanced filters (Income, Kundli, Verified)',
      'See who viewed your profile',
    ],
  },
  {
    id: 'vip',
    name: 'VIP',
    tagline: 'Priority spotlight & dedicated matchmaking concierge',
    badge: 'Best Value',
    prices: {
      monthly: 1199,
      three_months: 2999,
      six_months: 4999,
      yearly: 6999,
    },
    accentColor: '#F59E0B',
    features: [
      'Everything in Premium plan',
      'Priority Spotlight placement on Home & Matches',
      'Exclusive VIP Crown verification badge',
      'Unlimited voice & video calls + read receipts',
      'Dedicated 24/7 relationship support',
    ],
  },
];

export function getPlanAmount(plan: PlanDefinition, cycle: BillingCycle): number {
  return plan.prices[cycle] ?? plan.prices.monthly;
}

export function formatPlanPrice(plan: PlanDefinition, cycle: BillingCycle): string {
  const amount = getPlanAmount(plan, cycle);
  if (amount === 0) return '₹0';
  return `₹${amount.toLocaleString('en-IN')}`;
}
