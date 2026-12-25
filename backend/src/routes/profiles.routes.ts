import { Response, Router } from 'express';
import multer from 'multer';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { deleteMediaFromSupabase, uploadMediaToSupabase } from '../lib/supabase';
import { AuthenticatedRequest, requireAuth } from '../middleware/auth';
import { ApiError } from '../middleware/errorHandler';
import { validateBody } from '../middleware/validate';

const router = Router();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
});

const updateProfileSchema = z.object({
  profileFor: z.string().optional(),
  fullName: z.string().min(2).max(80).optional(),
  displayName: z.string().min(2).max(80).optional(),
  gender: z.enum(['Male', 'Female']).optional(),
  dateOfBirth: z.string().optional(),
  age: z.number().int().min(18).max(99).optional(),
  height: z.string().optional(),
  maritalStatus: z.string().optional(),
  religion: z.string().optional(),
  caste: z.string().optional(),
  motherTongue: z.string().optional(),
  diet: z.string().optional(),
  currentCity: z.string().optional(),
  hometown: z.string().optional(),
  highestDegree: z.string().optional(),
  college: z.string().optional(),
  occupation: z.string().optional(),
  employedIn: z.string().optional(),
  annualIncome: z.string().optional(),
  workLocation: z.string().optional(),
  bio: z.string().max(500).optional(),
  interests: z.array(z.string()).max(12).optional(),
  familyType: z.string().optional(),
  familyValues: z.string().optional(),
  fatherOccupation: z.string().optional(),
  motherOccupation: z.string().optional(),
  siblings: z.string().optional(),
  preferredMinAge: z.number().int().min(18).max(80).optional(),
  preferredMaxAge: z.number().int().min(18).max(80).optional(),
  preferredHeight: z.string().optional(),
  preferredEducation: z.string().optional(),
  preferredDiet: z.string().optional(),
  preferredCities: z.array(z.string()).optional(),
});

function computeCompleteness(profile: Record<string, unknown>): number {
  const fields = [
    'fullName',
    'dateOfBirth',
    'height',
    'religion',
    'motherTongue',
    'diet',
    'currentCity',
    'highestDegree',
    'occupation',
    'annualIncome',
    'bio',
    'avatarUrl',
  ];
  const filled = fields.filter(key => {
    const val = profile[key];
    return typeof val === 'string' ? val.trim().length > 0 : Boolean(val);
  }).length;
  return Math.min(100, Math.round((filled / fields.length) * 100));
}

router.get('/me', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  const profile = await prisma.profile.findUnique({
    where: { userId: req.auth!.userId },
    include: {
      photos: { orderBy: { sortOrder: 'asc' } },
      user: {
        select: {
          id: true,
          email: true,
          phone: true,
          isVerified: true,
          isEmailVerified: true,
          isPhoneVerified: true,
        },
      },
    },
  });

  if (!profile) {
    throw new ApiError(404, 'Profile not found');
  }

  res.json({ success: true, data: profile });
});

router.put(
  '/me',
  requireAuth,
  validateBody(updateProfileSchema),
  async (req: AuthenticatedRequest, res: Response) => {
    const data = req.body as z.infer<typeof updateProfileSchema>;
    const existing = await prisma.profile.findUnique({
      where: { userId: req.auth!.userId },
    });

    if (!existing) {
      throw new ApiError(404, 'Profile not found');
    }

    const merged = { ...existing, ...data };
    const completenessScore = computeCompleteness(merged);

    const updated = await prisma.profile.update({
      where: { userId: req.auth!.userId },
      data: {
        ...data,
        completenessScore,
      },
      include: { photos: { orderBy: { sortOrder: 'asc' } } },
    });

    res.json({
      success: true,
      message: 'Profile updated successfully',
      data: updated,
    });
  }
);

router.post(
  '/me/avatar',
  requireAuth,
  upload.single('file'),
  async (req: AuthenticatedRequest, res: Response) => {
    if (!req.file) {
      throw new ApiError(400, 'Image file is required');
    }

    const uploaded = await uploadMediaToSupabase(
      req.file.buffer,
      req.file.originalname || 'avatar.jpg',
      req.file.mimetype || 'image/jpeg',
      'avatars'
    );

    const updated = await prisma.profile.update({
      where: { userId: req.auth!.userId },
      data: { avatarUrl: uploaded.url },
    });

    res.json({
      success: true,
      data: { avatarUrl: updated.avatarUrl, storagePath: uploaded.storagePath },
    });
  }
);

router.post(
  '/me/photos',
  requireAuth,
  upload.single('file'),
  async (req: AuthenticatedRequest, res: Response) => {
    if (!req.file) {
      throw new ApiError(400, 'Photo file is required');
    }

    const profile = await prisma.profile.findUnique({
      where: { userId: req.auth!.userId },
      include: { photos: true },
    });

    if (!profile) {
      throw new ApiError(404, 'Profile not found');
    }

    const uploaded = await uploadMediaToSupabase(
      req.file.buffer,
      req.file.originalname || 'photo.jpg',
      req.file.mimetype || 'image/jpeg',
      'photos'
    );

    const photo = await prisma.profilePhoto.create({
      data: {
        profileId: profile.id,
        url: uploaded.url,
        storagePath: uploaded.storagePath,
        isPrimary: profile.photos.length === 0,
        sortOrder: profile.photos.length,
      },
    });

    if (!profile.avatarUrl) {
      await prisma.profile.update({
        where: { id: profile.id },
        data: { avatarUrl: uploaded.url },
      });
    }

    res.status(201).json({ success: true, data: photo });
  }
);

