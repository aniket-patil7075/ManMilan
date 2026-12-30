import React, { useMemo, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Image } from 'expo-image';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { LOGGED_IN_USER_PHOTO } from '@/constants';
import { useTheme } from '@/theme';
import { useAppStore } from '@/store/useAppStore';
import { useAuthStore } from '@/store/useAuthStore';
import { profilesApi } from '@/services/api/manmilanApi';
import { ScreenWrapper } from '@/components/common/ScreenWrapper';
import { CustomTextInput } from '@/components/inputs/CustomTextInput';
import { OnboardingStepHeader } from '../components/OnboardingStepHeader';
import { OnboardingStickyFooter } from '../components/OnboardingStickyFooter';
import { useOnboardingDraftStore } from '../store/useOnboardingDraftStore';

export interface ProfileCreationStep4ScreenProps {
  onCompletePress?: () => void;
  onSkipPress?: () => void;
  onBackPress?: () => void;
}

const INTEREST_OPTIONS = [
  '✈️ Travel',
  '💻 Tech & Code',
  '📸 Photography',
  '🏋️ Fitness',
  '☕ Coffee',
  '🎬 Movies',
  '🎵 Music',
  '📚 Reading',
  '🍳 Cooking',
  '🎨 Art & Design',
  '🧘 Yoga',
  '⚽ Sports',
];

const BIO_TEMPLATES = [
  'Passionate about my career, love weekend getaways, good coffee, and meaningful conversations.',
  'Family-oriented, optimistic, and curious. Looking for a warm partner to grow and explore life with.',
];

const MAX_BIO_LENGTH = 240;
const MAX_INTERESTS = 6;

const parseAge = (dob: string): number | null => {
  if (dob.length !== 10) return null;
  const parts = dob.split('/');
  if (parts.length !== 3) return null;
  const day = parseInt(parts[0], 10);
  const month = parseInt(parts[1], 10) - 1;
  const year = parseInt(parts[2], 10);
  if (Number.isNaN(day) || Number.isNaN(month) || Number.isNaN(year) || year < 1940) return null;
  const birth = new Date(year, month, day);
  const today = new Date();
  let age = today.getFullYear() - birth.getFullYear();
  const m = today.getMonth() - birth.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) age--;
  return age >= 18 && age <= 99 ? age : null;
};

