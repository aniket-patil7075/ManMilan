import React, { useMemo, useState } from 'react';
import { Alert, ScrollView, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useTheme } from '@/theme';
import { ScreenWrapper } from '@/components/common/ScreenWrapper';
import { SideDrawer } from '@/components/navigation/SideDrawer';
import { FilterModal } from '@/features/matches/components/FilterModal';
import { FilterCriteria } from '@/features/matches/types';
import { useAuthStore } from '@/store/useAuthStore';
import { useAppStore } from '@/store/useAppStore';
import { useOnboardingDraftStore } from '@/features/profile/store/useOnboardingDraftStore';
import { HomeHeader } from '../components/HomeHeader';
import { SearchBar } from '../components/SearchBar';
import { SectionHeader } from '../components/SectionHeader';
import { MatchCard } from '../components/MatchCard';
import { StoryAvatarList, StoryUser } from '../components/StoryAvatarList';
import { FilterChipOption, QuickFilterChips } from '../components/QuickFilterChips';
import { HeroSpotlightCard, HeroSpotlightProfile } from '../components/HeroSpotlightCard';
import { DailyPromptCard } from '../components/DailyPromptCard';
import { LOGGED_IN_USER_PHOTO, USER_PROFILE_PHOTOS } from '@/constants';

interface PartnerData {
  id: string;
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

const STORY_USERS: StoryUser[] = [
  { id: '1', name: 'Shanaya', avatar: USER_PROFILE_PHOTOS[0], isOnline: true, hasNewStory: true },
  { id: '2', name: 'Aditi', avatar: USER_PROFILE_PHOTOS[1], isOnline: true, hasNewStory: true },
  { id: '3', name: 'Isha', avatar: USER_PROFILE_PHOTOS[2], isOnline: false, hasNewStory: true },
  { id: '4', name: 'Ananya', avatar: USER_PROFILE_PHOTOS[3], isOnline: true, hasNewStory: false },
  { id: '5', name: 'Aarushi', avatar: USER_PROFILE_PHOTOS[4], isOnline: false, hasNewStory: true },
  { id: '6', name: 'Anshika', avatar: USER_PROFILE_PHOTOS[5], isOnline: true, hasNewStory: false },
  { id: '7', name: 'Vrinda', avatar: USER_PROFILE_PHOTOS[6], isOnline: true, hasNewStory: true },
  { id: '8', name: 'Ishani', avatar: USER_PROFILE_PHOTOS[7], isOnline: false, hasNewStory: false },
];

const FILTER_CHIP_OPTIONS: FilterChipOption[] = [
  { id: 'all', label: '🔥 All Matches', iconName: 'flame' },
  { id: 'top', label: '⭐ Top Picks', iconName: 'star' },
  { id: 'nearby', label: '📍 Near You', iconName: 'location' },
  { id: 'verified', label: '✓ Verified', iconName: 'checkmark-circle' },
  { id: 'veg', label: '🌱 Vegetarian', iconName: 'leaf' },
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
  const { logout } = useAuthStore();
  const { isDark } = useTheme();
  const { setThemePreference } = useAppStore();
  const draft = useOnboardingDraftStore(state => state.draft);

  const userFullName = draft.displayName.trim() || draft.fullName.trim() || 'Ashish Singh';
  const userFirstName = userFullName.split(' ')[0] || 'Ashish';
  const userAvatarUri = draft.profileImageUri || LOGGED_IN_USER_PHOTO;

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedChip, setSelectedChip] = useState('all');
  const [refreshing, setRefreshing] = useState(false);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [isFilterModalOpen, setIsFilterModalOpen] = useState(false);
  const [filters, setFilters] = useState<FilterCriteria>({
    location: 'New Delhi, India',
    distance: 40,
    minAge: 22,
    maxAge: 32,
  });

  const [spotlightProfile, setSpotlightProfile] = useState<HeroSpotlightProfile>(SPOTLIGHT_PROFILE);
  const [pairedMatches, setPairedMatches] = useState<PartnerData[]>(PAIRED_MATCHES_DATA);
  const [newMatches, setNewMatches] = useState<PartnerData[]>(NEW_MATCHES_DATA);

