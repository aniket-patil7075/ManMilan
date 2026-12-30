import { http } from './apiClient';
import { tokenService } from './tokenService';

export interface ApiEnvelope<T> {
  success: boolean;
  message?: string;
  data: T;
}

export interface BackendPhoto {
  id: string;
  url: string;
  isPrimary: boolean;
  sortOrder: number;
}

export interface BackendProfile {
  id: string;
  userId: string;
  profileCode: string;
  profileFor: string;
  fullName: string;
  displayName: string;
  gender: 'Male' | 'Female';
  dateOfBirth: string | null;
  age: number | null;
  height: string | null;
  maritalStatus: string;
  religion: string | null;
  caste: string | null;
  subCaste?: string | null;
  motherTongue: string | null;
  diet: string | null;
  currentCity: string | null;
  hometown: string | null;
  nativeDistrict?: string | null;
  gotra?: string | null;
  devak?: string | null;
  kuldaiwat?: string | null;
  mamaSurname?: string | null;
  rashi?: string | null;
  nakshatra?: string | null;
  nadi?: string | null;
  gan?: string | null;
  manglikStatus?: string | null;
  birthTime?: string | null;
  birthPlace?: string | null;
  highestDegree: string | null;
  college: string | null;
  occupation: string | null;
  employedIn: string | null;
  annualIncome: string | null;
  workLocation: string | null;
  bio: string | null;
  interests: string[];
  familyType: string | null;
  familyValues: string | null;
  fatherOccupation: string | null;
  motherOccupation: string | null;
  siblings: string | null;
  avatarUrl: string | null;
  isOnline: boolean;
  showOnlineStatus?: boolean;
  isConnected?: boolean;
  isContactHidden?: boolean;
  isPhotosProtected?: boolean;
  isSpotlight: boolean;
  completenessScore: number;
  profileViews: number;
  photos?: BackendPhoto[];
  user?: {
    id: string;
    email?: string | null;
    phone?: string | null;
    isVerified: boolean;
    isEmailVerified?: boolean;
    isPhoneVerified?: boolean;
    lastActiveAt?: string;
  };
}

export interface AuthSessionData {
  user: {
    id: string;
    email: string | null;
    phone: string | null;
    role: 'USER' | 'ADMIN';
    referralCode?: string | null;
    isVerified: boolean;
    profile: BackendProfile | null;
  };
  accessToken: string;
  refreshToken: string;
  devOtp?: string;
}

export interface BackendStory {
  id: string;
  userId: string;
  mediaUrl: string;
  caption: string | null;
  user: {
    id: string;
    isVerified: boolean;
    profile: {
      displayName: string;
      avatarUrl: string | null;
      isOnline: boolean;
    } | null;
  };
}

export interface BackendInterest {
  id: string;
  senderId: string;
  receiverId: string;
  status: 'PENDING' | 'ACCEPTED' | 'DECLINED' | 'WITHDRAWN';
  message: string | null;
  createdAt: string;
  updatedAt: string;
  sender?: {
    id: string;
    isVerified: boolean;
    profile: BackendProfile | null;
  };
  receiver?: {
    id: string;
    isVerified: boolean;
    profile: BackendProfile | null;
  };
}

export interface BackendShortlistItem {
  id: string;
  userId: string;
  targetUserId: string;
  createdAt: string;
  target: {
    id: string;
    isVerified: boolean;
    profile: BackendProfile | null;
  };
}

export interface BackendIgnoredItem {
  id: string;
  userId: string;
  targetUserId: string;
  createdAt: string;
  target: {
    id: string;
    isVerified: boolean;
    profile: BackendProfile | null;
  };
}

export interface BackendConversationSummary {
  id: string;
  lastMessageAt: string;
  isBlocked?: boolean;
  isBlockedByMe?: boolean;
  lastMessage: {
    id: string;
    senderId: string;
    content: string;
    isRead: boolean;
    createdAt: string;
  } | null;
  partner: {
    id: string;
    isVerified: boolean;
    profile: {
      displayName: string;
      avatarUrl: string | null;
      isOnline: boolean;
      occupation: string | null;
    } | null;
  };
}

