import React, { useState } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Image, ImageSource } from 'expo-image';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
import { LOGGED_IN_USER_PHOTO, USER_PROFILE_PHOTOS } from '@/constants';
import { useTheme } from '@/theme';
import { ScreenWrapper } from '@/components/common/ScreenWrapper';
import { SideDrawer } from '@/components/navigation/SideDrawer';
import { useAuthStore } from '@/store/useAuthStore';
import { useAppStore } from '@/store/useAppStore';
import { useOnboardingDraftStore } from '../store/useOnboardingDraftStore';

const USER_PHOTOS_GALLERY = [
  LOGGED_IN_USER_PHOTO,
  USER_PROFILE_PHOTOS[1],
  USER_PROFILE_PHOTOS[2],
  USER_PROFILE_PHOTOS[3],
];

const INTEREST_TAGS = [
  { label: '💻 Tech & Code', bgLight: '#EFF6FF', textLight: '#1D4ED8' },
  { label: '✈️ Travel & Treks', bgLight: '#FEF3C7', textLight: '#B45309' },
  { label: '📸 Photography', bgLight: '#F3E8FF', textLight: '#6B21A8' },
  { label: '🏋️ Fitness & Gym', bgLight: '#DCFCE7', textLight: '#15803D' },
  { label: '☕ Specialty Coffee', bgLight: '#FFE4E6', textLight: '#BE123C' },
  { label: '🎬 Cinema & Sci-Fi', bgLight: '#E0E7FF', textLight: '#4338CA' },
  { label: '📚 Reading', bgLight: '#F1F5F9', textLight: '#334155' },
];

type ProfileTab = 'all' | 'personal' | 'career' | 'family' | 'preferences';