  const handleRefresh = async () => {
    setRefreshing(true);
    setTimeout(() => {
      setRefreshing(false);
    }, 800);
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
    setPairedMatches(prev =>
      prev.map(item => (item.id === id ? { ...item, isLiked: !item.isLiked } : item))
    );
  };

  const handleToggleNewLike = (id: string) => {
    setNewMatches(prev =>
      prev.map(item => (item.id === id ? { ...item, isLiked: !item.isLiked } : item))
    );
  };

  const handleAddStory = () => {
    Alert.alert('Your Story', 'Upload a 24-hour photo or update to share with your matches.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Upload Photo', onPress: () => router.push('/profile' as never) },
    ]);
  };

  // Filtered collections based on search query & active category chip
  const filteredPairedMatches = useMemo(() => {
    return pairedMatches.filter(item => {
      const matchesSearch =
        searchQuery.trim() === '' ||
        item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.occupation.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesCategory =
        selectedChip === 'all' || item.category === selectedChip || selectedChip === 'top';
      return matchesSearch && matchesCategory;
    });
  }, [pairedMatches, searchQuery, selectedChip]);

  const filteredNewMatches = useMemo(() => {
    return newMatches.filter(item => {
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
  }, [newMatches, searchQuery, selectedChip]);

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

      {/* 3. Active Highlights / Story Carousel */}
      <StoryAvatarList
        stories={STORY_USERS}
        onSelectStory={userId => router.push(`/profile/${userId}` as never)}
        onAddStory={handleAddStory}
      />

      {/* 4. Quick Category Filter Chips */}
      <QuickFilterChips
        options={FILTER_CHIP_OPTIONS}
        selectedId={selectedChip}
        onSelect={setSelectedChip}
      />

      {/* 5. Spotlight Match of the Day (Hero Banner) */}
      <View style={styles.sectionContainer}>
        <SectionHeader
          title="Today's Spotlight"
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

      {/* 6. Paired Matches Section */}
      <View style={styles.sectionContainer}>
        <SectionHeader
          title="Paired Matches"
          actionText="See all"
          onActionPress={() => router.push('/(tabs)/matches' as never)}
        />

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
      </View>

      {/* 7. Daily Compatibility Icebreaker */}
      <DailyPromptCard />

      {/* 8. New Verified Matches Section */}
      <View style={styles.sectionContainer}>
        <SectionHeader
          title="New Matches"
          actionText="See all"
          onActionPress={() => router.push('/(tabs)/matches' as never)}
        />

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.cardsRow}
        >
          {filteredNewMatches.map(match => (
            <MatchCard
              key={match.id}
              id={match.id}
              name={match.name}
              age={match.age}
              occupation={match.occupation}
              location={match.location}
              distance={match.distance}
              matchPercentage={match.matchPercentage}
              isVerified={match.isVerified}
              imageSource={match.imageSource}
              hasHeartBadge
              isLiked={match.isLiked}
              variant="tall"
              onLikePress={() => handleToggleNewLike(match.id)}
              onPress={() => router.push(`/profile/${match.id}` as never)}
            />
          ))}
        </ScrollView>
      </View>

      {/* Navigation Side Drawer */}
      <SideDrawer
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        userName={userFullName}
        profileId="MM-42839"
        avatarSource={{ uri: userAvatarUri }}
        activeRoute="home"
        onHomePress={() => setIsDrawerOpen(false)}
        onMyProfilePress={() => {
          setIsDrawerOpen(false);
          router.push('/profile' as never);
        }}
        onDarkModePress={handleToggleDarkMode}
        onAlertsPress={() => {
          setIsDrawerOpen(false);
          router.push('/notifications' as never);
        }}
        onPrivacyPress={() => {
          setIsDrawerOpen(false);
          Alert.alert('Privacy & Security', 'Security preferences will be displayed here.');
        }}
        onSettingsPress={() => {
          setIsDrawerOpen(false);
          Alert.alert('Settings', 'Settings screen will be displayed here.');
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
    marginTop: 18,
    marginBottom: 6,
  },
  cardsRow: {
    flexDirection: 'row',
    gap: 14,
    paddingBottom: 4,
  },
});
