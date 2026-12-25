import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/theme';
import { ScreenWrapper } from '@/components/common/ScreenWrapper';
import { CustomSelectField } from '@/components/inputs/CustomSelectField';
import { OnboardingStepHeader } from '../components/OnboardingStepHeader';
import { OnboardingStickyFooter } from '../components/OnboardingStickyFooter';
import { useOnboardingDraftStore } from '../store/useOnboardingDraftStore';

export interface ProfileCreationStep2ScreenProps {
  onContinuePress?: () => void;
  onBackPress?: () => void;
}

const DEGREE_OPTIONS = [
  'B.Tech / B.E.',
  'M.Tech / M.E.',
  'BCA / MCA',
  'B.Sc / M.Sc',
  'B.Com / M.Com',
  'BBA / MBA',
  'MBBS / MD',
  'CA / CS',
  'PhD / Doctorate',
  'Diploma / Other',
];

const OCCUPATION_OPTIONS = [
  'Software Professional',
  'Doctor / Healthcare',
  'Engineer',
  'Finance / Banking',
  'Business / Entrepreneur',
  'Manager / Consultant',
  'Civil Services / Govt',
  'Teacher / Academic',
  'Other',
];

const EMPLOYED_IN_OPTIONS = [
  'Private Sector',
  'Govt / Public',
  'Business',
  'Defense',
  'Not Working',
];

const ANNUAL_INCOME_OPTIONS = [
  'Under ₹3 Lakhs',
  '₹3 - 5 Lakhs',
  '₹5 - 10 Lakhs',
  '₹10 - 15 Lakhs',
  '₹15 - 25 Lakhs',
  '₹25 - 50 Lakhs',
  '₹50 Lakhs - 1 Crore',
  'Above ₹1 Crore',
];

const WORK_LOCATION_OPTIONS = [
  'Mumbai',
  'Bangalore',
  'Delhi NCR',
  'Hyderabad',
  'Pune',
  'Chennai',
  'Kolkata',
  'Ahmedabad',
  'USA / Canada / Abroad',
  'Other',
];

export const ProfileCreationStep2Screen: React.FC<ProfileCreationStep2ScreenProps> = ({
  onContinuePress,
  onBackPress,
}) => {
  const router = useRouter();
  const { colors, isDark } = useTheme();
  const { draft, updateDraft } = useOnboardingDraftStore();

  const [errors, setErrors] = useState<{
    highestDegree?: string;
    occupation?: string;
    employedIn?: string;
    annualIncome?: string;
    workLocation?: string;
  }>({});

  const [isLoading, setIsLoading] = useState(false);

  const handleBack = () => {
    if (onBackPress) {
      onBackPress();
    } else if (router.canGoBack()) {
      router.back();
    } else {
      router.push('/(onboarding)/profile-creation');
    }
  };

  const validateForm = (): boolean => {
    const newErrors: typeof errors = {};

    if (!draft.highestDegree) {
      newErrors.highestDegree = 'Please select highest degree.';
    }

    if (!draft.occupation) {
      newErrors.occupation = 'Please select occupation.';
    }

    if (!draft.employedIn) {
      newErrors.employedIn = 'Please select employment sector.';
    }

    if (!draft.annualIncome) {
      newErrors.annualIncome = 'Please select annual income.';
    }

    if (!draft.workLocation) {
      newErrors.workLocation = 'Please select work location.';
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
        router.push('/(onboarding)/profile-step3' as never);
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
          currentStep={1}
          totalSteps={4}
          title="Education & Career"
          subtitle="Share your qualification and work details for better matches."
          iconName="briefcase-outline"
          onBackPress={handleBack}
        />

        {/* Form Fields */}
        <View style={styles.formContainer}>
          <CustomSelectField
            label="Highest Degree"
            placeholder="Select degree"
            value={draft.highestDegree}
            options={DEGREE_OPTIONS}
            leftIcon={<Ionicons name="school-outline" size={18} color={colors.textMuted} />}
            onSelect={val => {
              updateDraft({ highestDegree: val });
              if (errors.highestDegree) setErrors(prev => ({ ...prev, highestDegree: undefined }));
            }}
            error={errors.highestDegree}
            containerStyle={styles.fieldSpacing}
          />

          <CustomSelectField
            label="Occupation"
            placeholder="Select profession"
            value={draft.occupation}
            options={OCCUPATION_OPTIONS}
            leftIcon={<Ionicons name="briefcase-outline" size={18} color={colors.textMuted} />}
            onSelect={val => {
              updateDraft({ occupation: val });
              if (errors.occupation) setErrors(prev => ({ ...prev, occupation: undefined }));
            }}
            error={errors.occupation}
            containerStyle={styles.fieldSpacing}
          />

          {/* Employed In Quick Chips */}
          <View style={styles.fieldSpacing}>
            <Text
              style={[styles.sectionLabel, { color: isDark ? colors.textSecondary : '#374151' }]}
            >
              Employed In
            </Text>
            <View style={styles.chipWrap}>
              {EMPLOYED_IN_OPTIONS.map(sector => {
                const isSelected = draft.employedIn === sector;
                return (
                  <Pressable
                    key={sector}
                    onPress={() => {
                      updateDraft({ employedIn: sector });
                      if (errors.employedIn)
                        setErrors(prev => ({ ...prev, employedIn: undefined }));
                    }}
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
                      {sector}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
            {errors.employedIn ? (
              <Text style={[styles.errorText, { color: colors.error }]}>{errors.employedIn}</Text>
            ) : null}
          </View>

          <CustomSelectField
            label="Annual Income"
            placeholder="Select income bracket"
            value={draft.annualIncome}
            options={ANNUAL_INCOME_OPTIONS}
            leftIcon={<Ionicons name="wallet-outline" size={18} color={colors.textMuted} />}
            onSelect={val => {
              updateDraft({ annualIncome: val });
              if (errors.annualIncome) setErrors(prev => ({ ...prev, annualIncome: undefined }));
            }}
            error={errors.annualIncome}
            containerStyle={styles.fieldSpacing}
          />

          <CustomSelectField
            label="Work Location"
            placeholder="Select city"
            value={draft.workLocation}
            options={WORK_LOCATION_OPTIONS}
            leftIcon={<Ionicons name="location-outline" size={18} color={colors.textMuted} />}
            onSelect={val => {
              updateDraft({ workLocation: val });
              if (errors.workLocation) setErrors(prev => ({ ...prev, workLocation: undefined }));
            }}
            error={errors.workLocation}
            containerStyle={styles.locationSpacing}
          />
        </View>
      </ScreenWrapper>

      <OnboardingStickyFooter
        title="Continue to Lifestyle"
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
  errorText: {
    fontSize: 12,
    marginTop: 6,
  },
  locationSpacing: {
    marginBottom: 8,
  },
});
