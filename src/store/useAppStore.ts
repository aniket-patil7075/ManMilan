import { create } from 'zustand';
import { STORAGE_KEYS } from '@/constants/storageKeys';
import { asyncStorage } from '@/services/storage/asyncStorage';

export type ThemePreference = 'system' | 'light' | 'dark';

interface AppState {
  themePreference: ThemePreference;
  isOnboarded: boolean;
  setThemePreference: (theme: ThemePreference) => Promise<void>;
  setOnboarded: (completed: boolean) => Promise<void>;
  hydrateAppSettings: () => Promise<void>;
}

export const useAppStore = create<AppState>(set => ({
  themePreference: 'system',
  isOnboarded: false,

  setThemePreference: async (theme: ThemePreference) => {
    set({ themePreference: theme });
    await asyncStorage.setItem(STORAGE_KEYS.APP_THEME, theme);
  },

  setOnboarded: async (completed: boolean) => {
    set({ isOnboarded: completed });
    await asyncStorage.setItem(STORAGE_KEYS.ONBOARDING_COMPLETED, completed);
  },

  hydrateAppSettings: async () => {
    const [savedTheme, savedOnboarding] = await Promise.all([
      asyncStorage.getItem<ThemePreference>(STORAGE_KEYS.APP_THEME),
      asyncStorage.getItem<boolean>(STORAGE_KEYS.ONBOARDING_COMPLETED),
    ]);

    set({
      themePreference: savedTheme || 'system',
      isOnboarded: !!savedOnboarding,
    });
  },
}));
