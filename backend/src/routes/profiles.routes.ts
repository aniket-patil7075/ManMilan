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
  showOnlineStatus: z.boolean().optional(),
  isOnline: z.boolean().optional(),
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

function parseHeightInches(heightStr?: string | null): number | null {
  if (!heightStr) return null;
  const ftInMatch = heightStr.match(/(\d+)\s*'\s*(\d+)/);
  if (ftInMatch) {
    return Number(ftInMatch[1]) * 12 + Number(ftInMatch[2]);
  }
  const cmMatch = heightStr.match(/(\d{3})\s*cm/i);
  if (cmMatch) {
    return Math.round(Number(cmMatch[1]) / 2.54);
  }
  return null;
}

function parseHeightBounds(range?: string): [number, number] | null {
  switch (range) {
    case '5\'0" - 5\'4"':
      return [60, 64];
    case '5\'5" - 5\'8"':
      return [65, 68];
    case '5\'9" - 6\'0"':
      return [69, 72];
    case '6\'1"+':
      return [73, 96];
    default:
      return null;
  }
}

function parseIncomeRangeLakhs(incomeStr?: string | null): [number, number] | null {
  if (!incomeStr) return null;
  const lower = incomeStr.toLowerCase();
  if (lower.includes('crore')) {
    return [100, 9999];
  }
  if (lower.includes('under')) {
    const num = Number(incomeStr.match(/(\d+)/)?.[1] ?? 3);
    return [0, num];
  }
  if (lower.includes('above')) {
    const num = Number(incomeStr.match(/(\d+)/)?.[1] ?? 50);
    return [num, 9999];
  }
  const nums = (incomeStr.match(/\d+/g) || []).map(Number);
  if (nums.length >= 2) return [nums[0], nums[1]];
  if (nums.length === 1) return [nums[0], nums[0] + 10];
  return null;
}

function parseTargetIncomeBounds(bucket?: string): [number, number] | null {
  switch (bucket) {
    case '₹5L - ₹10L':
      return [5, 10];
    case '₹10L - ₹20L':
      return [10, 20];
    case '₹20L - ₹50L':
      return [20, 50];
    case '₹50L+':
      return [50, 9999];
    default:
      return null;
  }
}

const EDUCATION_SYNONYMS: Record<string, string[]> = {
  Bachelors: ['Bachelors', 'B.Tech', 'B.E.', 'BCA', 'B.Sc', 'B.Com', 'BBA', 'B.A', 'Graduate'],
  Masters: ['Masters', 'M.Tech', 'M.E.', 'MCA', 'M.Sc', 'M.Com', 'MBA', 'M.A', 'Post-Graduate'],
  Doctorate: ['Doctorate', 'PhD'],
  'CA / CS': ['CA', 'CS'],
  Medical: ['Medical', 'MBBS', 'MD', 'BDS', 'Doctor'],
};

const PROFESSION_SYNONYMS: Record<string, string[]> = {
  'Tech & IT': ['Tech', 'IT', 'Software', 'Developer', 'Engineer', 'Data', 'Architect'],
  Finance: ['Finance', 'Bank', 'Account', 'CA', 'Investment', 'Analyst'],
  Healthcare: ['Health', 'Doctor', 'Physician', 'Medical', 'Surgeon', 'Nurse'],
  Business: ['Business', 'Entrepreneur', 'Founder', 'Director', 'Owner'],
  'Civil Services': ['Civil', 'Govt', 'Public', 'IAS', 'IPS', 'Officer'],
  Creative: ['Creative', 'Design', 'Art', 'Media', 'Writer', 'Photography'],
};

const saveFiltersSchema = z.object({
  minAge: z.number().int().min(18).max(80).optional(),
  maxAge: z.number().int().min(18).max(80).optional(),
  height: z.string().max(60).optional(),
  education: z.string().max(80).optional(),
  diet: z.string().max(60).optional(),
  location: z.string().max(120).optional(),
});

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

const presenceSchema = z.object({
  isOnline: z.boolean().optional(),
  showOnlineStatus: z.boolean().optional(),
});

const settingsSchema = z.object({
  matchAlerts: z.boolean().optional(),
  messageAlerts: z.boolean().optional(),
  interestAlerts: z.boolean().optional(),
  showOnlineStatus: z.boolean().optional(),
  hideContactUntilMatch: z.boolean().optional(),
  blurPhotosUntilMatch: z.boolean().optional(),
  discoverableProfile: z.boolean().optional(),
  verifiedMessagesOnly: z.boolean().optional(),
});

const SETTINGS_SELECT = {
  matchAlerts: true,
  messageAlerts: true,
  interestAlerts: true,
  showOnlineStatus: true,
  hideContactUntilMatch: true,
  blurPhotosUntilMatch: true,
  discoverableProfile: true,
  verifiedMessagesOnly: true,
} as const;

router.patch(
  '/me/presence',
  requireAuth,
  validateBody(presenceSchema),
  async (req: AuthenticatedRequest, res: Response) => {
    const body = req.body as z.infer<typeof presenceSchema>;

    await Promise.all([
      prisma.user.update({
        where: { id: req.auth!.userId },
        data: { lastActiveAt: new Date() },
      }),
      prisma.profile.updateMany({
        where: { userId: req.auth!.userId },
        data: {
          ...(body.isOnline !== undefined ? { isOnline: body.isOnline } : {}),
          ...(body.showOnlineStatus !== undefined
            ? { showOnlineStatus: body.showOnlineStatus }
            : {}),
        },
      }),
    ]);

    const updated = await prisma.profile.findUnique({
      where: { userId: req.auth!.userId },
      select: { isOnline: true, showOnlineStatus: true },
    });

    res.json({
      success: true,
      data: updated ?? { isOnline: Boolean(body.isOnline), showOnlineStatus: body.showOnlineStatus ?? true },
    });
  }
);

router.get('/me/settings', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  const settings = await prisma.profile.findUnique({
    where: { userId: req.auth!.userId },
    select: SETTINGS_SELECT,
  });

  if (!settings) {
    throw new ApiError(404, 'Profile not found');
  }

  res.json({ success: true, data: settings });
});

