import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  FlatList,
  LayoutChangeEvent,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useTheme } from '@/theme';
import { ScreenWrapper } from '@/components/common/ScreenWrapper';
import { SideDrawer } from '@/components/navigation/SideDrawer';
import { FilterModal } from '@/features/matches/components/FilterModal';
import { FilterCriteria } from '@/features/matches/types';
import { buildDiscoverParams, matchesAllCriteria } from '@/features/matches/utils/filterProfiles';
import { useAuthStore } from '@/store/useAuthStore';
import { useAppStore } from '@/store/useAppStore';
import { useBlockStore } from '@/store/useBlockStore';
import { useOnboardingDraftStore } from '@/features/profile/store/useOnboardingDraftStore';
import {
  BackendProfile,
  chatsApi,
  matchesApi,
  notificationsApi,
  profilesApi,
} from '@/services/api/manmilanApi';
import { HomeHeader } from '../components/HomeHeader';
import { SingleFeedCard, SingleFeedProfile } from '../components/SingleFeedCard';
import { LOGGED_IN_USER_PHOTO, USER_PROFILE_PHOTOS } from '@/constants';

function mapProfileToFeed(p: BackendProfile, index: number): SingleFeedProfile {
  return {
    id: p.id,
    userId: p.userId,
    name: p.displayName || p.fullName,
    age: p.age ?? 26,
    height: p.height || '5\'5"',
    occupation: p.occupation || 'Professional',
    education: p.highestDegree ?? undefined,
    location: p.currentCity || 'India',
    diet: p.diet ?? undefined,
    maritalStatus: p.maritalStatus || 'Never Married',
    motherTongue: p.motherTongue ?? undefined,
    profileFor: p.profileFor,
    bio: p.bio ?? undefined,
    matchPercentage: Math.max(82, Math.min(99, p.completenessScore || 92)),
    isVerified: Boolean(p.user?.isVerified),
    isOnline: Boolean(p.isOnline),
    hasPhoto: Boolean(p.avatarUrl),
    imageSource: p.avatarUrl || USER_PROFILE_PHOTOS[index % USER_PROFILE_PHOTOS.length],
  };
}

const INITIAL_FEED_PROFILES: SingleFeedProfile[] = [
  {
    id: '1',
    name: 'Shanaya Gupta',
    age: 28,
    height: '5\'5"',
    occupation: 'Lead UI/UX Designer',
    education: 'Masters',
    location: 'New Delhi',
    diet: 'Vegetarian',
    maritalStatus: 'Never Married',
    motherTongue: 'Hindi',
    managedBy: 'Self',
    bio: 'Design thinker who enjoys classical music, weekend treks, and meaningful conversations.',
    matchPercentage: 98,
    isVerified: true,
    isOnline: true,
    hasPhoto: true,
    imageSource: USER_PROFILE_PHOTOS[0],
  },
  {
    id: '2',
    name: 'Aditi Sharma',
    age: 27,
    height: '5\'4"',
    occupation: 'Software Developer',
    education: 'Bachelors',
    location: 'New Delhi',
    diet: 'Vegetarian',
    maritalStatus: 'Never Married',
    motherTongue: 'Hindi',
    managedBy: 'Parents',
    bio: 'Tech enthusiast, coffee lover, and family-oriented person looking for an honest partner.',
    matchPercentage: 96,
    isVerified: true,
    isOnline: true,
    hasPhoto: true,
    imageSource: USER_PROFILE_PHOTOS[1],
  },
  {
    id: '3',
    name: 'Isha Verma',
    age: 27,
    height: '5\'6"',
    occupation: 'Architect',
    education: 'Masters',
    location: 'Gurugram',
    diet: 'Eggetarian',
    maritalStatus: 'Never Married',
    motherTongue: 'Punjabi',
    managedBy: 'Sibling',
    bio: 'Passionate about sustainable spaces, travel photography, and quiet Sunday mornings.',
    matchPercentage: 92,
    isVerified: true,
    isOnline: false,
    hasPhoto: true,
    imageSource: USER_PROFILE_PHOTOS[2],
  },
  {
    id: '4',
    name: 'Ananya Iyer',
    age: 27,
    height: '5\'5"',
    occupation: 'Software Engineer',
    education: 'Bachelors',
    location: 'Bengaluru',
    diet: 'Vegetarian',
    maritalStatus: 'Never Married',
    motherTongue: 'Tamil',
    managedBy: 'Parents',
    bio: 'Carnatic music fan and marathon runner seeking someone warm, kind, and ambitious.',
    matchPercentage: 95,
    isVerified: true,
    isOnline: true,
    hasPhoto: true,
    imageSource: USER_PROFILE_PHOTOS[3],
  },
  {
    id: '5',
    name: 'Aarushi Kapoor',
    age: 26,
    height: '5\'4"',
    occupation: 'Data Scientist',
    education: 'Masters',
    location: 'South Delhi',
    diet: 'Vegetarian',
    maritalStatus: 'Never Married',
    motherTongue: 'Hindi',
    managedBy: 'Self',
    bio: 'Loves books, museums, and home-cooked dinners with family.',
    matchPercentage: 91,
    isVerified: true,
    isOnline: false,
    hasPhoto: true,
    imageSource: USER_PROFILE_PHOTOS[4],
  },
  {
    id: '6',
    name: 'Anshika Nair',
    age: 26,
    height: '5\'5"',
    occupation: 'Product Designer',
    education: 'Masters',
    location: 'Noida',
    diet: 'Non-Vegetarian',
    maritalStatus: 'Never Married',
    motherTongue: 'Malayalam',
    managedBy: 'Parents',
    bio: 'Curious mind, minimalist aesthetic, and always ready for a coastal road trip.',
    matchPercentage: 94,
    isVerified: true,
    isOnline: true,
    hasPhoto: true,
    imageSource: USER_PROFILE_PHOTOS[5],
  },
  {
    id: '7',
    name: 'Vrinda Joshi',
    age: 28,
    height: '5\'6"',
    occupation: 'Fashion Consultant',
    education: 'Bachelors',
    location: 'New Delhi',
    diet: 'Vegetarian',
    maritalStatus: 'Never Married',
    motherTongue: 'Marathi',
    managedBy: 'Sibling',
    bio: 'Creative soul who values family traditions and modern thinking equally.',
    matchPercentage: 89,
    isVerified: false,
    isOnline: false,
    hasPhoto: true,
    imageSource: USER_PROFILE_PHOTOS[6],
  },
  {
    id: '8',
    name: 'Ishani Mehta',
    age: 27,
    height: '5\'3"',
    occupation: 'Financial Analyst',
    education: 'CA / CS',
    location: 'Mumbai',
    diet: 'Vegetarian',
    maritalStatus: 'Never Married',
    motherTongue: 'Gujarati',
    managedBy: 'Parents',
    bio: 'Balanced life between numbers, yoga, and exploring artisanal cafes.',
    matchPercentage: 93,
    isVerified: true,
    isOnline: true,
    hasPhoto: true,
    imageSource: USER_PROFILE_PHOTOS[7],
  },
];

