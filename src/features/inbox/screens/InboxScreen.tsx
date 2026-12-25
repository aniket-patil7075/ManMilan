import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ActionSheetIOS, Alert, FlatList, Linking, Platform, StyleSheet } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useRouter } from 'expo-router';
import { ScreenWrapper } from '@/components/common/ScreenWrapper';
import { EmptyState } from '@/components/common/EmptyState';
import { FilterModal } from '@/features/matches/components/FilterModal';
import { FilterCriteria } from '@/features/matches/types';
import { matchesAllCriteria } from '@/features/matches/utils/filterProfiles';
import { USER_PROFILE_PHOTOS } from '@/constants';
import { useAuthStore } from '@/store/useAuthStore';
import { useBlockStore } from '@/store/useBlockStore';
import { BackendInterest, matchesApi, profilesApi } from '@/services/api/manmilanApi';
import { InboxHeader } from '../components/InboxHeader';
import { InboxTabs } from '../components/InboxTabs';
import { InboxProfileCard } from '../components/InboxProfileCard';
import { InboxProfile, InboxTabType } from '../types';

const INITIAL_INBOX_PROFILES: InboxProfile[] = [
  {
    id: '6',
    name: 'Anshika',
    profession: 'Software Engineer',
    age: 25,
    height: '5\'3"',
    income: '3-4 Lakhs p.a',
    location: 'New Delhi, IN',
    languages: 'Hindi, English',
    imageSource: { uri: USER_PROFILE_PHOTOS[5] },
    status: 'accepted',
    phoneNumber: '+919876543210',
  },
  {
    id: '7',
    name: 'Vrinda',
    profession: 'Software Engineer',
    age: 25,
    height: '5\'3"',
    income: '3-4 Lakhs p.a',
    location: 'New Delhi, IN',
    languages: 'Hindi, English',
    imageSource: { uri: USER_PROFILE_PHOTOS[6] },
    status: 'accepted',
    phoneNumber: '+919876543211',
  },
  {
    id: '8',
    name: 'Ishani',
    profession: 'Software Engineer',
    age: 25,
    height: '5\'3"',
    income: '3-4 Lakhs p.a',
    location: 'New Delhi, IN',
    languages: 'Hindi, English',
    imageSource: { uri: USER_PROFILE_PHOTOS[7] },
    status: 'accepted',
    phoneNumber: '+919876543212',
  },
  {
    id: '1',
    name: 'Shanaya',
    profession: 'Software Engineer',
    age: 25,
    height: '5\'3"',
    income: '3-4 Lakhs p.a',
    location: 'New Delhi, IN',
    languages: 'Hindi, English',
    imageSource: { uri: USER_PROFILE_PHOTOS[0] },
    status: 'accepted',
    phoneNumber: '+919876543213',
  },
  {
    id: '5',
    name: 'Aditi Juneja',
    profession: 'Software Engineer',
    age: 25,
    height: '5\'3"',
    income: '3-4 Lakhs p.a',
    location: 'New Delhi, IN',
    languages: 'Hindi, English',
    imageSource: require('@/assets/images/match-aditi-juneja.jpg'),
    status: 'sent',
  },
  {
    id: '6',
    name: 'Isha Gupta',
    profession: 'Software Engineer',
    age: 25,
    height: '5\'3"',
    income: '3-4 Lakhs p.a',
    location: 'New Delhi, IN',
    languages: 'Hindi, English',
    imageSource: require('@/assets/images/match-isha-gupta.jpg'),
    status: 'received',
  },
];

