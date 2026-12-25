import React, { useEffect, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ImageSource } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { USER_PROFILE_PHOTOS } from '@/constants';
import { useTheme } from '@/theme';
import { useAuthStore } from '@/store/useAuthStore';
import { useBlockStore } from '@/store/useBlockStore';
import { matchesApi, profilesApi, reportsApi } from '@/services/api/manmilanApi';
import { PartnerProfileHero } from '../components/PartnerProfileHero';
import { ProfileSectionHeader } from '../components/ProfileSectionHeader';
import { ProfileDetailRow } from '../components/ProfileDetailRow';
import { InterestChip } from '../components/InterestChip';

export interface InterestTag {
  id: string;
  label: string;
  backgroundColor: string;
  textColor?: string;
}

export interface PartnerProfileData {
  id: string;
  name: string;
  age: number;
  occupation: string;
  location: string;
  distance: string;
  matchScore: number;
  isOnline: boolean;
  isVerified: boolean;
  image: ImageSource | number | string;
  photos: (ImageSource | number | string)[];
  about: string;
  interests: InterestTag[];
  personalDetails: { label: string; value: string }[];
  careerDetails: { label: string; value: string }[];
  icebreakers: string[];
}

const PARTNER_PROFILES: Record<string, PartnerProfileData> = {
  default: {
    id: '1',
    name: 'Shanaya',
    age: 28,
    occupation: 'Software Developer',
    location: 'New Delhi, India',
    distance: '4 km away',
    matchScore: 98,
    isOnline: true,
    isVerified: true,
    image: { uri: USER_PROFILE_PHOTOS[0] },
    photos: USER_PROFILE_PHOTOS.map(url => ({ uri: url })),
    about:
      "I'm Shanaya and I'm a web developer. I have bachelor's degree in engineering also I'm curious, and I enjoy things that challenges me to learn something new.",
    interests: [
      { id: '1', label: 'Music', backgroundColor: '#FFEBEB' },
      { id: '2', label: 'Travelling', backgroundColor: '#E0F2FE' },
      { id: '3', label: 'Shopping', backgroundColor: '#FEF9C3' },
      { id: '4', label: 'Designing', backgroundColor: '#E0F2FE' },
      { id: '5', label: 'Movies', backgroundColor: '#FEF9C3' },
      { id: '6', label: 'Dancing', backgroundColor: '#FFEBEB' },
    ],
    personalDetails: [
      { label: 'Full Name', value: 'Shanaya Gupta' },
      { label: 'D.O.B', value: '14 August, 1995 (28 Years)' },
      { label: 'Height', value: '5\' 5" (165 Cms)' },
      { label: 'City', value: 'New Delhi, India' },
      { label: 'Preferences', value: 'Never Married' },
      { label: 'Diet', value: 'Vegetarian' },
      { label: 'Religion', value: 'Hindu' },
    ],
    careerDetails: [
      { label: 'Position', value: 'Lead UI/UX & Web Developer' },
      { label: 'Degree', value: "Bachelor's in Computer Science" },
      { label: 'University', value: 'Delhi Technological University' },
    ],
    icebreakers: [
      "🎶 What's your all-time favorite playlist?",
      '✈️ Which weekend destination is on your bucket list?',
      '☕ Coffee or cozy evening chai person?',
    ],
  },
  '1': {
    id: '1',
    name: 'Shanaya',
    age: 28,
    occupation: 'Software Developer',
    location: 'New Delhi, India',
    distance: '4 km away',
    matchScore: 98,
    isOnline: true,
    isVerified: true,
    image: { uri: USER_PROFILE_PHOTOS[0] },
    photos: USER_PROFILE_PHOTOS.map(url => ({ uri: url })),
    about:
      "I'm Shanaya and I'm a web developer. I have bachelor's degree in engineering also I'm curious, and I enjoy things that challenges me to learn something new.",
    interests: [
      { id: '1', label: 'Music', backgroundColor: '#FFEBEB' },
      { id: '2', label: 'Travelling', backgroundColor: '#E0F2FE' },
      { id: '3', label: 'Shopping', backgroundColor: '#FEF9C3' },
      { id: '4', label: 'Designing', backgroundColor: '#E0F2FE' },
      { id: '5', label: 'Movies', backgroundColor: '#FEF9C3' },
      { id: '6', label: 'Dancing', backgroundColor: '#FFEBEB' },
    ],
    personalDetails: [
      { label: 'Full Name', value: 'Shanaya Gupta' },
      { label: 'D.O.B', value: '14 August, 1995 (28 Years)' },
      { label: 'Height', value: '5\' 5" (165 Cms)' },
      { label: 'City', value: 'New Delhi, India' },
      { label: 'Preferences', value: 'Never Married' },
      { label: 'Diet', value: 'Vegetarian' },
      { label: 'Religion', value: 'Hindu' },
    ],
    careerDetails: [
      { label: 'Position', value: 'Lead UI/UX & Web Developer' },
      { label: 'Degree', value: "Bachelor's in Computer Science" },
      { label: 'University', value: 'Delhi Technological University' },
    ],
    icebreakers: [
      "🎶 What's your all-time favorite playlist?",
      '✈️ Which weekend destination is on your bucket list?',
      '☕ Coffee or cozy evening chai person?',
    ],
  },
  '2': {
    id: '2',
    name: 'Aditi',
    age: 27,
    occupation: 'Software Developer',
    location: 'New Delhi, India',
    distance: '3 km away',
    matchScore: 96,
    isOnline: true,
    isVerified: true,
    image: { uri: USER_PROFILE_PHOTOS[1] },
    photos: [
      { uri: USER_PROFILE_PHOTOS[1] },
      { uri: USER_PROFILE_PHOTOS[2] },
      { uri: USER_PROFILE_PHOTOS[3] },
    ],
    about:
      "Hi, I'm Aditi! Passionate about technology, travel, and creative design. Looking for someone genuine and fun-loving.",
    interests: [
      { id: '1', label: 'Music', backgroundColor: '#FFEBEB' },
      { id: '2', label: 'Travelling', backgroundColor: '#E0F2FE' },
      { id: '3', label: 'Photography', backgroundColor: '#FEF9C3' },
      { id: '4', label: 'Designing', backgroundColor: '#E0F2FE' },
      { id: '5', label: 'Reading', backgroundColor: '#FEF9C3' },
    ],
    personalDetails: [
      { label: 'Full Name', value: 'Aditi Juneja' },
      { label: 'D.O.B', value: '22 October, 1996 (27 Years)' },
      { label: 'Height', value: '5\' 4" (162 Cms)' },
      { label: 'City', value: 'New Delhi, India' },
      { label: 'Preferences', value: 'Never Married' },
      { label: 'Diet', value: 'Vegetarian' },
      { label: 'Religion', value: 'Hindu' },
    ],
    careerDetails: [
      { label: 'Position', value: 'Software Developer' },
      { label: 'Degree', value: 'B.Tech in Information Tech' },
      { label: 'University', value: 'Guru Gobind Singh Indraprastha Univ' },
    ],
    icebreakers: [
      '📸 What was the last photo you took that made you smile?',
      '🎒 Favorite weekend getaway spot?',
      '☕ Work-from-cafe or quiet desk setup?',
    ],
  },
  '3': {
    id: '3',
    name: 'Isha',
    age: 27,
    occupation: 'Architect & Designer',
    location: 'Gurugram, India',
    distance: '7 km away',
    matchScore: 92,
    isOnline: false,
    isVerified: true,
    image: { uri: USER_PROFILE_PHOTOS[2] },
    photos: [
      { uri: USER_PROFILE_PHOTOS[2] },
      { uri: USER_PROFILE_PHOTOS[4] },
      { uri: USER_PROFILE_PHOTOS[0] },
    ],
    about:
      'Architect with an eye for detail and love for spontaneous adventures, modern art, and cozy cafe conversations.',
    interests: [
      { id: '1', label: 'Architecture', backgroundColor: '#E0F2FE' },
      { id: '2', label: 'Travelling', backgroundColor: '#FFEBEB' },
      { id: '3', label: 'Music', backgroundColor: '#FEF9C3' },
      { id: '4', label: 'Cooking', backgroundColor: '#FFEBEB' },
    ],
    personalDetails: [
      { label: 'Full Name', value: 'Isha Gupta' },
      { label: 'D.O.B', value: '18 December, 1996 (27 Years)' },
      { label: 'Height', value: '5\' 6" (168 Cms)' },
      { label: 'City', value: 'Gurugram, India' },
      { label: 'Preferences', value: 'Never Married' },
      { label: 'Diet', value: 'Vegetarian' },
      { label: 'Religion', value: 'Hindu' },
    ],
    careerDetails: [
      { label: 'Position', value: 'Lead Architect' },
      { label: 'Degree', value: 'B.Arch' },
      { label: 'University', value: 'School of Planning and Architecture' },
    ],
    icebreakers: [
      '🏛️ Favorite architectural monument in the world?',
      '🍝 What is your signature home-cooked dish?',
      '🏖️ Beach retreat or misty mountain villa?',
    ],
  },
  '4': {
    id: '4',
    name: 'Ananya',
    age: 27,
    occupation: 'Software Engineer',
    location: 'New Delhi, India',
    distance: '5 km away',
    matchScore: 95,
    isOnline: true,
    isVerified: true,
    image: { uri: USER_PROFILE_PHOTOS[3] },
    photos: [
      { uri: USER_PROFILE_PHOTOS[3] },
      { uri: USER_PROFILE_PHOTOS[5] },
      { uri: USER_PROFILE_PHOTOS[6] },
    ],
    about:
      'Based in New Delhi, working in tech. Enjoy weekends with music, coffee, indie cinema, and discovering hidden city gems.',
    interests: [
      { id: '1', label: 'Coffee', backgroundColor: '#FEF9C3' },
      { id: '2', label: 'Travelling', backgroundColor: '#E0F2FE' },
      { id: '3', label: 'Music', backgroundColor: '#FFEBEB' },
      { id: '4', label: 'Art', backgroundColor: '#E0F2FE' },
    ],
    personalDetails: [
      { label: 'Full Name', value: 'Ananya Sharma' },
      { label: 'D.O.B', value: '09 May, 1996 (27 Years)' },
      { label: 'Height', value: '5\' 3" (160 Cms)' },
      { label: 'City', value: 'New Delhi, India' },
      { label: 'Preferences', value: 'Never Married' },
      { label: 'Diet', value: 'Vegetarian' },
      { label: 'Religion', value: 'Hindu' },
    ],
    careerDetails: [
      { label: 'Position', value: 'Senior Software Engineer' },
      { label: 'Degree', value: 'B.Tech in CS' },
      { label: 'University', value: 'Delhi University' },
    ],
    icebreakers: [
      '☕ Best cafe in Delhi you always recommend?',
      '🎬 Top movie that you can rewatch anytime?',
      '🎧 What song is currently on repeat for you?',
    ],
  },
  '5': {
    id: '5',
    name: 'Aarushi',
    age: 27,
    occupation: 'Data Scientist',
    location: 'South Delhi, India',
    distance: '6 km away',
    matchScore: 91,
    isOnline: false,
    isVerified: true,
    image: { uri: USER_PROFILE_PHOTOS[4] },
    photos: [{ uri: USER_PROFILE_PHOTOS[4] }, { uri: USER_PROFILE_PHOTOS[7] }],
    about:
      'Explorer, data scientist, and book lover. Looking for meaningful conversations, intellectual curiosity, and lifelong partnership.',
    interests: [
      { id: '1', label: 'Reading', backgroundColor: '#FEF9C3' },
      { id: '2', label: 'Travelling', backgroundColor: '#E0F2FE' },
      { id: '3', label: 'Music', backgroundColor: '#FFEBEB' },
      { id: '4', label: 'Fitness', backgroundColor: '#E0F2FE' },
    ],
    personalDetails: [
      { label: 'Full Name', value: 'Aarushi Verma' },
      { label: 'D.O.B', value: '11 January, 1997 (27 Years)' },
      { label: 'Height', value: '5\' 4" (163 Cms)' },
      { label: 'City', value: 'South Delhi, India' },
      { label: 'Preferences', value: 'Never Married' },
      { label: 'Diet', value: 'Vegetarian' },
      { label: 'Religion', value: 'Hindu' },
    ],
    careerDetails: [
      { label: 'Position', value: 'Data Scientist' },
      { label: 'Degree', value: 'M.Sc. in Statistics' },
      { label: 'University', value: 'Indian Statistical Institute' },
    ],
    icebreakers: [
      '📚 A book that changed the way you think?',
      '🏋️ Morning workout person or night runner?',
      '✨ What is your favorite weekend routine?',
    ],
  },
  '6': {
    id: '6',
    name: 'Anshika',
    age: 26,
    occupation: 'Product Designer',
    location: 'Noida, India',
    distance: '10 km away',
    matchScore: 94,
    isOnline: true,
    isVerified: true,
    image: { uri: USER_PROFILE_PHOTOS[5] },
    photos: [{ uri: USER_PROFILE_PHOTOS[5] }, { uri: USER_PROFILE_PHOTOS[1] }],
    about:
      'Passionate product designer living in Delhi NCR. Believer in positivity, fitness, creative design, and delicious home-cooked meals.',
    interests: [
      { id: '1', label: 'Fitness', backgroundColor: '#E0F2FE' },
      { id: '2', label: 'Music', backgroundColor: '#FFEBEB' },
      { id: '3', label: 'Travel', backgroundColor: '#FEF9C3' },
      { id: '4', label: 'UI Design', backgroundColor: '#E0F2FE' },
    ],
    personalDetails: [
      { label: 'Full Name', value: 'Anshika Kapoor' },
      { label: 'D.O.B', value: '15 March, 1998 (26 Years)' },
      { label: 'Height', value: '5\' 5" (165 Cms)' },
      { label: 'City', value: 'Noida, India' },
      { label: 'Preferences', value: 'Never Married' },
      { label: 'Diet', value: 'Vegetarian' },
      { label: 'Religion', value: 'Hindu' },
    ],
    careerDetails: [
      { label: 'Position', value: 'Product Designer' },
      { label: 'Degree', value: 'B.Des in Interaction Design' },
      { label: 'University', value: 'National Institute of Design' },
    ],
    icebreakers: [
      '🎨 What inspires your design creativity most?',
      '🧘 Early morning meditation or high-energy workouts?',
      '✈️ Mountains or oceans for your next holiday?',
    ],
  },
  '7': {
    id: '7',
    name: 'Vrinda',
    age: 28,
    occupation: 'Fashion Consultant',
    location: 'New Delhi, India',
    distance: '8 km away',
    matchScore: 89,
    isOnline: true,
    isVerified: false,
    image: { uri: USER_PROFILE_PHOTOS[6] },
    photos: [{ uri: USER_PROFILE_PHOTOS[6] }, { uri: USER_PROFILE_PHOTOS[3] }],
    about:
      'Creative soul with a keen fashion eye. Enjoys cultural events, classical music, art exhibitions, and long peaceful road trips.',
    interests: [
      { id: '1', label: 'Art', backgroundColor: '#E0F2FE' },
      { id: '2', label: 'Music', backgroundColor: '#FFEBEB' },
      { id: '3', label: 'Photography', backgroundColor: '#FEF9C3' },
      { id: '4', label: 'Fashion', backgroundColor: '#FFEBEB' },
    ],
    personalDetails: [
      { label: 'Full Name', value: 'Vrinda Singhal' },
      { label: 'D.O.B', value: '02 June, 1996 (28 Years)' },
      { label: 'Height', value: '5\' 4" (162 Cms)' },
      { label: 'City', value: 'New Delhi, India' },
      { label: 'Preferences', value: 'Never Married' },
      { label: 'Diet', value: 'Vegetarian' },
      { label: 'Religion', value: 'Hindu' },
    ],
    careerDetails: [
      { label: 'Position', value: 'Fashion Stylist & Consultant' },
      { label: 'Degree', value: 'B.A. in Fashion Communication' },
      { label: 'University', value: 'NIFT New Delhi' },
    ],
    icebreakers: [
      '👗 Vintage thrift fashion or modern minimalism?',
      '🎨 Best museum or art exhibition you visited recently?',
      '🚗 Long scenic drive or cozy evening reading?',
    ],
  },
  '8': {
    id: '8',
    name: 'Ishani',
    age: 27,
    occupation: 'Financial Analyst',
    location: 'Connaught Place, New Delhi',
    distance: '4 km away',
    matchScore: 93,
    isOnline: false,
    isVerified: true,
    image: { uri: USER_PROFILE_PHOTOS[7] },
    photos: [{ uri: USER_PROFILE_PHOTOS[7] }, { uri: USER_PROFILE_PHOTOS[2] }],
    about:
      'Finance professional with an adventurous spirit. Nature lover, hiker, and coffee enthusiast looking for someone genuine to share life with.',
    interests: [
      { id: '1', label: 'Nature', backgroundColor: '#E0F2FE' },
      { id: '2', label: 'Coffee', backgroundColor: '#FEF9C3' },
      { id: '3', label: 'Hiking', backgroundColor: '#FFEBEB' },
      { id: '4', label: 'Finance', backgroundColor: '#E0F2FE' },
    ],
    personalDetails: [
      { label: 'Full Name', value: 'Ishani Roy' },
      { label: 'D.O.B', value: '30 November, 1996 (27 Years)' },
      { label: 'Height', value: '5\' 5" (166 Cms)' },
      { label: 'City', value: 'New Delhi, India' },
      { label: 'Preferences', value: 'Never Married' },
      { label: 'Diet', value: 'Vegetarian' },
      { label: 'Religion', value: 'Hindu' },
    ],
    careerDetails: [
      { label: 'Position', value: 'Senior Financial Analyst' },
      { label: 'Degree', value: 'MBA in Finance' },
      { label: 'University', value: 'Faculty of Management Studies (FMS)' },
    ],
    icebreakers: [
      '🏔️ Most memorable trek or nature trail you have done?',
      '☕ Pour-over coffee or classic espresso?',
      '📈 What hobby helps you disconnect from numbers?',
    ],
  },
};

