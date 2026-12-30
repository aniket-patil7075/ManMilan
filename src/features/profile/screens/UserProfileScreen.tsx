import React, { useEffect, useRef, useState } from 'react';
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
import { BackendProfile, matchesApi, profilesApi, reportsApi } from '@/services/api/manmilanApi';
import { evaluateCompatibility } from '@/features/matches/utils/compatibility';
import { useOnboardingDraftStore } from '../store/useOnboardingDraftStore';
import { PartnerProfileHero } from '../components/PartnerProfileHero';
import { ProfileSectionHeader } from '../components/ProfileSectionHeader';
import { ProfileDetailRow } from '../components/ProfileDetailRow';
import { InterestChip } from '../components/InterestChip';
import { EmptyState } from '@/components/common/EmptyState';
import { UserProfileSkeleton } from '@/components/loaders/ScreenSkeletons';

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
  matchedCount: number;
  notMatchedCount: number;
  totalCount: number;
  sharedInterestsCount: number;
  isOnline: boolean;
  isVerified: boolean;
  image: ImageSource | number | string;
  photos: (ImageSource | number | string)[];
  about: string;
  interests: InterestTag[];
  personalDetails: { label: string; value: string }[];
  careerDetails: { label: string; value: string }[];
  familyDetails: { label: string; value: string }[];
  patrikaDetails: { label: string; value: string }[];
  icebreakers: string[];
}

const DEFAULT_ICEBREAKERS: string[] = [
  "🎶 What's your all-time favorite playlist?",
  '✈️ Which weekend destination is on your bucket list?',
  '☕ Coffee or cozy evening chai person?',
];