export type BackendMessageType = 'TEXT' | 'IMAGE' | 'AUDIO' | 'DOCUMENT';

export interface BackendChatMessage {
  id: string;
  conversationId: string;
  senderId: string;
  content: string;
  type?: BackendMessageType;
  attachmentUrl?: string | null;
  attachmentName?: string | null;
  attachmentMime?: string | null;
  attachmentSize?: number | null;
  durationMs?: number | null;
  isRead: boolean;
  createdAt: string;
}

export interface BackendNotification {
  id: string;
  type: 'INTEREST_RECEIVED' | 'INTEREST_ACCEPTED' | 'MESSAGE' | 'PROFILE_VIEW' | 'SYSTEM';
  title: string;
  body: string;
  data: Record<string, unknown> | null;
  isRead: boolean;
  createdAt: string;
}

export interface BackendSafetyReport {
  id: string;
  reportedUserId: string;
  reason: string;
  status: string;
  createdAt: string;
  reportedUser?: {
    id: string;
    profile: {
      id: string;
      displayName: string;
      fullName: string;
      currentCity: string | null;
      avatarUrl: string | null;
    } | null;
  };
}

export type BackendPlanTier = 'free' | 'premium' | 'vip';
export type BackendBillingCycle = 'monthly' | 'three_months' | 'six_months' | 'yearly';
export type BackendSubscriptionStatus = 'ACTIVE' | 'SCHEDULED' | 'EXPIRED' | 'CANCELLED';

export interface BackendSubscriptionRecord {
  id: string;
  planId: BackendPlanTier;
  billingCycle: BackendBillingCycle;
  status: BackendSubscriptionStatus;
  amountPaid: number;
  walletAmountUsed?: number;
  paymentMethod: string | null;
  startsAt: string;
  expiresAt: string | null;
  cancelledAt: string | null;
  createdAt: string;
}

export interface BackendPlanSummary {
  planId: BackendPlanTier;
  billingCycle: BackendBillingCycle;
  activatedAt: string | null;
  expiresAt: string | null;
  activeSubscription: BackendSubscriptionRecord | null;
  scheduledSubscriptions: BackendSubscriptionRecord[];
  history: BackendSubscriptionRecord[];
}

export interface BackendMutedUser {
  id: string;
  mutedUserId: string;
  createdAt: string;
  mutedUser?: {
    id: string;
    profile: {
      id: string;
      displayName: string;
      fullName: string;
      currentCity: string | null;
      avatarUrl: string | null;
    } | null;
  };
}

export interface DiscoverParams {
  search?: string;
  minAge?: number;
  maxAge?: number;
  location?: string;
  distance?: number;
  religion?: string;
  caste?: string;
  nativeDistrict?: string;
  maritalStatus?: string;
  height?: string;
  education?: string;
  profession?: string;
  income?: string;
  diet?: string;
  verifiedOnly?: boolean;
  withPhotoOnly?: boolean;
  kundliMatch?: boolean;
}

export interface SavedFilterPreferences {
  minAge: number;
  maxAge: number;
  height: string;
  education: string;
  diet: string;
  location: string;
}

function buildFileFormData(
  uri: string,
  options?: {
    fieldName?: string;
    fileName?: string;
    mimeType?: string;
    extraFields?: Record<string, string>;
  }
): FormData {
  const formData = new FormData();
  const fieldName = options?.fieldName ?? 'file';
  const filename = options?.fileName || uri.split('/').pop() || 'upload.jpg';
  const ext = filename.split('.').pop()?.toLowerCase();
  const inferredMime =
    ext === 'png'
      ? 'image/png'
      : ext === 'm4a'
        ? 'audio/mp4'
        : ext === 'mp3'
          ? 'audio/mpeg'
          : ext === 'wav'
            ? 'audio/wav'
            : ext === 'pdf'
              ? 'application/pdf'
              : 'image/jpeg';

  formData.append(fieldName, {
    uri,
    name: filename,
    type: options?.mimeType || inferredMime,
  } as unknown as Blob);

  if (options?.extraFields) {
    Object.entries(options.extraFields).forEach(([key, value]) => {
      formData.append(key, value);
    });
  }

  return formData;
}

