import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActionSheetIOS, Alert, FlatList, Platform, StyleSheet, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useRouter } from 'expo-router';
import { ScreenWrapper } from '@/components/common/ScreenWrapper';
import { EmptyState } from '@/components/common/EmptyState';
import { MatchesSkeleton } from '@/components/loaders/ScreenSkeletons';
import { SearchBar } from '@/features/home/components/SearchBar';
import { FilterChipOption, QuickFilterChips } from '@/features/home/components/QuickFilterChips';
import { USER_PROFILE_PHOTOS } from '@/constants';
import { useTheme } from '@/theme';
import { useAuthStore } from '@/store/useAuthStore';
import { useBlockStore } from '@/store/useBlockStore';
import { useOnboardingDraftStore } from '@/features/profile/store/useOnboardingDraftStore';
import { BackendProfile, matchesApi, profilesApi, reportsApi } from '@/services/api/manmilanApi';
import { MatchesHeader } from '../components/MatchesHeader';
import { MatchListItem } from '../components/MatchListItem';
import { FilterModal } from '../components/FilterModal';
import { FilterCriteria, MatchProfile } from '../types';
import { buildDiscoverParams, matchesAllCriteria } from '../utils/filterProfiles';
import { evaluateCompatibility } from '../utils/compatibility';

type QuickSegment = 'all' | 'top' | 'online' | 'verified' | 'saved';

const QUICK_SEGMENTS: FilterChipOption[] = [
  { id: 'all', label: 'All', iconName: 'sparkles-outline' },
  { id: 'top', label: '75%+ Match', iconName: 'flame-outline' },
  { id: 'online', label: 'Online', iconName: 'radio-button-on-outline' },
  { id: 'verified', label: 'Verified', iconName: 'checkmark-circle-outline' },
  { id: 'saved', label: 'Saved', iconName: 'bookmark-outline' },
];

