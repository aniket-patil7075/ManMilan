import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useTheme } from '@/theme';
import { ScreenWrapper } from '@/components/common/ScreenWrapper';
import { SideDrawer } from '@/components/navigation/SideDrawer';
import { FilterModal } from '@/features/matches/components/FilterModal';
import { FilterCriteria } from '@/features/matches/types';
import { buildDiscoverParams } from '@/features/matches/utils/filterProfiles';
import { useAuthStore } from '@/store/useAuthStore';
import { useAppStore } from '@/store/useAppStore';
import { useBlockStore } from '@/store/useBlockStore';
import { useOnboardingDraftStore } from '@/features/profile/store/useOnboardingDraftStore';
import {
  BackendProfile,
  matchesApi,
  notificationsApi,
  profilesApi,
} from '@/services/api/manmilanApi';
import { HomeHeader } from '../components/HomeHeader';
import { SearchBar } from '../components/SearchBar';
import { SectionHeader } from '../components/SectionHeader';
import { MatchCard } from '../components/MatchCard';
import { FilterChipOption, QuickFilterChips } from '../components/QuickFilterChips';
import { HeroSpotlightCard, HeroSpotlightProfile } from '../components/HeroSpotlightCard';
import { LOGGED_IN_USER_PHOTO, USER_PROFILE_PHOTOS } from '@/constants';

interface PartnerData {
  id: string;
  userId?: string;
  name: string;
  age: number;
  occupation: string;
  location: string;
  distance: string;
  matchPercentage: number;
  isVerified: boolean;
  isLiked: boolean;
  imageSource: { uri: string };
  category: 'top' | 'nearby' | 'verified' | 'veg';
}

function mapProfileToPartner(p: BackendProfile, index: number): PartnerData {
  const isVerified = Boolean(p.user?.isVerified);
  const category: PartnerData['category'] = p.diet?.toLowerCase().includes('veg')
    ? 'veg'
    : isVerified
      ? 'verified'
      : index % 2 === 0
        ? 'top'
        : 'nearby';

  return {
    id: p.id,
    userId: p.userId,
    name: p.displayName || p.fullName,
    age: p.age ?? 26,
    occupation: p.occupation || 'Professional',
    location: p.currentCity || 'India',
    distance: p.currentCity ? `${p.currentCity}` : 'Nearby',
    matchPercentage: Math.max(82, Math.min(99, p.completenessScore || 92)),
    isVerified,
    isLiked: false,
    imageSource: { uri: p.avatarUrl || USER_PROFILE_PHOTOS[index % USER_PROFILE_PHOTOS.length] },
    category,
  };
}

const FILTER_CHIP_OPTIONS: FilterChipOption[] = [
  { id: 'all', label: 'All' },
  { id: 'top', label: 'Top Picks' },
  { id: 'nearby', label: 'Nearby' },
  { id: 'verified', label: 'Verified' },
  { id: 'veg', label: 'Vegetarian' },
];

const SPOTLIGHT_PROFILE: HeroSpotlightProfile = {
  id: '1',
  name: 'Shanaya Gupta',
  age: 28,
  occupation: 'Lead UI/UX Designer',
  location: 'New Delhi • 4 km away',
  matchScore: 98,
  imageSource: USER_PROFILE_PHOTOS[0],
  isVerified: true,
  tags: ['Vegetarian', 'Never Married', 'Music', 'Designing'],
  isLiked: false,
};

const PAIRED_MATCHES_DATA: PartnerData[] = [
  {
    id: '2',
    name: 'Aditi',
    age: 27,
    occupation: 'Software Developer',
    location: 'New Delhi',
    distance: '3 km away',
    matchPercentage: 96,
    isVerified: true,
    isLiked: true,
    imageSource: { uri: USER_PROFILE_PHOTOS[1] },
    category: 'top',
  },
  {
    id: '3',
    name: 'Isha',
    age: 27,
    occupation: 'Architect',
    location: 'Gurugram',
    distance: '7 km away',
    matchPercentage: 92,
    isVerified: true,
    isLiked: false,
    imageSource: { uri: USER_PROFILE_PHOTOS[2] },
    category: 'nearby',
  },
  {
    id: '6',
    name: 'Anshika',
    age: 26,
    occupation: 'Product Designer',
    location: 'Noida',
    distance: '10 km away',
    matchPercentage: 94,
    isVerified: true,
    isLiked: true,
    imageSource: { uri: USER_PROFILE_PHOTOS[5] },
    category: 'verified',
  },
];

