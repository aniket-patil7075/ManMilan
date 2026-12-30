function normalizeApiBaseUrl(rawUrl?: string): string {
  const trimmed = (rawUrl || 'http://localhost:4000').trim().replace(/\/+$/, '');
  if (!/^https?:\/\//i.test(trimmed)) {
    return trimmed.startsWith('localhost') || trimmed.startsWith('127.0.0.1')
      ? `http://${trimmed}`
      : `https://${trimmed}`;
  }
  return trimmed;
}

export const API_BASE_URL = normalizeApiBaseUrl(
  process.env.NEXT_PUBLIC_API_URL || process.env.API_URL
);

const TOKEN_STORAGE_KEY = 'manmilan_admin_access_token';
const ADMIN_USER_KEY = 'manmilan_admin_user';

export interface AdminUserSummary {
  id: string;
  email: string | null;
  phone: string | null;
  role: 'USER' | 'ADMIN';
  isVerified: boolean;
  isEmailVerified?: boolean;
  isPhoneVerified?: boolean;
  isActive?: boolean;
  isBanned: boolean;
  lastActiveAt?: string;
  createdAt: string;
  profile: {
    id?: string;
    profileCode: string;
    fullName?: string;
    displayName: string;
    gender?: string;
    age?: number | null;
    height?: string | null;
    religion?: string | null;
    caste?: string | null;
    subCaste?: string | null;
    motherTongue?: string | null;
    nativeDistrict?: string | null;
    rashi?: string | null;
    nakshatra?: string | null;
    manglikStatus?: string | null;
    diet?: string | null;
    occupation: string | null;
    highestDegree?: string | null;
    annualIncome?: string | null;
    currentCity: string | null;
    bio?: string | null;
    avatarUrl: string | null;
    isSpotlight?: boolean;
    completenessScore: number;
  } | null;
}

export type DashboardRange = '7d' | '30d' | '90d';

export interface DashboardActivityPoint {
  label: string;
  isoDate: string;
  signups: number;
  matches: number;
  messages: number;
  revenue: number;
}

export interface AdminReferralConfig {
  isEnabled: boolean;
  referrerRewardAmount: number;
  referredRewardAmount: number;
  updatedAt: string;
}

export interface AdminReferralItem {
  id: string;
  referrerId: string;
  referredUserId: string;
  referralCodeUsed: string;
  status: 'PENDING' | 'QUALIFIED' | 'REWARDED' | 'REJECTED';
  referrerReward: number;
  referredReward: number;
  qualifyingSubscriptionId: string | null;
  rejectionReason: string | null;
  qualifiedAt: string | null;
  rewardedAt: string | null;
  createdAt: string;
  referrer: {
    id: string;
    email: string | null;
    phone: string | null;
    referralCode: string | null;
    wallet?: { balance: number; availableBalance: number } | null;
    profile: { displayName: string; fullName?: string; profileCode: string; avatarUrl: string | null } | null;
  };
  referredUser: {
    id: string;
    email: string | null;
    phone: string | null;
    createdAt?: string;
    wallet?: { balance: number; availableBalance: number } | null;
    profile: { displayName: string; fullName?: string; profileCode: string; avatarUrl: string | null } | null;
  };
  qualifyingSubscription?: {
    id: string;
    planTier: string;
    billingCycle: string;
    amountPaid: number;
    walletAmountUsed: number;
    paymentMethod: string | null;
    startsAt: string;
  } | null;
}

export interface AdminReferralsResponse {
  config: AdminReferralConfig;
  stats: {
    totalReferrals: number;
    successfulReferrals: number;
    pendingReferrals: number;
    totalRewardsDistributed: number;
  };
  referrals: AdminReferralItem[];
}

