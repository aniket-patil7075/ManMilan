import React, { useEffect } from 'react';
import { AppState } from 'react-native';
import { Stack, useRouter } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { STORAGE_KEYS } from '@/constants/storageKeys';
import { QueryProvider } from '@/services/api/queryClient';
import { profilesApi } from '@/services/api/manmilanApi';
import { notificationService } from '@/services/notifications';
import { asyncStorage } from '@/services/storage/asyncStorage';
import { useAuthStore } from '@/store/useAuthStore';
import { useAppStore } from '@/store/useAppStore';
import { useBlockStore } from '@/store/useBlockStore';
import { useMuteStore } from '@/store/useMuteStore';
import { useSubscriptionStore } from '@/store/useSubscriptionStore';
import { useOnboardingDraftStore } from '@/features/profile/store/useOnboardingDraftStore';

// Prevent splash screen from auto-hiding until initial hydration is complete
SplashScreen.preventAutoHideAsync().catch(() => {
  // Splash screen might already be hidden in some environments
});

export default function RootLayout() {
  const router = useRouter();
  const hydrateAuth = useAuthStore(state => state.hydrateAuth);
  const hydrateAppSettings = useAppStore(state => state.hydrateAppSettings);
  const hydrateBlockedUsers = useBlockStore(state => state.hydrateBlockedUsers);
  const hydrateMutedUsers = useMuteStore(state => state.hydrateMutedUsers);
  const syncMutedFromBackend = useMuteStore(state => state.syncFromBackend);
  const hydratePlan = useSubscriptionStore(state => state.hydratePlan);
  const syncPlanFromBackend = useSubscriptionStore(state => state.syncFromBackend);
  const syncBlockedFromBackend = useBlockStore(state => state.syncFromBackend);
  const hydrateDraft = useOnboardingDraftStore(state => state.hydrateDraft);
  const isHydrated = useAuthStore(state => state.isHydrated);
  const isAuthenticated = useAuthStore(state => state.isAuthenticated);

  useEffect(() => {
    async function initializeApp() {
      try {
        await Promise.all([
          hydrateAuth(),
          hydrateAppSettings(),
          hydrateBlockedUsers(),
          hydrateMutedUsers(),
          hydratePlan(),
          hydrateDraft(),
        ]);
      } catch (error) {
        if (__DEV__) {
          console.error('[App Init] Failed during store hydration:', error);
        }
      } finally {
        await SplashScreen.hideAsync().catch(() => {});
      }
    }

    initializeApp();
  }, [
    hydrateAuth,
    hydrateAppSettings,
    hydrateBlockedUsers,
    hydrateMutedUsers,
    hydratePlan,
    hydrateDraft,
  ]);

  useEffect(() => {
    if (isAuthenticated) {
      syncBlockedFromBackend().catch(() => {});
      syncMutedFromBackend().catch(() => {});
      syncPlanFromBackend().catch(() => {});
      notificationService.syncDeviceToken().catch(() => {});
    }
  }, [isAuthenticated, syncBlockedFromBackend, syncMutedFromBackend, syncPlanFromBackend]);

  useEffect(() => {
    if (!isAuthenticated) return undefined;

    asyncStorage
      .getItem<{ showOnlineStatus?: boolean }>(STORAGE_KEYS.SETTINGS_PREFERENCES)
      .then(saved => {
        const showOnlineStatus = saved?.showOnlineStatus ?? true;
        return profilesApi.updatePresence({ isOnline: true, showOnlineStatus });
      })
      .catch(() => {});

    const subscription = AppState.addEventListener('change', nextState => {
      if (nextState === 'active') {
        profilesApi.updatePresence({ isOnline: true }).catch(() => {});
      } else if (nextState === 'background' || nextState === 'inactive') {
        profilesApi.updatePresence({ isOnline: false }).catch(() => {});
      }
    });

    return () => {
      subscription.remove();
    };
  }, [isAuthenticated]);

  useEffect(() => {
    return notificationService.subscribeToNotificationTaps(path => {
      router.push(path as never);
    });
  }, [router]);

  if (!isHydrated) {
    return null;
  }

  return (
    <SafeAreaProvider>
      <QueryProvider>
        <Stack
          screenOptions={{
            headerShown: false,
            animation: 'slide_from_right',
          }}
        >
          <Stack.Screen name="index" />
          <Stack.Screen name="(auth)" />
          <Stack.Screen name="(onboarding)" />
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="notifications" />
          <Stack.Screen name="blocked-users" />
          <Stack.Screen name="muted-users" />
          <Stack.Screen name="privacy-security" />
          <Stack.Screen name="safety-center" />
          <Stack.Screen name="help-support" />
          <Stack.Screen name="plans" />
          <Stack.Screen name="shortlisted" />
          <Stack.Screen name="settings" />
          <Stack.Screen name="profile" />
          <Stack.Screen name="match-breakdown/[id]" />
        </Stack>
      </QueryProvider>
    </SafeAreaProvider>
  );
}
