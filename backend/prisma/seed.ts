import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  const adminPasswordHash = await bcrypt.hash('Admin@123', 10);
  const memberPasswordHash = await bcrypt.hash('Member@123', 10);

  // 1. Seed Admin Account
  await prisma.user.upsert({
    where: { email: 'admin@manmilan.app' },
    update: {},
    create: {
      email: 'admin@manmilan.app',
      passwordHash: adminPasswordHash,
      role: 'ADMIN',
      isVerified: true,
      isEmailVerified: true,
      isPhoneVerified: true,
      profile: {
        create: {
          profileCode: 'MM-ADMIN',
          fullName: 'ManMilan Trust Admin',
          displayName: 'ManMilan Admin',
          gender: 'Male',
          currentCity: 'Bangalore',
          occupation: 'Platform Administrator',
          completenessScore: 100,
        },
      },
    },
  });

  // 2. Seed Logged-in Demo Member + Sample Profiles matching mobile UI
  const members = [
    {
      email: 'ashish@manmilan.app',
      phone: '+919876543210',
      profileCode: 'MM-42839',
      fullName: 'Ashish Singh',
      displayName: 'Ashish Singh',
      gender: 'Male' as const,
      age: 29,
      height: '5\' 8" (173 cm)',
      religion: 'Hindu',
      motherTongue: 'Hindi',
      diet: 'Vegetarian',
      currentCity: 'Bangalore',
      occupation: 'Senior Software Engineer',
      highestDegree: 'B.Tech (Computer Science)',
      annualIncome: '₹20L - ₹30L p.a',
      avatarUrl:
        'https://ik.imagekit.io/r0vb3de74/user-photos/upload_1794752222753_7ZjF-lGZvX.jpg',
      isVerified: true,
      isSpotlight: false,
      interests: ['💻 Tech & Code', '✈️ Travel', '☕ Coffee', '🏋️ Fitness'],
    },
    {
      email: 'shanaya@manmilan.app',
      phone: '+919811112233',
      profileCode: 'MM-10421',
      fullName: 'Shanaya Gupta',
      displayName: 'Shanaya',
      gender: 'Female' as const,
      age: 28,
      height: '5\' 5" (165 cm)',
      religion: 'Hindu',
      motherTongue: 'Hindi',
      diet: 'Vegetarian',
      currentCity: 'New Delhi',
      occupation: 'Lead UI/UX & Web Developer',
      highestDegree: 'B.Tech',
      annualIncome: '₹15L - ₹25L p.a',
      avatarUrl:
        'https://ik.imagekit.io/r0vb3de74/user-photos/upload_1794752222747_p98b3Nf3a.jpg',
      isVerified: true,
      isSpotlight: true,
      interests: ['🎵 Music', '✈️ Travel', '🎨 Art & Design', '🎬 Movies'],
    },
    {
      email: 'aditi@manmilan.app',
      phone: '+919822223344',
      profileCode: 'MM-10422',
      fullName: 'Aditi Juneja',
      displayName: 'Aditi Juneja',
      gender: 'Female' as const,
      age: 25,
      height: '5\' 3" (160 cm)',
      religion: 'Hindu',
      motherTongue: 'Hindi',
      diet: 'Vegetarian',
      currentCity: 'New Delhi',
      occupation: 'Software Engineer',
      highestDegree: 'B.Tech',
      annualIncome: '₹10L - ₹20L p.a',
      avatarUrl:
        'https://ik.imagekit.io/r0vb3de74/user-photos/upload_1794752222748_PwiHHzSjsL.jpg',
      isVerified: true,
      isSpotlight: false,
      interests: ['📚 Reading', '☕ Coffee', '✈️ Travel'],
    },
    {
      email: 'isha@manmilan.app',
      phone: '+919833334455',
      profileCode: 'MM-10423',
      fullName: 'Isha Gupta',
      displayName: 'Isha Gupta',
      gender: 'Female' as const,
      age: 26,
      height: '5\' 5" (165 cm)',
      religion: 'Hindu',
      motherTongue: 'Hindi',
      diet: 'Eggetarian',
      currentCity: 'Mumbai',
      occupation: 'Financial Analyst',
      highestDegree: 'MBA',
      annualIncome: '₹20L - ₹50L p.a',
      avatarUrl:
        'https://ik.imagekit.io/r0vb3de74/user-photos/upload_1794642921542_sul8Uv4cS.jpg',
      isVerified: false,
      isSpotlight: false,
      interests: ['🧘 Yoga', '🎵 Music', '🍳 Cooking'],
    },
    {
      email: 'ananya@manmilan.app',
      phone: '+919844445566',
      profileCode: 'MM-10424',
      fullName: 'Ananya Singh',
      displayName: 'Ananya Singh',
      gender: 'Female' as const,
      age: 27,
      height: '5\' 6" (168 cm)',
      religion: 'Sikh',
      motherTongue: 'Punjabi',
      diet: 'Vegetarian',
      currentCity: 'Bengaluru',
      occupation: 'Doctor / Physician',
      highestDegree: 'MBBS / MD',
      annualIncome: '₹20L - ₹50L p.a',
      avatarUrl:
        'https://ik.imagekit.io/r0vb3de74/user-photos/upload_1794814113613_ZF8fDtestQ.jpg',
      isVerified: true,
      isSpotlight: false,
      interests: ['🏋️ Fitness', '📸 Photography', '📚 Reading'],
    },
  ];

  const createdUsers: Record<string, string> = {};

  for (const m of members) {
    const user = await prisma.user.upsert({
      where: { email: m.email },
      update: {},
      create: {
        email: m.email,
        phone: m.phone,
        passwordHash: memberPasswordHash,
        role: 'USER',
        isVerified: m.isVerified,
        isEmailVerified: true,
        isPhoneVerified: true,
        profile: {
          create: {
            profileCode: m.profileCode,
            fullName: m.fullName,
            displayName: m.displayName,
            gender: m.gender,
            age: m.age,
            height: m.height,
            religion: m.religion,
            motherTongue: m.motherTongue,
            diet: m.diet,
            currentCity: m.currentCity,
            occupation: m.occupation,
            highestDegree: m.highestDegree,
            annualIncome: m.annualIncome,
            avatarUrl: m.avatarUrl,
            isSpotlight: m.isSpotlight,
            interests: m.interests,
            completenessScore: 85,
            photos: {
              create: [{ url: m.avatarUrl, isPrimary: true, sortOrder: 0 }],
            },
          },
        },
      },
    });
    createdUsers[m.email] = user.id;
  }

  // 3. Seed Sample Match Interests
  if (createdUsers['ashish@manmilan.app'] && createdUsers['shanaya@manmilan.app']) {
    await prisma.matchInterest.upsert({
      where: {
        senderId_receiverId: {
          senderId: createdUsers['ashish@manmilan.app'],
          receiverId: createdUsers['shanaya@manmilan.app'],
        },
      },
      update: {},
      create: {
        senderId: createdUsers['ashish@manmilan.app'],
        receiverId: createdUsers['shanaya@manmilan.app'],
        status: 'ACCEPTED',
        message: 'Loved your profile and design interests!',
      },
    });
  }

  if (createdUsers['aditi@manmilan.app'] && createdUsers['ashish@manmilan.app']) {
    await prisma.matchInterest.upsert({
      where: {
        senderId_receiverId: {
          senderId: createdUsers['aditi@manmilan.app'],
          receiverId: createdUsers['ashish@manmilan.app'],
        },
      },
      update: {},
      create: {
        senderId: createdUsers['aditi@manmilan.app'],
        receiverId: createdUsers['ashish@manmilan.app'],
        status: 'PENDING',
        message: 'Hi Ashish, would love to connect!',
      },
    });
  }

  // 4. Seed Sample Safety Report for Admin Queue
  const existingReports = await prisma.report.count();
  if (existingReports === 0 && createdUsers['aditi@manmilan.app'] && createdUsers['isha@manmilan.app']) {
    await prisma.report.create({
      data: {
        reporterId: createdUsers['aditi@manmilan.app'],
        reportedUserId: createdUsers['isha@manmilan.app'],
        reason: 'Incomplete verification details',
        details: 'Requested manual ID check for recent profile update.',
        status: 'OPEN',
      },
    });
  }

  console.log('Seeded ManMilan admin, demo profiles, match interests, and safety report.');
}

main()
  .catch(err => {
    console.error('Seed error:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