export const HomeScreen: React.FC = () => {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { logout, isAuthenticated } = useAuthStore();
  const { colors, isDark } = useTheme();
  const { setThemePreference } = useAppStore();
  const blockedUsers = useBlockStore(state => state.blockedUsers);
  const draft = useOnboardingDraftStore(state => state.draft);

  const flatListRef = useRef<FlatList<SingleFeedProfile>>(null);
  const [feedHeight, setFeedHeight] = useState(0);

  const userFullName = draft.displayName.trim() || draft.fullName.trim() || 'Ashish Singh';
  const userFirstName = userFullName.split(' ')[0] || 'Ashish';
  const userAvatarUri = draft.profileImageUri || LOGGED_IN_USER_PHOTO;

  const [profiles, setProfiles] = useState<SingleFeedProfile[]>(INITIAL_FEED_PROFILES);
  const [ignoredIds, setIgnoredIds] = useState<Record<string, boolean>>({});
  const [sentInterests, setSentInterests] = useState<Record<string, boolean>>({});
  const [shortlistedIds, setShortlistedIds] = useState<Record<string, boolean>>({});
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

  const fetchHomeData = useCallback(async () => {
    if (!isAuthenticated) return null;
    try {
      const [discovered, sent, shortlist, notifSummary] = await Promise.all([
        profilesApi.discover(buildDiscoverParams(filters)),
        matchesApi.getSentInterests().catch(() => []),
        matchesApi.getShortlist().catch(() => []),
        notificationsApi.list().catch(() => null),
      ]);

      const sentMap: Record<string, boolean> = {};
      sent.forEach(item => {
        if (item.status !== 'DECLINED' && item.status !== 'WITHDRAWN') {
          sentMap[item.receiverId] = true;
        }
      });

      const shortlistMap: Record<string, boolean> = {};
      shortlist.forEach(item => {
        shortlistMap[item.targetUserId] = true;
      });

      return {
        nextProfiles: discovered.length > 0 ? discovered.map(mapProfileToFeed) : null,
        sentMap,
        shortlistMap,
        unreadCount: notifSummary ? notifSummary.unreadCount : null,
      };
    } catch {
      return null;
    }
  }, [isAuthenticated, filters]);

  const applyHomeData = useCallback((result: Awaited<ReturnType<typeof fetchHomeData>>) => {
    if (!result) return;
    if (result.nextProfiles) setProfiles(result.nextProfiles);
    setSentInterests(result.sentMap);
    setShortlistedIds(result.shortlistMap);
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

  const visibleProfiles = useMemo(() => {
    const blockedSet = new Set(
      blockedUsers.flatMap(b => [b.userId, b.profileId].filter(Boolean) as string[])
    );

    return profiles.filter(item => {
      const key = item.userId || item.id;
      if (ignoredIds[key] || ignoredIds[item.id]) return false;
      if (blockedSet.has(item.id) || (item.userId && blockedSet.has(item.userId))) {
        return false;
      }
      return matchesAllCriteria(item, filters);
    });
  }, [profiles, ignoredIds, blockedUsers, filters]);

  const handleFeedLayout = (event: LayoutChangeEvent) => {
    const measured = Math.floor(event.nativeEvent.layout.height);
    if (measured > 0 && Math.abs(measured - feedHeight) > 2) {
      setFeedHeight(measured);
    }
  };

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

  const handleIgnore = (item: SingleFeedProfile, index: number) => {
    const key = item.userId || item.id;
    const isLast = index >= visibleProfiles.length - 1;
    setIgnoredIds(prev => ({ ...prev, [key]: true }));
    if (isLast && index > 0) {
      flatListRef.current?.scrollToIndex({ index: index - 1, animated: true });
    }
  };

  const handleShortlist = (item: SingleFeedProfile) => {
    const key = item.userId || item.id;
    setShortlistedIds(prev => ({ ...prev, [key]: !prev[key] }));
    if (isAuthenticated && item.userId) {
      matchesApi.toggleShortlist(item.userId).catch(() => {});
    }
  };

  const handleSendInterest = async (item: SingleFeedProfile) => {
    const key = item.userId || item.id;
    setSentInterests(prev => ({ ...prev, [key]: true }));
    if (isAuthenticated && item.userId) {
      await matchesApi.sendInterest(item.userId).catch(() => {});
    }
  };

  const handleMessage = async (item: SingleFeedProfile) => {
    if (isAuthenticated && item.userId) {
      try {
        const conversations = await chatsApi.getConversations();
        const existing = conversations.find(c => c.partner.id === item.userId);
        if (existing) {
          router.push(`/chat/${existing.id}` as never);
          return;
        }
      } catch {
        // Fallback below when offline
      }
    }
    router.push(`/chat/${item.id}` as never);
  };

  const bottomClearance = Math.max(insets.bottom, 12) + 84;
  const hasActiveFilter =
    Boolean(filters.location?.trim()) ||
    Boolean(filters.maritalStatus && filters.maritalStatus !== 'Any') ||
    Boolean(filters.height && filters.height !== 'Any') ||
    Boolean(filters.education && filters.education !== 'Any') ||
    Boolean(filters.profession && filters.profession !== 'Any') ||
    Boolean(filters.diet && filters.diet !== 'Any') ||
    Boolean(filters.verifiedOnly);

  return (
    <ScreenWrapper scrollable={false} style={styles.screenRoot}>
      <View style={styles.headerWrapper}>
        <HomeHeader
          userName={userFirstName}
          avatarUri={userAvatarUri}
          hasUnreadNotifications={unreadNotifications > 0}
          onAvatarPress={() => setIsDrawerOpen(true)}
          onFilterPress={() => setIsFilterModalOpen(true)}
          onNotificationPress={() => router.push('/notifications' as never)}
        />
      </View>

      <View style={styles.feedWrapper} onLayout={handleFeedLayout}>
        {feedHeight > 0 ? (
          visibleProfiles.length === 0 ? (
            <View style={[styles.emptyContainer, { paddingBottom: bottomClearance }]}>
              <View
                style={[
                  styles.emptyCard,
                  {
                    backgroundColor: isDark ? colors.surface : '#FFFFFF',
                    borderColor: isDark ? colors.borderSubtle : '#E5E7EB',
                  },
                ]}
              >
                <View style={styles.emptyIconCircle}>
                  <Ionicons name="sparkles-outline" size={30} color="#FD4C82" />
                </View>
                <Text style={[styles.emptyTitle, { color: colors.text }]}>
                  You&apos;re All Caught Up
                </Text>
                <Text style={[styles.emptySubtitle, { color: colors.textSecondary }]}>
                  No more profiles left in this view. Reset skipped profiles or widen your filters.
                </Text>

                <View style={styles.emptyActions}>
                  {Object.keys(ignoredIds).length > 0 ? (
                    <Pressable onPress={() => setIgnoredIds({})} style={styles.primaryEmptyBtn}>
                      <Text style={styles.primaryEmptyBtnText}>Show Skipped Profiles</Text>
                    </Pressable>
                  ) : null}

                  {hasActiveFilter ? (
                    <Pressable
                      onPress={() =>
                        setFilters({
                          location: '',
                          distance: 40,
                          minAge: 22,
                          maxAge: 32,
                        })
                      }
                      style={[
                        styles.secondaryEmptyBtn,
                        { borderColor: isDark ? colors.borderSubtle : '#D1D5DB' },
                      ]}
                    >
                      <Text style={[styles.secondaryEmptyBtnText, { color: colors.text }]}>
                        Reset Filters
                      </Text>
                    </Pressable>
                  ) : null}
                </View>
              </View>
            </View>
          ) : (
            <FlatList
              ref={flatListRef}
              data={visibleProfiles}
              keyExtractor={item => item.id}
              showsVerticalScrollIndicator={false}
              snapToInterval={feedHeight}
              snapToAlignment="start"
              decelerationRate="fast"
              disableIntervalMomentum
              getItemLayout={(_, index) => ({
                length: feedHeight,
                offset: feedHeight * index,
                index,
              })}
              refreshControl={
                <RefreshControl
                  refreshing={refreshing}
                  onRefresh={handleRefresh}
                  tintColor={colors.primary}
                  colors={[colors.primary]}
                />
              }
              renderItem={({ item, index }) => {
                const key = item.userId || item.id;
                return (
                  <View
                    style={[
                      styles.cardSlot,
                      {
                        height: feedHeight,
                        paddingBottom: bottomClearance,
                      },
                    ]}
                  >
                    <SingleFeedCard
                      profile={item}
                      isInterestSent={!!sentInterests[key]}
                      isShortlisted={!!shortlistedIds[key]}
                      onPressProfile={() => router.push(`/profile/${item.id}` as never)}
                      onIgnorePress={() => handleIgnore(item, index)}
                      onShortlistPress={() => handleShortlist(item)}
                      onMessagePress={() => void handleMessage(item)}
                      onInterestPress={() => void handleSendInterest(item)}
                    />
                  </View>
                );
              }}
            />
          )
        ) : null}
      </View>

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
        onUpgradePress={() => {
          setIsDrawerOpen(false);
          router.push('/plans' as never);
        }}
        onDarkModePress={handleToggleDarkMode}
        onBlockedUsersPress={() => {
          setIsDrawerOpen(false);
          router.push('/blocked-users' as never);
        }}
        onMutedUsersPress={() => {
          setIsDrawerOpen(false);
          router.push('/muted-users' as never);
        }}
        onAlertsPress={() => {
          setIsDrawerOpen(false);
          router.push('/notifications' as never);
        }}
        onPrivacyPress={() => {
          setIsDrawerOpen(false);
          router.push('/privacy-security' as never);
        }}
        onSafetyCenterPress={() => {
          setIsDrawerOpen(false);
          router.push('/safety-center' as never);
        }}
        onHelpPress={() => {
          setIsDrawerOpen(false);
          router.push('/help-support' as never);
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
  screenRoot: {
    flex: 1,
  },
  headerWrapper: {
    paddingHorizontal: 18,
  },
  feedWrapper: {
    flex: 1,
  },
  cardSlot: {
    paddingHorizontal: 16,
    paddingTop: 4,
  },
  emptyContainer: {
    flex: 1,
    paddingHorizontal: 20,
    justifyContent: 'center',
  },
  emptyCard: {
    borderRadius: 24,
    borderWidth: 1,
    padding: 28,
    alignItems: 'center',
    gap: 12,
  },
  emptyIconCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: 'rgba(253, 76, 130, 0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyTitle: {
    fontSize: 19,
    fontWeight: '700',
  },
  emptySubtitle: {
    fontSize: 13.5,
    textAlign: 'center',
    lineHeight: 20,
  },
  emptyActions: {
    marginTop: 8,
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 10,
  },
  primaryEmptyBtn: {
    backgroundColor: '#FD4C82',
    paddingHorizontal: 18,
    paddingVertical: 11,
    borderRadius: 14,
  },
  primaryEmptyBtnText: {
    color: '#FFFFFF',
    fontSize: 13.5,
    fontWeight: '700',
  },
  secondaryEmptyBtn: {
    borderWidth: 1,
    paddingHorizontal: 18,
    paddingVertical: 11,
    borderRadius: 14,
  },
  secondaryEmptyBtnText: {
    fontSize: 13.5,
    fontWeight: '600',
  },
});
