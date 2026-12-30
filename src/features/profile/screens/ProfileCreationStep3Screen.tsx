import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useTheme } from '@/theme';
import { ScreenWrapper } from '@/components/common/ScreenWrapper';
import { CustomSelectField } from '@/components/inputs/CustomSelectField';
import { CustomTextInput } from '@/components/inputs/CustomTextInput';
import {
  HEIGHT_OPTIONS,
  MAHARASHTRA_CITIES,
  MAHARASHTRA_DISTRICTS,
  MARATHI_CASTE_OPTIONS,
  MARATHI_MOTHER_TONGUE_OPTIONS,
  MARATHI_RELIGION_OPTIONS,
} from '@/constants';
import { OnboardingStepHeader } from '../components/OnboardingStepHeader';
import { OnboardingStickyFooter } from '../components/OnboardingStickyFooter';
import { useOnboardingDraftStore } from '../store/useOnboardingDraftStore';

export interface ProfileCreationStep3ScreenProps {
  onContinuePress?: () => void;
  onSkipPress?: () => void;
  onBackPress?: () => void;
}

const MARITAL_STATUS_OPTIONS = ['Never Married', 'Divorced', 'Awaiting Divorce', 'Widowed'];

const DIET_OPTIONS = [
  { id: 'Vegetarian', label: '🥗 Vegetarian' },
  { id: 'Non-Veg', label: '🍗 Non-Veg' },
  { id: 'Eggetarian', label: '🥚 Eggetarian' },
  { id: 'Vegan', label: '🌱 Vegan' },
  { id: 'Jain', label: '🙏 Jain' },
];

