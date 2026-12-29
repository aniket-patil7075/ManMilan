import { Response, Router } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { AuthenticatedRequest, requireAuth } from '../middleware/auth';
import { validateBody } from '../middleware/validate';

const router = Router();

const createTicketSchema = z.object({
  category: z.enum(['GENERAL', 'ACCOUNT', 'SAFETY', 'BILLING', 'BUG']).optional(),
  subject: z.string().trim().min(3).max(160).optional(),
  message: z.string().trim().min(6).max(2000),
});

router.get('/tickets', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  const tickets = await prisma.supportTicket.findMany({
    where: { userId: req.auth!.userId },
    orderBy: { createdAt: 'desc' },
    take: 50,
  });

  res.json({ success: true, data: tickets });
});

router.post(
  '/tickets',
  requireAuth,
  validateBody(createTicketSchema),
  async (req: AuthenticatedRequest, res: Response) => {
    const body = req.body as z.infer<typeof createTicketSchema>;
    const category = body.category ?? 'GENERAL';
    const cleanMessage = body.message.trim();
    const subject =
      body.subject?.trim() ||
      (category === 'SAFETY'
        ? 'Emergency Safety Concern'
        : cleanMessage.slice(0, 72) + (cleanMessage.length > 72 ? '...' : ''));

    const ticket = await prisma.supportTicket.create({
      data: {
        userId: req.auth!.userId,
        category,
        subject,
        message: cleanMessage,
      },
    });

    res.status(201).json({
      success: true,
      message: 'Support ticket created successfully',
      data: ticket,
    });
  }
);

export default router;