export const authApi = {
  async register(payload: {
    fullName: string;
    identifier: string;
    password: string;
    referralCode?: string;
  }) {
    const res = await http.post<ApiEnvelope<AuthSessionData>>('/auth/register', payload);
    await Promise.all([
      tokenService.setAccessToken(res.data.accessToken),
      tokenService.setRefreshToken(res.data.refreshToken),
    ]);
    return res.data;
  },

  async verifyOtp(payload: { identifier: string; code: string }) {
    const res = await http.post<ApiEnvelope<unknown>>('/auth/verify-otp', payload);
    return res;
  },

  async resendOtp(payload: { identifier: string }) {
    const res = await http.post<ApiEnvelope<unknown> & { devOtp?: string }>(
      '/auth/resend-otp',
      payload
    );
    return res;
  },

  async login(payload: { identifier: string; password: string }) {
    const res = await http.post<ApiEnvelope<AuthSessionData>>('/auth/login', payload);
    await Promise.all([
      tokenService.setAccessToken(res.data.accessToken),
      tokenService.setRefreshToken(res.data.refreshToken),
    ]);
    return res.data;
  },

  async getMe() {
    const res = await http.get<ApiEnvelope<AuthSessionData['user']>>('/auth/me');
    return res.data;
  },

  async logout() {
    const refreshToken = await tokenService.getRefreshToken();
    try {
      await http.post('/auth/logout', { refreshToken });
    } catch {
      // Clear local session even if server is unreachable
    }
    await tokenService.clearTokens();
  },

  async deactivateAccount() {
    await http.patch('/auth/deactivate');
    await tokenService.clearTokens();
  },

  async deleteAccount() {
    await http.delete('/auth/me');
    await tokenService.clearTokens();
  },
};

export interface BackendProfileSettings {
  matchAlerts: boolean;
  messageAlerts: boolean;
  interestAlerts: boolean;
  showOnlineStatus: boolean;
  hideContactUntilMatch: boolean;
  blurPhotosUntilMatch: boolean;
  discoverableProfile: boolean;
  verifiedMessagesOnly: boolean;
}