export const ProfileCreationStep3Screen: React.FC<ProfileCreationStep3ScreenProps> = ({
  onContinuePress,
  onSkipPress,
  onBackPress,
}) => {
  const router = useRouter();
  const { colors, isDark } = useTheme();
  const { draft, updateDraft } = useOnboardingDraftStore();

  const [errors, setErrors] = useState<{
    height?: string;
    religion?: string;
    motherTongue?: string;
    currentCity?: string;
  }>({});
  const [isLoading, setIsLoading] = useState(false);

  const handleBack = () => {
    if (onBackPress) {
      onBackPress();
    } else if (router.canGoBack()) {
      router.back();
    } else {
      router.push('/(onboarding)/profile-step2');
    }
  };

  const validateForm = (): boolean => {
    const newErrors: typeof errors = {};

    if (!draft.height) {
      newErrors.height = 'Please select your height.';
    }
    if (!draft.religion) {
      newErrors.religion = 'Please select your religion / community.';
    }
    if (!draft.motherTongue) {
      newErrors.motherTongue = 'Please select your mother tongue.';
    }
    if (!draft.currentCity.trim()) {
      newErrors.currentCity = 'Please enter your current city.';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleContinue = async () => {
    if (!validateForm()) return;

    setIsLoading(true);
    try {
      if (onContinuePress) {
        onContinuePress();
      } else {
        router.push('/(onboarding)/profile-step4' as never);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleSkip = () => {
    if (onSkipPress) {
      onSkipPress();
    } else {
      router.push('/(onboarding)/profile-step4' as never);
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
          currentStep={2}
          totalSteps={4}
          title="Lifestyle & Roots"
          subtitle="Share your cultural background, height, and daily habits."
          iconName="sparkles-outline"
          onBackPress={handleBack}
          onSkipPress={handleSkip}
        />

        <View style={styles.formContainer}>
          {/* Marital Status Chips */}
          <View style={styles.fieldSpacing}>
            <Text
              style={[styles.sectionLabel, { color: isDark ? colors.textSecondary : '#374151' }]}
            >
              Marital Status
            </Text>
            <View style={styles.chipWrap}>
              {MARITAL_STATUS_OPTIONS.map(status => {
                const isSelected = draft.maritalStatus === status;
                return (
                  <Pressable
                    key={status}
                    onPress={() => updateDraft({ maritalStatus: status })}
                    style={[
                      styles.chip,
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
                        styles.chipText,
                        { color: isSelected ? '#FFFFFF' : colors.textSecondary },
                      ]}
                    >
                      {status}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          {/* Height */}
          <CustomSelectField
            label="Height"
            placeholder="Select your height"
            value={draft.height}
            options={HEIGHT_OPTIONS}
            leftIcon={
              <MaterialCommunityIcons name="human-male-height" size={18} color={colors.textMuted} />
            }
            onSelect={val => {
              updateDraft({ height: val });
              if (errors.height) setErrors(prev => ({ ...prev, height: undefined }));
            }}
            error={errors.height}
            containerStyle={styles.fieldSpacing}
          />

          {/* Religion */}
          <CustomSelectField
            label="Religion & Community"
            placeholder="Select religion"
            value={draft.religion}
            options={MARATHI_RELIGION_OPTIONS}
            leftIcon={<Ionicons name="globe-outline" size={18} color={colors.textMuted} />}
            onSelect={val => {
              updateDraft({ religion: val });
              if (errors.religion) setErrors(prev => ({ ...prev, religion: undefined }));
            }}
            error={errors.religion}
            containerStyle={styles.fieldSpacing}
          />

          {/* Caste / Community */}
          <CustomSelectField
            label="Caste / Samaj (Optional)"
            placeholder="Select caste / community"
            value={draft.caste}
            options={MARATHI_CASTE_OPTIONS}
            leftIcon={<Ionicons name="people-outline" size={18} color={colors.textMuted} />}
            onSelect={val => updateDraft({ caste: val })}
            containerStyle={styles.fieldSpacing}
          />

          {/* Mother Tongue */}
          <CustomSelectField
            label="Mother Tongue"
            placeholder="Select language"
            value={draft.motherTongue}
            options={MARATHI_MOTHER_TONGUE_OPTIONS}
            leftIcon={
              <Ionicons name="chatbubble-ellipses-outline" size={18} color={colors.textMuted} />
            }
            onSelect={val => {
              updateDraft({ motherTongue: val });
              if (errors.motherTongue) setErrors(prev => ({ ...prev, motherTongue: undefined }));
            }}
            error={errors.motherTongue}
            containerStyle={styles.fieldSpacing}
          />

          {/* Dietary Habits */}
          <View style={styles.fieldSpacing}>
            <Text
              style={[styles.sectionLabel, { color: isDark ? colors.textSecondary : '#374151' }]}
            >
              Dietary Habits
            </Text>
            <View style={styles.chipWrap}>
              {DIET_OPTIONS.map(opt => {
                const isSelected = draft.diet === opt.id;
                return (
                  <Pressable
                    key={opt.id}
                    onPress={() => updateDraft({ diet: opt.id })}
                    style={[
                      styles.chip,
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
                        styles.chipText,
                        { color: isSelected ? '#FFFFFF' : colors.textSecondary },
                      ]}
                    >
                      {opt.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          {/* Current City */}
          <CustomTextInput
            label="Current City"
            placeholder="E.g. Pune"
            value={draft.currentCity}
            onChangeText={text => {
              updateDraft({ currentCity: text });
              if (errors.currentCity) setErrors(prev => ({ ...prev, currentCity: undefined }));
            }}
            leftIcon={<Ionicons name="home-outline" size={18} color={colors.textMuted} />}
            error={errors.currentCity}
            autoCapitalize="words"
            containerStyle={styles.cityInputSpacing}
          />

          <View style={styles.quickCitiesRow}>
            {MAHARASHTRA_CITIES.map(city => {
              const isSelected = draft.currentCity.toLowerCase() === city.toLowerCase();
              return (
                <Pressable
                  key={city}
                  onPress={() => {
                    updateDraft({ currentCity: city });
                    if (errors.currentCity)
                      setErrors(prev => ({ ...prev, currentCity: undefined }));
                  }}
                  style={[
                    styles.quickCityPill,
                    {
                      backgroundColor: isSelected
                        ? isDark
                          ? 'rgba(253, 76, 130, 0.16)'
                          : '#FFF1F5'
                        : isDark
                          ? '#1F1E24'
                          : '#F3F4F6',
                      borderColor: isSelected ? '#FD4C82' : 'transparent',
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.quickCityText,
                      { color: isSelected ? '#FD4C82' : colors.textSecondary },
                    ]}
                  >
                    {city}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {/* Native District (Mul Gaon) */}
          <CustomSelectField
            label="Native District (Mul Gaon)"
            placeholder="Select native district"
            value={draft.nativeDistrict}
            options={MAHARASHTRA_DISTRICTS}
            leftIcon={<Ionicons name="map-outline" size={18} color={colors.textMuted} />}
            onSelect={val => updateDraft({ nativeDistrict: val, hometown: val })}
            containerStyle={styles.fieldSpacing}
          />
        </View>
      </ScreenWrapper>

      <OnboardingStickyFooter
        title="Continue to Photo & Bio"
        onPress={handleContinue}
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
  formContainer: {
    width: '100%',
  },
  fieldSpacing: {
    marginBottom: 16,
  },
  sectionLabel: {
    fontSize: 14,
    fontWeight: '500',
    marginBottom: 8,
  },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 16,
    borderWidth: 1,
  },
  chipText: {
    fontSize: 13.5,
    fontWeight: '600',
  },
  cityInputSpacing: {
    marginBottom: 10,
  },
  quickCitiesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 8,
  },
  quickCityPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 14,
    borderWidth: 1,
  },
  quickCityText: {
    fontSize: 12.5,
    fontWeight: '600',
  },
});