export const InboxScreen: React.FC = () => {
  const router = useRouter();
  const isAuthenticated = useAuthStore(state => state.isAuthenticated);
  const blockedUsers = useBlockStore(state => state.blockedUsers);
  const blockUser = useBlockStore(state => state.blockUser);
  const [activeTab, setActiveTab] = useState<InboxTabType>('accepted');
  const [profiles, setProfiles] = useState<InboxProfile[]>(INITIAL_INBOX_PROFILES);
  const [refreshing, setRefreshing] = useState(false);
  const [isFilterOpen, setIsFilterOpen] = useState(false);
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

  const fetchInbox = useCallback(async (): Promise<InboxProfile[] | null> => {
    if (!isAuthenticated) return null;
    try {
      const [sentList, receivedList] = await Promise.all([
        matchesApi.getSentInterests(),
        matchesApi.getReceivedInterests(),
      ]);

      const mapped: InboxProfile[] = [];

      const mapInterest = (
        item: BackendInterest,
        direction: 'sent' | 'received',
        idx: number
      ): InboxProfile | null => {
        const peer = direction === 'sent' ? item.receiver : item.sender;
        const p = peer?.profile;
        if (!p) return null;

        let tabStatus: InboxTabType;
        if (item.status === 'ACCEPTED') {
          tabStatus = 'accepted';
        } else if (item.status === 'PENDING') {
          tabStatus = direction === 'sent' ? 'sent' : 'received';
        } else {
          return null;
        }

        return {
          id: p.id,
          interestId: item.id,
          userId: peer.id,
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
          status: tabStatus,
          religion: p.religion ?? undefined,
          maritalStatus: p.maritalStatus,
          education: p.highestDegree ?? undefined,
          diet: p.diet ?? undefined,
          isVerified: Boolean(peer.isVerified),
          hasPhoto: Boolean(p.avatarUrl),
        };
      };

      sentList.forEach((item, i) => {
        const res = mapInterest(item, 'sent', i);
        if (res) mapped.push(res);
      });
      receivedList.forEach((item, i) => {
        const res = mapInterest(item, 'received', i);
        if (res) mapped.push(res);
      });

      return mapped.length > 0 ? mapped : null;
    } catch {
      // Keep local data when offline
      return null;
    }
  }, [isAuthenticated]);

  const loadInbox = useCallback(async () => {
    const mapped = await fetchInbox();
    if (mapped) {
      setProfiles(mapped);
    }
  }, [fetchInbox]);

  useEffect(() => {
    let active = true;
    fetchInbox().then(mapped => {
      if (active && mapped) {
        setProfiles(mapped);
      }
    });
    return () => {
      active = false;
    };
  }, [fetchInbox]);

  const tabProfiles = useMemo(() => {
    const blockedSet = new Set(
      blockedUsers.flatMap(b => [b.userId, b.profileId].filter(Boolean) as string[])
    );
    return profiles.filter(
      item =>
        item.status === activeTab &&
        !blockedSet.has(item.id) &&
        (!item.userId || !blockedSet.has(item.userId)) &&
        matchesAllCriteria(item, filters)
    );
  }, [profiles, activeTab, filters, blockedUsers]);

  const handleRefresh = async () => {
    setRefreshing(true);
    await loadInbox();
    setRefreshing(false);
  };

  const handleSendMessage = (name: string) => {
    Alert.alert('Send Message', `Open chat with ${name}?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Go to Chat',
        onPress: () => router.push('/chat/1' as never),
      },
    ]);
  };

  const handleCall = (name: string, phone?: string) => {
    if (!phone) {
      Alert.alert('Call', `Phone number not shared by ${name} yet.`);
      return;
    }
    Alert.alert('Voice Call', `Call ${name} at ${phone}?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Call Now',
        onPress: () => {
          Linking.openURL(`tel:${phone}`).catch(() => {
            Alert.alert('Error', 'Unable to initiate call on this device.');
          });
        },
      },
    ]);
  };

  const handleMorePress = (item: InboxProfile) => {
    const confirmBlock = () => {
      Alert.alert(
        `Block ${item.name}?`,
        'They will be removed from your inbox and added to Blocked Users.',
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
                reason: 'Blocked from Inbox',
                isAuthenticated,
              });
              Alert.alert('Blocked', `${item.name} has been blocked.`);
            },
          },
        ]
      );
    };

    if (Platform.OS === 'ios') {
      ActionSheetIOS.showActionSheetWithOptions(
        {
          options: ['Cancel', 'View Profile', 'Block User'],
          cancelButtonIndex: 0,
          destructiveButtonIndex: 2,
        },
        buttonIndex => {
          if (buttonIndex === 1) {
            router.push(`/profile/${item.id}` as never);
          } else if (buttonIndex === 2) {
            confirmBlock();
          }
        }
      );
    } else {
      Alert.alert(
        item.name,
        'Match options',
        [
          { text: 'View Profile', onPress: () => router.push(`/profile/${item.id}` as never) },
          { text: 'Block User', style: 'destructive', onPress: confirmBlock },
          { text: 'Cancel', style: 'cancel' },
        ],
        { cancelable: true }
      );
    }
  };

  const handleAcceptRequest = async (item: InboxProfile) => {
    setProfiles(prev =>
      prev.map(p => (p.id === item.id ? { ...p, status: 'accepted' as InboxTabType } : p))
    );
    if (isAuthenticated && item.interestId) {
      await matchesApi.respondInterest(item.interestId, 'ACCEPTED').catch(() => {});
    }
    Alert.alert('Request Accepted', `You and ${item.name} can now chat and call.`);
  };

  const handleDeclineRequest = async (item: InboxProfile) => {
    setProfiles(prev => prev.filter(p => p.id !== item.id));
    if (isAuthenticated && item.interestId) {
      await matchesApi.respondInterest(item.interestId, 'DECLINED').catch(() => {});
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
      <InboxHeader title="Inbox" onFilterPress={() => setIsFilterOpen(true)} />

      {/* 3 Tabs Segment (Accepted, Sent, Received) */}
      <InboxTabs activeTab={activeTab} onSelectTab={setActiveTab} />

      {/* Profiles List */}
      <FlatList
        data={tabProfiles}
        keyExtractor={item => item.id}
        renderItem={({ item }) => (
          <InboxProfileCard
            profile={item}
            onSendMessage={() => handleSendMessage(item.name)}
            onCallPress={() => handleCall(item.name, item.phoneNumber)}
            onMorePress={() => handleMorePress(item)}
            onAccept={() => handleAcceptRequest(item)}
            onDecline={() => handleDeclineRequest(item)}
            onPress={() => router.push(`/profile/${item.id}` as never)}
          />
        )}
        showsVerticalScrollIndicator={false}
        refreshing={refreshing}
        onRefresh={handleRefresh}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          <EmptyState
            title={`No ${activeTab.charAt(0).toUpperCase() + activeTab.slice(1)} Requests`}
            description={`You currently have no requests in the ${activeTab} category.`}
          />
        }
      />

      {/* Filter Modal */}
      <FilterModal
        isOpen={isFilterOpen}
        onClose={() => setIsFilterOpen(false)}
        onApply={newFilters => {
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
        }}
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
  listContent: {
    paddingBottom: 96,
  },
});
