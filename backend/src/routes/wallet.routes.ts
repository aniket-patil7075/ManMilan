import { Response, Router } from 'express';
import { prisma } from '../lib/prisma';
import { AuthenticatedRequest, requireAuth } from '../middleware/auth';
import { getWalletSummary } from '../services/wallet.service';

const router = Router();

router.get('/', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  const summary = await getWalletSummary(req.auth!.userId);
  res.json({
    success: true,
    data: summary,
  });
});

router.get('/transactions', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 50));
  const offset = Math.max(0, Number(req.query.offset) || 0);

  const transactions = await prisma.walletTransaction.findMany({
    where: { userId: req.auth!.userId },
    orderBy: { createdAt: 'desc' },
    skip: offset,
    take: limit,
  });

  res.json({
    success: true,
    data: transactions,
  });
});

export default router;
