import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ActionSheetIOS, Alert, FlatList, Platform, StyleSheet, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useRouter } from 'expo-router';
import { ScreenWrapper } from '@/components/common/ScreenWrapper';
import { EmptyState } from '@/components/common/EmptyState';
import { SearchBar } from '@/features/home/components/SearchBar';
import { USER_PROFILE_PHOTOS } from '@/constants';
import { useAuthStore } from '@/store/useAuthStore';
import { useBlockStore } from '@/store/useBlockStore';
import { matchesApi, profilesApi, reportsApi } from '@/services/api/manmilanApi';
import { MatchesHeader } from '../components/MatchesHeader';
import { MatchListItem } from '../components/MatchListItem';
import { FilterModal } from '../components/FilterModal';
import { FilterCriteria, MatchProfile } from '../types';
import { buildDiscoverParams, matchesAllCriteria } from '../utils/filterProfiles';

const INITIAL_MATCHES: MatchProfile[] = [
  {
    id: '1',
    name: 'Aditi Juneja',
    profession: 'Software Engineer',
    age: 25,
    height: '5\'3"',
    income: '₹10L - ₹20L',
    location: 'New Delhi, IN',
    languages: 'Hindi, English',
    imageSource: { uri: USER_PROFILE_PHOTOS[1] },
    religion: 'Hindu',
    maritalStatus: 'Never Married',
    education: 'Bachelors',
    diet: 'Vegetarian',
    isVerified: true,
    hasPhoto: true,
  },
  {
    id: '2',
    name: 'Isha Gupta',
    profession: 'Financial Analyst',
    age: 26,
    height: '5\'5"',
    income: '₹20L - ₹50L',
    location: 'New Delhi, IN',
    languages: 'Hindi, English',
    imageSource: { uri: USER_PROFILE_PHOTOS[2] },
    religion: 'Hindu',
    maritalStatus: 'Never Married',
    education: 'Masters',
    diet: 'Eggetarian',
    isVerified: true,
    hasPhoto: true,
  },
  {
    id: '3',
    name: 'Shanaya Malik',
    profession: 'UX Designer',
    age: 24,
    height: '5\'4"',
    income: '₹10L - ₹20L',
    location: 'Mumbai, IN',
    languages: 'Hindi, English',
    imageSource: { uri: USER_PROFILE_PHOTOS[0] },
    religion: 'Muslim',
    maritalStatus: 'Never Married',
    education: 'Bachelors',
    diet: 'Non-Veg',
    isVerified: true,
    hasPhoto: true,
  },
  {
    id: '4',
    name: 'Ananya Singh',
    profession: 'Doctor / Physician',
    age: 27,
    height: '5\'6"',
    income: '₹20L - ₹50L',
    location: 'Bengaluru, IN',
    languages: 'Hindi, English',
    imageSource: { uri: USER_PROFILE_PHOTOS[3] },
    religion: 'Sikh',
    maritalStatus: 'Never Married',
    education: 'Medical',
    diet: 'Vegetarian',
    isVerified: true,
    hasPhoto: true,
  },
];