const NEW_MATCHES_DATA: PartnerData[] = [
  {
    id: '4',
    name: 'Ananya',
    age: 27,
    occupation: 'Software Engineer',
    location: 'New Delhi',
    distance: '5 km away',
    matchPercentage: 95,
    isVerified: true,
    isLiked: false,
    imageSource: { uri: USER_PROFILE_PHOTOS[3] },
    category: 'veg',
  },
  {
    id: '5',
    name: 'Aarushi',
    age: 27,
    occupation: 'Data Scientist',
    location: 'South Delhi',
    distance: '6 km away',
    matchPercentage: 91,
    isVerified: true,
    isLiked: false,
    imageSource: { uri: USER_PROFILE_PHOTOS[4] },
    category: 'top',
  },
  {
    id: '7',
    name: 'Vrinda',
    age: 28,
    occupation: 'Fashion Consultant',
    location: 'New Delhi',
    distance: '8 km away',
    matchPercentage: 89,
    isVerified: false,
    isLiked: false,
    imageSource: { uri: USER_PROFILE_PHOTOS[6] },
    category: 'nearby',
  },
  {
    id: '8',
    name: 'Ishani',
    age: 27,
    occupation: 'Financial Analyst',
    location: 'Connaught Place',
    distance: '4 km away',
    matchPercentage: 93,
    isVerified: true,
    isLiked: false,
    imageSource: { uri: USER_PROFILE_PHOTOS[7] },
    category: 'verified',
  },
];

