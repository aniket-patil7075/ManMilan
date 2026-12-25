import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/theme';
import { ScreenWrapper } from '@/components/common/ScreenWrapper';
import { CustomTextInput } from '@/components/inputs/CustomTextInput';
import { OnboardingStepHeader } from '../components/OnboardingStepHeader';
import { OnboardingStickyFooter } from '../components/OnboardingStickyFooter';
import { useOnboardingDraftStore } from '../store/useOnboardingDraftStore';

export interface ProfileCreationScreenProps {
  onContinuePress?: () => void;
  onBackPress?: () => void;
}

const PROFILE_FOR_OPTIONS = ['Myself', 'Son', 'Daughter', 'Brother', 'Sister', 'Friend'];

const calculateAgeFromDob = (dob: string): number | null => {
  if (dob.length !== 10) return null;
  const parts = dob.split('/');
  if (parts.length !== 3) return null;
  const day = parseInt(parts[0], 10);
  const month = parseInt(parts[1], 10) - 1;
  const year = parseInt(parts[2], 10);
  if (Number.isNaN(day) || Number.isNaN(month) || Number.isNaN(year) || year < 1940) return null;

  const birthDate = new Date(year, month, day);
  if (
    birthDate.getFullYear() !== year ||
    birthDate.getMonth() !== month ||
    birthDate.getDate() !== day
  ) {
    return null;
  }

  const today = new Date();
  let age = today.getFullYear() - birthDate.getFullYear();
  const monthDiff = today.getMonth() - birthDate.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
    age--;
  }
  return age >= 0 && age <= 100 ? age : null;
};

