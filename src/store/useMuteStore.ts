import { create } from 'zustand';
import { USER_PROFILE_PHOTOS } from '@/constants';
import { STORAGE_KEYS } from '@/constants/storageKeys';
import { asyncStorage } from '@/services/storage/asyncStorage';
import { mutesApi } from '@/services/api/manmilanApi';

export interface MutedUserEntry {
  id: string;
  userId: string;
  name: string;
  avatarUri: string;
  dateLabel: string;
}

interface MuteState {
  mutedUsers: MutedUserEntry[];
  hydrateMutedUsers: () => Promise<void>;
  syncFromBackend: () => Promise<void>;
  muteUser: (params: {
    userId: string;
    name: string;
    avatarUri?: string;
    isAuthenticated?: boolean;
  }) => Promise<void>;
  unmuteUser: (userId: string, isAuthenticated?: boolean) => Promise<void>;
  resetMutedUsers: () => Promise<void>;
  isMuted: (userId?: string) => boolean;
}

export const useMuteStore = create<MuteState>((set, get) => ({
  mutedUsers: [],

  hydrateMutedUsers: async () => {
    const saved = await asyncStorage
      .getItem<MutedUserEntry[]>(STORAGE_KEYS.MUTED_USERS)
      .catch(() => null);
    if (saved) {
      set({ mutedUsers: saved });
    }
  },

  syncFromBackend: async () => {
    try {
      const rows = await mutesApi.getMutedUsers();
      const mapped: MutedUserEntry[] = rows.map((r, idx) => ({
        id: r.id,
        userId: r.mutedUserId,
        name: r.mutedUser?.profile?.displayName || r.mutedUser?.profile?.fullName || 'Muted Member',
        avatarUri:
          r.mutedUser?.profile?.avatarUrl || USER_PROFILE_PHOTOS[idx % USER_PROFILE_PHOTOS.length],
        dateLabel: new Date(r.createdAt).toLocaleDateString(),
      }));
      set({ mutedUsers: mapped });
      await asyncStorage.setItem(STORAGE_KEYS.MUTED_USERS, mapped).catch(() => {});
    } catch {
      // Keep cached list when offline
    }
  },

  muteUser: async ({ userId, name, avatarUri, isAuthenticated = false }) => {
    const existing = get().mutedUsers;
    if (existing.some(m => m.userId === userId)) return;

    const newEntry: MutedUserEntry = {
      id: `mute-${userId}-${Date.now()}`,
      userId,
      name,
      avatarUri: avatarUri || USER_PROFILE_PHOTOS[0],
      dateLabel: new Date().toLocaleDateString(),
    };

    const next = [newEntry, ...existing];
    set({ mutedUsers: next });
    await asyncStorage.setItem(STORAGE_KEYS.MUTED_USERS, next).catch(() => {});

    if (isAuthenticated && userId && !userId.startsWith('demo-') && !userId.startsWith('local-')) {
      try {
        const saved = await mutesApi.muteUser(userId);
        const updated = get().mutedUsers.map(item =>
          item.userId === userId
            ? {
                ...item,
                id: saved.id,
                dateLabel: new Date(saved.createdAt).toLocaleDateString(),
              }
            : item
        );
        set({ mutedUsers: updated });
        await asyncStorage.setItem(STORAGE_KEYS.MUTED_USERS, updated).catch(() => {});
      } catch {
        // Keep optimistic local mute if offline
      }
    }
  },

  unmuteUser: async (userId: string, isAuthenticated = false) => {
    const next = get().mutedUsers.filter(item => item.userId !== userId && item.id !== userId);
    set({ mutedUsers: next });
    await asyncStorage.setItem(STORAGE_KEYS.MUTED_USERS, next).catch(() => {});

    if (isAuthenticated && userId && !userId.startsWith('demo-') && !userId.startsWith('local-')) {
      await mutesApi.unmuteUser(userId).catch(() => {});
    }
  },

  resetMutedUsers: async () => {
    set({ mutedUsers: [] });
    await asyncStorage.removeItem(STORAGE_KEYS.MUTED_USERS).catch(() => {});
  },

  isMuted: (userId?: string) => {
    if (!userId) return false;
    return get().mutedUsers.some(m => m.userId === userId || m.id === userId);
  },
}));