export const HomeScreen: React.FC = () => {
  const router = useRouter();
  const { logout, isAuthenticated } = useAuthStore();
  const { colors, isDark } = useTheme();
  const { setThemePreference } = useAppStore();
  const blockedUsers = useBlockStore(state => state.blockedUsers);
  const draft = useOnboardingDraftStore(state => state.draft);

  const userFullName = draft.displayName.trim() || draft.fullName.trim() || 'Ashish Singh';
  const userFirstName = userFullName.split(' ')[0] || 'Ashish';
  const userAvatarUri = draft.profileImageUri || LOGGED_IN_USER_PHOTO;

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedChip, setSelectedChip] = useState('all');
  const [refreshing, setRefreshing] = useState(false);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [isFilterModalOpen, setIsFilterModalOpen] = useState(false);
  const [unreadNotifications, setUnreadNotifications] = useState(3);
  const [filters, setFilters] = useState<FilterCriteria>({
    location: '',
    distance: 40,
    minAge: 22,
    maxAge: 32,
  });

  useEffect(() => {
    if (!isAuthenticated) return;
    let active = true;
    profilesApi
      .getMyFilters()
      .then(saved => {
        if (!active) return;
        setFilters(prev => ({
          ...prev,
          minAge: saved.minAge ?? prev.minAge,
          maxAge: saved.maxAge ?? prev.maxAge,
          height: saved.height || 'Any',
          education: saved.education || 'Any',
          diet: saved.diet || 'Any',
          location: saved.location ?? '',
        }));
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [isAuthenticated]);

  const [spotlightProfile, setSpotlightProfile] = useState<HeroSpotlightProfile>(SPOTLIGHT_PROFILE);
  const [pairedMatches, setPairedMatches] = useState<PartnerData[]>(PAIRED_MATCHES_DATA);
  const [newMatches, setNewMatches] = useState<PartnerData[]>(NEW_MATCHES_DATA);

  const fetchHomeData = useCallback(async () => {
    if (!isAuthenticated) return null;
    try {
      const [discovered, notifSummary] = await Promise.all([
        profilesApi.discover(buildDiscoverParams(filters)),
        notificationsApi.list().catch(() => null),
      ]);

      let nextSpotlight: HeroSpotlightProfile | null = null;
      let nextPaired: PartnerData[] | null = null;
      let nextNew: PartnerData[] | null = null;

      if (discovered.length > 0) {
        const spotlight = discovered.find(p => p.isSpotlight) || discovered[0];
        nextSpotlight = {
          id: spotlight.id,
          name: spotlight.displayName || spotlight.fullName,
          age: spotlight.age ?? 27,
          occupation: spotlight.occupation || 'Professional',
          location: spotlight.currentCity || 'India',
          matchScore: Math.max(85, Math.min(99, spotlight.completenessScore || 96)),
          imageSource: spotlight.avatarUrl || USER_PROFILE_PHOTOS[0],
          isVerified: Boolean(spotlight.user?.isVerified),
          tags: [
            ...(spotlight.diet ? [spotlight.diet] : []),
            ...(spotlight.maritalStatus ? [spotlight.maritalStatus] : []),
            ...(spotlight.interests?.slice(0, 2) || []),
          ],
          isLiked: false,
        };

        const mapped = discovered.map(mapProfileToPartner);
        const half = Math.ceil(mapped.length / 2);
        nextPaired = mapped.slice(0, Math.max(1, half));
        nextNew = mapped.slice(half).length > 0 ? mapped.slice(half) : mapped;
      }

      return {
        nextSpotlight,
        nextPaired,
        nextNew,
        unreadCount: notifSummary ? notifSummary.unreadCount : null,
      };
    } catch {
      // Keep local/cached matches if offline
      return null;
    }
  }, [isAuthenticated, filters]);

  const applyHomeData = useCallback((result: Awaited<ReturnType<typeof fetchHomeData>>) => {
    if (!result) return;
    if (result.nextSpotlight) setSpotlightProfile(result.nextSpotlight);
    if (result.nextPaired) setPairedMatches(result.nextPaired);
    if (result.nextNew) setNewMatches(result.nextNew);
    if (result.unreadCount !== null) setUnreadNotifications(result.unreadCount);
  }, []);

  useEffect(() => {
    let active = true;
    fetchHomeData().then(result => {
      if (active) {
        applyHomeData(result);
      }
    });
    return () => {
      active = false;
    };
  }, [fetchHomeData, applyHomeData]);

  const handleRefresh = async () => {
    setRefreshing(true);
    const result = await fetchHomeData();
    applyHomeData(result);
    setRefreshing(false);
  };

  const handleLogout = async () => {
    setIsDrawerOpen(false);
    await logout();
    router.replace('/(auth)/login');
  };

  const handleToggleDarkMode = async () => {
    const nextTheme = isDark ? 'light' : 'dark';
    await setThemePreference(nextTheme);
  };

  const handleToggleSpotlightLike = () => {
    setSpotlightProfile(prev => ({
      ...prev,
      isLiked: !prev.isLiked,
    }));
  };

  const handleTogglePairedLike = (id: string) => {
    const target = pairedMatches.find(item => item.id === id);
    setPairedMatches(prev =>
      prev.map(item => (item.id === id ? { ...item, isLiked: !item.isLiked } : item))
    );
    if (isAuthenticated && target?.userId) {
      matchesApi.toggleShortlist(target.userId).catch(() => {});
    }
  };

  const handleToggleNewLike = (id: string) => {
    const target = newMatches.find(item => item.id === id);
    setNewMatches(prev =>
      prev.map(item => (item.id === id ? { ...item, isLiked: !item.isLiked } : item))
    );
    if (isAuthenticated && target?.userId) {
      matchesApi.toggleShortlist(target.userId).catch(() => {});
    }
  };

  // Filtered collections based on search query & active category chip
  const filteredPairedMatches = useMemo(() => {
    const blockedSet = new Set(
      blockedUsers.flatMap(b => [b.userId, b.profileId].filter(Boolean) as string[])
    );
    return pairedMatches.filter(item => {
      if (blockedSet.has(item.id) || (item.userId && blockedSet.has(item.userId))) {
        return false;
      }
      const matchesSearch =
        searchQuery.trim() === '' ||
        item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.occupation.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesCategory =
        selectedChip === 'all' || item.category === selectedChip || selectedChip === 'top';
      return matchesSearch && matchesCategory;
    });
  }, [pairedMatches, searchQuery, selectedChip, blockedUsers]);

  const filteredNewMatches = useMemo(() => {
    const blockedSet = new Set(
      blockedUsers.flatMap(b => [b.userId, b.profileId].filter(Boolean) as string[])
    );
    return newMatches.filter(item => {
      if (blockedSet.has(item.id) || (item.userId && blockedSet.has(item.userId))) {
        return false;
      }
      const matchesSearch =
        searchQuery.trim() === '' ||
        item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.occupation.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.location.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesCategory =
        selectedChip === 'all' ||
        item.category === selectedChip ||
        (selectedChip === 'verified' && item.isVerified);
      return matchesSearch && matchesCategory;
    });
  }, [newMatches, searchQuery, selectedChip, blockedUsers]);

  return (
    <ScreenWrapper
      scrollable
      refreshing={refreshing}
      onRefresh={handleRefresh}
      contentContainerStyle={styles.container}
    >
      {/* 1. Creative User Greeting Header */}
      <HomeHeader
        userName={userFirstName}
        avatarUri={userAvatarUri}
        hasUnreadNotifications={unreadNotifications > 0}
        subtitle="Discover partners matched for you"
        onAvatarPress={() => setIsDrawerOpen(true)}
        onFilterPress={() => setIsFilterModalOpen(true)}
        onNotificationPress={() => router.push('/notifications' as never)}
      />

      {/* 2. Modern Search Input */}
      <View style={styles.searchSection}>
        <SearchBar
          value={searchQuery}
          onChangeText={setSearchQuery}
          placeholder="Search by name, profession, or location..."
        />
      </View>

      {/* 3. Minimal Category Pills */}
      <QuickFilterChips
        options={FILTER_CHIP_OPTIONS}
        selectedId={selectedChip}
        onSelect={setSelectedChip}
      />

      {/* 4. Today's Pick */}
      <View style={styles.sectionContainer}>
        <SectionHeader
          title="Today's Pick"
          actionText="View"
          onActionPress={() => router.push(`/profile/${spotlightProfile.id}` as never)}
        />
        <HeroSpotlightCard
          profile={spotlightProfile}
          onPress={() => router.push(`/profile/${spotlightProfile.id}` as never)}
          onLikePress={handleToggleSpotlightLike}
          onConnectPress={() => router.push(`/profile/${spotlightProfile.id}` as never)}
        />
      </View>

      {/* 5. Recommended for You (Horizontal Highlight) */}
      <View style={styles.sectionContainer}>
        <SectionHeader
          title="Recommended for You"
          actionText="See all"
          onActionPress={() => router.push('/(tabs)/matches' as never)}
        />

        {filteredPairedMatches.length === 0 ? (
          <View
            style={[
              styles.emptyCard,
              {
                backgroundColor: isDark ? '#1C1B22' : '#FFFFFF',
                borderColor: isDark ? 'rgba(255, 255, 255, 0.08)' : '#EFEFEF',
              },
            ]}
          >
            <Text style={[styles.emptyTitle, { color: colors.text }]}>No matching profiles</Text>
            <Pressable
              onPress={() => {
                setSelectedChip('all');
                setSearchQuery('');
              }}
              style={styles.resetChipBtn}
            >
              <Text style={styles.resetChipText}>Show All</Text>
            </Pressable>
          </View>
        ) : (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.cardsRow}
          >
            {filteredPairedMatches.map(match => (
              <MatchCard
                key={match.id}
                id={match.id}
                name={match.name}
                age={match.age}
                occupation={match.occupation}
                distance={match.distance}
                matchPercentage={match.matchPercentage}
                isVerified={match.isVerified}
                imageSource={match.imageSource}
                hasHeartBadge
                isLiked={match.isLiked}
                variant="standard"
                onLikePress={() => handleTogglePairedLike(match.id)}
                onPress={() => router.push(`/profile/${match.id}` as never)}
              />
            ))}
          </ScrollView>
        )}
      </View>

      {/* 6. Explore More (Clean Compact List) */}
      {filteredNewMatches.length > 0 && (
        <View style={styles.sectionContainer}>
          <SectionHeader
            title="Explore More"
            actionText="Matches"
            onActionPress={() => router.push('/(tabs)/matches' as never)}
          />

          <View style={styles.exploreList}>
            {filteredNewMatches.map(match => (
              <Pressable
                key={match.id}
                onPress={() => router.push(`/profile/${match.id}` as never)}
                style={({ pressed }) => [
                  styles.exploreRow,
                  {
                    backgroundColor: isDark ? '#1C1B22' : '#FFFFFF',
                    borderColor: isDark ? 'rgba(255, 255, 255, 0.08)' : '#EFEFEF',
                    opacity: pressed ? 0.94 : 1,
                  },
                ]}
              >
                <Image source={match.imageSource} style={styles.exploreAvatar} contentFit="cover" />

                <View style={styles.exploreInfo}>
                  <View style={styles.exploreNameRow}>
                    <Text style={[styles.exploreName, { color: colors.text }]} numberOfLines={1}>
                      {match.name}, {match.age}
                    </Text>
                    {match.isVerified && (
                      <MaterialCommunityIcons name="check-decagram" size={16} color="#3B82F6" />
                    )}
                  </View>

                  <Text
                    style={[styles.exploreRole, { color: colors.textSecondary }]}
                    numberOfLines={1}
                  >
                    {match.occupation}
                  </Text>

                  <View style={styles.exploreBottomRow}>
                    <Text
                      style={[styles.exploreCity, { color: colors.textMuted }]}
                      numberOfLines={1}
                    >
                      {match.location}
                    </Text>
                    <View style={styles.matchPill}>
                      <Text style={styles.matchPillText}>{match.matchPercentage}% Match</Text>
                    </View>
                  </View>
                </View>

                <Pressable
                  onPress={() => handleToggleNewLike(match.id)}
                  hitSlop={10}
                  accessibilityRole="button"
                  accessibilityLabel={match.isLiked ? 'Unlike profile' : 'Like profile'}
                  style={[
                    styles.exploreLikeBtn,
                    {
                      backgroundColor: match.isLiked
                        ? 'rgba(253, 76, 130, 0.14)'
                        : isDark
                          ? '#23222A'
                          : '#F9FAFB',
                    },
                  ]}
                >
                  <Ionicons
                    name={match.isLiked ? 'heart' : 'heart-outline'}
                    size={19}
                    color={match.isLiked ? '#FD4C82' : colors.textSecondary}
                  />
                </Pressable>
              </Pressable>
            ))}
          </View>
        </View>
      )}

      {/* Navigation Side Drawer */}
      <SideDrawer
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        userName={userFullName}
        profileId="MM-42839"
        avatarSource={{ uri: userAvatarUri }}
        activeRoute="home"
        unreadAlertsCount={unreadNotifications}
        onHomePress={() => setIsDrawerOpen(false)}
        onMyProfilePress={() => {
          setIsDrawerOpen(false);
          router.push('/profile' as never);
        }}
        onBlockedUsersPress={() => {
          setIsDrawerOpen(false);
          router.push('/blocked-users' as never);
        }}
        onDarkModePress={handleToggleDarkMode}
        onAlertsPress={() => {
          setIsDrawerOpen(false);
          router.push('/notifications' as never);
        }}
        onPrivacyPress={() => {
          setIsDrawerOpen(false);
          router.push('/settings' as never);
        }}
        onSettingsPress={() => {
          setIsDrawerOpen(false);
          router.push('/settings' as never);
        }}
        onLogoutPress={handleLogout}
      />

      {/* Filter Modal */}
      <FilterModal
        isOpen={isFilterModalOpen}
        onClose={() => setIsFilterModalOpen(false)}
        onApply={newFilters => {
          setFilters(newFilters);
          setIsFilterModalOpen(false);
          if (isAuthenticated) {
            profilesApi
              .updateMyFilters({
                minAge: newFilters.minAge,
                maxAge: newFilters.maxAge,
                height: newFilters.height || 'Any',
                education: newFilters.education || 'Any',
                diet: newFilters.diet || 'Any',
                location: newFilters.location || '',
              })
              .catch(() => {});
          }
        }}
        initialFilters={filters}
      />
    </ScreenWrapper>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 96,
  },
  searchSection: {
    marginVertical: 10,
  },
  sectionContainer: {
    marginTop: 20,
    marginBottom: 4,
  },
  cardsRow: {
    flexDirection: 'row',
    gap: 14,
    paddingBottom: 4,
  },
  emptyCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 20,
    alignItems: 'center',
    gap: 10,
  },
  emptyTitle: {
    fontSize: 14,
    fontWeight: '600',
  },
  resetChipBtn: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 14,
    backgroundColor: 'rgba(253, 76, 130, 0.12)',
  },
  resetChipText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FD4C82',
  },
  exploreList: {
    gap: 12,
  },
  exploreRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 18,
    borderWidth: 1,
    gap: 14,
  },
  exploreAvatar: {
    width: 68,
    height: 76,
    borderRadius: 14,
  },
  exploreInfo: {
    flex: 1,
  },
  exploreNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  exploreName: {
    fontSize: 15.5,
    fontWeight: '700',
    flexShrink: 1,
  },
  exploreRole: {
    fontSize: 13,
    fontWeight: '500',
    marginTop: 2,
  },
  exploreBottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 6,
  },
  exploreCity: {
    fontSize: 12,
    flexShrink: 1,
  },
  matchPill: {
    backgroundColor: 'rgba(253, 76, 130, 0.12)',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
  },
  matchPillText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#FD4C82',
  },
  exploreLikeBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
