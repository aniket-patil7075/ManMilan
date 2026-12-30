import { create } from 'zustand';
import { authApi } from '@/services/api/manmilanApi';
import { tokenService } from '@/services/api/tokenService';
import { useOnboardingDraftStore } from '@/features/profile/store/useOnboardingDraftStore';
import { notificationService } from '@/services/notifications';
import { useMuteStore } from '@/store/useMuteStore';
import { useSubscriptionStore } from '@/store/useSubscriptionStore';

export interface UserProfile {
  id: string;
  email?: string;
  phone?: string;
  name?: string;
  role?: 'USER' | 'ADMIN';
  isVerified?: boolean;
  [key: string]: unknown;
}

interface AuthState {
  isAuthenticated: boolean;
  isLoading: boolean;
  isHydrated: boolean;
  user: UserProfile | null;
  setAuth: (token: string, user?: UserProfile, refreshToken?: string) => Promise<void>;
  logout: () => Promise<void>;
  deactivateAccount: () => Promise<void>;
  deleteAccount: () => Promise<void>;
  hydrateAuth: () => Promise<void>;
}

const resetClientSessionState = async () => {
  await Promise.all([
    useSubscriptionStore.getState().resetPlan(),
    useMuteStore.getState().resetMutedUsers(),
  ]);
  useOnboardingDraftStore.getState().resetDraft();
};

export const useAuthStore = create<AuthState>(set => ({
  isAuthenticated: false,
  isLoading: false,
  isHydrated: false,
  user: null,

  setAuth: async (token: string, user?: UserProfile, refreshToken?: string) => {
    await tokenService.setAccessToken(token);
    if (refreshToken) {
      await tokenService.setRefreshToken(refreshToken);
    }
    set({
      isAuthenticated: true,
      user: user ?? null,
    });
  },

  logout: async () => {
    await Promise.race([
      Promise.allSettled([notificationService.unregisterCurrentDevice(), authApi.logout()]),
      new Promise<void>(resolve => setTimeout(resolve, 1800)),
    ]);
    await tokenService.clearTokens();
    await resetClientSessionState();
    set({
      isAuthenticated: false,
      user: null,
    });
  },

  deactivateAccount: async () => {
    await notificationService.unregisterCurrentDevice();
    await authApi.deactivateAccount();
    await resetClientSessionState();
    set({
      isAuthenticated: false,
      user: null,
    });
  },

  deleteAccount: async () => {
    await notificationService.unregisterCurrentDevice();
    await authApi.deleteAccount();
    await resetClientSessionState();
    set({
      isAuthenticated: false,
      user: null,
    });
  },

  hydrateAuth: async () => {
    try {
      const token = await tokenService.getAccessToken();
      if (!token) {
        set({
          isAuthenticated: false,
          user: null,
          isHydrated: true,
        });
        return;
      }

      try {
        const me = await authApi.getMe();
        if (me.profile) {
          useOnboardingDraftStore.getState().updateDraft({
            fullName: me.profile.fullName,
            displayName: me.profile.displayName,
            gender: me.profile.gender,
            dateOfBirth: me.profile.dateOfBirth || '',
            email: me.email || '',
            mobileNo: me.phone || '',
            highestDegree: me.profile.highestDegree || '',
            occupation: me.profile.occupation || '',
            employedIn: me.profile.employedIn || '',
            annualIncome: me.profile.annualIncome || '',
            workLocation: me.profile.workLocation || '',
            maritalStatus: me.profile.maritalStatus || 'Never Married',
            height: me.profile.height || '',
            religion: me.profile.religion || 'Hindu',
            caste: me.profile.caste || '',
            subCaste: me.profile.subCaste || '',
            motherTongue: me.profile.motherTongue || 'Marathi',
            diet: me.profile.diet || 'Vegetarian',
            currentCity: me.profile.currentCity || '',
            hometown: me.profile.hometown || '',
            nativeDistrict: me.profile.nativeDistrict || '',
            gotra: me.profile.gotra || '',
            devak: me.profile.devak || '',
            kuldaiwat: me.profile.kuldaiwat || '',
            mamaSurname: me.profile.mamaSurname || '',
            rashi: me.profile.rashi || '',
            nakshatra: me.profile.nakshatra || '',
            nadi: me.profile.nadi || '',
            gan: me.profile.gan || '',
            manglikStatus: me.profile.manglikStatus || '',
            birthTime: me.profile.birthTime || '',
            birthPlace: me.profile.birthPlace || '',
            bio: me.profile.bio || '',
            interests: me.profile.interests || [],
            profileImageUri: me.profile.avatarUrl || null,
          });
        }
        set({
          isAuthenticated: true,
          user: {
            id: me.id,
            email: me.email ?? undefined,
            phone: me.phone ?? undefined,
            name: me.profile?.displayName || me.profile?.fullName,
            role: me.role,
            isVerified: me.isVerified,
          },
          isHydrated: true,
        });
      } catch {
        // Keep local token state if backend is temporarily unreachable
        set({
          isAuthenticated: true,
          isHydrated: true,
        });
      }
    } catch {
      set({
        isAuthenticated: false,
        user: null,
        isHydrated: true,
      });
    }
  },
}));