export const MyProfileScreen: React.FC = () => {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors, isDark } = useTheme();
  const { logout } = useAuthStore();
  const { setThemePreference } = useAppStore();

  const [activeTab, setActiveTab] = useState<ProfileTab>('all');
  const draft = useOnboardingDraftStore(state => state.draft);
  const updateDraft = useOnboardingDraftStore(state => state.updateDraft);
  const [photos, setPhotos] = useState<string[]>(USER_PHOTOS_GALLERY);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  const profileName = draft.displayName.trim() || draft.fullName.trim() || 'Ashish Singh';
  const avatarUri: ImageSource | string = {
    uri: draft.profileImageUri || LOGGED_IN_USER_PHOTO,
  };
  const profileOccupation = draft.occupation || 'Senior Software Engineer';
  const profileCity = draft.currentCity || draft.workLocation || 'Bangalore, India';
  const profileBio =
    draft.bio.trim() ||
    'Passionate software engineer by day, foodie & travel enthusiast by night. Looking for an empathetic partner who values mutual respect, warm conversations, and a good sense of humor.';
  const profileInterests =
    draft.interests.length > 0
      ? draft.interests.map(label => ({
        label,
        bgLight: '#FFF1F5',
        textLight: '#C92558',
      }))
      : INTEREST_TAGS;

  // Return safely back to Home
  const handleGoBackHome = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/(tabs)');
    }
  };

  const handlePickAvatar = async () => {
    try {
      const permissionResult = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permissionResult.granted) {
        Alert.alert(
          'Permission Required',
          'Camera roll access is needed to change your profile picture.'
        );
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });

      if (!result.canceled && result.assets[0].uri) {
        updateDraft({ profileImageUri: result.assets[0].uri });
        Alert.alert('Profile Photo Updated', 'Your new profile photo is visible to all matches.');
      }
    } catch {
      Alert.alert('Error', 'Unable to pick photo from gallery.');
    }
  };

  const handleAddGalleryPhoto = async () => {
    try {
      const permissionResult = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permissionResult.granted) {
        Alert.alert(
          'Permission Required',
          'Camera roll access is needed to upload photos.'
        );
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [4, 5],
        quality: 0.85,
      });

      if (!result.canceled && result.assets[0].uri) {
        setPhotos(prev => [result.assets[0].uri, ...prev]);
        Alert.alert('Photo Added', 'Photo successfully added to your public showcase.');
      }
    } catch {
      Alert.alert('Error', 'Unable to select photo.');
    }
  };

  const handleShareProfile = async () => {
    try {
      await Share.share({
        message:
          "Check out Ashish Singh's profile on ManMilan Matrimony: https://manmilan.app/profile/MM-42839",
        title: 'Ashish Singh on ManMilan',
      });
    } catch {
      // share dismissed
    }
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

  const cardBackground = isDark ? '#1C1B22' : '#FFFFFF';
  const cardBorder = isDark ? 'rgba(255, 255, 255, 0.08)' : '#F0F0F0';
  const subCardBackground = isDark ? '#23222A' : '#F9FAFB';

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <ScreenWrapper
        scrollable
        contentContainerStyle={[
          styles.container,
          { backgroundColor: colors.background, paddingBottom: 110 },
        ]}
      >
        {/* 1. Header Navigation with prominent Back to Home button */}
        <View style={styles.header}>
          <Pressable
            onPress={handleGoBackHome}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel="Back to Home"
            style={[
              styles.headerBackBtn,
              {
                backgroundColor: isDark ? '#23222A' : '#F3F4F6',
                borderColor: isDark ? 'rgba(255, 255, 255, 0.08)' : '#E5E7EB',
              },
            ]}
          >
            <Ionicons name="arrow-back" size={20} color={colors.text} />
            <Text style={[styles.headerBackText, { color: colors.text }]}>Home</Text>
          </Pressable>

          <View style={styles.headerCenter}>
            <Text style={[styles.headerTitle, { color: colors.text }]}>My Profile</Text>
          </View>

          <View style={styles.headerRightActions}>
            <Pressable
              onPress={handleToggleDarkMode}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel="Toggle Dark Mode"
              style={[
                styles.headerIconBtn,
                { backgroundColor: isDark ? '#23222A' : '#F3F4F6' },
              ]}
            >
              <Ionicons
                name={isDark ? 'sunny-outline' : 'moon-outline'}
                size={19}
                color={isDark ? '#F59E0B' : '#4B5563'}
              />
            </Pressable>

            <Pressable
              onPress={() => setIsDrawerOpen(true)}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel="Open Menu Drawer"
              style={[
                styles.headerIconBtn,
                { backgroundColor: isDark ? '#23222A' : '#F3F4F6' },
              ]}
            >
              <Ionicons name="menu-outline" size={22} color={colors.text} />
            </Pressable>
          </View>
        </View>

        {/* 2. Minimal, Clean, Centered Profile Card */}
        <View
          style={[
            styles.heroCardMinimal,
            {
              backgroundColor: cardBackground,
              borderColor: cardBorder,
            },
          ]}
        >
          {/* Centered Profile Avatar */}
          <View style={styles.avatarCenteredWrapper}>
            <View style={styles.avatarRingMinimal}>
              <Image source={avatarUri} style={styles.avatarCentered} contentFit="cover" />
            </View>
            <Pressable
              onPress={handlePickAvatar}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel="Change profile picture"
              style={styles.cameraBadgeMinimal}
            >
              <Ionicons name="camera" size={15} color="#FFFFFF" />
            </Pressable>
          </View>

          {/* Name below photo - Centered */}
          <View style={styles.nameCenteredRow}>
            <Text style={[styles.userNameCentered, { color: colors.text }]}>{profileName}, 29</Text>
            <MaterialCommunityIcons name="check-decagram" size={20} color="#3B82F6" />
          </View>

          {/* Profession & Location subtitle */}
          <Text style={[styles.userProfessionCentered, { color: colors.textSecondary }]}>
            {profileOccupation} • {profileCity}
          </Text>

          {/* Minimal Status & ID Badges */}
          <View style={styles.minimalPillsRow}>
            <View style={styles.statusPillMinimal}>
              <View style={styles.onlineDot} />
              <Text style={styles.onlineStatusText}>Active Now</Text>
            </View>

            <View
              style={[
                styles.idBadgeMinimal,
                { backgroundColor: isDark ? '#23222A' : '#F3F4F6' },
              ]}
            >
              <Text style={[styles.idBadgeMinimalText, { color: colors.textSecondary }]}>
                ID: MM-42839
              </Text>
            </View>
          </View>

          {/* Minimal Action Buttons */}
          <View style={styles.minimalActionRow}>
            <Pressable
              onPress={() =>
                Alert.alert('Edit Profile', 'Redirecting to profile details editor...')
              }
              style={({ pressed }) => [
                styles.minimalEditBtn,
                { opacity: pressed ? 0.9 : 1 },
              ]}
            >
              <Ionicons name="pencil" size={15} color="#FFFFFF" />
              <Text style={styles.minimalEditBtnText}>Edit Profile</Text>
            </Pressable>

            <Pressable
              onPress={handleShareProfile}
              style={({ pressed }) => [
                styles.minimalShareBtn,
                {
                  backgroundColor: isDark ? '#23222A' : '#F3F4F6',
                  borderColor: isDark ? 'rgba(255, 255, 255, 0.08)' : '#E5E7EB',
                  opacity: pressed ? 0.8 : 1,
                },
              ]}
            >
              <Ionicons name="share-social-outline" size={16} color={colors.text} />
              <Text style={[styles.minimalShareBtnText, { color: colors.text }]}>Share</Text>
            </Pressable>
          </View>
        </View>

        {/* 3. Segmented Filter Tabs */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.tabsScroll}
        >
          {[
            { id: 'all', label: '📌 Overview' },
            { id: 'personal', label: '👤 Personal' },
            { id: 'career', label: '💼 Career' },
            { id: 'family', label: '👨‍👩‍👧 Family' },
            { id: 'preferences', label: '🎯 Preferences' },
          ].map(tab => {
            const isSelected = activeTab === tab.id;
            return (
              <Pressable
                key={tab.id}
                onPress={() => setActiveTab(tab.id as ProfileTab)}
                style={[
                  styles.tabChip,
                  isSelected && styles.tabChipActive,
                  {
                    backgroundColor: isSelected
                      ? '#FD4C82'
                      : isDark
                        ? '#23222A'
                        : '#F3F4F6',
                    borderColor: isSelected
                      ? '#FD4C82'
                      : isDark
                        ? 'rgba(255, 255, 255, 0.08)'
                        : '#E5E7EB',
                  },
                ]}
              >
                <Text
                  style={[
                    styles.tabChipText,
                    {
                      color: isSelected
                        ? '#FFFFFF'
                        : isDark
                          ? '#E2E8F0'
                          : '#4B5563',
                      fontWeight: isSelected ? '700' : '500',
                    },
                  ]}
                >
                  {tab.label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {/* 4. About Me Section (Shown in 'all' and 'personal') */}
        {(activeTab === 'all' || activeTab === 'personal') && (
          <View
            style={[
              styles.contentCard,
              {
                backgroundColor: cardBackground,
                borderColor: cardBorder,
              },
            ]}
          >
            <View style={styles.cardHeaderRow}>
              <View style={styles.cardTitleWithIcon}>
                <Ionicons name="person-outline" size={18} color="#FD4C82" />
                <Text style={[styles.cardTitle, { color: colors.text }]}>About Me</Text>
              </View>
              <Pressable
                onPress={() =>
                  Alert.alert('Edit Bio', 'You can customize your bio in profile edit.')
                }
              >
                <Text style={styles.cardActionText}>Edit</Text>
              </Pressable>
            </View>

            <Text style={[styles.bioText, { color: colors.textSecondary }]}>
              &ldquo;{profileBio}&rdquo;
            </Text>
          </View>
        )}

        {/* 5. Photos Gallery (Shown in 'all') */}
        {activeTab === 'all' && (
          <View
            style={[
              styles.contentCard,
              {
                backgroundColor: cardBackground,
                borderColor: cardBorder,
              },
            ]}
          >
            <View style={styles.cardHeaderRow}>
              <View style={styles.cardTitleWithIcon}>
                <Ionicons name="images-outline" size={18} color="#FD4C82" />
                <Text style={[styles.cardTitle, { color: colors.text }]}>
                  My Photos ({photos.length})
                </Text>
              </View>
              <Pressable onPress={handleAddGalleryPhoto}>
                <Text style={styles.cardActionText}>+ Add Photo</Text>
              </Pressable>
            </View>

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.galleryScroll}
            >
              {photos.map((uri, index) => (
                <View key={index} style={styles.galleryItem}>
                  <Image source={{ uri }} style={styles.galleryImage} contentFit="cover" />
                  {index === 0 ? (
                    <View style={styles.primaryBadge}>
                      <Text style={styles.primaryBadgeText}>Primary</Text>
                    </View>
                  ) : null}
                </View>
              ))}

              <Pressable
                onPress={handleAddGalleryPhoto}
                style={[
                  styles.addPhotoButton,
                  {
                    borderColor: isDark ? 'rgba(255, 255, 255, 0.2)' : '#D1D5DB',
                    backgroundColor: subCardBackground,
                  },
                ]}
              >
                <Ionicons name="camera-outline" size={24} color="#FD4C82" />
                <Text style={[styles.addPhotoText, { color: colors.textSecondary }]}>Add</Text>
              </Pressable>
            </ScrollView>
          </View>
        )}

        {/* 6. Hobbies & Passions (Shown in 'all' and 'personal') */}
        {(activeTab === 'all' || activeTab === 'personal') && (
          <View
            style={[
              styles.contentCard,
              {
                backgroundColor: cardBackground,
                borderColor: cardBorder,
              },
            ]}
          >
            <View style={styles.cardTitleWithIcon}>
              <Ionicons name="sparkles-outline" size={18} color="#FD4C82" />
              <Text style={[styles.cardTitle, { color: colors.text }]}>Hobbies & Passions</Text>
            </View>

            <View style={styles.interestsGrid}>
              {profileInterests.map(tag => (
                <View
                  key={tag.label}
                  style={[
                    styles.interestPill,
                    {
                      backgroundColor: isDark ? '#23222A' : tag.bgLight,
                      borderColor: isDark ? 'rgba(255, 255, 255, 0.08)' : 'transparent',
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.interestPillText,
                      { color: isDark ? '#E2E8F0' : tag.textLight },
                    ]}
                  >
                    {tag.label}
                  </Text>
                </View>
              ))}
            </View>
          </View>
        )}

        {/* 7. Personal Details Card (Shown in 'all' and 'personal') */}
        {(activeTab === 'all' || activeTab === 'personal') && (
          <View
            style={[
              styles.contentCard,
              {
                backgroundColor: cardBackground,
                borderColor: cardBorder,
              },
            ]}
          >
            <View style={styles.cardTitleWithIcon}>
              <Ionicons name="id-card-outline" size={18} color="#FD4C82" />
              <Text style={[styles.cardTitle, { color: colors.text }]}>Personal Details</Text>
            </View>

            <View style={styles.detailsList}>
              <DetailRow label="Full Name" value={profileName} isDark={isDark} colors={colors} />
              <DetailRow
                label="Date of Birth"
                value={draft.dateOfBirth || '04 September, 1994 (29 Yrs)'}
                isDark={isDark}
                colors={colors}
              />
              <DetailRow
                label="Height"
                value={draft.height || '5\' 8" (173 Cms)'}
                isDark={isDark}
                colors={colors}
              />
              <DetailRow
                label="Marital Status"
                value={draft.maritalStatus || 'Never Married'}
                isDark={isDark}
                colors={colors}
              />
              <DetailRow
                label="Mother Tongue"
                value={draft.motherTongue || 'Hindi'}
                isDark={isDark}
                colors={colors}
              />
              <DetailRow
                label="Religion & Caste"
                value={draft.religion || 'Hindu, Rajput'}
                isDark={isDark}
                colors={colors}
              />
              <DetailRow
                label="Dietary Habit"
                value={draft.diet || 'Vegetarian'}
                isDark={isDark}
                colors={colors}
              />
              <DetailRow
                label="Current City"
                value={profileCity}
                isDark={isDark}
                colors={colors}
              />
              <DetailRow
                label="Hometown"
                value="Jamshedpur, Jharkhand"
                isLast
                isDark={isDark}
                colors={colors}
              />
            </View>
          </View>
        )}

        {/* 8. Education & Career Card (Shown in 'all' and 'career') */}
        {(activeTab === 'all' || activeTab === 'career') && (
          <View
            style={[
              styles.contentCard,
              {
                backgroundColor: cardBackground,
                borderColor: cardBorder,
              },
            ]}
          >
            <View style={styles.cardTitleWithIcon}>
              <Ionicons name="school-outline" size={18} color="#FD4C82" />
              <Text style={[styles.cardTitle, { color: colors.text }]}>Education & Career</Text>
            </View>

            <View style={styles.detailsList}>
              <DetailRow
                label="Designation"
                value={profileOccupation}
                isDark={isDark}
                colors={colors}
              />
              <DetailRow
                label="Highest Degree"
                value={draft.highestDegree || 'B.Tech (Computer Science)'}
                isDark={isDark}
                colors={colors}
              />
              <DetailRow
                label="University / College"
                value="Delhi Technological University (DTU)"
                isDark={isDark}
                colors={colors}
              />
              <DetailRow
                label="Employed In"
                value={draft.employedIn || 'Tech Product Unicorn (Full-Time)'}
                isDark={isDark}
                colors={colors}
              />
              <DetailRow
                label="Annual Income"
                value={draft.annualIncome || '₹20L - ₹30L p.a'}
                isDark={isDark}
                colors={colors}
              />
              <DetailRow
                label="Work Location"
                value={draft.workLocation || 'Bangalore, India (Hybrid)'}
                isLast
                isDark={isDark}
                colors={colors}
              />
            </View>
          </View>
        )}

        {/* 9. Family Background Card (Shown in 'all' and 'family') */}
        {(activeTab === 'all' || activeTab === 'family') && (
          <View
            style={[
              styles.contentCard,
              {
                backgroundColor: cardBackground,
                borderColor: cardBorder,
              },
            ]}
          >
            <View style={styles.cardTitleWithIcon}>
              <Ionicons name="people-outline" size={18} color="#FD4C82" />
              <Text style={[styles.cardTitle, { color: colors.text }]}>Family Background</Text>
            </View>

            <View style={styles.detailsList}>
              <DetailRow label="Family Type" value="Nuclear Family" isDark={isDark} colors={colors} />
              <DetailRow label="Family Values" value="Moderate / Progressive" isDark={isDark} colors={colors} />
              <DetailRow label="Father's Occupation" value="Business Consultant" isDark={isDark} colors={colors} />
              <DetailRow label="Mother's Occupation" value="Homemaker" isDark={isDark} colors={colors} />
              <DetailRow label="Siblings" value="1 Younger Sister (Married)" isLast isDark={isDark} colors={colors} />
            </View>
          </View>
        )}

        {/* 10. Partner Preferences Card (Shown in 'all' and 'preferences') */}
        {(activeTab === 'all' || activeTab === 'preferences') && (
          <View
            style={[
              styles.contentCard,
              {
                backgroundColor: cardBackground,
                borderColor: cardBorder,
              },
            ]}
          >
            <View style={styles.cardTitleWithIcon}>
              <Ionicons name="heart-half-outline" size={18} color="#FD4C82" />
              <Text style={[styles.cardTitle, { color: colors.text }]}>Desired Partner Preferences</Text>
            </View>

            <View style={styles.detailsList}>
              <DetailRow label="Age Preference" value="23 - 28 Years" isDark={isDark} colors={colors} />
              <DetailRow label="Height" value={"5' 2\" - 5' 8\""} isDark={isDark} colors={colors} />
              <DetailRow label="Education" value="Graduate / Post-Graduate" isDark={isDark} colors={colors} />
              <DetailRow label="Diet Preference" value="Vegetarian / Eggetarian" isDark={isDark} colors={colors} />
              <DetailRow label="Preferred Cities" value="Bangalore, Delhi NCR, Mumbai, Pune" isLast isDark={isDark} colors={colors} />
            </View>
          </View>
        )}

        {/* 11. Trust & Verification Credentials */}
        <View
          style={[
            styles.contentCard,
            {
              backgroundColor: cardBackground,
              borderColor: cardBorder,
              marginBottom: 20,
            },
          ]}
        >
          <View style={styles.cardTitleWithIcon}>
            <Ionicons name="shield-checkmark-outline" size={18} color="#10B981" />
            <Text style={[styles.cardTitle, { color: colors.text }]}>Trust & Verification</Text>
          </View>

          <View style={styles.verificationList}>
            <View style={styles.verificationRow}>
              <Ionicons name="checkmark-circle" size={18} color="#10B981" />
              <Text style={[styles.verificationLabel, { color: colors.text }]}>Government ID Verified</Text>
              <View style={styles.verifiedTag}>
                <Text style={styles.verifiedTagText}>Active</Text>
              </View>
            </View>
            <View style={styles.verificationRow}>
              <Ionicons name="checkmark-circle" size={18} color="#10B981" />
              <Text style={[styles.verificationLabel, { color: colors.text }]}>Phone: +91 98765 43210</Text>
              <View style={styles.verifiedTag}>
                <Text style={styles.verifiedTagText}>Active</Text>
              </View>
            </View>
            <View style={[styles.verificationRow, { borderBottomWidth: 0 }]}>
              <Ionicons name="checkmark-circle" size={18} color="#10B981" />
              <Text style={[styles.verificationLabel, { color: colors.text }]}>Email: ankit1998@gmail.com</Text>
              <View style={styles.verifiedTag}>
                <Text style={styles.verifiedTagText}>Active</Text>
              </View>
            </View>
          </View>
        </View>
      </ScreenWrapper>

      {/* 12. Floating Bottom Quick Navigation Dock (Always accessible) */}
      <View
        style={[
          styles.floatingBottomDock,
          {
            bottom: Math.max(insets.bottom, 12),
            backgroundColor: isDark ? 'rgba(28, 27, 34, 0.94)' : 'rgba(255, 255, 255, 0.94)',
            borderColor: isDark ? 'rgba(255, 255, 255, 0.12)' : 'rgba(0, 0, 0, 0.08)',
          },
        ]}
      >
        <Pressable
          onPress={handleGoBackHome}
          accessibilityRole="button"
          accessibilityLabel="Back to Home"
          style={({ pressed }) => [
            styles.dockHomeButton,
            {
              backgroundColor: isDark ? '#23222A' : '#F3F4F6',
              opacity: pressed ? 0.8 : 1,
            },
          ]}
        >
          <Ionicons name="home" size={18} color="#FD4C82" />
          <Text style={[styles.dockHomeText, { color: colors.text }]}>Back to Home</Text>
        </Pressable>

        <Pressable
          onPress={() =>
            Alert.alert('Edit Profile', 'Redirecting to profile details editor...')
          }
          accessibilityRole="button"
          accessibilityLabel="Edit Profile"
          style={({ pressed }) => [
            styles.dockEditButton,
            { opacity: pressed ? 0.9 : 1 },
          ]}
        >
          <Ionicons name="pencil" size={16} color="#FFFFFF" />
          <Text style={styles.dockEditText}>Edit Profile</Text>
        </Pressable>
      </View>

      {/* Side Navigation Drawer */}
      <SideDrawer
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        userName={profileName}
        profileId="MM-42839"
        avatarSource={avatarUri}
        activeRoute="profile"
        onHomePress={() => {
          setIsDrawerOpen(false);
          router.replace('/(tabs)');
        }}
        onMyProfilePress={() => setIsDrawerOpen(false)}
        onDarkModePress={handleToggleDarkMode}
        onAlertsPress={() => {
          setIsDrawerOpen(false);
          router.push('/notifications' as never);
        }}
        onPrivacyPress={() => {
          setIsDrawerOpen(false);
          Alert.alert('Privacy & Security', 'Security preferences.');
        }}
        onSettingsPress={() => {
          setIsDrawerOpen(false);
          Alert.alert('Settings', 'Settings screen.');
        }}
        onLogoutPress={handleLogout}
      />
    </View>
  );
};

interface DetailRowProps {
  label: string;
  value: string;
  isLast?: boolean;
  isDark: boolean;
  colors: ReturnType<typeof useTheme>['colors'];
}

const DetailRow: React.FC<DetailRowProps> = ({ label, value, isLast = false, isDark, colors }) => (
  <View
    style={[
      styles.detailRow,
      !isLast && {
        borderBottomWidth: 1,
        borderBottomColor: isDark ? 'rgba(255, 255, 255, 0.05)' : '#F3F4F6',
      },
    ]}
  >
    <Text style={[styles.detailLabel, { color: colors.textSecondary }]}>{label}</Text>
    <Text style={[styles.detailValue, { color: colors.text }]} numberOfLines={2}>
      {value}
    </Text>
  </View>
);

const styles = StyleSheet.create({
  root: {
    flex: 1,
    position: 'relative',
  },
  container: {
    paddingHorizontal: 16,
    paddingTop: 6,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    marginBottom: 10,
  },
  headerBackBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 18,
    borderWidth: 1,
  },
  headerBackText: {
    fontSize: 14,
    fontWeight: '700',
  },
  headerCenter: {
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    letterSpacing: -0.2,
  },
  headerRightActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  headerIconBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },

  /* Minimal Centered Hero Card */
  heroCardMinimal: {
    borderRadius: 24,
    paddingVertical: 24,
    paddingHorizontal: 20,
    alignItems: 'center',
    borderWidth: 1,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 12,
    elevation: 3,
    marginBottom: 14,
  },
  avatarCenteredWrapper: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarRingMinimal: {
    width: 104,
    height: 104,
    borderRadius: 52,
    padding: 3,
    backgroundColor: '#FD4C82',
  },
  avatarCentered: {
    width: '100%',
    height: '100%',
    borderRadius: 49,
    backgroundColor: '#F3F4F6',
  },
  cameraBadgeMinimal: {
    position: 'absolute',
    bottom: 2,
    right: 2,
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: '#FD4C82',
    borderWidth: 2,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 2,
    elevation: 4,
  },
  nameCenteredRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 14,
  },
  userNameCentered: {
    fontSize: 20,
    fontWeight: '700',
    letterSpacing: -0.2,
  },
  userProfessionCentered: {
    fontSize: 14,
    fontWeight: '500',
    marginTop: 4,
    textAlign: 'center',
  },
  minimalPillsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 12,
  },
  statusPillMinimal: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(16, 185, 129, 0.1)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  onlineDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: '#10B981',
  },
  onlineStatusText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#10B981',
  },
  idBadgeMinimal: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  idBadgeMinimalText: {
    fontSize: 12,
    fontWeight: '600',
  },
  minimalActionRow: {
    flexDirection: 'row',
    gap: 10,
    width: '100%',
    marginTop: 18,
  },
  minimalEditBtn: {
    flex: 2,
    height: 44,
    backgroundColor: '#FD4C82',
    borderRadius: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    shadowColor: '#FD4C82',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.25,
    shadowRadius: 6,
    elevation: 3,
  },
  minimalEditBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  minimalShareBtn: {
    flex: 1,
    height: 44,
    borderRadius: 14,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  minimalShareBtnText: {
    fontSize: 13.5,
    fontWeight: '600',
  },

  /* Segmented Category Tabs */
  tabsScroll: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 14,
    paddingVertical: 2,
  },
  tabChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 18,
    borderWidth: 1,
  },
  tabChipActive: {},
  tabChipText: {
    fontSize: 13,
  },

  /* Content Cards */
  contentCard: {
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    marginBottom: 12,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  cardTitleWithIcon: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 10,
  },
  cardTitle: {
    fontSize: 15.5,
    fontWeight: '700',
    letterSpacing: -0.2,
  },
  cardActionText: {
    fontSize: 13.5,
    fontWeight: '700',
    color: '#FD4C82',
  },
  bioText: {
    fontSize: 13.5,
    lineHeight: 21,
    fontStyle: 'italic',
  },
  galleryScroll: {
    flexDirection: 'row',
    gap: 10,
    paddingVertical: 4,
  },
  galleryItem: {
    position: 'relative',
    width: 84,
    height: 108,
    borderRadius: 14,
    overflow: 'hidden',
  },
  galleryImage: {
    width: '100%',
    height: '100%',
  },
  primaryBadge: {
    position: 'absolute',
    bottom: 5,
    left: 5,
    backgroundColor: 'rgba(0, 0, 0, 0.65)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  primaryBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  addPhotoButton: {
    width: 84,
    height: 108,
    borderRadius: 14,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  addPhotoText: {
    fontSize: 12,
    fontWeight: '600',
  },
  interestsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  interestPill: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 14,
    borderWidth: 1,
  },
  interestPillText: {
    fontSize: 12.5,
    fontWeight: '600',
  },
  detailsList: {
    marginTop: 4,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
  },
  detailLabel: {
    fontSize: 13.5,
    fontWeight: '500',
    flex: 1,
  },
  detailValue: {
    fontSize: 13.5,
    fontWeight: '600',
    flex: 1.2,
    textAlign: 'right',
  },
  verificationList: {
    marginTop: 4,
  },
  verificationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 9,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0, 0, 0, 0.05)',
  },
  verificationLabel: {
    flex: 1,
    fontSize: 13,
    fontWeight: '500',
    marginLeft: 8,
  },
  verifiedTag: {
    backgroundColor: '#ECFDF5',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  verifiedTagText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#10B981',
  },

  /* Floating Bottom Dock */
  floatingBottomDock: {
    position: 'absolute',
    left: 16,
    right: 16,
    height: 58,
    borderRadius: 29,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    gap: 10,
    borderWidth: 1,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.15,
    shadowRadius: 14,
    elevation: 10,
  },
  dockHomeButton: {
    flex: 1,
    height: 42,
    borderRadius: 21,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  dockHomeText: {
    fontSize: 13.5,
    fontWeight: '700',
  },
  dockEditButton: {
    flex: 1.2,
    height: 42,
    borderRadius: 21,
    backgroundColor: '#FD4C82',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    shadowColor: '#FD4C82',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 3,
  },
  dockEditText: {
    fontSize: 13.5,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});