export const MatchesScreen: React.FC = () => {
  const router = useRouter();
  const isAuthenticated = useAuthStore(state => state.isAuthenticated);
  const blockedUsers = useBlockStore(state => state.blockedUsers);
  const blockUser = useBlockStore(state => state.blockUser);
  const [searchQuery, setSearchQuery] = useState('');
  const [matches, setMatches] = useState<MatchProfile[]>(INITIAL_MATCHES);
  const [refreshing, setRefreshing] = useState(false);
  const [sentInterests, setSentInterests] = useState<Record<string, boolean>>({});
  const [isFilterModalOpen, setIsFilterModalOpen] = useState(false);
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
      const [discovered, sent] = await Promise.all([
        profilesApi.discover(buildDiscoverParams(filters, searchQuery)),
        matchesApi.getSentInterests().catch(() => []),
      ]);

      const sentMap: Record<string, boolean> = {};
      sent.forEach(item => {
        if (item.status !== 'WITHDRAWN') {
          sentMap[item.receiverId] = true;
        }
      });

      if (discovered.length > 0) {
        setSentInterests(sentMap);
        setMatches(
          discovered.map((p, idx) => ({
            id: p.id,
            userId: p.userId,
            name: p.displayName || p.fullName,
            profession: p.occupation || 'Professional',
            age: p.age ?? 26,
            height: p.height || '5\'4"',
            income: p.annualIncome || 'Not specified',
            location: p.currentCity || 'India',
            languages: p.motherTongue || 'Hindi, English',
            imageSource: {
              uri: p.avatarUrl || USER_PROFILE_PHOTOS[idx % USER_PROFILE_PHOTOS.length],
            },
            religion: p.religion ?? undefined,
            maritalStatus: p.maritalStatus,
            education: p.highestDegree ?? undefined,
            diet: p.diet ?? undefined,
            isVerified: Boolean(p.user?.isVerified),
            hasPhoto: Boolean(p.avatarUrl),
            isInterestSent: Boolean(sentMap[p.userId]),
          }))
        );
      }
    } catch {
      // Fall back to existing list when offline
    }
  }, [isAuthenticated, filters, searchQuery]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadMatches();
    }, 250);
    return () => clearTimeout(timer);
  }, [loadMatches]);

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

    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase().trim();
      result = result.filter(
        item =>
          item.name.toLowerCase().includes(query) ||
          item.profession.toLowerCase().includes(query) ||
          item.location.toLowerCase().includes(query)
      );
    }

    return result;
  }, [matches, searchQuery, filters, blockedUsers]);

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

  const handleChatPress = (name: string) => {
    Alert.alert('Start Chat', `Opening conversation with ${name}...`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Go to Chats',
        onPress: () => router.push('/(tabs)/chats'),
      },
    ]);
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
              const avatarStr =
                typeof item.imageSource === 'object' &&
                item.imageSource !== null &&
                'uri' in item.imageSource
                  ? String(item.imageSource.uri)
                  : undefined;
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
          options: ['Cancel', 'View Full Profile', 'Report Profile', 'Block User'],
          cancelButtonIndex: 0,
          destructiveButtonIndex: 3,
        },
        buttonIndex => {
          if (buttonIndex === 1) {
            router.push(`/profile/${item.id}` as never);
          } else if (buttonIndex === 2) {
            void submitReport();
          } else if (buttonIndex === 3) {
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
          { text: 'Report Profile', onPress: () => void submitReport() },
          { text: 'Block User', style: 'destructive', onPress: confirmBlock },
          { text: 'Cancel', style: 'cancel' },
        ],
        { cancelable: true }
      );
    }
  };

  const handleFilterPress = () => {
    setIsFilterModalOpen(true);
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

  return (
    <ScreenWrapper
      scrollable={false}
      style={styles.container}
      contentContainerStyle={styles.container}
    >
      <StatusBar style="dark" />

      {/* Screen Header */}
      <MatchesHeader title="Matches" onFilterPress={handleFilterPress} />

      {/* Search Bar */}
      <View style={styles.searchSection}>
        <SearchBar value={searchQuery} onChangeText={setSearchQuery} placeholder="Search" />
      </View>

      {/* Matches List */}
      <FlatList
        data={filteredMatches}
        keyExtractor={item => item.id}
        renderItem={({ item }) => (
          <MatchListItem
            {...item}
            isInterestSent={!!sentInterests[item.userId || item.id]}
            onSendInterest={() => handleSendInterest(item)}
            onChatPress={() => handleChatPress(item.name)}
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
            description={`No profiles match "${searchQuery}". Try searching with different keywords.`}
          />
        }
      />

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
    paddingHorizontal: 20,
    paddingTop: 8,
  },
  searchSection: {
    marginBottom: 16,
  },
  listContent: {
    paddingBottom: 96,
  },
});
