import { Response, Router } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { AuthenticatedRequest, requireAuth } from '../middleware/auth';
import { ApiError } from '../middleware/errorHandler';
import { validateBody } from '../middleware/validate';
import { sendPushToUsers } from '../services/push.service';
import {
  applyReferralCodeOnRegistrationInTx,
  ensureUserReferralCode,
  generateUniqueReferralCode,
  ReferralPushNotification,
} from '../services/referral.service';
import { ensureWalletInTx } from '../services/wallet.service';
import { signAccessToken, signRefreshToken, verifyRefreshToken } from '../utils/jwt';
import { hashPassword, verifyPassword } from '../utils/password';

const router = Router();

const registerSchema = z.object({
  fullName: z.string().min(2).max(80),
  identifier: z.string().min(4).max(120),
  password: z.string().min(6).max(100),
  referralCode: z.string().max(32).optional(),
});

const verifyOtpSchema = z.object({
  identifier: z.string().min(4),
  code: z.string().length(4),
});

const resendOtpSchema = z.object({
  identifier: z.string().min(4),
});

const loginSchema = z.object({
  identifier: z.string().min(3),
  password: z.string().min(1),
});

const refreshSchema = z.object({
  refreshToken: z.string().min(10),
});

function generateProfileCode(): string {
  const num = Math.floor(10000 + Math.random() * 90000);
  return `MM-${num}`;
}

async function issueAuthSession(userId: string, role: 'USER' | 'ADMIN') {
  const accessToken = signAccessToken(userId, role);
  const refreshToken = signRefreshToken(userId);
  const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);

  await prisma.refreshToken.create({
    data: {
      userId,
      token: refreshToken,
      expiresAt,
    },
  });

  return { accessToken, refreshToken };
}

router.post('/register', validateBody(registerSchema), async (req, res: Response) => {
  const { fullName, identifier, password, referralCode } = req.body as z.infer<
    typeof registerSchema
  >;
  const trimmedId = identifier.trim().toLowerCase();
  const isEmail = trimmedId.includes('@');

  const existing = await prisma.user.findFirst({
    where: isEmail ? { email: trimmedId } : { phone: trimmedId },
  });

  if (existing) {
    throw new ApiError(409, 'An account with this email or phone already exists');
  }

  const passwordHash = await hashPassword(password);
  const otpCode = String(Math.floor(1000 + Math.random() * 9000));
  let referralPushQueue: ReferralPushNotification[] = [];

  const createdUser = await prisma.$transaction(
    async tx => {
      const newReferralCode = await generateUniqueReferralCode(tx);

      const created = await tx.user.create({
        data: {
          email: isEmail ? trimmedId : null,
          phone: isEmail ? null : trimmedId,
          passwordHash,
          referralCode: newReferralCode,
          profile: {
            create: {
              profileCode: generateProfileCode(),
              fullName: fullName.trim(),
              displayName: fullName.trim(),
              completenessScore: 30,
            },
          },
        },
        include: { profile: true },
      });

      await ensureWalletInTx(tx, created.id);

      if (referralCode && referralCode.trim()) {
        const refResult = await applyReferralCodeOnRegistrationInTx(tx, {
          newUserId: created.id,
          newUserName: fullName.trim(),
          rawReferralCode: referralCode,
        });
        referralPushQueue = refResult.notifications;
      }

      await tx.otpCode.create({
        data: {
          identifier: trimmedId,
          code: otpCode,
          expiresAt: new Date(Date.now() + 10 * 60 * 1000),
        },
      });

      return created;
    },
    { maxWait: 10000, timeout: 20000 }
  );

  const user = createdUser;

  const tokens = await issueAuthSession(user.id, user.role);

  for (const push of referralPushQueue) {
    void sendPushToUsers({
      userIds: [push.userId],
      title: push.title,
      body: push.body,
      data: { type: 'SYSTEM', route: push.route },
    }).catch(() => {});
  }

  res.status(201).json({
    success: true,
    message: 'Account created. Verify OTP to activate contact.',
    data: {
      user: {
        id: user.id,
        email: user.email,
        phone: user.phone,
        role: user.role,
        referralCode: user.referralCode,
        isVerified: user.isVerified,
        profile: user.profile,
      },
      ...tokens,
      // Returned in development for convenient local testing
      ...(process.env.NODE_ENV !== 'production' ? { devOtp: otpCode } : {}),
    },
  });
});

router.post('/verify-otp', validateBody(verifyOtpSchema), async (req, res: Response) => {
  const { identifier, code } = req.body as z.infer<typeof verifyOtpSchema>;
  const trimmedId = identifier.trim().toLowerCase();
  const isEmail = trimmedId.includes('@');

  const otpRecord = await prisma.otpCode.findFirst({
    where: {
      identifier: trimmedId,
      code,
      consumed: false,
      expiresAt: { gt: new Date() },
    },
    orderBy: { createdAt: 'desc' },
  });

  if (!otpRecord) {
    throw new ApiError(400, 'Invalid or expired verification code');
  }

  await prisma.$transaction([
    prisma.otpCode.update({
      where: { id: otpRecord.id },
      data: { consumed: true },
    }),
    prisma.user.updateMany({
      where: isEmail ? { email: trimmedId } : { phone: trimmedId },
      data: isEmail ? { isEmailVerified: true } : { isPhoneVerified: true },
    }),
  ]);

  res.json({
    success: true,
    message: 'Contact verified successfully',
  });
});

