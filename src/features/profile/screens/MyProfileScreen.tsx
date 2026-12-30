import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, Pressable, ScrollView, Share, StyleSheet, Text, View } from 'react-native';
import { Image, ImageSource } from 'expo-image';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { LOGGED_IN_USER_PHOTO, USER_PROFILE_PHOTOS } from '@/constants';
import { useTheme } from '@/theme';
import { ScreenWrapper } from '@/components/common/ScreenWrapper';
import { SideDrawer } from '@/components/navigation/SideDrawer';
import { useAuthStore } from '@/store/useAuthStore';
import { useAppStore } from '@/store/useAppStore';
import { profilesApi } from '@/services/api/manmilanApi';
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
  const { colors, isDark } = useTheme();
  const isAuthenticated = useAuthStore(state => state.isAuthenticated);
  const { setThemePreference } = useAppStore();

  const [activeTab, setActiveTab] = useState<ProfileTab>('all');
  const draft = useOnboardingDraftStore(state => state.draft);
  const updateDraft = useOnboardingDraftStore(state => state.updateDraft);
  const [photos, setPhotos] = useState<string[]>(USER_PHOTOS_GALLERY);
  const [profileCode, setProfileCode] = useState('MM-42839');
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const shouldReopenDrawerRef = useRef(false);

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

  useEffect(() => {
    if (!isAuthenticated) return;
    profilesApi
      .getMyProfile()
      .then(remote => {
        setProfileCode(remote.profileCode);
        if (remote.photos && remote.photos.length > 0) {
          setPhotos(remote.photos.map(ph => ph.url));
        }
        updateDraft({
          fullName: remote.fullName,
          displayName: remote.displayName,
          gender: remote.gender,
          dateOfBirth: remote.dateOfBirth || '',
          highestDegree: remote.highestDegree || '',
          occupation: remote.occupation || '',
          employedIn: remote.employedIn || '',
          annualIncome: remote.annualIncome || '',
          workLocation: remote.workLocation || '',
          maritalStatus: remote.maritalStatus || 'Never Married',
          height: remote.height || '',
          religion: remote.religion || 'Hindu',
          caste: remote.caste || '',
          subCaste: remote.subCaste || '',
          motherTongue: remote.motherTongue || 'Marathi',
          diet: remote.diet || 'Vegetarian',
          currentCity: remote.currentCity || '',
          hometown: remote.hometown || '',
          nativeDistrict: remote.nativeDistrict || '',
          gotra: remote.gotra || '',
          devak: remote.devak || '',
          kuldaiwat: remote.kuldaiwat || '',
          mamaSurname: remote.mamaSurname || '',
          rashi: remote.rashi || '',
          nakshatra: remote.nakshatra || '',
          nadi: remote.nadi || '',
          gan: remote.gan || '',
          manglikStatus: remote.manglikStatus || '',
          birthTime: remote.birthTime || '',
          birthPlace: remote.birthPlace || '',
          college: remote.college || '',
          familyType: remote.familyType || 'Nuclear Family',
          familyValues: remote.familyValues || 'Moderate & Progressive',
          fatherOccupation: remote.fatherOccupation || '',
          motherOccupation: remote.motherOccupation || '',
          siblings: remote.siblings || '',
          bio: remote.bio || '',
          interests: remote.interests || [],
          profileImageUri: remote.avatarUrl || null,
          email: remote.user?.email || draft.email,
          mobileNo: remote.user?.phone || draft.mobileNo,
        });
      })
      .catch(() => {
        // Keep local draft when offline
      });
  }, [isAuthenticated, updateDraft, draft.email, draft.mobileNo]);

  const profileName = draft.displayName.trim() || draft.fullName.trim() || 'Ashish Deshmukh';
  const avatarUri: ImageSource | string = {
    uri: draft.profileImageUri || LOGGED_IN_USER_PHOTO,
  };
  const profileOccupation = draft.occupation || 'Senior Software Engineer';
  const profileCity = draft.currentCity || draft.workLocation || 'Pune, Maharashtra';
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
        const pickedUri = result.assets[0].uri;
        updateDraft({ profileImageUri: pickedUri });
        if (isAuthenticated) {
          try {
            const uploaded = await profilesApi.uploadAvatar(pickedUri);
            if (uploaded.avatarUrl) {
              updateDraft({ profileImageUri: uploaded.avatarUrl });
            }
          } catch {
            // Keep local image if offline or Supabase Storage not configured
          }
        }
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
        Alert.alert('Permission Required', 'Camera roll access is needed to upload photos.');
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [4, 5],
        quality: 0.85,
      });

      if (!result.canceled && result.assets[0].uri) {
        const pickedUri = result.assets[0].uri;
        let finalUrl = pickedUri;
        if (isAuthenticated) {
          try {
            const uploaded = await profilesApi.uploadPhoto(pickedUri);
            if (uploaded.url) finalUrl = uploaded.url;
          } catch {
            // Keep local photo URI if upload fails
          }
        }
        setPhotos(prev => [finalUrl, ...prev]);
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

  const handleLogout = () => {
    router.replace('/(auth)/logout' as never);
    setIsDrawerOpen(false);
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
          { backgroundColor: colors.background, paddingBottom: 32 },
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
              style={[styles.headerIconBtn, { backgroundColor: isDark ? '#23222A' : '#F3F4F6' }]}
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
              style={[styles.headerIconBtn, { backgroundColor: isDark ? '#23222A' : '#F3F4F6' }]}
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
              style={[styles.idBadgeMinimal, { backgroundColor: isDark ? '#23222A' : '#F3F4F6' }]}
            >
              <Text style={[styles.idBadgeMinimalText, { color: colors.textSecondary }]}>
                ID: {profileCode}
              </Text>
            </View>
          </View>

          {/* Minimal Action Buttons */}
          <View style={styles.minimalActionRow}>
            <Pressable
              onPress={() => router.push('/profile/edit' as never)}
              style={({ pressed }) => [styles.minimalEditBtn, { opacity: pressed ? 0.9 : 1 }]}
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
                    backgroundColor: isSelected ? '#FD4C82' : isDark ? '#23222A' : '#F3F4F6',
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
                      color: isSelected ? '#FFFFFF' : isDark ? '#E2E8F0' : '#4B5563',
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
              <Pressable onPress={() => router.push('/profile/edit' as never)}>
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
                    style={[styles.interestPillText, { color: isDark ? '#E2E8F0' : tag.textLight }]}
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
                value={draft.motherTongue || 'Marathi'}
                isDark={isDark}
                colors={colors}
              />
              <DetailRow
                label="Religion & Caste"
                value={
                  [draft.religion || 'Hindu', draft.caste, draft.subCaste]
                    .filter(Boolean)
                    .join(', ') || 'Hindu, 96 Kuli Maratha'
                }
                isDark={isDark}
                colors={colors}
              />
              <DetailRow
                label="Dietary Habit"
                value={draft.diet || 'Vegetarian'}
                isDark={isDark}
                colors={colors}
              />
              <DetailRow label="Current City" value={profileCity} isDark={isDark} colors={colors} />
              <DetailRow
                label="Native District"
                value={draft.nativeDistrict || draft.hometown || 'Satara, Maharashtra'}
                isLast
                isDark={isDark}
                colors={colors}
              />
            </View>
          </View>
        )}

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
                <Ionicons name="moon-outline" size={18} color="#FD4C82" />
                <Text style={[styles.cardTitle, { color: colors.text }]}>Patrika & Horoscope</Text>
              </View>
              <Pressable onPress={() => router.push('/profile/edit' as never)}>
                <Text style={styles.cardActionText}>Edit</Text>
              </Pressable>
            </View>

            <View style={styles.detailsList}>
              <DetailRow
                label="Gotra / Devak"
                value={[draft.gotra, draft.devak].filter(Boolean).join(' • ') || 'Not specified'}
                isDark={isDark}
                colors={colors}
              />
              <DetailRow
                label="Rashi & Nakshatra"
                value={
                  [draft.rashi, draft.nakshatra].filter(Boolean).join(' • ') || 'Not specified'
                }
                isDark={isDark}
                colors={colors}
              />
              <DetailRow
                label="Nadi & Gan"
                value={[draft.nadi, draft.gan].filter(Boolean).join(' • ') || 'Not specified'}
                isDark={isDark}
                colors={colors}
              />
              <DetailRow
                label="Manglik Status"
                value={draft.manglikStatus || 'Not specified'}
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
                value={draft.college || 'Delhi Technological University (DTU)'}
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
              <DetailRow
                label="Family Type"
                value={draft.familyType || 'Nuclear Family'}
                isDark={isDark}
                colors={colors}
              />
              <DetailRow
                label="Family Values"
                value={draft.familyValues || 'Moderate / Progressive'}
                isDark={isDark}
                colors={colors}
              />
              <DetailRow
                label="Father's Occupation"
                value={draft.fatherOccupation || 'Business Consultant'}
                isDark={isDark}
                colors={colors}
              />
              <DetailRow
                label="Mother's Occupation"
                value={draft.motherOccupation || 'Homemaker'}
                isDark={isDark}
                colors={colors}
              />
              <DetailRow
                label="Siblings"
                value={draft.siblings || '1 Younger Sister (Married)'}
                isDark={isDark}
                colors={colors}
              />
              <DetailRow
                label="Kuldaiwat"
                value={draft.kuldaiwat || 'Not specified'}
                isDark={isDark}
                colors={colors}
              />
              <DetailRow
                label="Mama's Surname"
                value={draft.mamaSurname || 'Not specified'}
                isLast
                isDark={isDark}
                colors={colors}
              />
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
              <Text style={[styles.cardTitle, { color: colors.text }]}>
                Desired Partner Preferences
              </Text>
            </View>

            <View style={styles.detailsList}>
              <DetailRow
                label="Age Preference"
                value={`${draft.preferredMinAge || 23} - ${draft.preferredMaxAge || 28} Years`}
                isDark={isDark}
                colors={colors}
              />
              <DetailRow
                label="Height"
                value={draft.preferredHeight || '5\' 2" - 5\' 8"'}
                isDark={isDark}
                colors={colors}
              />
              <DetailRow
                label="Education"
                value={draft.preferredEducation || 'Graduate / Post-Graduate'}
                isDark={isDark}
                colors={colors}
              />
              <DetailRow
                label="Diet Preference"
                value={draft.preferredDiet || 'Vegetarian / Eggetarian'}
                isDark={isDark}
                colors={colors}
              />
              <DetailRow
                label="Preferred Cities"
                value={draft.preferredCities || 'Pune, Mumbai, Thane, Nashik'}
                isLast
                isDark={isDark}
                colors={colors}
              />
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
              <Text style={[styles.verificationLabel, { color: colors.text }]}>
                Government ID Verified
              </Text>
              <View style={styles.verifiedTag}>
                <Text style={styles.verifiedTagText}>Active</Text>
              </View>
            </View>
            <View style={styles.verificationRow}>
              <Ionicons name="checkmark-circle" size={18} color="#10B981" />
              <Text style={[styles.verificationLabel, { color: colors.text }]}>
                Phone: +91 98765 43210
              </Text>
              <View style={styles.verifiedTag}>
                <Text style={styles.verifiedTagText}>Active</Text>
              </View>
            </View>
            <View style={[styles.verificationRow, { borderBottomWidth: 0 }]}>
              <Ionicons name="checkmark-circle" size={18} color="#10B981" />
              <Text style={[styles.verificationLabel, { color: colors.text }]}>
                Email: ankit1998@gmail.com
              </Text>
              <View style={styles.verifiedTag}>
                <Text style={styles.verifiedTagText}>Active</Text>
              </View>
            </View>
          </View>
        </View>
      </ScreenWrapper>

      {/* Side Navigation Drawer */}
      <SideDrawer
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        userName={profileName}
        profileId={profileCode}
        avatarSource={avatarUri}
        activeRoute="profile"
        onHomePress={() => {
          setIsDrawerOpen(false);
          router.replace('/(tabs)');
        }}
        onMyProfilePress={() => setIsDrawerOpen(false)}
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
});