router.patch(
  '/me/settings',
  requireAuth,
  validateBody(settingsSchema),
  async (req: AuthenticatedRequest, res: Response) => {
    const body = req.body as z.infer<typeof settingsSchema>;

    const existing = await prisma.profile.findUnique({
      where: { userId: req.auth!.userId },
      select: { id: true },
    });

    if (!existing) {
      throw new ApiError(404, 'Profile not found');
    }

    const updated = await prisma.profile.update({
      where: { userId: req.auth!.userId },
      data: body,
      select: SETTINGS_SELECT,
    });

    res.json({
      success: true,
      message: 'Settings updated',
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

router.get('/me/filters', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  const profile = await prisma.profile.findUnique({
    where: { userId: req.auth!.userId },
    select: {
      preferredMinAge: true,
      preferredMaxAge: true,
      preferredHeight: true,
      preferredEducation: true,
      preferredDiet: true,
      preferredCities: true,
    },
  });

  if (!profile) {
    throw new ApiError(404, 'Profile not found');
  }

  res.json({
    success: true,
    data: {
      minAge: profile.preferredMinAge,
      maxAge: profile.preferredMaxAge,
      height: profile.preferredHeight || 'Any',
      education: profile.preferredEducation || 'Any',
      diet: profile.preferredDiet || 'Any',
      location: profile.preferredCities[0] || '',
    },
  });
});

router.put(
  '/me/filters',
  requireAuth,
  validateBody(saveFiltersSchema),
  async (req: AuthenticatedRequest, res: Response) => {
    const body = req.body as z.infer<typeof saveFiltersSchema>;
    const cleanCity = body.location?.trim();

    const updated = await prisma.profile.update({
      where: { userId: req.auth!.userId },
      data: {
        ...(body.minAge !== undefined ? { preferredMinAge: body.minAge } : {}),
        ...(body.maxAge !== undefined ? { preferredMaxAge: body.maxAge } : {}),
        ...(body.height !== undefined
          ? { preferredHeight: body.height === 'Any' ? null : body.height }
          : {}),
        ...(body.education !== undefined
          ? { preferredEducation: body.education === 'Any' ? null : body.education }
          : {}),
        ...(body.diet !== undefined ? { preferredDiet: body.diet === 'Any' ? null : body.diet } : {}),
        ...(body.location !== undefined
          ? { preferredCities: cleanCity ? [cleanCity] : [] }
          : {}),
      },
      select: {
        preferredMinAge: true,
        preferredMaxAge: true,
        preferredHeight: true,
        preferredEducation: true,
        preferredDiet: true,
        preferredCities: true,
      },
    });

    res.json({
      success: true,
      data: {
        minAge: updated.preferredMinAge,
        maxAge: updated.preferredMaxAge,
        height: updated.preferredHeight || 'Any',
        education: updated.preferredEducation || 'Any',
        diet: updated.preferredDiet || 'Any',
        location: updated.preferredCities[0] || '',
      },
    });
  }
);

router.get('/discover', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
  const religion = typeof req.query.religion === 'string' ? req.query.religion : '';
  const maritalStatus = typeof req.query.maritalStatus === 'string' ? req.query.maritalStatus : '';
  const diet = typeof req.query.diet === 'string' ? req.query.diet : '';
  const rawLocation = typeof req.query.location === 'string' ? req.query.location.trim() : '';
  const education = typeof req.query.education === 'string' ? req.query.education : '';
  const profession = typeof req.query.profession === 'string' ? req.query.profession : '';
  const heightFilter = typeof req.query.height === 'string' ? req.query.height : '';
  const incomeFilter = typeof req.query.income === 'string' ? req.query.income : '';
  const verifiedOnly = req.query.verifiedOnly === 'true';
  const withPhotoOnly = req.query.withPhotoOnly === 'true';
  const kundliMatch = req.query.kundliMatch === 'true';
  const minAge = req.query.minAge ? Number(req.query.minAge) : undefined;
  const maxAge = req.query.maxAge ? Number(req.query.maxAge) : undefined;

  const locationToken =
    rawLocation && !['any', 'anywhere', 'all', 'all cities'].includes(rawLocation.toLowerCase())
      ? rawLocation.split(',')[0].trim()
      : '';
  const locationKeywords =
    locationToken.toLowerCase() === 'bengaluru'
      ? ['Bengaluru', 'Bangalore']
      : locationToken.toLowerCase() === 'bangalore'
        ? ['Bangalore', 'Bengaluru']
        : locationToken
          ? [locationToken]
          : [];

  let viewerReligion: string | null = null;
  if (kundliMatch && (!religion || religion === 'Any')) {
    const me = await prisma.profile.findUnique({
      where: { userId: req.auth!.userId },
      select: { religion: true },
    });
    viewerReligion = me?.religion || null;
  }

  const eduTerms =
    education && education !== 'Any' ? EDUCATION_SYNONYMS[education] || [education] : [];
  const profTerms =
    profession && profession !== 'Any' ? PROFESSION_SYNONYMS[profession] || [profession] : [];

  const andClauses: Record<string, unknown>[] = [];

  if (eduTerms.length > 0) {
    andClauses.push({
      OR: eduTerms.map(term => ({ highestDegree: { contains: term, mode: 'insensitive' } })),
    });
  }

  if (profTerms.length > 0) {
    andClauses.push({
      OR: profTerms.map(term => ({ occupation: { contains: term, mode: 'insensitive' } })),
    });
  }

  if (locationKeywords.length > 0) {
    andClauses.push({
      OR: locationKeywords.flatMap(kw => [
        { currentCity: { contains: kw, mode: 'insensitive' } },
        { workLocation: { contains: kw, mode: 'insensitive' } },
        { hometown: { contains: kw, mode: 'insensitive' } },
      ]),
    });
  }

  if (search) {
    andClauses.push({
      OR: [
        { displayName: { contains: search, mode: 'insensitive' } },
        { fullName: { contains: search, mode: 'insensitive' } },
        { occupation: { contains: search, mode: 'insensitive' } },
        { currentCity: { contains: search, mode: 'insensitive' } },
      ],
    });
  }

  const includeIgnored = req.query.includeIgnored === 'true';

  const [blockRows, ignoredRows] = await Promise.all([
    prisma.report.findMany({
      where: {
        reason: 'BLOCKED_USER',
        status: 'OPEN',
        OR: [{ reporterId: req.auth!.userId }, { reportedUserId: req.auth!.userId }],
      },
      select: { reporterId: true, reportedUserId: true },
    }),
    includeIgnored
      ? Promise.resolve([])
      : prisma.ignoredProfile.findMany({
          where: { userId: req.auth!.userId },
          select: { targetUserId: true },
        }),
  ]);

  const blockedUserIds = Array.from(
    new Set(
      blockRows.flatMap(b => [b.reporterId, b.reportedUserId]).filter(uid => uid !== req.auth!.userId)
    )
  );
  const ignoredUserIds = ignoredRows.map(item => item.targetUserId);

  const profiles = await prisma.profile.findMany({
    where: {
      userId: { notIn: [req.auth!.userId, ...blockedUserIds, ...ignoredUserIds] },
      discoverableProfile: true,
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
      ...(religion && religion !== 'Any'
        ? { religion }
        : viewerReligion
          ? { religion: viewerReligion }
          : {}),
      ...(maritalStatus && maritalStatus !== 'Any' ? { maritalStatus } : {}),
      ...(diet && diet !== 'Any' ? { diet } : {}),
      ...(withPhotoOnly ? { avatarUrl: { not: null } } : {}),
      ...(kundliMatch ? { dateOfBirth: { not: null } } : {}),
      ...(andClauses.length > 0 ? { AND: andClauses } : {}),
    },
    include: {
      user: { select: { id: true, isVerified: true, lastActiveAt: true } },
      photos: { orderBy: { sortOrder: 'asc' } },
    },
    orderBy: [{ isSpotlight: 'desc' }, { updatedAt: 'desc' }],
    take: 100,
  });

  const heightBounds = heightFilter && heightFilter !== 'Any' ? parseHeightBounds(heightFilter) : null;
  const incomeBounds = incomeFilter && incomeFilter !== 'Any' ? parseTargetIncomeBounds(incomeFilter) : null;

  const filtered = profiles
    .filter(p => {
      if (heightBounds) {
        const inches = parseHeightInches(p.height);
        if (inches !== null && (inches < heightBounds[0] || inches > heightBounds[1])) {
          return false;
        }
      }
      if (incomeBounds) {
        const range = parseIncomeRangeLakhs(p.annualIncome);
        if (range !== null && (range[1] < incomeBounds[0] || range[0] > incomeBounds[1])) {
          return false;
        }
      }
      return true;
    })
    .slice(0, 50)
    .map(p => ({
      ...p,
      isOnline: Boolean(p.isOnline && p.showOnlineStatus),
    }));

  res.json({ success: true, data: filtered });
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
              showOnlineStatus: true,
            },
          },
        },
      },
    },
    orderBy: { createdAt: 'desc' },
    take: 30,
  });

  const formattedStories = stories.map(story => ({
    ...story,
    user: {
      ...story.user,
      profile: story.user.profile
        ? {
            displayName: story.user.profile.displayName,
            avatarUrl: story.user.profile.avatarUrl,
            isOnline: Boolean(
              story.user.profile.isOnline && story.user.profile.showOnlineStatus
            ),
          }
        : null,
    },
  }));

  res.json({ success: true, data: formattedStories });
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
          email: true,
          phone: true,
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

  const isOwnProfile = profile.userId === req.auth!.userId;

  if (!isOwnProfile) {
    await prisma.profile.update({
      where: { id: profile.id },
      data: { profileViews: { increment: 1 } },
    });

    const acceptedInterest = await prisma.matchInterest.findFirst({
      where: {
        status: 'ACCEPTED',
        OR: [
          { senderId: req.auth!.userId, receiverId: profile.userId },
          { senderId: profile.userId, receiverId: req.auth!.userId },
        ],
      },
      select: { id: true },
    });

    const isConnected = Boolean(acceptedInterest);
    const isContactHidden = Boolean(profile.hideContactUntilMatch && !isConnected);
    const isPhotosProtected = Boolean(profile.blurPhotosUntilMatch && !isConnected);

    res.json({
      success: true,
      data: {
        ...profile,
        isOnline: Boolean(profile.isOnline && profile.showOnlineStatus),
        user: profile.user
          ? {
              ...profile.user,
              email: isContactHidden ? null : profile.user.email,
              phone: isContactHidden ? null : profile.user.phone,
            }
          : undefined,
        photos: isPhotosProtected ? profile.photos.slice(0, 1) : profile.photos,
        isConnected,
        isContactHidden,
        isPhotosProtected,
      },
    });
    return;
  }

  res.json({
    success: true,
    data: {
      ...profile,
      isConnected: true,
      isContactHidden: false,
      isPhotosProtected: false,
    },
  });
});

export default router;