export const ProfileCreationScreen: React.FC<ProfileCreationScreenProps> = ({
  onContinuePress,
  onBackPress,
}) => {
  const router = useRouter();
  const { colors, isDark } = useTheme();
  const { draft, updateDraft } = useOnboardingDraftStore();

  const [errors, setErrors] = useState<{
    fullName?: string;
    dateOfBirth?: string;
    mobileNo?: string;
    email?: string;
  }>({});

  const [isLoading, setIsLoading] = useState(false);

  const calculatedAge = useMemo(() => calculateAgeFromDob(draft.dateOfBirth), [draft.dateOfBirth]);

  const handleBack = () => {
    if (onBackPress) {
      onBackPress();
    } else if (router.canGoBack()) {
      router.back();
    } else {
      router.push('/(auth)/verify-otp');
    }
  };

  const handleDobChange = (text: string) => {
    const cleaned = text.replace(/[^0-9]/g, '');
    let formatted = cleaned;
    if (cleaned.length > 2 && cleaned.length <= 4) {
      formatted = `${cleaned.slice(0, 2)}/${cleaned.slice(2)}`;
    } else if (cleaned.length > 4) {
      formatted = `${cleaned.slice(0, 2)}/${cleaned.slice(2, 4)}/${cleaned.slice(4, 8)}`;
    }
    updateDraft({ dateOfBirth: formatted });
    if (errors.dateOfBirth) setErrors(prev => ({ ...prev, dateOfBirth: undefined }));
  };

  const validateForm = (): boolean => {
    const newErrors: typeof errors = {};

    if (!draft.fullName.trim()) {
      newErrors.fullName = 'Full Name is required.';
    }

    if (!draft.dateOfBirth.trim()) {
      newErrors.dateOfBirth = 'Date of birth is required.';
    } else if (draft.dateOfBirth.length === 10 && calculatedAge !== null && calculatedAge < 18) {
      newErrors.dateOfBirth = 'You must be at least 18 years old.';
    }

    if (!draft.mobileNo.trim()) {
      newErrors.mobileNo = 'Mobile number is required.';
    }

    if (!draft.email.trim()) {
      newErrors.email = 'E-mail is required.';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleContinue = async () => {
    if (!validateForm()) return;

    if (!draft.displayName.trim() && draft.fullName.trim()) {
      updateDraft({ displayName: draft.fullName.trim() });
    }

    setIsLoading(true);
    try {
      if (onContinuePress) {
        onContinuePress();
      } else {
        router.push('/(onboarding)/profile-step2');
      }
    } finally {
      setIsLoading(false);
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
          currentStep={0}
          totalSteps={4}
          title="Basic Details"
          subtitle="Tell us who this profile is for and how to reach you."
          iconName="person-outline"
          onBackPress={handleBack}
        />

        {/* Profile Created For Chips */}
        <View style={styles.sectionBlock}>
          <Text style={[styles.sectionLabel, { color: isDark ? colors.textSecondary : '#374151' }]}>
            Profile Created For
          </Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.chipsScroll}
          >
            {PROFILE_FOR_OPTIONS.map(option => {
              const isSelected = draft.profileFor === option;
              return (
                <Pressable
                  key={option}
                  onPress={() => updateDraft({ profileFor: option })}
                  style={[
                    styles.chipPill,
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
                    {option}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        </View>

        {/* Form Fields */}
        <View style={styles.formContainer}>
          <CustomTextInput
            label="Full Name"
            placeholder="E.g. Ashish Singh"
            value={draft.fullName}
            onChangeText={text => {
              updateDraft({ fullName: text });
              if (errors.fullName) setErrors(prev => ({ ...prev, fullName: undefined }));
            }}
            leftIcon={<Ionicons name="person-outline" size={18} color={colors.textMuted} />}
            error={errors.fullName}
            autoCapitalize="words"
            containerStyle={styles.fieldSpacing}
          />

          {/* Gender Selector Cards */}
          <View style={styles.sectionBlock}>
            <Text
              style={[styles.sectionLabel, { color: isDark ? colors.textSecondary : '#374151' }]}
            >
              Gender
            </Text>
            <View style={styles.genderGrid}>
              {(['Male', 'Female'] as const).map(option => {
                const isSelected = draft.gender === option;
                return (
                  <Pressable
                    key={option}
                    onPress={() => updateDraft({ gender: option })}
                    accessibilityRole="radio"
                    accessibilityState={{ selected: isSelected }}
                    style={[
                      styles.genderCard,
                      {
                        backgroundColor: isSelected
                          ? isDark
                            ? 'rgba(253, 76, 130, 0.14)'
                            : '#FFF1F5'
                          : colors.surface,
                        borderColor: isSelected ? '#FD4C82' : isDark ? colors.border : '#D1D5DB',
                      },
                    ]}
                  >
                    <Ionicons
                      name={option === 'Male' ? 'male' : 'female'}
                      size={19}
                      color={isSelected ? '#FD4C82' : colors.textSecondary}
                    />
                    <Text
                      style={[
                        styles.genderCardText,
                        {
                          color: isSelected ? '#FD4C82' : colors.text,
                          fontWeight: isSelected ? '700' : '500',
                        },
                      ]}
                    >
                      {option}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          {/* Date of Birth with Live Age Badge */}
          <CustomTextInput
            label="Date of birth"
            placeholder="DD/MM/YYYY"
            value={draft.dateOfBirth}
            onChangeText={handleDobChange}
            leftIcon={<Ionicons name="calendar-outline" size={18} color={colors.textMuted} />}
            rightIcon={
              calculatedAge !== null ? (
                <View style={styles.agePill}>
                  <Text style={styles.agePillText}>{calculatedAge} yrs</Text>
                </View>
              ) : undefined
            }
            error={errors.dateOfBirth}
            keyboardType="number-pad"
            maxLength={10}
            containerStyle={styles.fieldSpacing}
          />

          {/* Mobile No. */}
          <CustomTextInput
            label="Mobile no."
            placeholder="E.g. 9876543210"
            value={draft.mobileNo}
            onChangeText={text => {
              updateDraft({ mobileNo: text });
              if (errors.mobileNo) setErrors(prev => ({ ...prev, mobileNo: undefined }));
            }}
            leftIcon={<Ionicons name="call-outline" size={18} color={colors.textMuted} />}
            error={errors.mobileNo}
            keyboardType="phone-pad"
            containerStyle={styles.fieldSpacing}
          />

          {/* E-mail */}
          <CustomTextInput
            label="E-mail"
            placeholder="E.g. ashish@mail.com"
            value={draft.email}
            onChangeText={text => {
              updateDraft({ email: text });
              if (errors.email) setErrors(prev => ({ ...prev, email: undefined }));
            }}
            leftIcon={<Ionicons name="mail-outline" size={18} color={colors.textMuted} />}
            error={errors.email}
            keyboardType="email-address"
            autoCapitalize="none"
            containerStyle={styles.emailSpacing}
          />
        </View>
      </ScreenWrapper>

      <OnboardingStickyFooter
        title="Continue to Career"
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
  sectionBlock: {
    marginBottom: 18,
  },
  sectionLabel: {
    fontSize: 14,
    fontWeight: '500',
    marginBottom: 8,
  },
  chipsScroll: {
    flexDirection: 'row',
    gap: 8,
    paddingVertical: 2,
  },
  chipPill: {
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 18,
    borderWidth: 1,
  },
  chipText: {
    fontSize: 13.5,
    fontWeight: '600',
  },
  formContainer: {
    width: '100%',
  },
  fieldSpacing: {
    marginBottom: 16,
  },
  genderGrid: {
    flexDirection: 'row',
    gap: 12,
  },
  genderCard: {
    flex: 1,
    height: 50,
    borderRadius: 14,
    borderWidth: 1.5,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  genderCardText: {
    fontSize: 15,
  },
  agePill: {
    backgroundColor: 'rgba(253, 76, 130, 0.14)',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 10,
  },
  agePillText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FD4C82',
  },
  emailSpacing: {
    marginBottom: 8,
  },
});
