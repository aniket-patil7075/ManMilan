import { Response, Router } from 'express';
import { z } from 'zod';
import { AuthenticatedRequest, requireAuth } from '../middleware/auth';
import { validateBody } from '../middleware/validate';
import {
  activateUserPlan,
  cancelScheduledUserPlan,
  expireCurrentUserPlan,
  getCurrentUserPlanSummary,
} from '../services/subscription.service';

const router = Router();

const activatePlanSchema = z.object({
  planId: z.enum(['free', 'premium', 'vip']),
  billingCycle: z.enum(['monthly', 'three_months', 'six_months', 'yearly']).default('monthly'),
  paymentMethod: z.string().max(40).optional(),
  useWallet: z.boolean().optional(),
});

router.get('/current', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  const summary = await getCurrentUserPlanSummary(req.auth!.userId);
  res.json({ success: true, data: summary });
});

router.post(
  '/activate',
  requireAuth,
  validateBody(activatePlanSchema),
  async (req: AuthenticatedRequest, res: Response) => {
    const { planId, billingCycle, paymentMethod, useWallet } = req.body as z.infer<
      typeof activatePlanSchema
    >;

    const result = await activateUserPlan({
      userId: req.auth!.userId,
      planId,
      billingCycle,
      paymentMethod,
      useWallet,
    });

    res.json({
      success: true,
      mode: result.mode,
      message: result.message,
      data: result.summary,
      wallet: result.wallet,
    });
  }
);

router.post('/expire', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  const result = await expireCurrentUserPlan(req.auth!.userId);
  res.json({
    success: true,
    message: result.message,
    data: result.summary,
  });
});

router.delete(
  '/scheduled/:id',
  requireAuth,
  async (req: AuthenticatedRequest, res: Response) => {
    const subscriptionId = String(req.params.id);
    const summary = await cancelScheduledUserPlan(req.auth!.userId, subscriptionId);
    res.json({
      success: true,
      message: 'Scheduled plan cancelled.',
      data: summary,
    });
  }
);

export default router;