export interface DashboardMetricsResponse {
  range: DashboardRange;
  metrics: {
    totalUsers: number;
    verifiedUsers: number;
    pendingVerification: number;
    bannedUsers: number;
    activeLast24h: number;
    onlineNow: number;
    totalInterests: number;
    acceptedMatches: number;
    pendingInterests: number;
    matchAcceptanceRate: number;
    openReports: number;
    openSupportTickets: number;
    totalMessages: number;
    paidSubscribers: number;
    totalRevenue: number;
    periodRevenue: number;
    newUsersInPeriod: number;
    newMatchesInPeriod: number;
    newMessagesInPeriod: number;
    avgCompletenessScore: number;
  };
  activitySeries: DashboardActivityPoint[];
  planBreakdown: { tier: string; count: number }[];
  matchFunnel: {
    sent: number;
    pending: number;
    accepted: number;
    closed: number;
  };
  moderationStats: {
    openReports: number;
    reviewingReports: number;
    resolvedReports: number;
    openSupportTickets: number;
    inProgressSupportTickets: number;
    resolvedSupportTickets: number;
  };
  topCities: { city: string; count: number }[];
  profilesByGender: { gender: string; count: number }[];
  recentUsers: AdminUserSummary[];
}

export interface AdminMatchItem {
  id: string;
  status: 'PENDING' | 'ACCEPTED' | 'DECLINED' | 'WITHDRAWN';
  message: string | null;
  createdAt: string;
  updatedAt: string;
  sender: {
    id: string;
    isVerified: boolean;
    profile: {
      displayName: string;
      profileCode: string;
      avatarUrl: string | null;
      currentCity: string | null;
    } | null;
  };
  receiver: {
    id: string;
    isVerified: boolean;
    profile: {
      displayName: string;
      profileCode: string;
      avatarUrl: string | null;
      currentCity: string | null;
    } | null;
  };
}

export interface AdminReportItem {
  id: string;
  reason: string;
  details: string | null;
  status: 'OPEN' | 'REVIEWING' | 'RESOLVED' | 'DISMISSED';
  adminNote: string | null;
  createdAt: string;
  reporter: {
    id: string;
    email: string | null;
    profile: { displayName: string; profileCode: string } | null;
  };
  reportedUser: {
    id: string;
    email: string | null;
    isBanned: boolean;
    profile: {
      displayName: string;
      profileCode: string;
      avatarUrl: string | null;
    } | null;
  };
}

export interface AdminSupportTicketItem {
  id: string;
  userId: string;
  category: 'GENERAL' | 'ACCOUNT' | 'SAFETY' | 'BILLING' | 'BUG';
  subject: string;
  message: string;
  status: 'OPEN' | 'IN_PROGRESS' | 'RESOLVED' | 'CLOSED';
  adminNote: string | null;
  resolvedAt: string | null;
  createdAt: string;
  updatedAt: string;
  user: {
    id: string;
    email: string | null;
    phone: string | null;
    profile: {
      displayName: string;
      profileCode: string;
      avatarUrl: string | null;
    } | null;
  };
}

export function getStoredToken(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem(TOKEN_STORAGE_KEY);
}

export function getStoredAdmin(): { email?: string; displayName?: string } | null {
  if (typeof window === 'undefined') return null;
  const raw = localStorage.getItem(ADMIN_USER_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export function setAdminSession(token: string, user: { email?: string | null; displayName?: string }) {
  if (typeof window === 'undefined') return;
  localStorage.setItem(TOKEN_STORAGE_KEY, token);
  localStorage.setItem(ADMIN_USER_KEY, JSON.stringify(user));
}

export function clearAdminSession() {
  if (typeof window === 'undefined') return;
  localStorage.removeItem(TOKEN_STORAGE_KEY);
  localStorage.removeItem(ADMIN_USER_KEY);
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = getStoredToken();
  const res = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(init.headers || {}),
    },
  });

  const payload = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(payload.message || `Request failed (${res.status})`);
  }
  return payload.data as T;
}