export const MatchesScreen: React.FC = () => {
  const router = useRouter();
  const { isDark } = useTheme();
  const isAuthenticated = useAuthStore(state => state.isAuthenticated);
  const blockedUsers = useBlockStore(state => state.blockedUsers);
  const blockUser = useBlockStore(state => state.blockUser);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeSegment, setActiveSegment] = useState<QuickSegment>('all');
  const [matches, setMatches] = useState<MatchProfile[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(isAuthenticated);
  const [refreshing, setRefreshing] = useState(false);
  const [sentInterests, setSentInterests] = useState<Record<string, boolean>>({});
  const [shortlistedMap, setShortlistedMap] = useState<Record<string, boolean>>({});
  const [isFilterModalOpen, setIsFilterModalOpen] = useState(false);
  const navLockRef = useRef(false);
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

  const loadMatches = useCallback(async () => {
    if (!isAuthenticated) return;
    try {
      const [discovered, myProfile, sent, shortlist] = await Promise.all([
        profilesApi.discover(buildDiscoverParams(filters, searchQuery)),
        profilesApi.getMyProfile().catch(() => null),
        matchesApi.getSentInterests().catch(() => []),
        matchesApi.getShortlist().catch(() => []),
      ]);

      const resolvedMe =
        myProfile || (useAuthStore.getState().user?.profile as BackendProfile | undefined) || null;
      const currentDraft = useOnboardingDraftStore.getState().draft;

      const sentMap: Record<string, boolean> = {};
      sent.forEach(item => {
        if (item.status !== 'WITHDRAWN') {
          sentMap[item.receiverId] = true;
        }
      });

      const savedMap: Record<string, boolean> = {};
      shortlist.forEach(item => {
        savedMap[item.targetUserId] = true;
      });

      setSentInterests(sentMap);
      setShortlistedMap(savedMap);
      setMatches(
        discovered.map((p, idx) => {
          const breakdown = evaluateCompatibility(p, resolvedMe, currentDraft, filters);
          return {
            id: p.id,
            userId: p.userId,
            name: p.displayName || p.fullName,
            profession: p.occupation || 'Professional',
            age: p.age ?? 26,
            height: p.height || '5\'4"',
            income: p.annualIncome || 'Not specified',
            location: p.currentCity || 'Pune',
            languages: p.motherTongue || 'Marathi, English',
            imageSource: {
              uri: p.avatarUrl || USER_PROFILE_PHOTOS[idx % USER_PROFILE_PHOTOS.length],
            },
            religion: p.religion ?? undefined,
            caste: p.caste ?? undefined,
            subCaste: p.subCaste ?? undefined,
            nativeDistrict: p.nativeDistrict ?? undefined,
            maritalStatus: p.maritalStatus,
            education: p.highestDegree ?? undefined,
            diet: p.diet ?? undefined,
            isVerified: Boolean(p.user?.isVerified),
            isOnline: Boolean(p.isOnline),
            isShortlisted: Boolean(savedMap[p.userId]),
            matchPercentage: breakdown.score,
            hasPhoto: Boolean(p.avatarUrl),
            isInterestSent: Boolean(sentMap[p.userId]),
          };
        })
      );
    } catch {
      // Keep existing list when offline
    } finally {
      setIsLoading(false);
    }
  }, [isAuthenticated, filters, searchQuery]);

  useEffect(() => {
    if (!isAuthenticated) {
      const clearTimer = setTimeout(() => {
        setMatches([]);
        setIsLoading(false);
      }, 0);
      return () => clearTimeout(clearTimer);
    }
    const timer = setTimeout(() => {
      loadMatches();
    }, 250);
    return () => clearTimeout(timer);
  }, [loadMatches, isAuthenticated]);

  const filteredMatches = useMemo(() => {
    const blockedSet = new Set(
      blockedUsers.flatMap(b => [b.userId, b.profileId].filter(Boolean) as string[])
    );
    let result = matches.filter(
      item =>
        !blockedSet.has(item.id) &&
        (!item.userId || !blockedSet.has(item.userId)) &&
        matchesAllCriteria(item, filters)
    );

    if (activeSegment === 'top') {
      result = result.filter(item => (item.matchPercentage ?? 0) >= 75);
    } else if (activeSegment === 'online') {
      result = result.filter(item => Boolean(item.isOnline));
    } else if (activeSegment === 'verified') {
      result = result.filter(item => Boolean(item.isVerified));
    } else if (activeSegment === 'saved') {
      result = result.filter(item => Boolean(shortlistedMap[item.userId || item.id]));
    }

    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase().trim();
      result = result.filter(
        item =>
          item.name.toLowerCase().includes(query) ||
          item.profession.toLowerCase().includes(query) ||
          item.location.toLowerCase().includes(query) ||
          (item.education || '').toLowerCase().includes(query)
      );
    }

    return result;
  }, [matches, searchQuery, filters, blockedUsers, activeSegment, shortlistedMap]);

  const withNavLock = (fn: () => void) => {
    if (navLockRef.current) return;
    navLockRef.current = true;
    setTimeout(() => {
      navLockRef.current = false;
    }, 800);
    fn();
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await loadMatches();
    setRefreshing(false);
  };

  const handleSendInterest = async (item: MatchProfile) => {
    const key = item.userId || item.id;
    const isAlreadySent = !!sentInterests[key];

    setSentInterests(prev => ({
      ...prev,
      [key]: !isAlreadySent,
    }));

    if (isAuthenticated && item.userId && !isAlreadySent) {
      try {
        await matchesApi.sendInterest(item.userId);
      } catch (err) {
        setSentInterests(prev => ({ ...prev, [key]: false }));
        const msg = (err as { message?: string })?.message || 'Unable to send interest.';
        Alert.alert('Error', msg);
        return;
      }
    }

    if (!isAlreadySent) {
      Alert.alert('Interest Sent', `Your interest has been sent to ${item.name}.`);
    }
  };

  const handleShortlistPress = (item: MatchProfile) => {
    const key = item.userId || item.id;
    setShortlistedMap(prev => ({
      ...prev,
      [key]: !prev[key],
    }));
    if (isAuthenticated && item.userId) {
      matchesApi.toggleShortlist(item.userId).catch(() => {});
    }
  };

  const getAvatarUri = (item: MatchProfile): string => {
    if (typeof item.imageSource === 'string') return item.imageSource;
    if (
      typeof item.imageSource === 'object' &&
      item.imageSource !== null &&
      'uri' in item.imageSource &&
      item.imageSource.uri
    ) {
      return String(item.imageSource.uri);
    }
    return '';
  };

  const handleChatPress = (item: MatchProfile) => {
    withNavLock(() => {
      router.push({
        pathname: '/chat/[id]',
        params: {
          id: item.id,
          partnerUserId: item.userId || '',
          partnerName: item.name,
          partnerAvatar: getAvatarUri(item),
          isOnline: item.isOnline ? '1' : '0',
        },
      } as never);
    });
  };

  const handleMatchPress = (item: MatchProfile) => {
    withNavLock(() => {
      router.push({
        pathname: '/match-breakdown/[id]',
        params: {
          id: item.id,
          partnerName: item.name,
          partnerAvatar: getAvatarUri(item),
        },
      } as never);
    });
  };

  const handleMorePress = (item: MatchProfile) => {
    const confirmBlock = () => {
      Alert.alert(
        `Block ${item.name}?`,
        'They will be hidden from your feed and added to Blocked Users.',
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Block User',
            style: 'destructive',
            onPress: async () => {
              const avatarStr = getAvatarUri(item) || undefined;
              await blockUser({
                profileId: item.id,
                userId: item.userId,
                name: item.name,
                avatarUri: avatarStr,
                reason: 'Blocked from Matches',
                isAuthenticated,
              });
              Alert.alert('Blocked', `${item.name} has been blocked.`);
            },
          },
        ]
      );
    };

    const submitReport = async () => {
      if (isAuthenticated && item.userId) {
        try {
          await reportsApi.create({
            reportedUserId: item.userId,
            reason: 'Reported from Matches',
            details: `Member ${item.name} reported via Matches menu.`,
          });
          Alert.alert('Report Submitted', 'Our safety team will review this profile.');
        } catch {
          Alert.alert('Report Saved', 'Thank you for letting us know.');
        }
      } else {
        Alert.alert('Report Submitted', 'Thank you for letting us know.');
      }
    };

    if (Platform.OS === 'ios') {
      ActionSheetIOS.showActionSheetWithOptions(
        {
          options: [
            'Cancel',
            'View Full Profile',
            'View Match Breakdown',
            'Report Profile',
            'Block User',
          ],
          cancelButtonIndex: 0,
          destructiveButtonIndex: 4,
        },
        buttonIndex => {
          if (buttonIndex === 1) {
            router.push(`/profile/${item.id}` as never);
          } else if (buttonIndex === 2) {
            handleMatchPress(item);
          } else if (buttonIndex === 3) {
            void submitReport();
          } else if (buttonIndex === 4) {
            confirmBlock();
          }
        }
      );
    } else {
      Alert.alert(
        item.name,
        'Choose an option',
        [
          { text: 'View Full Profile', onPress: () => router.push(`/profile/${item.id}` as never) },
          { text: 'View Match Breakdown', onPress: () => handleMatchPress(item) },
          { text: 'Report Profile', onPress: () => void submitReport() },
          { text: 'Block User', style: 'destructive', onPress: confirmBlock },
          { text: 'Cancel', style: 'cancel' },
        ],
        { cancelable: true }
      );
    }
  };

  const handleApplyFilters = (newFilters: FilterCriteria) => {
    setFilters(newFilters);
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
  };

  const hasActiveFilter =
    Boolean(filters.location?.trim()) ||
    Boolean(filters.maritalStatus && filters.maritalStatus !== 'Any') ||
    Boolean(filters.height && filters.height !== 'Any') ||
    Boolean(filters.education && filters.education !== 'Any') ||
    Boolean(filters.profession && filters.profession !== 'Any') ||
    Boolean(filters.diet && filters.diet !== 'Any') ||
    Boolean(filters.verifiedOnly);

  const subtitleText = isLoading
    ? 'Finding compatible matches...'
    : filteredMatches.length === 0
      ? 'No compatible matches in this view'
      : `${filteredMatches.length} compatible ${filteredMatches.length === 1 ? 'profile' : 'profiles'}`;

  return (
    <ScreenWrapper
      scrollable={false}
      style={styles.container}
      contentContainerStyle={styles.container}
    >
      <StatusBar style={isDark ? 'light' : 'dark'} />

      {/* Screen Header */}
      <MatchesHeader
        title="Matches"
        subtitle={subtitleText}
        hasActiveFilter={hasActiveFilter}
        onShortlistPress={() => router.push('/shortlisted' as never)}
        onFilterPress={() => setIsFilterModalOpen(true)}
      />

      {/* Search Bar */}
      <View style={styles.searchSection}>
        <SearchBar
          value={searchQuery}
          onChangeText={setSearchQuery}
          placeholder="Search name, city, profession..."
        />
      </View>

      {/* Quick Filter Chips */}
      <QuickFilterChips
        options={QUICK_SEGMENTS}
        selectedId={activeSegment}
        onSelect={id => setActiveSegment(id as QuickSegment)}
      />

      {/* Matches List */}
      <View style={styles.listArea}>
        {isLoading ? (
          <MatchesSkeleton />
        ) : (
          <FlatList
            data={filteredMatches}
            keyExtractor={item => item.id}
            renderItem={({ item }) => (
              <MatchListItem
                {...item}
                isInterestSent={!!sentInterests[item.userId || item.id]}
                isShortlisted={!!shortlistedMap[item.userId || item.id]}
                onSendInterest={() => handleSendInterest(item)}
                onShortlistPress={() => handleShortlistPress(item)}
                onChatPress={() => handleChatPress(item)}
                onMatchPress={() => handleMatchPress(item)}
                onMorePress={() => handleMorePress(item)}
                onPress={() => router.push(`/profile/${item.id}` as never)}
              />
            )}
            showsVerticalScrollIndicator={false}
            refreshing={refreshing}
            onRefresh={handleRefresh}
            contentContainerStyle={styles.listContent}
            ListEmptyComponent={
              <EmptyState
                title="No Matches Found"
                description={
                  searchQuery
                    ? `No profiles match "${searchQuery}". Try searching with different keywords.`
                    : activeSegment !== 'all'
                      ? 'No matches fit this quick filter. Switch back to All to see everyone.'
                      : 'No compatible matches available right now. Try adjusting your filters.'
                }
              />
            }
          />
        )}
      </View>

      {/* Filter Bottom Sheet Modal */}
      <FilterModal
        isOpen={isFilterModalOpen}
        onClose={() => setIsFilterModalOpen(false)}
        onApply={handleApplyFilters}
        initialFilters={filters}
      />
    </ScreenWrapper>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: 18,
    paddingTop: 8,
  },
  searchSection: {
    flexShrink: 0,
    marginBottom: 10,
  },
  listArea: {
    flex: 1,
  },
  listContent: {
    paddingBottom: 96,
  },
});
