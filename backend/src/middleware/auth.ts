import { NextFunction, Request, Response } from 'express';
import { prisma } from '../lib/prisma';
import { verifyAccessToken } from '../utils/jwt';
import { ApiError } from './errorHandler';

export interface AuthenticatedRequest extends Request {
  auth?: {
    userId: string;
    role: 'USER' | 'ADMIN';
  };
}

export async function requireAuth(
  req: AuthenticatedRequest,
  _res: Response,
  next: NextFunction
): Promise<void> {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    throw new ApiError(401, 'Authentication token missing');
  }

  const token = header.slice(7).trim();
  let payload;
  try {
    payload = verifyAccessToken(token);
  } catch {
    throw new ApiError(401, 'Invalid or expired access token');
  }

  const user = await prisma.user.findUnique({
    where: { id: payload.sub },
    select: { id: true, role: true, isActive: true, isBanned: true },
  });

  if (!user || !user.isActive || user.isBanned) {
    throw new ApiError(403, 'Account is disabled or suspended');
  }

  req.auth = {
    userId: user.id,
    role: user.role,
  };

  next();
}

export function requireAdmin(
  req: AuthenticatedRequest,
  _res: Response,
  next: NextFunction
): void {
  if (!req.auth) {
    throw new ApiError(401, 'Authentication required');
  }
  if (req.auth.role !== 'ADMIN') {
    throw new ApiError(403, 'Admin privileges required');
  }
  next();
}