export const adminApi = {
  async login(identifier: string, password: string) {
    const data = await request<{
      user: AdminUserSummary & { role: 'USER' | 'ADMIN' };
      accessToken: string;
      refreshToken: string;
    }>('/api/v1/auth/login', {
      method: 'POST',
      body: JSON.stringify({ identifier, password }),
    });

    if (data.user.role !== 'ADMIN') {
      throw new Error('This account does not have Admin Panel access.');
    }

    setAdminSession(data.accessToken, {
      email: data.user.email,
      displayName: data.user.profile?.displayName || 'ManMilan Admin',
    });

    return data;
  },

  getDashboard(range: DashboardRange = '30d') {
    const params = new URLSearchParams({ range });
    return request<DashboardMetricsResponse>(`/api/v1/admin/dashboard?${params.toString()}`);
  },

  getUsers(search = '', filter = 'all') {
    const params = new URLSearchParams();
    if (search) params.set('search', search);
    if (filter) params.set('filter', filter);
    return request<AdminUserSummary[]>(`/api/v1/admin/users?${params.toString()}`);
  },

  verifyUser(userId: string, isVerified: boolean) {
    return request<{ id: string; isVerified: boolean }>(
      `/api/v1/admin/users/${userId}/verify`,
      {
        method: 'PATCH',
        body: JSON.stringify({ isVerified }),
      }
    );
  },

  updateUserStatus(
    userId: string,
    patch: { isBanned?: boolean; isActive?: boolean; isSpotlight?: boolean }
  ) {
    return request<AdminUserSummary>(`/api/v1/admin/users/${userId}/status`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    });
  },

  getMatches(status = 'ALL') {
    const params = new URLSearchParams();
    if (status) params.set('status', status);
    return request<AdminMatchItem[]>(`/api/v1/admin/matches?${params.toString()}`);
  },

  getReports(status = 'ALL') {
    const params = new URLSearchParams();
    if (status) params.set('status', status);
    return request<AdminReportItem[]>(`/api/v1/admin/reports?${params.toString()}`);
  },

  updateReport(
    reportId: string,
    payload: {
      status: 'OPEN' | 'REVIEWING' | 'RESOLVED' | 'DISMISSED';
      adminNote?: string;
      banReportedUser?: boolean;
    }
  ) {
    return request<AdminReportItem>(`/api/v1/admin/reports/${reportId}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },

  broadcastNotification(title: string, body: string) {
    return request<{ recipients: number }>('/api/v1/admin/notifications/broadcast', {
      method: 'POST',
      body: JSON.stringify({ title, body }),
    });
  },

  getSupportTickets(status = 'ALL', category = 'ALL') {
    const params = new URLSearchParams();
    if (status) params.set('status', status);
    if (category) params.set('category', category);
    return request<AdminSupportTicketItem[]>(`/api/v1/admin/support-tickets?${params.toString()}`);
  },

  updateSupportTicket(
    ticketId: string,
    payload: {
      status: 'OPEN' | 'IN_PROGRESS' | 'RESOLVED' | 'CLOSED';
      adminNote?: string;
    }
  ) {
    return request<AdminSupportTicketItem>(`/api/v1/admin/support-tickets/${ticketId}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },

  getReferrals(status = 'ALL') {
    const params = new URLSearchParams();
    if (status) params.set('status', status);
    return request<AdminReferralsResponse>(`/api/v1/admin/referrals?${params.toString()}`);
  },

  getReferralDetail(referralId: string) {
    return request<AdminReferralItem>(`/api/v1/admin/referrals/${referralId}`);
  },

  updateReferralSettings(payload: {
    isEnabled?: boolean;
    referrerRewardAmount?: number;
    referredRewardAmount?: number;
  }) {
    return request<AdminReferralConfig>('/api/v1/admin/referrals/settings', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },

  rejectReferral(referralId: string, rejectionReason?: string) {
    return request<AdminReferralItem>(`/api/v1/admin/referrals/${referralId}`, {
      method: 'PATCH',
      body: JSON.stringify({ status: 'REJECTED', rejectionReason }),
    });
  },
};