export const ProfileCreationStep4Screen: React.FC<ProfileCreationStep4ScreenProps> = ({
  onCompletePress,
  onSkipPress,
  onBackPress,
}) => {
  const router = useRouter();
  const { colors, isDark } = useTheme();
  const setOnboarded = useAppStore(state => state.setOnboarded);
  const { draft, updateDraft } = useOnboardingDraftStore();

  const [displayName, setDisplayName] = useState(
    draft.displayName.trim() || draft.fullName.trim() || 'Ashish Singh'
  );
  const [error, setError] = useState<string | undefined>();
  const [isLoading, setIsLoading] = useState(false);

  const previewAge = useMemo(() => parseAge(draft.dateOfBirth) ?? 29, [draft.dateOfBirth]);
  const previewOccupation = draft.occupation || 'Software Professional';
  const previewCity = draft.currentCity || draft.workLocation || 'Bangalore, India';

  const handleBack = () => {
    if (onBackPress) {
      onBackPress();
    } else if (router.canGoBack()) {
      router.back();
    } else {
      router.push('/(onboarding)/profile-step3' as never);
    }
  };

  const handlePickFromGallery = async () => {
    try {
      const permissionResult = await ImagePicker.requestMediaLibraryPermissionsAsync();

      if (!permissionResult.granted) {
        Alert.alert(
          'Permission Required',
          'Photo library access is needed to select a profile picture.'
        );
        return;
      }

      const pickerResult = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.85,
      });

      if (!pickerResult.canceled && pickerResult.assets && pickerResult.assets.length > 0) {
        updateDraft({ profileImageUri: pickerResult.assets[0].uri });
      }
    } catch {
      Alert.alert('Image Selection', 'Could not access the image library.');
    }
  };

  const handleTakePhoto = async () => {
    try {
      const permissionResult = await ImagePicker.requestCameraPermissionsAsync();

      if (!permissionResult.granted) {
        Alert.alert('Permission Required', 'Camera access is needed to take a profile photo.');
        return;
      }

      const cameraResult = await ImagePicker.launchCameraAsync({
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.85,
      });

      if (!cameraResult.canceled && cameraResult.assets && cameraResult.assets.length > 0) {
        updateDraft({ profileImageUri: cameraResult.assets[0].uri });
      }
    } catch {
      Alert.alert('Camera Error', 'Could not launch camera.');
    }
  };

  const handleToggleInterest = (tag: string) => {
    const exists = draft.interests.includes(tag);
    if (exists) {
      updateDraft({ interests: draft.interests.filter(item => item !== tag) });
      return;
    }
    if (draft.interests.length >= MAX_INTERESTS) {
      Alert.alert('Limit Reached', `You can select up to ${MAX_INTERESTS} interests.`);
      return;
    }
    updateDraft({ interests: [...draft.interests, tag] });
  };

  const finishOnboarding = async () => {
    const isAuthenticated = useAuthStore.getState().isAuthenticated;
    const latestDraft = useOnboardingDraftStore.getState().draft;
    const resolvedDisplayName =
      displayName.trim() || latestDraft.displayName.trim() || latestDraft.fullName.trim();

    if (isAuthenticated) {
      try {
        await profilesApi.updateMyProfile({
          profileFor: latestDraft.profileFor || 'Myself',
          fullName: latestDraft.fullName.trim() || resolvedDisplayName || 'Member',
          displayName: resolvedDisplayName || 'Member',
          gender: latestDraft.gender,
          dateOfBirth: latestDraft.dateOfBirth || undefined,
          age: parseAge(latestDraft.dateOfBirth) ?? undefined,
          highestDegree: latestDraft.highestDegree || undefined,
          occupation: latestDraft.occupation || undefined,
          employedIn: latestDraft.employedIn || undefined,
          annualIncome: latestDraft.annualIncome || undefined,
          workLocation: latestDraft.workLocation || undefined,
          maritalStatus: latestDraft.maritalStatus || 'Never Married',
          height: latestDraft.height || undefined,
          religion: latestDraft.religion || undefined,
          caste: latestDraft.caste || undefined,
          subCaste: latestDraft.subCaste || undefined,
          motherTongue: latestDraft.motherTongue || 'Marathi',
          diet: latestDraft.diet || undefined,
          currentCity: latestDraft.currentCity || undefined,
          hometown: latestDraft.hometown || latestDraft.nativeDistrict || undefined,
          nativeDistrict: latestDraft.nativeDistrict || undefined,
          bio: latestDraft.bio.trim() || undefined,
          interests: latestDraft.interests,
        });

        if (latestDraft.profileImageUri && !latestDraft.profileImageUri.startsWith('http')) {
          const uploaded = await profilesApi.uploadAvatar(latestDraft.profileImageUri);
          if (uploaded.avatarUrl) {
            updateDraft({ profileImageUri: uploaded.avatarUrl });
          }
        }
      } catch {
        // Keep local draft persisted even if offline
      }
    }

    await setOnboarded(true);
    router.replace('/(tabs)' as never);
  };

  const handleComplete = async () => {
    if (!displayName.trim()) {
      setError('Display name is required.');
      return;
    }

    updateDraft({ displayName: displayName.trim() });

    setIsLoading(true);
    try {
      if (onCompletePress) {
        onCompletePress();
      } else {
        await finishOnboarding();
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleSkip = async () => {
    if (!draft.displayName.trim() && displayName.trim()) {
      updateDraft({ displayName: displayName.trim() });
    }
    if (onSkipPress) {
      onSkipPress();
    } else {
      await finishOnboarding();
    }
  };

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <ScreenWrapper
        scrollable
        keyboardAvoiding
        contentContainerStyle={[styles.container, { backgroundColor: colors.background }]}
      >
        <OnboardingStepHeader
          currentStep={3}
          totalSteps={4}
          title="Photo, Bio & Interests"
          subtitle="Make a memorable first impression to receive 3x more matches."
          iconName="camera-outline"
          onBackPress={handleBack}
          onSkipPress={handleSkip}
        />

        {/* Profile Photo Upload Card */}
        <View
          style={[
            styles.photoCard,
            {
              backgroundColor: isDark ? '#16151A' : '#FFFFFF',
              borderColor: isDark ? 'rgba(255, 255, 255, 0.08)' : '#E5E7EB',
            },
          ]}
        >
          <Pressable
            onPress={handlePickFromGallery}
            accessibilityRole="button"
            accessibilityLabel="Upload profile photo"
            style={styles.avatarPressable}
          >
            <View
              style={[
                styles.avatarCircle,
                {
                  borderColor: draft.profileImageUri
                    ? '#FD4C82'
                    : isDark
                      ? 'rgba(255, 255, 255, 0.2)'
                      : '#CBD5E1',
                  backgroundColor: isDark ? '#23222A' : '#F8FAFC',
                },
              ]}
            >
              {draft.profileImageUri ? (
                <Image
                  source={{ uri: draft.profileImageUri }}
                  style={styles.avatarImage}
                  contentFit="cover"
                />
              ) : (
                <Ionicons name="person-add-outline" size={34} color={colors.textSecondary} />
              )}
            </View>

            <View style={styles.plusBadge}>
              <Ionicons name={draft.profileImageUri ? 'pencil' : 'add'} size={15} color="#FFFFFF" />
            </View>
          </Pressable>

          <View style={styles.photoButtonsRow}>
            <Pressable
              onPress={handlePickFromGallery}
              style={[styles.photoActionPill, { backgroundColor: isDark ? '#23222A' : '#F3F4F6' }]}
            >
              <Ionicons name="images-outline" size={16} color="#FD4C82" />
              <Text style={[styles.photoActionText, { color: colors.text }]}>Gallery</Text>
            </Pressable>

            <Pressable
              onPress={handleTakePhoto}
              style={[styles.photoActionPill, { backgroundColor: isDark ? '#23222A' : '#F3F4F6' }]}
            >
              <Ionicons name="camera-outline" size={16} color="#FD4C82" />
              <Text style={[styles.photoActionText, { color: colors.text }]}>Take Photo</Text>
            </Pressable>
          </View>
        </View>

        {/* Display Name */}
        <CustomTextInput
          label="Display Name"
          placeholder="Ashish Singh"
          value={displayName}
          onChangeText={text => {
            setDisplayName(text);
            updateDraft({ displayName: text });
            if (error) setError(undefined);
          }}
          leftIcon={<Ionicons name="at-outline" size={18} color={colors.textMuted} />}
          error={error}
          autoCapitalize="words"
          containerStyle={styles.fieldSpacing}
        />

        {/* Bio Section with Template Helpers */}
        <View style={styles.fieldSpacing}>
          <View style={styles.labelRow}>
            <Text
              style={[styles.sectionLabel, { color: isDark ? colors.textSecondary : '#374151' }]}
            >
              About Me (Short Bio)
            </Text>
            <Text style={[styles.charCount, { color: colors.textMuted }]}>
              {draft.bio.length}/{MAX_BIO_LENGTH}
            </Text>
          </View>

          <TextInput
            value={draft.bio}
            onChangeText={text => updateDraft({ bio: text.slice(0, MAX_BIO_LENGTH) })}
            placeholder="Write a few lines about your personality, passions, or ideal partner..."
            placeholderTextColor={colors.textMuted}
            multiline
            textAlignVertical="top"
            style={[
              styles.bioInput,
              {
                backgroundColor: colors.surface,
                borderColor: isDark ? colors.border : '#D1D5DB',
                color: colors.text,
              },
            ]}
          />

          {/* Quick Inspiration Fillers */}
          <View style={styles.templatesRow}>
            {BIO_TEMPLATES.map((tpl, idx) => (
              <Pressable
                key={idx}
                onPress={() => updateDraft({ bio: tpl })}
                style={[
                  styles.templateChip,
                  {
                    backgroundColor: isDark ? 'rgba(253, 76, 130, 0.12)' : '#FFF1F5',
                  },
                ]}
              >
                <Ionicons name="sparkles" size={12} color="#FD4C82" />
                <Text style={styles.templateChipText}>Use bio idea {idx + 1}</Text>
              </Pressable>
            ))}
          </View>
        </View>

        {/* Hobbies & Interests Multi-Select */}
        <View style={styles.interestsSection}>
          <View style={styles.labelRow}>
            <Text
              style={[styles.sectionLabel, { color: isDark ? colors.textSecondary : '#374151' }]}
            >
              Hobbies & Interests
            </Text>
            <Text style={[styles.charCount, { color: '#FD4C82', fontWeight: '600' }]}>
              {draft.interests.length}/{MAX_INTERESTS} selected
            </Text>
          </View>

          <View style={styles.chipWrap}>
            {INTEREST_OPTIONS.map(tag => {
              const isSelected = draft.interests.includes(tag);
              return (
                <Pressable
                  key={tag}
                  onPress={() => handleToggleInterest(tag)}
                  style={[
                    styles.interestChip,
                    {
                      backgroundColor: isSelected ? '#FD4C82' : isDark ? '#1F1E24' : '#F3F4F6',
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
                      styles.interestChipText,
                      { color: isSelected ? '#FFFFFF' : colors.textSecondary },
                    ]}
                  >
                    {tag}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        {/* Live Match Card Preview */}
        <View
          style={[
            styles.previewCard,
            {
              backgroundColor: isDark ? '#1C1B22' : '#FFFFFF',
              borderColor: isDark ? 'rgba(255, 255, 255, 0.08)' : '#E5E7EB',
            },
          ]}
        >
          <View style={styles.previewBadgeRow}>
            <Ionicons name="eye-outline" size={14} color="#FD4C82" />
            <Text style={styles.previewBadgeLabel}>LIVE PROFILE CARD PREVIEW</Text>
          </View>

          <View style={styles.previewBody}>
            <Image
              source={{ uri: draft.profileImageUri || LOGGED_IN_USER_PHOTO }}
              style={styles.previewAvatar}
              contentFit="cover"
            />
            <View style={styles.previewInfo}>
              <View style={styles.previewNameRow}>
                <Text style={[styles.previewName, { color: colors.text }]} numberOfLines={1}>
                  {displayName.trim() || 'Ashish Singh'}, {previewAge}
                </Text>
                <MaterialCommunityIcons name="check-decagram" size={16} color="#3B82F6" />
              </View>
              <Text style={[styles.previewMeta, { color: colors.textSecondary }]} numberOfLines={1}>
                {previewOccupation} • {previewCity}
              </Text>
              {draft.interests.length > 0 ? (
                <Text style={styles.previewInterests} numberOfLines={1}>
                  {draft.interests.slice(0, 3).join('  •  ')}
                </Text>
              ) : (
                <Text style={[styles.previewHint, { color: colors.textMuted }]}>
                  Select hobbies above to highlight on your card
                </Text>
              )}
            </View>
          </View>
        </View>
      </ScreenWrapper>

      <OnboardingStickyFooter
        title="Complete & Explore Matches"
        onPress={handleComplete}
        loading={isLoading}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  container: {
    paddingHorizontal: 22,
    paddingTop: 8,
    paddingBottom: 24,
  },
  photoCard: {
    borderRadius: 22,
    borderWidth: 1,
    paddingVertical: 20,
    paddingHorizontal: 16,
    alignItems: 'center',
    marginBottom: 20,
  },
  avatarPressable: {
    position: 'relative',
    width: 108,
    height: 108,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  avatarCircle: {
    width: 104,
    height: 104,
    borderRadius: 52,
    borderWidth: 2,
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  avatarImage: {
    width: '100%',
    height: '100%',
  },
  plusBadge: {
    position: 'absolute',
    bottom: 2,
    right: 2,
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: '#FD4C82',
    borderWidth: 2.5,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 3,
  },
  photoButtonsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  photoActionPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 16,
  },
  photoActionText: {
    fontSize: 13,
    fontWeight: '600',
  },
  fieldSpacing: {
    marginBottom: 18,
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  sectionLabel: {
    fontSize: 14,
    fontWeight: '500',
  },
  charCount: {
    fontSize: 12,
  },
  bioInput: {
    minHeight: 96,
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 14.5,
    lineHeight: 20,
  },
  templatesRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 8,
  },
  templateChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 12,
  },
  templateChipText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#FD4C82',
  },
  interestsSection: {
    marginBottom: 20,
  },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  interestChip: {
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: 16,
    borderWidth: 1,
  },
  interestChipText: {
    fontSize: 13,
    fontWeight: '600',
  },
  previewCard: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 14,
    marginBottom: 6,
  },
  previewBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 10,
  },
  previewBadgeLabel: {
    fontSize: 10.5,
    fontWeight: '700',
    color: '#FD4C82',
    letterSpacing: 0.7,
  },
  previewBody: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  previewAvatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#F3F4F6',
  },
  previewInfo: {
    flex: 1,
  },
  previewNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  previewName: {
    fontSize: 15.5,
    fontWeight: '700',
  },
  previewMeta: {
    fontSize: 12.5,
    marginTop: 2,
  },
  previewInterests: {
    fontSize: 11.5,
    fontWeight: '600',
    color: '#FD4C82',
    marginTop: 5,
  },
  previewHint: {
    fontSize: 11.5,
    marginTop: 5,
  },
});
