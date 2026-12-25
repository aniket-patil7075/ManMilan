import { create } from 'zustand';
import { tokenService } from '@/services/api/tokenService';

export interface UserProfile {
  id: string;
  email?: string;
  name?: string;
  [key: string]: unknown;
}

interface AuthState {
  isAuthenticated: boolean;
  isLoading: boolean;
  isHydrated: boolean;
  user: UserProfile | null;
  setAuth: (token: string, user?: UserProfile) => Promise<void>;
  logout: () => Promise<void>;
  hydrateAuth: () => Promise<void>;
}

export const useAuthStore = create<AuthState>(set => ({
  isAuthenticated: false,
  isLoading: false,
  isHydrated: false,
  user: null,

  setAuth: async (token: string, user?: UserProfile) => {
    await tokenService.setAccessToken(token);
    set({
      isAuthenticated: true,
      user: user ?? null,
    });
  },

  logout: async () => {
    await tokenService.clearTokens();
    set({
      isAuthenticated: false,
      user: null,
    });
  },

  hydrateAuth: async () => {
    try {
      const token = await tokenService.getAccessToken();
      set({
        isAuthenticated: !!token,
        isHydrated: true,
      });
    } catch {
      set({
        isAuthenticated: false,
        isHydrated: true,
      });
    }
  },
}));
