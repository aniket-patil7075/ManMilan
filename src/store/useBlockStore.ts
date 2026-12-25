import { create } from 'zustand';
import { USER_PROFILE_PHOTOS } from '@/constants';
import { STORAGE_KEYS } from '@/constants/storageKeys';
import { asyncStorage } from '@/services/storage/asyncStorage';
import { reportsApi } from '@/services/api/manmilanApi';

export interface BlockedUserEntry {
  id: string;
  profileId?: string;
  userId: string;
  name: string;
  reason: string;
  avatarUri: string;
  dateLabel: string;
}

interface BlockState {
  blockedUsers: BlockedUserEntry[];
  hydrateBlockedUsers: () => Promise<void>;
  syncFromBackend: () => Promise<void>;
  blockUser: (params: {
    profileId?: string;
    userId?: string;
    name: string;
    avatarUri?: string;
    reason?: string;
    isAuthenticated?: boolean;
  }) => Promise<void>;
  unblockUser: (entry: BlockedUserEntry, isAuthenticated?: boolean) => Promise<void>;
  isBlocked: (profileId?: string, userId?: string) => boolean;
}

export const useBlockStore = create<BlockState>((set, get) => ({
  blockedUsers: [],

  hydrateBlockedUsers: async () => {
    const saved = await asyncStorage
      .getItem<BlockedUserEntry[]>(STORAGE_KEYS.BLOCKED_USERS)
      .catch(() => null);
    if (saved) {
      set({ blockedUsers: saved });
    }
  },

  syncFromBackend: async () => {
    try {
      let rows;
      try {
        rows = await reportsApi.getBlocked();
      } catch {
        const allMine = await reportsApi.getMine();
        rows = allMine.filter(r => r.reason === 'BLOCKED_USER');
      }

      const mapped: BlockedUserEntry[] = rows.map((r, idx) => ({
        id: r.id,
        profileId: r.reportedUser?.profile?.id,
        userId: r.reportedUserId,
        name:
          r.reportedUser?.profile?.displayName ||
          r.reportedUser?.profile?.fullName ||
          'Blocked Member',
        reason: r.reason === 'BLOCKED_USER' ? 'Blocked' : r.reason,
        avatarUri:
          r.reportedUser?.profile?.avatarUrl ||
          USER_PROFILE_PHOTOS[idx % USER_PROFILE_PHOTOS.length],
        dateLabel: new Date(r.createdAt).toLocaleDateString(),
      }));

      set({ blockedUsers: mapped });
      await asyncStorage.setItem(STORAGE_KEYS.BLOCKED_USERS, mapped).catch(() => {});
    } catch {
      // Keep local list when offline
    }
  },

  blockUser: async ({
    profileId,
    userId,
    name,
    avatarUri,
    reason = 'Blocked',
    isAuthenticated = false,
  }) => {
    const resolvedUserId = userId || profileId || `local-${Date.now()}`;
    const existing = get().blockedUsers;

    if (
      existing.some(
        b =>
          b.userId === resolvedUserId ||
          (profileId && (b.profileId === profileId || b.userId === profileId))
      )
    ) {
      return;
    }

    const newEntry: BlockedUserEntry = {
      id: `block-${resolvedUserId}-${Date.now()}`,
      profileId,
      userId: resolvedUserId,
      name,
      reason,
      avatarUri: avatarUri || USER_PROFILE_PHOTOS[0],
      dateLabel: new Date().toLocaleDateString(),
    };

    const next = [newEntry, ...existing];
    set({ blockedUsers: next });
    await asyncStorage.setItem(STORAGE_KEYS.BLOCKED_USERS, next).catch(() => {});

    if (isAuthenticated && userId && !userId.startsWith('demo-')) {
      try {
        await reportsApi.blockUser(userId, reason);
      } catch {
        // Fallback for older backend deployments before /block route is live
        await reportsApi
          .create({
            reportedUserId: userId,
            reason: 'BLOCKED_USER',
            details: `${name} blocked by user`,
          })
          .catch(() => {});
      }
    }
  },

  unblockUser: async (entry, isAuthenticated = false) => {
    const next = get().blockedUsers.filter(
      item => item.id !== entry.id && item.userId !== entry.userId
    );
    set({ blockedUsers: next });
    await asyncStorage.setItem(STORAGE_KEYS.BLOCKED_USERS, next).catch(() => {});

    if (isAuthenticated && entry.userId && !entry.userId.startsWith('demo-')) {
      await reportsApi.unblockUser(entry.userId).catch(() => {});
    }
  },

  isBlocked: (profileId?: string, userId?: string) => {
    const list = get().blockedUsers;
    if (list.length === 0) return false;
    return list.some(
      b =>
        (profileId && (b.profileId === profileId || b.userId === profileId)) ||
        (userId && b.userId === userId)
    );
  },
}));
