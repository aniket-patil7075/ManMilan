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
import { useFocusEffect, useRouter } from 'expo-router';
import { useTheme } from '@/theme';
import { ScreenWrapper } from '@/components/common/ScreenWrapper';
import { HomeFeedSkeleton } from '@/components/loaders/ScreenSkeletons';
import { SideDrawer } from '@/components/navigation/SideDrawer';
import { FilterModal } from '@/features/matches/components/FilterModal';
import { FilterCriteria } from '@/features/matches/types';
import { buildDiscoverParams, matchesAllCriteria } from '@/features/matches/utils/filterProfiles';
import { evaluateCompatibility } from '@/features/matches/utils/compatibility';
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
import { SingleFeedCard, SingleFeedProfile } from '../components/SingleFeedCard';
import { LOGGED_IN_USER_PHOTO, USER_PROFILE_PHOTOS } from '@/constants';

function mapProfileToFeed(
  p: BackendProfile,
  index: number,
  matchPercentage: number
): SingleFeedProfile {
  return {
    id: p.id,
    userId: p.userId,
    name: p.displayName || p.fullName,
    age: p.age ?? 26,
    height: p.height || '5\'5"',
    occupation: p.occupation || 'Professional',
    education: p.highestDegree ?? undefined,
    location: p.currentCity || 'Pune',
    diet: p.diet ?? undefined,
    maritalStatus: p.maritalStatus || 'Never Married',
    motherTongue: p.motherTongue ?? 'Marathi',
    religion: p.religion ?? undefined,
    caste: p.caste ?? undefined,
    subCaste: p.subCaste ?? undefined,
    nativeDistrict: p.nativeDistrict ?? undefined,
    profileFor: p.profileFor,
    bio: p.bio ?? undefined,
    matchPercentage,
    isVerified: Boolean(p.user?.isVerified),
    isOnline: Boolean(p.isOnline),
    hasPhoto: Boolean(p.avatarUrl),
    imageSource: p.avatarUrl || USER_PROFILE_PHOTOS[index % USER_PROFILE_PHOTOS.length],
  };
}

