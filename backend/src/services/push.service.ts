import crypto from 'crypto';
import { NotificationType, Prisma } from '@prisma/client';
import { env } from '../config/env';
import { prisma } from '../lib/prisma';

const EXPO_PUSH_URL = 'https://exp.host/--/api/v2/push/send';
const GOOGLE_TOKEN_URL = 'https://oauth2.googleapis.com/token';
const FCM_SCOPE = 'https://www.googleapis.com/auth/firebase.messaging';

let cachedAccessToken: { token: string; expiresAtMs: number } | null = null;

function base64UrlEncode(input: string | Buffer): string {
  return Buffer.from(input)
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

async function getFirebaseAccessToken(): Promise<string | null> {
  if (!env.isFcmConfigured) return null;

  const nowMs = Date.now();
  if (cachedAccessToken && cachedAccessToken.expiresAtMs > nowMs + 60_000) {
    return cachedAccessToken.token;
  }

  const nowSec = Math.floor(nowMs / 1000);
  const header = base64UrlEncode(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const payload = base64UrlEncode(
    JSON.stringify({
      iss: env.FIREBASE_CLIENT_EMAIL,
      scope: FCM_SCOPE,
      aud: GOOGLE_TOKEN_URL,
      exp: nowSec + 3600,
      iat: nowSec,
    })
  );

  const privateKey = env.FIREBASE_PRIVATE_KEY.replace(/\\n/g, '\n');
  const unsignedJwt = `${header}.${payload}`;
  const signature = crypto
    .createSign('RSA-SHA256')
    .update(unsignedJwt)
    .sign(privateKey, 'base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');

  const assertion = `${unsignedJwt}.${signature}`;
  const body = new URLSearchParams({
    grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
    assertion,
  });

  const response = await fetch(GOOGLE_TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: body.toString(),
  });

  if (!response.ok) {
    return null;
  }

  const json = (await response.json()) as { access_token?: string; expires_in?: number };
  if (!json.access_token) return null;

  cachedAccessToken = {
    token: json.access_token,
    expiresAtMs: nowMs + (json.expires_in ?? 3600) * 1000,
  };
  return cachedAccessToken.token;
}

function toStringDataMap(data?: Record<string, unknown> | null): Record<string, string> {
  if (!data) return {};
  const mapped: Record<string, string> = {};
  for (const [key, value] of Object.entries(data)) {
    if (value !== undefined && value !== null) {
      mapped[key] = typeof value === 'string' ? value : JSON.stringify(value);
    }
  }
  return mapped;
}

export async function registerDeviceToken(params: {
  userId: string;
  fcmToken?: string;
  expoPushToken?: string;
  platform?: string;
  deviceName?: string;
}) {
  const fcmToken = params.fcmToken?.trim() || null;
  const expoPushToken = params.expoPushToken?.trim() || null;
  const primaryToken = fcmToken || expoPushToken;

  if (!primaryToken) {
    throw new Error('Either fcmToken or expoPushToken is required');
  }

  const tokenType = fcmToken ? (params.platform === 'ios' ? 'apns' : 'fcm') : 'expo';

  // Ensure no duplicate row holds the companion token on another record
  const conflicts: Prisma.DeviceTokenWhereInput[] = [{ token: primaryToken }];
  if (fcmToken) conflicts.push({ fcmToken });
  if (expoPushToken) conflicts.push({ expoPushToken });

  await prisma.deviceToken.deleteMany({
    where: {
      OR: conflicts,
      token: { not: primaryToken },
    },
  });

  return prisma.deviceToken.upsert({
    where: { token: primaryToken },
    update: {
      userId: params.userId,
      tokenType,
      platform: params.platform || 'android',
      fcmToken,
      expoPushToken,
      deviceName: params.deviceName || null,
      isActive: true,
      lastSeenAt: new Date(),
    },
    create: {
      userId: params.userId,
      token: primaryToken,
      tokenType,
      platform: params.platform || 'android',
      fcmToken,
      expoPushToken,
      deviceName: params.deviceName || null,
      isActive: true,
      lastSeenAt: new Date(),
    },
  });
}

export async function unregisterDeviceToken(userId: string, token?: string) {
  if (token?.trim()) {
    const clean = token.trim();
    await prisma.deviceToken.updateMany({
      where: {
        userId,
        OR: [{ token: clean }, { fcmToken: clean }, { expoPushToken: clean }],
      },
      data: { isActive: false },
    });
    return;
  }

  await prisma.deviceToken.updateMany({
    where: { userId },
    data: { isActive: false },
  });
}

export async function sendPushToUsers(params: {
  userIds: string[];
  title: string;
  body: string;
  data?: Record<string, unknown>;
}): Promise<{ expoSent: number; fcmSent: number }> {
  const uniqueUserIds = [...new Set(params.userIds.filter(Boolean))];
  if (uniqueUserIds.length === 0) return { expoSent: 0, fcmSent: 0 };

  const deviceTokens = await prisma.deviceToken.findMany({
    where: {
      userId: { in: uniqueUserIds },
      isActive: true,
    },
  });

  if (deviceTokens.length === 0) {
    return { expoSent: 0, fcmSent: 0 };
  }

  let expoSent = 0;
  let fcmSent = 0;
  const staleTokenIds: string[] = [];

  // 1. Send via Expo Push API for any registered Expo push tokens
  const expoRows = deviceTokens.filter(
    row =>
      row.expoPushToken &&
      (row.expoPushToken.startsWith('ExponentPushToken[') ||
        row.expoPushToken.startsWith('ExpoPushToken['))
  );

  if (expoRows.length > 0) {
    for (let i = 0; i < expoRows.length; i += 100) {
      const batch = expoRows.slice(i, i + 100);
      try {
        const res = await fetch(EXPO_PUSH_URL, {
          method: 'POST',
          headers: {
            Accept: 'application/json',
            'Accept-encoding': 'gzip, deflate',
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(
            batch.map(row => ({
              to: row.expoPushToken,
              sound: 'default',
              title: params.title,
              body: params.body,
              data: params.data || {},
              channelId: 'default',
            }))
          ),
        });

        if (res.ok) {
          const payload = (await res.json()) as {
            data?: { status?: string; details?: { error?: string } }[];
          };
          payload.data?.forEach((ticket, idx) => {
            if (ticket.status === 'ok') {
              expoSent += 1;
            } else if (ticket.details?.error === 'DeviceNotRegistered') {
              staleTokenIds.push(batch[idx].id);
            }
          });
        }
      } catch {
        // Ignore transient network failures
      }
    }
  }

  // 2. Send directly via FCM HTTP v1 API if Firebase credentials are configured
  // Skip devices already delivered via Expo Push unless Firebase direct-only rows exist
  const fcmOnlyRows = deviceTokens.filter(row => row.fcmToken && !row.expoPushToken);
  const fcmCandidates = expoSent > 0 ? fcmOnlyRows : deviceTokens.filter(row => row.fcmToken);

  if (fcmCandidates.length > 0 && env.isFcmConfigured) {
    const accessToken = await getFirebaseAccessToken().catch(() => null);
    if (accessToken) {
      const fcmUrl = `https://fcm.googleapis.com/v1/projects/${env.FIREBASE_PROJECT_ID}/messages:send`;
      const stringData = toStringDataMap(params.data);

      await Promise.all(
        fcmCandidates.map(async row => {
          if (!row.fcmToken) return;
          try {
            const res = await fetch(fcmUrl, {
              method: 'POST',
              headers: {
                Authorization: `Bearer ${accessToken}`,
                'Content-Type': 'application/json',
              },
              body: JSON.stringify({
                message: {
                  token: row.fcmToken,
                  notification: {
                    title: params.title,
                    body: params.body,
                  },
                  data: stringData,
                  android: {
                    priority: 'high',
                    notification: {
                      channel_id: 'default',
                      sound: 'default',
                    },
                  },
                },
              }),
            });

            if (res.ok) {
              fcmSent += 1;
            } else if (res.status === 404 || res.status === 410) {
              staleTokenIds.push(row.id);
            }
          } catch {
            // Ignore transient FCM failure
          }
        })
      );
    }
  }

  if (staleTokenIds.length > 0) {
    await prisma.deviceToken
      .updateMany({
        where: { id: { in: staleTokenIds } },
        data: { isActive: false },
      })
      .catch(() => {});
  }

  return { expoSent, fcmSent };
}

export async function createNotificationAndPush(params: {
  userId: string;
  type: NotificationType;
  title: string;
  body: string;
  data?: Record<string, unknown>;
}) {
  const settings = await prisma.profile.findUnique({
    where: { userId: params.userId },
    select: {
      matchAlerts: true,
      messageAlerts: true,
      interestAlerts: true,
    },
  });

  if (settings) {
    if (params.type === 'PROFILE_VIEW' && !settings.matchAlerts) return null;
    if (params.type === 'MESSAGE' && !settings.messageAlerts) return null;
    if (
      (params.type === 'INTEREST_RECEIVED' || params.type === 'INTEREST_ACCEPTED') &&
      !settings.interestAlerts
    ) {
      return null;
    }
  }

  const notification = await prisma.notification.create({
    data: {
      userId: params.userId,
      type: params.type,
      title: params.title,
      body: params.body,
      data: (params.data as Prisma.InputJsonValue | undefined) ?? undefined,
    },
  });

  // Fire-and-forget push notification
  void sendPushToUsers({
    userIds: [params.userId],
    title: params.title,
    body: params.body,
    data: {
      ...(params.data || {}),
      type: params.type,
      notificationId: notification.id,
    },
  }).catch(() => {});

  return notification;
}
