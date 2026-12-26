import { create } from 'zustand';
import { USER_PROFILE_PHOTOS } from '@/constants';
import { STORAGE_KEYS } from '@/constants/storageKeys';
import { asyncStorage } from '@/services/storage/asyncStorage';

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
  muteUser: (params: { userId: string; name: string; avatarUri?: string }) => Promise<void>;
  unmuteUser: (userId: string) => Promise<void>;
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

  muteUser: async ({ userId, name, avatarUri }) => {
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
  },

  unmuteUser: async (userId: string) => {
    const next = get().mutedUsers.filter(item => item.userId !== userId && item.id !== userId);
    set({ mutedUsers: next });
    await asyncStorage.setItem(STORAGE_KEYS.MUTED_USERS, next).catch(() => {});
  },

  isMuted: (userId?: string) => {
    if (!userId) return false;
    return get().mutedUsers.some(m => m.userId === userId || m.id === userId);
  },
}));