export const UserProfileScreen: React.FC = () => {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors, isDark } = useTheme();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const isAuthenticated = useAuthStore(state => state.isAuthenticated);
  const blockUser = useBlockStore(state => state.blockUser);

  const fallbackProfile =
    id && PARTNER_PROFILES[id] ? PARTNER_PROFILES[id] : PARTNER_PROFILES.default;
  const [remoteState, setRemoteState] = useState<{
    id: string;
    profile: PartnerProfileData;
    peerUserId: string | null;
  } | null>(null);
  const [isLiked, setIsLiked] = useState(false);

  const profile =
    remoteState && id && remoteState.id === id ? remoteState.profile : fallbackProfile;
  const peerUserId = remoteState && id && remoteState.id === id ? remoteState.peerUserId : null;

  useEffect(() => {
    if (!isAuthenticated || !id) return;
    let active = true;

    profilesApi
      .getProfileById(id)
      .then(remote => {
        if (!active) return;
        const primaryPhoto = remote.avatarUrl || USER_PROFILE_PHOTOS[0];
        const gallery =
          remote.photos && remote.photos.length > 0
            ? remote.photos.map(ph => ({ uri: ph.url }))
            : [{ uri: primaryPhoto }];

        setRemoteState({
          id,
          peerUserId: remote.userId,
          profile: {
            id: remote.id,
            name: remote.displayName || remote.fullName,
            age: remote.age ?? 26,
            occupation: remote.occupation || 'Professional',
            location: remote.currentCity || 'India',
            distance: remote.workLocation ? `${remote.workLocation}` : 'Nearby',
            matchScore: Math.max(85, Math.min(99, remote.completenessScore || 95)),
            isOnline: remote.isOnline,
            isVerified: Boolean(remote.user?.isVerified),
            image: { uri: primaryPhoto },
            photos: gallery,
            about:
              remote.bio ||
              `Hi, I'm ${remote.displayName || remote.fullName}. Looking for a genuine partner who shares similar family and life values.`,
            interests: (remote.interests || []).map((tag, idx) => ({
              id: String(idx + 1),
              label: tag,
              backgroundColor: idx % 3 === 0 ? '#FFEBEB' : idx % 3 === 1 ? '#E0F2FE' : '#FEF9C3',
            })),
            personalDetails: [
              { label: 'Full Name', value: remote.fullName },
              { label: 'D.O.B', value: remote.dateOfBirth || `${remote.age ?? 26} Years` },
              { label: 'Height', value: remote.height || '5\' 5"' },
              { label: 'City', value: remote.currentCity || 'India' },
              { label: 'Preferences', value: remote.maritalStatus || 'Never Married' },
              { label: 'Diet', value: remote.diet || 'Vegetarian' },
              { label: 'Religion', value: remote.religion || 'Hindu' },
            ],
            careerDetails: [
              { label: 'Position', value: remote.occupation || 'Professional' },
              { label: 'Degree', value: remote.highestDegree || 'Graduate' },
              { label: 'University', value: remote.college || 'University Graduate' },
            ],
            icebreakers: fallbackProfile.icebreakers,
          },
        });
      })
      .catch(() => {
        // Keep demo profile if id is mock-only or offline
      });

    return () => {
      active = false;
    };
  }, [id, isAuthenticated, fallbackProfile]);

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/(tabs)');
    }
  };

  const handleSendMessage = () => {
    router.push(`/chat/${profile.id}` as never);
  };

  const handleVoiceCall = () => {
    Alert.alert('Voice Call', `Start a voice call with ${profile.name}?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Call Now',
        onPress: () => Alert.alert('Calling...', `Connecting to ${profile.name}`),
      },
    ]);
  };

  const handleVideoCall = () => {
    Alert.alert('Video Call', `Start a video call with ${profile.name}?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Start Video',
        onPress: () => Alert.alert('Video Call', `Connecting to ${profile.name}...`),
      },
    ]);
  };

  const handleToggleLike = () => {
    const nextLiked = !isLiked;
    setIsLiked(nextLiked);
    if (isAuthenticated && peerUserId) {
      matchesApi.toggleShortlist(peerUserId).catch(() => {});
    }
    Alert.alert(
      nextLiked ? 'Match Liked! ❤️' : 'Removed from Liked',
      nextLiked
        ? `${profile.name} has been added to your shortlisted matches!`
        : `${profile.name} removed from your saved profiles.`
    );
  };

  const handleShare = () => {
    Alert.alert('Share Profile', `Share ${profile.name}'s profile link with friends?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Copy Link',
        onPress: () => Alert.alert('Copied', 'Profile link copied to clipboard!'),
      },
    ]);
  };

  const handleMoreOptions = () => {
    const confirmBlock = () => {
      Alert.alert(
        `Block ${profile.name}?`,
        'They will be removed from your matches and chats and will not be able to contact you.',
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Block User',
            style: 'destructive',
            onPress: async () => {
              const avatarStr =
                typeof profile.image === 'object' &&
                profile.image !== null &&
                'uri' in profile.image
                  ? String(profile.image.uri)
                  : undefined;
              await blockUser({
                profileId: profile.id,
                userId: peerUserId || undefined,
                name: profile.name,
                avatarUri: avatarStr,
                reason: 'Blocked from profile',
                isAuthenticated,
              });
              Alert.alert('Blocked', `${profile.name} has been blocked.`, [
                { text: 'OK', onPress: handleBack },
              ]);
            },
          },
        ]
      );
    };

    const submitReport = async () => {
      if (isAuthenticated && peerUserId) {
        await reportsApi
          .create({
            reportedUserId: peerUserId,
            reason: 'Reported from Profile',
            details: `${profile.name} reported via profile menu`,
          })
          .catch(() => {});
      }
      Alert.alert('Report Submitted', 'Thank you for letting us know.');
    };

    Alert.alert(profile.name, 'Profile options', [
      { text: 'Block User', style: 'destructive', onPress: confirmBlock },
      { text: 'Report Profile', onPress: () => void submitReport() },
      { text: 'Cancel', style: 'cancel' },
    ]);
  };

  const handleSelectIcebreaker = (starter: string) => {
    Alert.alert('Send Icebreaker', `Send this to ${profile.name}?\n\n"${starter}"`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Send in Chat',
        onPress: () => router.push(`/chat/${profile.id}` as never),
      },
    ]);
  };

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <StatusBar style={isDark ? 'light' : 'dark'} />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: Math.max(insets.bottom, 24) + 60 },
        ]}
      >
        {/* 1. Top Hero Photo & Story Dashes & "Send message" Overlapping Button */}
        <PartnerProfileHero
          imageSource={profile.image}
          photos={profile.photos}
          onBackPress={handleBack}
          onSendMessagePress={handleSendMessage}
          isLiked={isLiked}
          onLikePress={handleToggleLike}
          onSharePress={handleShare}
          onMorePress={handleMoreOptions}
          activePhotoIndex={0}
        />

        {/* 2. Main Content Sheet */}
        <View style={[styles.contentSheet, { backgroundColor: colors.surface }]}>
          {/* Identity & Verification Row */}
          <View style={styles.nameVerifiedRow}>
            <Text style={[styles.nameAge, { color: colors.text }]}>
              {profile.name}, {profile.age}
            </Text>
            {profile.isVerified ? (
              <View style={styles.verifiedBadge}>
                <Ionicons name="checkmark-circle" size={17} color="#3B82F6" />
                <Text style={styles.verifiedText}>Verified</Text>
              </View>
            ) : null}
          </View>

          {/* Profession & Location Row */}
          <Text style={[styles.occupation, { color: colors.textMuted }]}>{profile.occupation}</Text>

          <View style={styles.locationProximityRow}>
            <View style={styles.locationItem}>
              <Ionicons name="location-sharp" size={14} color="#FDA4AF" />
              <Text style={[styles.locationText, { color: colors.textSecondary }]}>
                {profile.location} • {profile.distance}
              </Text>
            </View>

            {profile.isOnline ? (
              <View style={styles.onlineStatusBadge}>
                <View style={styles.greenPulseDot} />
                <Text style={styles.onlineStatusText}>Online now</Text>
              </View>
            ) : null}
          </View>

          {/* 3. Creative Compatibility Highlights Card */}
          <View
            style={[
              styles.compatibilityCard,
              {
                backgroundColor: isDark ? colors.background : '#FFF1F5',
                borderColor: isDark ? colors.borderSubtle : '#FCE7F3',
              },
            ]}
          >
            <View style={styles.compatibilityHeaderRow}>
              <View style={styles.matchScorePill}>
                <Ionicons name="flame" size={15} color="#FFFFFF" />
                <Text style={styles.matchScoreText}>{profile.matchScore}% Compatibility</Text>
              </View>
              <Text style={[styles.compatibilitySub, { color: colors.textSecondary }]}>
                Matched on values & habits
              </Text>
            </View>

            <View style={styles.matchHighlightsGrid}>
              <View
                style={[
                  styles.highlightChip,
                  { backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : '#FFFFFF' },
                ]}
              >
                <Ionicons name="sparkles" size={13} color="#FD4C82" />
                <Text style={[styles.highlightChipText, { color: colors.text }]}>
                  High Lifestyle Alignment
                </Text>
              </View>
              <View
                style={[
                  styles.highlightChip,
                  { backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : '#FFFFFF' },
                ]}
              >
                <Ionicons name="leaf" size={13} color="#10B981" />
                <Text style={[styles.highlightChipText, { color: colors.text }]}>
                  Vegetarian Diet Match
                </Text>
              </View>
              <View
                style={[
                  styles.highlightChip,
                  { backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : '#FFFFFF' },
                ]}
              >
                <Ionicons name="heart" size={13} color="#FD4C82" />
                <Text style={[styles.highlightChipText, { color: colors.text }]}>
                  Common Interests ({profile.interests.length})
                </Text>
              </View>
            </View>
          </View>

          {/* 4. About Section */}
          <View style={styles.section}>
            <ProfileSectionHeader title="About" />
            <Text style={[styles.aboutText, { color: colors.textSecondary }]}>{profile.about}</Text>
          </View>

          {/* 5. Interests Section */}
          <View style={styles.section}>
            <ProfileSectionHeader title="Interests" />
            <View style={styles.interestsContainer}>
              {profile.interests.map(interest => (
                <InterestChip
                  key={interest.id}
                  label={interest.label}
                  backgroundColor={interest.backgroundColor}
                  textColor={interest.textColor}
                />
              ))}
            </View>
          </View>

          {/* 6. Personal Details Section */}
          <View style={styles.section}>
            <ProfileSectionHeader title="Personal Details" />
            <View style={styles.detailsTable}>
              {profile.personalDetails.map((item, index) => (
                <ProfileDetailRow key={index} label={item.label} value={item.value} />
              ))}
            </View>
          </View>

          {/* 7. Education and Career Section */}
          <View style={styles.section}>
            <ProfileSectionHeader title="Education and Career" />
            <View style={styles.detailsTable}>
              {profile.careerDetails.map((item, index) => (
                <ProfileDetailRow key={index} label={item.label} value={item.value} />
              ))}
            </View>
          </View>

          {/* 8. Conversation Starters / Icebreakers */}
          <View style={styles.section}>
            <ProfileSectionHeader title={`Break the Ice with ${profile.name}`} />
            <Text style={[styles.icebreakerHint, { color: colors.textSecondary }]}>
              Tap any conversation starter to send it directly in chat:
            </Text>
            <View style={styles.icebreakerList}>
              {profile.icebreakers.map((starter, index) => (
                <Pressable
                  key={index}
                  onPress={() => handleSelectIcebreaker(starter)}
                  accessibilityRole="button"
                  accessibilityLabel={starter}
                  style={({ pressed }) => [
                    styles.icebreakerCard,
                    {
                      backgroundColor: isDark ? colors.background : '#F9FAFB',
                      borderColor: isDark ? colors.borderSubtle : '#F3F4F6',
                      opacity: pressed ? 0.8 : 1,
                    },
                  ]}
                >
                  <Text style={[styles.icebreakerText, { color: colors.text }]}>{starter}</Text>
                  <Ionicons name="paper-plane" size={15} color="#FD4C82" />
                </Pressable>
              ))}
            </View>
          </View>
        </View>
      </ScrollView>

      {/* 9. Bottom Floating Action Dock */}
      <View
        style={[
          styles.bottomFloatingDock,
          {
            backgroundColor: isDark ? colors.surface : '#FFFFFF',
            borderTopColor: isDark ? colors.borderSubtle : '#F3F4F6',
            paddingBottom: Math.max(insets.bottom, 12),
          },
        ]}
      >
        <Pressable
          onPress={handleVoiceCall}
          accessibilityRole="button"
          accessibilityLabel="Voice call"
          style={[styles.dockIconButton, { borderColor: isDark ? colors.borderSubtle : '#E5E7EB' }]}
        >
          <Ionicons name="call-outline" size={20} color={colors.text} />
        </Pressable>

        <Pressable
          onPress={handleVideoCall}
          accessibilityRole="button"
          accessibilityLabel="Video call"
          style={[styles.dockIconButton, { borderColor: isDark ? colors.borderSubtle : '#E5E7EB' }]}
        >
          <Ionicons name="videocam-outline" size={22} color={colors.text} />
        </Pressable>

        <Pressable
          onPress={handleSendMessage}
          accessibilityRole="button"
          accessibilityLabel="Chat now"
          style={styles.dockPrimaryButton}
        >
          <Ionicons name="chatbubbles" size={18} color="#FFFFFF" style={styles.dockPrimaryIcon} />
          <Text style={styles.dockPrimaryText}>Chat with {profile.name}</Text>
        </Pressable>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
  },
  contentSheet: {
    paddingHorizontal: 22,
    paddingTop: 30,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    marginTop: -16,
  },
  nameVerifiedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  nameAge: {
    fontSize: 25,
    fontWeight: '700',
    letterSpacing: -0.3,
  },
  verifiedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(59, 130, 246, 0.1)',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 12,
  },
  verifiedText: {
    color: '#3B82F6',
    fontSize: 12,
    fontWeight: '600',
  },
  occupation: {
    fontSize: 15,
    fontWeight: '500',
    marginTop: 4,
    marginBottom: 6,
  },
  locationProximityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  locationItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  locationText: {
    fontSize: 13,
    fontWeight: '500',
  },
  onlineStatusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  greenPulseDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#10B981',
  },
  onlineStatusText: {
    fontSize: 12,
    color: '#10B981',
    fontWeight: '600',
  },
  compatibilityCard: {
    borderRadius: 18,
    padding: 14,
    borderWidth: 1,
    marginVertical: 4,
    marginBottom: 12,
  },
  compatibilityHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  matchScorePill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FD4C82',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    gap: 4,
  },
  matchScoreText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  compatibilitySub: {
    fontSize: 11.5,
    fontWeight: '400',
  },
  matchHighlightsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  highlightChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 10,
    gap: 5,
  },
  highlightChipText: {
    fontSize: 11.5,
    fontWeight: '500',
  },
  section: {
    marginTop: 6,
  },
  aboutText: {
    fontSize: 14,
    lineHeight: 22,
    fontWeight: '400',
    marginTop: 2,
  },
  interestsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginTop: 4,
  },
  detailsTable: {
    marginTop: 4,
  },
  icebreakerHint: {
    fontSize: 12.5,
    marginBottom: 10,
    marginTop: -4,
  },
  icebreakerList: {
    gap: 8,
  },
  icebreakerCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 14,
    borderWidth: 1,
  },
  icebreakerText: {
    fontSize: 13.5,
    fontWeight: '500',
    flex: 1,
    marginRight: 10,
  },
  bottomFloatingDock: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingTop: 10,
    borderTopWidth: 1,
    gap: 10,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: -3 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 8,
  },
  dockIconButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dockPrimaryButton: {
    flex: 1,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#FD4C82',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dockPrimaryIcon: {
    marginRight: 6,
  },
  dockPrimaryText: {
    color: '#FFFFFF',
    fontSize: 14.5,
    fontWeight: '700',
  },
});
