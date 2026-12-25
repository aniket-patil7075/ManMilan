import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/theme';
import { StepIndicatorDots } from './StepIndicatorDots';

export interface OnboardingStepHeaderProps {
  currentStep: number;
  totalSteps?: number;
  title: string;
  subtitle: string;
  iconName: keyof typeof Ionicons.glyphMap;
  onBackPress: () => void;
  onSkipPress?: () => void;
  skipLabel?: string;
}

export const OnboardingStepHeader: React.FC<OnboardingStepHeaderProps> = ({
  currentStep,
  totalSteps = 4,
  title,
  subtitle,
  iconName,
  onBackPress,
  onSkipPress,
  skipLabel = 'Skip',
}) => {
  const { colors, isDark } = useTheme();

  return (
    <View style={styles.wrapper}>
      {/* Top Bar: Back Button | Step Progress | Optional Skip */}
      <View style={styles.topNavRow}>
        <Pressable
          onPress={onBackPress}
          hitSlop={10}
          accessibilityRole="button"
          accessibilityLabel="Go back"
          style={({ pressed }) => [
            styles.backButton,
            {
              backgroundColor: isDark ? '#1F1E24' : '#F3F4F6',
              borderColor: isDark ? 'rgba(255, 255, 255, 0.08)' : '#E5E7EB',
              opacity: pressed ? 0.75 : 1,
            },
          ]}
        >
          <Ionicons name="arrow-back" size={20} color={colors.text} />
        </Pressable>

        <View style={styles.stepCenter}>
          <Text style={[styles.stepCounterText, { color: colors.textSecondary }]}>
            STEP {currentStep + 1} OF {totalSteps}
          </Text>
          <StepIndicatorDots total={totalSteps} currentStep={currentStep} />
        </View>

        {onSkipPress ? (
          <Pressable
            onPress={onSkipPress}
            hitSlop={10}
            accessibilityRole="button"
            accessibilityLabel={skipLabel}
            style={({ pressed }) => [
              styles.skipButton,
              {
                backgroundColor: isDark ? 'rgba(253, 76, 130, 0.14)' : '#FFF1F5',
                opacity: pressed ? 0.75 : 1,
              },
            ]}
          >
            <Text style={styles.skipText}>{skipLabel}</Text>
          </Pressable>
        ) : (
          <View style={styles.navPlaceholder} />
        )}
      </View>

      {/* Hero Step Title Block */}
      <View style={styles.heroBlock}>
        <View
          style={[
            styles.iconBadge,
            {
              backgroundColor: isDark ? 'rgba(253, 76, 130, 0.15)' : '#FFF1F5',
              borderColor: isDark ? 'rgba(253, 76, 130, 0.3)' : '#FFE4EC',
            },
          ]}
        >
          <Ionicons name={iconName} size={22} color="#FD4C82" />
        </View>

        <View style={styles.titleTextWrapper}>
          <Text style={[styles.title, { color: colors.text }]}>{title}</Text>
          <Text style={[styles.subtitle, { color: colors.textSecondary }]}>{subtitle}</Text>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    marginBottom: 22,
  },
  topNavRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 4,
    marginBottom: 22,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepCenter: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  stepCounterText: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.8,
  },
  skipButton: {
    minWidth: 58,
    height: 34,
    paddingHorizontal: 12,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  skipText: {
    fontSize: 13.5,
    fontWeight: '700',
    color: '#FD4C82',
  },
  navPlaceholder: {
    width: 40,
  },
  heroBlock: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 14,
  },
  iconBadge: {
    width: 46,
    height: 46,
    borderRadius: 15,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  titleTextWrapper: {
    flex: 1,
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    letterSpacing: -0.3,
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 13.5,
    lineHeight: 19,
  },
});
