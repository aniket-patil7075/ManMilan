import { Response, Router } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { AuthenticatedRequest, requireAuth } from '../middleware/auth';
import { ApiError } from '../middleware/errorHandler';
import { validateBody } from '../middleware/validate';
import {
  registerDeviceToken,
  sendPushToUsers,
  unregisterDeviceToken,
} from '../services/push.service';

const router = Router();

const deviceTokenSchema = z.object({
  fcmToken: z.string().max(1024).optional(),
  expoPushToken: z.string().max(1024).optional(),
  platform: z.enum(['android', 'ios', 'web']).optional(),
  deviceName: z.string().max(120).optional(),
});

const removeTokenSchema = z.object({
  token: z.string().max(1024).optional(),
});

router.get('/', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  const notifications = await prisma.notification.findMany({
    where: { userId: req.auth!.userId },
    orderBy: { createdAt: 'desc' },
    take: 50,
  });

  const unreadCount = notifications.filter(item => !item.isRead).length;

  res.json({
    success: true,
    data: {
      items: notifications,
      unreadCount,
    },
  });
});

router.get('/device-tokens', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  const tokens = await prisma.deviceToken.findMany({
    where: { userId: req.auth!.userId, isActive: true },
    orderBy: { updatedAt: 'desc' },
  });

  res.json({ success: true, data: tokens });
});

router.post(
  '/device-token',
  requireAuth,
  validateBody(deviceTokenSchema),
  async (req: AuthenticatedRequest, res: Response) => {
    const body = req.body as z.infer<typeof deviceTokenSchema>;
    if (!body.fcmToken?.trim() && !body.expoPushToken?.trim()) {
      throw new ApiError(400, 'fcmToken or expoPushToken is required');
    }

    const saved = await registerDeviceToken({
      userId: req.auth!.userId,
      fcmToken: body.fcmToken,
      expoPushToken: body.expoPushToken,
      platform: body.platform,
      deviceName: body.deviceName,
    });

    res.status(201).json({
      success: true,
      message: 'Device push token registered',
      data: saved,
    });
  }
);

router.delete('/device-token', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  const parsed = removeTokenSchema.safeParse(req.body || {});
  const token = parsed.success ? parsed.data.token : undefined;
  await unregisterDeviceToken(req.auth!.userId, token);

  res.json({
    success: true,
    message: 'Device push token removed',
  });
});

router.post('/test-push', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  const result = await sendPushToUsers({
    userIds: [req.auth!.userId],
    title: 'ManMilan Notifications Active',
    body: 'Push notifications are enabled on this device.',
    data: { type: 'SYSTEM' },
  });

  res.json({
    success: true,
    message: 'Test push processed',
    data: result,
  });
});

router.patch('/:id/read', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  const notificationId = String(req.params.id);

  await prisma.notification.updateMany({
    where: { id: notificationId, userId: req.auth!.userId },
    data: { isRead: true },
  });

  res.json({ success: true, message: 'Notification marked as read' });
});

router.patch('/read-all', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  await prisma.notification.updateMany({
    where: { userId: req.auth!.userId, isRead: false },
    data: { isRead: true },
  });

  res.json({ success: true, message: 'All notifications marked as read' });
});

export default router;
