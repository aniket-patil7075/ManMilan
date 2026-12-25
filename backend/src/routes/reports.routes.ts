import { Response, Router } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { AuthenticatedRequest, requireAuth } from '../middleware/auth';
import { ApiError } from '../middleware/errorHandler';
import { validateBody } from '../middleware/validate';

const router = Router();

const createReportSchema = z.object({
  reportedUserId: z.string().min(1),
  reason: z.string().min(3).max(120),
  details: z.string().max(1000).optional(),
});

router.post(
  '/',
  requireAuth,
  validateBody(createReportSchema),
  async (req: AuthenticatedRequest, res: Response) => {
    const { reportedUserId, reason, details } = req.body as z.infer<typeof createReportSchema>;

    if (reportedUserId === req.auth!.userId) {
      throw new ApiError(400, 'You cannot report your own account');
    }

    const report = await prisma.report.create({
      data: {
        reporterId: req.auth!.userId,
        reportedUserId,
        reason: reason.trim(),
        details: details?.trim() ?? null,
      },
    });

    res.status(201).json({
      success: true,
      message: 'Report submitted for safety review',
      data: report,
    });
  }
);

export default router;
