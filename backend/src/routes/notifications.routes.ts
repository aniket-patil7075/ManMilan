import { Response, Router } from 'express';
import { prisma } from '../lib/prisma';
import { AuthenticatedRequest, requireAuth } from '../middleware/auth';

const router = Router();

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
