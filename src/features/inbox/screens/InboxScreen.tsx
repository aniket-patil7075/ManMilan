import React, { useMemo, useState } from 'react';
import { ActionSheetIOS, Alert, FlatList, Linking, Platform, StyleSheet } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useRouter } from 'expo-router';
import { ScreenWrapper } from '@/components/common/ScreenWrapper';
import { EmptyState } from '@/components/common/EmptyState';
import { FilterModal } from '@/features/matches/components/FilterModal';
import { FilterCriteria } from '@/features/matches/types';
import { USER_PROFILE_PHOTOS } from '@/constants';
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
  const [activeTab, setActiveTab] = useState<InboxTabType>('accepted');
  const [profiles, setProfiles] = useState<InboxProfile[]>(INITIAL_INBOX_PROFILES);
  const [refreshing, setRefreshing] = useState(false);
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [filters, setFilters] = useState<FilterCriteria>({
    location: 'New Delhi, India',
    distance: 40,
    minAge: 22,
    maxAge: 32,
  });

  const tabProfiles = useMemo(() => {
    return profiles.filter(
      item => item.status === activeTab && item.age >= filters.minAge && item.age <= filters.maxAge
    );
  }, [profiles, activeTab, filters]);

  const handleRefresh = async () => {
    setRefreshing(true);
    setTimeout(() => {
      setRefreshing(false);
    }, 1000);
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

  const handleMorePress = (id: string, name: string) => {
    if (Platform.OS === 'ios') {
      ActionSheetIOS.showActionSheetWithOptions(
        {
          options: ['Cancel', 'View Profile', 'Remove Match', 'Block / Report'],
          cancelButtonIndex: 0,
          destructiveButtonIndex: 3,
        },
        buttonIndex => {
          if (buttonIndex === 1) {
            router.push(`/profile/${id}` as never);
          }
        }
      );
    } else {
      Alert.alert(
        name,
        'Match options',
        [
          { text: 'View Profile', onPress: () => router.push(`/profile/${id}` as never) },
          { text: 'Remove Match', style: 'destructive', onPress: () => {} },
          { text: 'Cancel', style: 'cancel' },
        ],
        { cancelable: true }
      );
    }
  };

  const handleAcceptRequest = (id: string, name: string) => {
    setProfiles(prev =>
      prev.map(p => (p.id === id ? { ...p, status: 'accepted' as InboxTabType } : p))
    );
    Alert.alert('Request Accepted', `You and ${name} can now chat and call.`);
  };

  const handleDeclineRequest = (id: string) => {
    setProfiles(prev => prev.filter(p => p.id !== id));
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
            onMorePress={() => handleMorePress(item.id, item.name)}
            onAccept={() => handleAcceptRequest(item.id, item.name)}
            onDecline={() => handleDeclineRequest(item.id)}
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
        onApply={setFilters}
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