router.delete('/me/photos/:photoId', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  const photoId = String(req.params.photoId);
  const photo = await prisma.profilePhoto.findUnique({
    where: { id: photoId },
    include: { profile: true },
  });

  if (!photo || photo.profile.userId !== req.auth!.userId) {
    throw new ApiError(404, 'Photo not found');
  }

  if (photo.storagePath) {
    await deleteMediaFromSupabase(photo.storagePath);
  }

  await prisma.profilePhoto.delete({ where: { id: photo.id } });
  res.json({ success: true, message: 'Photo deleted' });
});

router.get('/discover', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
  const religion = typeof req.query.religion === 'string' ? req.query.religion : '';
  const maritalStatus = typeof req.query.maritalStatus === 'string' ? req.query.maritalStatus : '';
  const diet = typeof req.query.diet === 'string' ? req.query.diet : '';
  const location = typeof req.query.location === 'string' ? req.query.location.trim() : '';
  const education = typeof req.query.education === 'string' ? req.query.education : '';
  const profession = typeof req.query.profession === 'string' ? req.query.profession : '';
  const verifiedOnly = req.query.verifiedOnly === 'true';
  const withPhotoOnly = req.query.withPhotoOnly === 'true';
  const minAge = req.query.minAge ? Number(req.query.minAge) : undefined;
  const maxAge = req.query.maxAge ? Number(req.query.maxAge) : undefined;

  const profiles = await prisma.profile.findMany({
    where: {
      userId: { not: req.auth!.userId },
      user: {
        isActive: true,
        isBanned: false,
        role: 'USER',
        ...(verifiedOnly ? { isVerified: true } : {}),
      },
      ...(minAge !== undefined || maxAge !== undefined
        ? {
            age: {
              ...(minAge !== undefined ? { gte: minAge } : {}),
              ...(maxAge !== undefined ? { lte: maxAge } : {}),
            },
          }
        : {}),
      ...(religion && religion !== 'Any' ? { religion } : {}),
      ...(maritalStatus && maritalStatus !== 'Any' ? { maritalStatus } : {}),
      ...(diet && diet !== 'Any' ? { diet } : {}),
      ...(education && education !== 'Any'
        ? { highestDegree: { contains: education, mode: 'insensitive' } }
        : {}),
      ...(profession && profession !== 'Any'
        ? { occupation: { contains: profession, mode: 'insensitive' } }
        : {}),
      ...(location
        ? {
            OR: [
              { currentCity: { contains: location, mode: 'insensitive' } },
              { workLocation: { contains: location, mode: 'insensitive' } },
            ],
          }
        : {}),
      ...(withPhotoOnly ? { avatarUrl: { not: null } } : {}),
      ...(search
        ? {
            OR: [
              { displayName: { contains: search, mode: 'insensitive' } },
              { occupation: { contains: search, mode: 'insensitive' } },
              { currentCity: { contains: search, mode: 'insensitive' } },
            ],
          }
        : {}),
    },
    include: {
      user: { select: { id: true, isVerified: true, lastActiveAt: true } },
      photos: { orderBy: { sortOrder: 'asc' } },
    },
    orderBy: [{ isSpotlight: 'desc' }, { updatedAt: 'desc' }],
    take: 50,
  });

  res.json({ success: true, data: profiles });
});

router.get('/stories', requireAuth, async (_req: AuthenticatedRequest, res: Response) => {
  const stories = await prisma.story.findMany({
    where: { expiresAt: { gt: new Date() } },
    include: {
      user: {
        select: {
          id: true,
          isVerified: true,
          profile: {
            select: {
              displayName: true,
              avatarUrl: true,
              isOnline: true,
            },
          },
        },
      },
    },
    orderBy: { createdAt: 'desc' },
    take: 30,
  });

  res.json({ success: true, data: stories });
});

router.post(
  '/stories',
  requireAuth,
  upload.single('file'),
  async (req: AuthenticatedRequest, res: Response) => {
    let mediaUrl = typeof req.body?.mediaUrl === 'string' ? req.body.mediaUrl : '';
    let storagePath: string | null = null;

    if (req.file) {
      const uploaded = await uploadMediaToSupabase(
        req.file.buffer,
        req.file.originalname || 'story.jpg',
        req.file.mimetype || 'image/jpeg',
        'stories'
      );
      mediaUrl = uploaded.url;
      storagePath = uploaded.storagePath;
    }

    if (!mediaUrl) {
      throw new ApiError(400, 'Story image file or mediaUrl is required');
    }

    const story = await prisma.story.create({
      data: {
        userId: req.auth!.userId,
        mediaUrl,
        storagePath,
        caption: typeof req.body?.caption === 'string' ? req.body.caption : null,
        expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
      },
    });

    res.status(201).json({ success: true, data: story });
  }
);

router.get('/:id', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  const id = String(req.params.id);

  const profile = await prisma.profile.findFirst({
    where: {
      OR: [{ id }, { userId: id }],
    },
    include: {
      user: {
        select: {
          id: true,
          isVerified: true,
          isEmailVerified: true,
          isPhoneVerified: true,
          lastActiveAt: true,
        },
      },
      photos: { orderBy: { sortOrder: 'asc' } },
    },
  });

  if (!profile) {
    throw new ApiError(404, 'Profile not found');
  }

  if (profile.userId !== req.auth!.userId) {
    await prisma.profile.update({
      where: { id: profile.id },
      data: { profileViews: { increment: 1 } },
    });
  }

  res.json({ success: true, data: profile });
});

export default router;