router.post('/resend-otp', validateBody(resendOtpSchema), async (req, res: Response) => {
  const { identifier } = req.body as z.infer<typeof resendOtpSchema>;
  const trimmedId = identifier.trim().toLowerCase();
  const otpCode = String(Math.floor(1000 + Math.random() * 9000));

  await prisma.otpCode.create({
    data: {
      identifier: trimmedId,
      code: otpCode,
      expiresAt: new Date(Date.now() + 10 * 60 * 1000),
    },
  });

  res.json({
    success: true,
    message: 'Verification code resent',
    ...(process.env.NODE_ENV !== 'production' ? { devOtp: otpCode } : {}),
  });
});

router.post('/login', validateBody(loginSchema), async (req, res: Response) => {
  const { identifier, password } = req.body as z.infer<typeof loginSchema>;
  const trimmedId = identifier.trim().toLowerCase();
  const isEmail = trimmedId.includes('@');

  const user = await prisma.user.findFirst({
    where: isEmail ? { email: trimmedId } : { phone: trimmedId },
    include: { profile: true },
  });

  if (!user) {
    throw new ApiError(401, 'Invalid credentials');
  }

  if (!user.isActive || user.isBanned) {
    throw new ApiError(403, 'Account is suspended or inactive');
  }

  const valid = await verifyPassword(password, user.passwordHash);
  if (!valid) {
    throw new ApiError(401, 'Invalid credentials');
  }

  await Promise.all([
    prisma.user.update({
      where: { id: user.id },
      data: { lastActiveAt: new Date() },
    }),
    prisma.profile.updateMany({
      where: { userId: user.id },
      data: { isOnline: true },
    }),
  ]);

  const tokens = await issueAuthSession(user.id, user.role);

  const referralCode = await ensureUserReferralCode(user.id);

  res.json({
    success: true,
    data: {
      user: {
        id: user.id,
        email: user.email,
        phone: user.phone,
        role: user.role,
        referralCode,
        isVerified: user.isVerified,
        profile: user.profile,
      },
      ...tokens,
    },
  });
});

router.post('/refresh', validateBody(refreshSchema), async (req, res: Response) => {
  const { refreshToken } = req.body as z.infer<typeof refreshSchema>;

  let payload;
  try {
    payload = verifyRefreshToken(refreshToken);
  } catch {
    throw new ApiError(401, 'Invalid refresh token');
  }

  const stored = await prisma.refreshToken.findUnique({
    where: { token: refreshToken },
    include: { user: { select: { id: true, role: true, isActive: true, isBanned: true } } },
  });

  if (!stored || stored.expiresAt < new Date() || !stored.user.isActive || stored.user.isBanned) {
    throw new ApiError(401, 'Refresh session expired or revoked');
  }

  await prisma.refreshToken.delete({ where: { id: stored.id } });
  const tokens = await issueAuthSession(payload.sub, stored.user.role);

  res.json({
    success: true,
    data: tokens,
  });
});

router.post('/logout', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  const refreshToken = typeof req.body?.refreshToken === 'string' ? req.body.refreshToken : null;

  await Promise.all([
    refreshToken
      ? prisma.refreshToken.deleteMany({
          where: { userId: req.auth!.userId, token: refreshToken },
        })
      : prisma.refreshToken.deleteMany({
          where: { userId: req.auth!.userId },
        }),
    prisma.profile.updateMany({
      where: { userId: req.auth!.userId },
      data: { isOnline: false },
    }),
  ]);

  res.json({
    success: true,
    message: 'Logged out successfully',
  });
});

router.get('/me', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  const user = await prisma.user.findUnique({
    where: { id: req.auth!.userId },
    select: {
      id: true,
      email: true,
      phone: true,
      role: true,
      referralCode: true,
      referredByUserId: true,
      isVerified: true,
      isEmailVerified: true,
      isPhoneVerified: true,
      lastActiveAt: true,
      createdAt: true,
      profile: {
        include: {
          photos: { orderBy: { sortOrder: 'asc' } },
        },
      },
    },
  });

  if (!user) {
    throw new ApiError(404, 'User not found');
  }

  const referralCode = user.referralCode || (await ensureUserReferralCode(user.id));

  res.json({
    success: true,
    data: {
      ...user,
      referralCode,
    },
  });
});

router.patch('/deactivate', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  const userId = req.auth!.userId;

  await prisma.$transaction([
    prisma.user.update({
      where: { id: userId },
      data: { isActive: false },
    }),
    prisma.profile.updateMany({
      where: { userId },
      data: { isOnline: false },
    }),
    prisma.refreshToken.deleteMany({
      where: { userId },
    }),
    prisma.deviceToken.updateMany({
      where: { userId },
      data: { isActive: false },
    }),
  ]);

  res.json({
    success: true,
    message: 'Account deactivated successfully',
  });
});

router.delete('/me', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  const userId = req.auth!.userId;

  const existingUser = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true },
  });

  if (!existingUser) {
    throw new ApiError(404, 'Account not found');
  }

  await prisma.$transaction([
    prisma.refreshToken.deleteMany({
      where: { userId },
    }),
    prisma.deviceToken.deleteMany({
      where: { userId },
    }),
    prisma.user.delete({
      where: { id: userId },
    }),
  ]);

  res.json({
    success: true,
    message: 'Account permanently deleted',
  });
});

export default router;