export const profilesApi = {
  async getMyProfile() {
    const res = await http.get<ApiEnvelope<BackendProfile>>('/profiles/me');
    return res.data;
  },

  async updateMyProfile(payload: Record<string, unknown>) {
    const res = await http.put<ApiEnvelope<BackendProfile>>('/profiles/me', payload);
    return res.data;
  },

  async updatePresence(payload: { isOnline?: boolean; showOnlineStatus?: boolean }) {
    const res = await http.patch<ApiEnvelope<{ isOnline: boolean; showOnlineStatus: boolean }>>(
      '/profiles/me/presence',
      payload
    );
    return res.data;
  },

  async getMySettings() {
    const res = await http.get<ApiEnvelope<BackendProfileSettings>>('/profiles/me/settings');
    return res.data;
  },

  async updateMySettings(payload: Partial<BackendProfileSettings>) {
    const res = await http.patch<ApiEnvelope<BackendProfileSettings>>(
      '/profiles/me/settings',
      payload
    );
    return res.data;
  },

  async uploadAvatar(uri: string) {
    const formData = buildFileFormData(uri);
    const res = await http.post<ApiEnvelope<{ avatarUrl: string; storagePath: string }>>(
      '/profiles/me/avatar',
      formData,
      { headers: { 'Content-Type': 'multipart/form-data' } }
    );
    return res.data;
  },

  async uploadPhoto(uri: string) {
    const formData = buildFileFormData(uri);
    const res = await http.post<ApiEnvelope<BackendPhoto>>('/profiles/me/photos', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return res.data;
  },

  async deletePhoto(photoId: string) {
    return http.delete<ApiEnvelope<unknown>>(`/profiles/me/photos/${photoId}`);
  },

  async discover(params: DiscoverParams = {}) {
    const res = await http.get<ApiEnvelope<BackendProfile[]>>('/profiles/discover', { params });
    return res.data;
  },

  async getMyFilters() {
    const res = await http.get<ApiEnvelope<SavedFilterPreferences>>('/profiles/me/filters');
    return res.data;
  },

  async updateMyFilters(payload: Partial<SavedFilterPreferences>) {
    const res = await http.put<ApiEnvelope<SavedFilterPreferences>>(
      '/profiles/me/filters',
      payload
    );
    return res.data;
  },

  async getStories() {
    const res = await http.get<ApiEnvelope<BackendStory[]>>('/profiles/stories');
    return res.data;
  },

  async getProfileById(id: string) {
    const res = await http.get<ApiEnvelope<BackendProfile>>(`/profiles/${id}`);
    return res.data;
  },
};

export const matchesApi = {
  async getSentInterests() {
    const res = await http.get<ApiEnvelope<BackendInterest[]>>('/matches/interests/sent');
    return res.data;
  },

  async getReceivedInterests() {
    const res = await http.get<ApiEnvelope<BackendInterest[]>>('/matches/interests/received');
    return res.data;
  },

  async sendInterest(receiverId: string, message?: string) {
    const res = await http.post<ApiEnvelope<BackendInterest>>('/matches/interests', {
      receiverId,
      message,
    });
    return res.data;
  },

  async respondInterest(interestId: string, status: 'ACCEPTED' | 'DECLINED' | 'WITHDRAWN') {
    const res = await http.patch<ApiEnvelope<BackendInterest>>(`/matches/interests/${interestId}`, {
      status,
    });
    return res.data;
  },

  async toggleShortlist(targetUserId: string) {
    const res = await http.post<{ success: boolean; shortlisted: boolean }>(
      `/matches/shortlist/${targetUserId}`
    );
    return res;
  },

  async getShortlist() {
    const res = await http.get<ApiEnvelope<BackendShortlistItem[]>>('/matches/shortlist');
    return res.data;
  },

  async getIgnored() {
    const res = await http.get<ApiEnvelope<BackendIgnoredItem[]>>('/matches/ignored');
    return res.data;
  },

  async ignoreUser(targetUserId: string) {
    return http.post<ApiEnvelope<unknown> & { ignored: boolean }>(
      `/matches/ignore/${targetUserId}`
    );
  },

  async unignoreUser(targetUserId: string) {
    return http.delete<ApiEnvelope<unknown> & { ignored: boolean }>(
      `/matches/ignore/${targetUserId}`
    );
  },

  async clearIgnored() {
    return http.delete<ApiEnvelope<unknown>>('/matches/ignore');
  },
};

export const chatsApi = {
  async getConversations() {
    const res = await http.get<ApiEnvelope<BackendConversationSummary[]>>('/chats/conversations');
    return res.data;
  },

  async getOrCreateConversation(partnerUserId: string) {
    const res = await http.post<ApiEnvelope<BackendConversationSummary>>('/chats/conversations', {
      partnerUserId,
    });
    return res.data;
  },

  async getMessages(conversationId: string) {
    const res = await http.get<ApiEnvelope<BackendChatMessage[]>>(
      `/chats/conversations/${conversationId}/messages`
    );
    return res.data;
  },

  async sendMessage(conversationId: string, content: string) {
    const res = await http.post<ApiEnvelope<BackendChatMessage>>(
      `/chats/conversations/${conversationId}/messages`,
      { content }
    );
    return res.data;
  },

  async uploadAttachment(
    conversationId: string,
    payload: {
      uri: string;
      fileName?: string;
      mimeType?: string;
      type?: BackendMessageType;
      caption?: string;
      durationMs?: number;
    }
  ) {
    const extraFields: Record<string, string> = {};
    if (payload.type) extraFields.type = payload.type;
    if (payload.caption) extraFields.caption = payload.caption;
    if (typeof payload.durationMs === 'number' && payload.durationMs > 0) {
      extraFields.durationMs = String(Math.round(payload.durationMs));
    }

    const formData = buildFileFormData(payload.uri, {
      fileName: payload.fileName,
      mimeType: payload.mimeType,
      extraFields,
    });

    const res = await http.post<ApiEnvelope<BackendChatMessage>>(
      `/chats/conversations/${conversationId}/attachments`,
      formData,
      { headers: { 'Content-Type': 'multipart/form-data' } }
    );
    return res.data;
  },

  async markRead(conversationId: string) {
    return http.patch<ApiEnvelope<unknown>>(`/chats/conversations/${conversationId}/read`);
  },

  async clearChat(conversationId: string) {
    return http.delete<ApiEnvelope<unknown>>(`/chats/conversations/${conversationId}/messages`);
  },

  async deleteMessage(conversationId: string, messageId: string) {
    return http.delete<ApiEnvelope<unknown>>(
      `/chats/conversations/${conversationId}/messages/${messageId}`
    );
  },

  async deleteConversation(conversationId: string) {
    return http.delete<ApiEnvelope<unknown>>(`/chats/conversations/${conversationId}`);
  },
};

export const notificationsApi = {
  async list() {
    const res =
      await http.get<ApiEnvelope<{ items: BackendNotification[]; unreadCount: number }>>(
        '/notifications'
      );
    return res.data;
  },

  async markRead(id: string) {
    return http.patch<ApiEnvelope<unknown>>(`/notifications/${id}/read`);
  },

  async markAllRead() {
    return http.patch<ApiEnvelope<unknown>>('/notifications/read-all');
  },

  async registerDeviceToken(payload: {
    fcmToken?: string;
    expoPushToken?: string;
    platform?: 'android' | 'ios' | 'web';
    deviceName?: string;
  }) {
    return http.post<ApiEnvelope<unknown>>('/notifications/device-token', payload);
  },

  async removeDeviceToken(token?: string) {
    return http.delete<ApiEnvelope<unknown>>('/notifications/device-token', {
      data: token ? { token } : undefined,
    });
  },

  async sendTestPush() {
    return http.post<ApiEnvelope<{ expoSent: number; fcmSent: number }>>(
      '/notifications/test-push'
    );
  },
};

export const reportsApi = {
  async create(payload: { reportedUserId: string; reason: string; details?: string }) {
    return http.post<ApiEnvelope<unknown>>('/reports', payload);
  },

  async getMine() {
    const res = await http.get<ApiEnvelope<BackendSafetyReport[]>>('/reports/mine');
    return res.data;
  },

  async getBlocked() {
    const res = await http.get<ApiEnvelope<BackendSafetyReport[]>>('/reports/blocked');
    return res.data;
  },

  async blockUser(targetUserId: string, details?: string) {
    const res = await http.post<ApiEnvelope<BackendSafetyReport>>(
      `/reports/block/${targetUserId}`,
      details ? { details } : undefined
    );
    return res.data;
  },

  async unblockUser(targetUserId: string) {
    return http.delete<ApiEnvelope<unknown>>(`/reports/block/${targetUserId}`);
  },
};

export const plansApi = {
  async getCurrentPlan() {
    const res = await http.get<ApiEnvelope<BackendPlanSummary>>('/plans/current');
    return res.data;
  },

  async activatePlan(payload: {
    planId: BackendPlanTier;
    billingCycle: BackendBillingCycle;
    paymentMethod?: string;
    useWallet?: boolean;
  }) {
    const res = await http.post<
      ApiEnvelope<BackendPlanSummary> & {
        mode: string;
        message: string;
        wallet?: { balance: number; availableBalance: number };
      }
    >('/plans/activate', payload);
    return {
      mode: res.mode,
      message: res.message,
      summary: res.data,
      wallet: res.wallet,
    };
  },

  async expireCurrentPlan() {
    const res = await http.post<ApiEnvelope<BackendPlanSummary> & { message: string }>(
      '/plans/expire'
    );
    return {
      message: res.message,
      summary: res.data,
    };
  },

  async cancelScheduledPlan(subscriptionId: string) {
    const res = await http.delete<ApiEnvelope<BackendPlanSummary> & { message: string }>(
      `/plans/scheduled/${subscriptionId}`
    );
    return {
      message: res.message,
      summary: res.data,
    };
  },
};

export const mutesApi = {
  async getMutedUsers() {
    const res = await http.get<ApiEnvelope<BackendMutedUser[]>>('/mutes');
    return res.data;
  },

  async muteUser(targetUserId: string) {
    const res = await http.post<ApiEnvelope<BackendMutedUser>>(`/mutes/${targetUserId}`);
    return res.data;
  },

  async unmuteUser(targetUserId: string) {
    return http.delete<ApiEnvelope<unknown>>(`/mutes/${targetUserId}`);
  },
};

export type SupportTicketCategory = 'GENERAL' | 'ACCOUNT' | 'SAFETY' | 'BILLING' | 'BUG';
export type SupportTicketStatus = 'OPEN' | 'IN_PROGRESS' | 'RESOLVED' | 'CLOSED';

export interface BackendSupportTicket {
  id: string;
  userId: string;
  category: SupportTicketCategory;
  subject: string;
  message: string;
  status: SupportTicketStatus;
  adminNote: string | null;
  resolvedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export type BackendWalletTransactionType = 'CREDIT' | 'DEBIT';
export type BackendWalletTransactionSource =
  'REFERRAL' | 'PACKAGE_PURCHASE' | 'ADMIN_ADJUSTMENT' | 'REFUND' | 'WITHDRAWAL';

export interface BackendWalletTransaction {
  id: string;
  type: BackendWalletTransactionType;
  source: BackendWalletTransactionSource;
  amount: number;
  balanceAfter: number;
  description: string;
  referenceId: string | null;
  createdAt: string;
}

export interface BackendWalletSummary {
  id: string;
  balance: number;
  availableBalance: number;
  lockedBalance: number;
  totalCredited: number;
  totalDebited: number;
  referralCreditsTotal: number;
  packageDeductionsTotal: number;
  transactions: BackendWalletTransaction[];
}

export const walletApi = {
  async getWallet() {
    const res = await http.get<ApiEnvelope<BackendWalletSummary>>('/wallet');
    return res.data;
  },

  async getTransactions(limit = 50, offset = 0) {
    const res = await http.get<ApiEnvelope<BackendWalletTransaction[]>>(
      `/wallet/transactions?limit=${limit}&offset=${offset}`
    );
    return res.data;
  },
};

export type BackendReferralStatus = 'PENDING' | 'QUALIFIED' | 'REWARDED' | 'REJECTED';

export interface BackendReferralItem {
  id: string;
  referredUserId: string;
  referredUserName: string;
  referredProfileCode: string | null;
  referredAvatarUrl: string | null;
  registeredAt: string;
  qualifiedAt: string | null;
  rewardedAt: string | null;
  status: BackendReferralStatus;
  rewardAmount: number;
}

export interface BackendReferralSummary {
  referralCode: string;
  referralLink: string;
  appShareLink: string;
  config: {
    isEnabled: boolean;
    referrerRewardAmount: number;
    referredRewardAmount: number;
  };
  stats: {
    totalReferrals: number;
    successfulReferrals: number;
    pendingReferrals: number;
    totalRewardsEarned: number;
  };
  referrals: BackendReferralItem[];
}

export const referralsApi = {
  async getMyReferrals() {
    const res = await http.get<ApiEnvelope<BackendReferralSummary>>('/referrals/me');
    return res.data;
  },

  async validateCode(code: string) {
    const encoded = encodeURIComponent(code.trim().toUpperCase());
    const res = await http.get<
      ApiEnvelope<{
        valid: boolean;
        isEnabled: boolean;
        referrerName: string | null;
        referredRewardAmount: number;
      }>
    >(`/referrals/validate/${encoded}`);
    return res.data;
  },
};

export const supportApi = {
  async getMyTickets() {
    const res = await http.get<ApiEnvelope<BackendSupportTicket[]>>('/support/tickets');
    return res.data;
  },

  async createTicket(payload: {
    category?: SupportTicketCategory;
    subject?: string;
    message: string;
  }) {
    const res = await http.post<ApiEnvelope<BackendSupportTicket>>('/support/tickets', payload);
    return res.data;
  },
};
