import { Platform } from 'react-native';
import Constants from 'expo-constants';
import * as Device from 'expo-device';
import {
  addNotificationResponseReceivedListener,
  AndroidImportance,
  getDevicePushTokenAsync,
  getExpoPushTokenAsync,
  getPermissionsAsync,
  requestPermissionsAsync,
  setNotificationChannelAsync,
  setNotificationHandler,
} from 'expo-notifications';
import { notificationsApi } from '@/services/api/manmilanApi';

// Configure foreground presentation behavior
setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
  }),
});

let lastRegisteredToken: string | null = null;

export interface PushTokensResult {
  fcmToken?: string;
  expoPushToken?: string;
}

function getEasProjectId(): string | undefined {
  const extra = Constants.expoConfig?.extra as { eas?: { projectId?: string } } | undefined;
  return extra?.eas?.projectId ?? Constants.easConfig?.projectId ?? undefined;
}

async function ensureAndroidChannel(): Promise<void> {
  if (Platform.OS !== 'android') return;
  await setNotificationChannelAsync('default', {
    name: 'General Alerts',
    importance: AndroidImportance.MAX,
    vibrationPattern: [0, 250, 250, 250],
    lightColor: '#FD4C82',
  });
}

export const notificationService = {
  async registerForPushNotifications(): Promise<PushTokensResult | null> {
    if (Platform.OS === 'web') return null;

    try {
      await ensureAndroidChannel();

      if (!Device.isDevice) {
        return null;
      }

      const { status: existingStatus } = await getPermissionsAsync();
      let finalStatus = existingStatus;

      if (existingStatus !== 'granted') {
        const { status } = await requestPermissionsAsync();
        finalStatus = status;
      }

      if (finalStatus !== 'granted') {
        return null;
      }

      let fcmToken: string | undefined;
      let expoPushToken: string | undefined;

      try {
        const devicePushToken = await getDevicePushTokenAsync();
        if (typeof devicePushToken.data === 'string' && devicePushToken.data.trim()) {
          fcmToken = devicePushToken.data.trim();
        }
      } catch {
        // Unavailable in simulators or Expo Go without custom native setup
      }

      try {
        const projectId = getEasProjectId();
        const expoTokenData = projectId
          ? await getExpoPushTokenAsync({ projectId })
          : await getExpoPushTokenAsync();
        if (typeof expoTokenData.data === 'string' && expoTokenData.data.trim()) {
          expoPushToken = expoTokenData.data.trim();
        }
      } catch {
        // Unavailable without EAS projectId or in unsupported runtimes
      }

      if (!fcmToken && !expoPushToken) {
        return null;
      }

      return { fcmToken, expoPushToken };
    } catch {
      return null;
    }
  },

  async syncDeviceToken(): Promise<void> {
    const tokens = await notificationService.registerForPushNotifications();
    if (!tokens) return;

    const platform = Platform.OS === 'ios' ? 'ios' : 'android';
    lastRegisteredToken = tokens.fcmToken || tokens.expoPushToken || null;

    await notificationsApi
      .registerDeviceToken({
        fcmToken: tokens.fcmToken,
        expoPushToken: tokens.expoPushToken,
        platform,
        deviceName: Device.modelName || undefined,
      })
      .catch(() => {});
  },

  async unregisterCurrentDevice(): Promise<void> {
    const tokenToRemove = lastRegisteredToken ?? undefined;
    lastRegisteredToken = null;
    await notificationsApi.removeDeviceToken(tokenToRemove).catch(() => {});
  },

  subscribeToNotificationTaps(onNavigate: (path: string) => void): () => void {
    const subscription = addNotificationResponseReceivedListener(response => {
      const data = (response.notification.request.content.data || {}) as Record<string, unknown>;
      const type = typeof data.type === 'string' ? data.type : '';
      const conversationId =
        typeof data.conversationId === 'string' ? data.conversationId : undefined;
      const route = typeof data.route === 'string' ? data.route : undefined;

      if (type === 'MESSAGE' && conversationId) {
        onNavigate(`/chat/${conversationId}`);
      } else if (type === 'INTEREST_RECEIVED' || type === 'INTEREST_ACCEPTED') {
        onNavigate('/(tabs)/inbox');
      } else if (route) {
        onNavigate(route);
      } else {
        onNavigate('/notifications');
      }
    });

    return () => {
      subscription.remove();
    };
  },
};