export const HomeScreen: React.FC = () => {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const isAuthenticated = useAuthStore(state => state.isAuthenticated);
  const { colors, isDark } = useTheme();
  const { setThemePreference } = useAppStore();
  const blockedUsers = useBlockStore(state => state.blockedUsers);
  const draft = useOnboardingDraftStore(state => state.draft);

  const flatListRef = useRef<FlatList<SingleFeedProfile>>(null);
  const shouldReopenDrawerRef = useRef(false);
  const chatNavLockRef = useRef(false);
  const [feedHeight, setFeedHeight] = useState(0);

  const userFullName = draft.displayName.trim() || draft.fullName.trim() || 'Member';
  const userAvatarUri = draft.profileImageUri || LOGGED_IN_USER_PHOTO;

  const [profiles, setProfiles] = useState<SingleFeedProfile[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(isAuthenticated);
  const [ignoredIds, setIgnoredIds] = useState<Record<string, boolean>>({});
  const [sentInterests, setSentInterests] = useState<Record<string, boolean>>({});
  const [shortlistedIds, setShortlistedIds] = useState<Record<string, boolean>>({});
  const [refreshing, setRefreshing] = useState(false);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  useFocusEffect(
    useCallback(() => {
      if (!shouldReopenDrawerRef.current) return undefined;
      shouldReopenDrawerRef.current = false;
      const timer = setTimeout(() => {
        setIsDrawerOpen(true);
      }, 60);
      return () => clearTimeout(timer);
    }, [])
  );

  const navigateFromDrawer = (route: string) => {
    shouldReopenDrawerRef.current = true;
    setIsDrawerOpen(false);
    router.push(route as never);
  };
  const [isFilterModalOpen, setIsFilterModalOpen] = useState(false);
  const [unreadNotifications, setUnreadNotifications] = useState(0);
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
      const [discovered, myProfile, sent, shortlist, ignored, notifSummary] = await Promise.all([
        profilesApi.discover(buildDiscoverParams(filters)),
        profilesApi.getMyProfile().catch(() => null),
        matchesApi.getSentInterests().catch(() => []),
        matchesApi.getShortlist().catch(() => []),
        matchesApi.getIgnored().catch(() => []),
        notificationsApi.list().catch(() => null),
      ]);

      const resolvedMe =
        myProfile || (useAuthStore.getState().user?.profile as BackendProfile | undefined) || null;
      const currentDraft = useOnboardingDraftStore.getState().draft;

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

      const ignoredMap: Record<string, boolean> = {};
      ignored.forEach(item => {
        ignoredMap[item.targetUserId] = true;
      });

      return {
        nextProfiles: discovered.map((p, index) => {
          const breakdown = evaluateCompatibility(p, resolvedMe, currentDraft, filters);
          return mapProfileToFeed(p, index, breakdown.score);
        }),
        sentMap,
        shortlistMap,
        ignoredMap,
        unreadCount: notifSummary ? notifSummary.unreadCount : null,
      };
    } catch {
      return null;
    }
  }, [isAuthenticated, filters]);

  const applyHomeData = useCallback((result: Awaited<ReturnType<typeof fetchHomeData>>) => {
    if (!result) return;
    setProfiles(result.nextProfiles);
    setSentInterests(result.sentMap);
    setShortlistedIds(result.shortlistMap);
    setIgnoredIds(result.ignoredMap);
    if (result.unreadCount !== null) setUnreadNotifications(result.unreadCount);
  }, []);

  useEffect(() => {
    let active = true;
    void Promise.resolve().then(() => {
      if (!active) return;
      if (!isAuthenticated) {
        setProfiles([]);
        setIsLoading(false);
        return;
      }

      setIsLoading(true);
      fetchHomeData()
        .then(result => {
          if (active) {
            applyHomeData(result);
          }
        })
        .finally(() => {
          if (active) {
            setIsLoading(false);
          }
        });
    });
    return () => {
      active = false;
    };
  }, [fetchHomeData, applyHomeData, isAuthenticated]);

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

  const handleLogout = () => {
    router.replace('/(auth)/logout' as never);
    setIsDrawerOpen(false);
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
    if (isAuthenticated && item.userId) {
      matchesApi.ignoreUser(item.userId).catch(() => {});
    }
  };

  const handleResetIgnored = async () => {
    setIgnoredIds({});
    if (isAuthenticated) {
      await matchesApi.clearIgnored().catch(() => {});
      await handleRefresh();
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

  const handleMessage = (item: SingleFeedProfile) => {
    if (chatNavLockRef.current) return;
    chatNavLockRef.current = true;
    setTimeout(() => {
      chatNavLockRef.current = false;
    }, 800);

    const avatarUri =
      typeof item.imageSource === 'string'
        ? item.imageSource
        : typeof item.imageSource === 'object' &&
            item.imageSource !== null &&
            'uri' in item.imageSource &&
            item.imageSource.uri
          ? String(item.imageSource.uri)
          : '';

    router.push({
      pathname: '/chat/[id]',
      params: {
        id: item.id,
        partnerUserId: item.userId || '',
        partnerName: item.name,
        partnerAvatar: avatarUri,
        isOnline: item.isOnline ? '1' : '0',
      },
    } as never);
  };

  const handleMatchBreakdown = (item: SingleFeedProfile) => {
    if (chatNavLockRef.current) return;
    chatNavLockRef.current = true;
    setTimeout(() => {
      chatNavLockRef.current = false;
    }, 800);

    const avatarUri =
      typeof item.imageSource === 'string'
        ? item.imageSource
        : typeof item.imageSource === 'object' &&
            item.imageSource !== null &&
            'uri' in item.imageSource &&
            item.imageSource.uri
          ? String(item.imageSource.uri)
          : '';

    router.push({
      pathname: '/match-breakdown/[id]',
      params: {
        id: item.id,
        partnerName: item.name,
        partnerAvatar: avatarUri,
      },
    } as never);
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
          avatarUri={userAvatarUri}
          hasUnreadNotifications={unreadNotifications > 0}
          onAvatarPress={() => setIsDrawerOpen(true)}
          onFilterPress={() => setIsFilterModalOpen(true)}
          onNotificationPress={() => router.push('/notifications' as never)}
        />
      </View>

      <View style={styles.feedWrapper} onLayout={handleFeedLayout}>
        {isLoading ? (
          <HomeFeedSkeleton bottomClearance={bottomClearance} />
        ) : feedHeight > 0 ? (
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
                    <Pressable
                      onPress={() => void handleResetIgnored()}
                      style={styles.primaryEmptyBtn}
                    >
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
                      onMatchPress={() => handleMatchBreakdown(item)}
                      onIgnorePress={() => handleIgnore(item, index)}
                      onShortlistPress={() => handleShortlist(item)}
                      onMessagePress={() => handleMessage(item)}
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
        onMyProfilePress={() => navigateFromDrawer('/profile')}
        onUpgradePress={() => navigateFromDrawer('/plans')}
        onWalletPress={() => navigateFromDrawer('/wallet')}
        onReferralPress={() => navigateFromDrawer('/referral')}
        onDarkModePress={handleToggleDarkMode}
        onBlockedUsersPress={() => navigateFromDrawer('/blocked-users')}
        onMutedUsersPress={() => navigateFromDrawer('/muted-users')}
        onAlertsPress={() => navigateFromDrawer('/notifications')}
        onPrivacyPress={() => navigateFromDrawer('/privacy-security')}
        onSafetyCenterPress={() => navigateFromDrawer('/safety-center')}
        onHelpPress={() => navigateFromDrawer('/help-support')}
        onSettingsPress={() => navigateFromDrawer('/settings')}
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