export const UserProfileScreen: React.FC = () => {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors, isDark } = useTheme();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const isAuthenticated = useAuthStore(state => state.isAuthenticated);
  const blockUser = useBlockStore(state => state.blockUser);

  const [remoteState, setRemoteState] = useState<{
    id: string;
    profile: PartnerProfileData | null;
    peerUserId: string | null;
  } | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(Boolean(isAuthenticated && id));
  const [isLiked, setIsLiked] = useState(false);
  const chatNavLockRef = useRef(false);

  const profile = remoteState && id && remoteState.id === id ? remoteState.profile : null;
  const peerUserId = remoteState && id && remoteState.id === id ? remoteState.peerUserId : null;

  useEffect(() => {
    let active = true;
    void Promise.resolve().then(() => {
      if (!active) return;
      if (!isAuthenticated || !id) {
        setIsLoading(false);
        return;
      }
      setIsLoading(true);

      Promise.all([
        profilesApi.getProfileById(id),
        profilesApi.getMyProfile().catch(() => null),
        profilesApi.getMyFilters().catch(() => null),
      ])
        .then(([remote, me, savedFilters]) => {
          if (!active) return;
          const resolvedMe =
            me || (useAuthStore.getState().user?.profile as BackendProfile | undefined) || null;
          const currentDraft = useOnboardingDraftStore.getState().draft;
          const breakdown = evaluateCompatibility(remote, resolvedMe, currentDraft, savedFilters);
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
              matchScore: breakdown.score,
              matchedCount: breakdown.matchedCount,
              notMatchedCount: breakdown.notMatchedCount,
              totalCount: breakdown.totalCount,
              sharedInterestsCount: breakdown.sharedInterests.length,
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
                { label: 'City', value: remote.currentCity || 'Pune' },
                ...(remote.nativeDistrict
                  ? [{ label: 'Native District', value: remote.nativeDistrict }]
                  : remote.hometown
                    ? [{ label: 'Native Place', value: remote.hometown }]
                    : []),
                { label: 'Mother Tongue', value: remote.motherTongue || 'Marathi' },
                {
                  label: 'Religion & Caste',
                  value: [remote.religion || 'Hindu', remote.caste, remote.subCaste]
                    .filter(Boolean)
                    .join(' • '),
                },
                { label: 'Marital Status', value: remote.maritalStatus || 'Never Married' },
                { label: 'Diet', value: remote.diet || 'Vegetarian' },
              ],
              careerDetails: [
                { label: 'Position', value: remote.occupation || 'Professional' },
                { label: 'Degree', value: remote.highestDegree || 'Graduate' },
                { label: 'University', value: remote.college || 'University Graduate' },
              ],
              familyDetails: [
                ...(remote.familyType ? [{ label: 'Family Type', value: remote.familyType }] : []),
                ...(remote.familyValues
                  ? [{ label: 'Family Values', value: remote.familyValues }]
                  : []),
                ...(remote.kuldaiwat ? [{ label: 'Kuldaiwat', value: remote.kuldaiwat }] : []),
                ...(remote.mamaSurname
                  ? [{ label: "Mama's Surname", value: remote.mamaSurname }]
                  : []),
              ],
              patrikaDetails: [
                ...(remote.gotra ? [{ label: 'Gotra', value: remote.gotra }] : []),
                ...(remote.devak ? [{ label: 'Devak', value: remote.devak }] : []),
                ...(remote.rashi ? [{ label: 'Rashi', value: remote.rashi }] : []),
                ...(remote.nakshatra ? [{ label: 'Nakshatra', value: remote.nakshatra }] : []),
                ...(remote.nadi ? [{ label: 'Nadi', value: remote.nadi }] : []),
                ...(remote.gan ? [{ label: 'Gan', value: remote.gan }] : []),
                ...(remote.manglikStatus
                  ? [{ label: 'Manglik', value: remote.manglikStatus }]
                  : []),
              ],
              icebreakers: DEFAULT_ICEBREAKERS,
            },
          });
        })
        .catch(() => {
          if (active) {
            setRemoteState({ id, peerUserId: null, profile: null });
          }
        })
        .finally(() => {
          if (active) setIsLoading(false);
        });
    });

    return () => {
      active = false;
    };
  }, [id, isAuthenticated]);

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/(tabs)');
    }
  };

  const openChatWithProfile = () => {
    if (!profile || chatNavLockRef.current) return;
    chatNavLockRef.current = true;
    setTimeout(() => {
      chatNavLockRef.current = false;
    }, 800);

    const avatarUri =
      typeof profile.image === 'string'
        ? profile.image
        : typeof profile.image === 'object' &&
            profile.image !== null &&
            'uri' in profile.image &&
            profile.image.uri
          ? String(profile.image.uri)
          : '';

    router.push({
      pathname: '/chat/[id]',
      params: {
        id: profile.id,
        partnerUserId: peerUserId || '',
        partnerName: profile.name,
        partnerAvatar: avatarUri,
        isOnline: profile.isOnline ? '1' : '0',
      },
    } as never);
  };

  const handleOpenBreakdown = () => {
    if (!profile || chatNavLockRef.current) return;
    chatNavLockRef.current = true;
    setTimeout(() => {
      chatNavLockRef.current = false;
    }, 800);

    const avatarUri =
      typeof profile.image === 'string'
        ? profile.image
        : typeof profile.image === 'object' &&
            profile.image !== null &&
            'uri' in profile.image &&
            profile.image.uri
          ? String(profile.image.uri)
          : '';

    router.push({
      pathname: '/match-breakdown/[id]',
      params: {
        id: profile.id,
        partnerName: profile.name,
        partnerAvatar: avatarUri,
      },
    } as never);
  };

  const handleSendMessage = () => {
    openChatWithProfile();
  };

  const handleVoiceCall = () => {
    if (!profile) return;
    Alert.alert('Voice Call', `Start a voice call with ${profile.name}?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Call Now',
        onPress: () => Alert.alert('Calling...', `Connecting to ${profile.name}`),
      },
    ]);
  };

  const handleVideoCall = () => {
    if (!profile) return;
    Alert.alert('Video Call', `Start a video call with ${profile.name}?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Start Video',
        onPress: () => Alert.alert('Video Call', `Connecting to ${profile.name}...`),
      },
    ]);
  };

  const handleToggleLike = () => {
    if (!profile) return;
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
    if (!profile) return;
    Alert.alert('Share Profile', `Share ${profile.name}'s profile link with friends?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Copy Link',
        onPress: () => Alert.alert('Copied', 'Profile link copied to clipboard!'),
      },
    ]);
  };

  const handleMoreOptions = () => {
    if (!profile) return;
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
    if (!profile) return;
    Alert.alert('Send Icebreaker', `Send this to ${profile.name}?\n\n"${starter}"`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Send in Chat',
        onPress: openChatWithProfile,
      },
    ]);
  };

  if (isLoading) {
    return (
      <View style={[styles.root, { backgroundColor: colors.background }]}>
        <StatusBar style={isDark ? 'light' : 'dark'} />
        <UserProfileSkeleton />
      </View>
    );
  }

  if (!profile) {
    return (
      <View style={[styles.root, styles.centerState, { backgroundColor: colors.background }]}>
        <StatusBar style={isDark ? 'light' : 'dark'} />
        <EmptyState
          iconName="person-outline"
          title="Profile Unavailable"
          description="This profile could not be loaded right now. Please try again later."
        />
        <Pressable
          onPress={handleBack}
          accessibilityRole="button"
          accessibilityLabel="Go back"
          style={styles.fallbackBackButton}
        >
          <Ionicons name="arrow-back" size={18} color="#FFFFFF" />
          <Text style={styles.fallbackBackText}>Go Back</Text>
        </Pressable>
      </View>
    );
  }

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
        {/* 1. Top Hero Photo & Story Dashes */}
        <PartnerProfileHero
          imageSource={profile.image}
          photos={profile.photos}
          onBackPress={handleBack}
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
          <Pressable
            onPress={handleOpenBreakdown}
            accessibilityRole="button"
            accessibilityLabel={`View ${profile.matchScore}% match breakdown`}
            style={({ pressed }) => [
              styles.compatibilityCard,
              {
                backgroundColor: isDark ? colors.background : '#FFF1F5',
                borderColor: isDark ? colors.borderSubtle : '#FCE7F3',
                opacity: pressed ? 0.88 : 1,
              },
            ]}
          >
            <View style={styles.compatibilityHeaderRow}>
              <View style={styles.matchScorePill}>
                <Ionicons name="flame" size={15} color="#FFFFFF" />
                <Text style={styles.matchScoreText}>{profile.matchScore}% Compatibility</Text>
              </View>
              <View style={styles.breakdownLinkRow}>
                <Text style={styles.breakdownLinkText}>See breakdown</Text>
                <Ionicons name="chevron-forward" size={13} color="#FD4C82" />
              </View>
            </View>

            <View style={styles.matchHighlightsGrid}>
              <View
                style={[
                  styles.highlightChip,
                  { backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : '#FFFFFF' },
                ]}
              >
                <Ionicons name="checkmark-circle" size={13} color="#10B981" />
                <Text style={[styles.highlightChipText, { color: colors.text }]}>
                  {profile.matchedCount} of {profile.totalCount} Matched
                </Text>
              </View>
              <View
                style={[
                  styles.highlightChip,
                  { backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : '#FFFFFF' },
                ]}
              >
                <Ionicons
                  name={profile.notMatchedCount > 0 ? 'close-circle' : 'sparkles'}
                  size={13}
                  color={profile.notMatchedCount > 0 ? '#EF4444' : '#10B981'}
                />
                <Text style={[styles.highlightChipText, { color: colors.text }]}>
                  {profile.notMatchedCount > 0
                    ? `${profile.notMatchedCount} Not Matched`
                    : 'Full Alignment'}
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
                  Shared Interests ({profile.sharedInterestsCount})
                </Text>
              </View>
            </View>
          </Pressable>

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

          {profile.familyDetails.length > 0 ? (
            <View style={styles.section}>
              <ProfileSectionHeader title="Family Roots" />
              <View style={styles.detailsTable}>
                {profile.familyDetails.map((item, index) => (
                  <ProfileDetailRow key={index} label={item.label} value={item.value} />
                ))}
              </View>
            </View>
          ) : null}

          {profile.patrikaDetails.length > 0 ? (
            <View style={styles.section}>
              <ProfileSectionHeader title="Patrika & Horoscope" />
              <View style={styles.detailsTable}>
                {profile.patrikaDetails.map((item, index) => (
                  <ProfileDetailRow key={index} label={item.label} value={item.value} />
                ))}
              </View>
            </View>
          ) : null}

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
    paddingTop: 24,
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
  breakdownLinkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  breakdownLinkText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#FD4C82',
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
  centerState: {
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  fallbackBackButton: {
    marginTop: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#FD4C82',
    paddingHorizontal: 20,
    paddingVertical: 11,
    borderRadius: 22,
  },
  fallbackBackText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
});
