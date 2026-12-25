import React, { useEffect, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/theme';
import { authApi } from '@/services/api/manmilanApi';
import { ScreenWrapper } from '@/components/common/ScreenWrapper';
import { OtpInput } from '@/components/inputs/OtpInput';
import { CustomButton } from '@/components/buttons/CustomButton';
import { useOnboardingDraftStore } from '@/features/profile/store/useOnboardingDraftStore';

export interface OtpVerificationScreenProps {
  email?: string;
  onVerifySuccess?: () => void;
  onBackPress?: () => void;
  onResendPress?: () => void;
}

const RESEND_COOLDOWN_SECONDS = 30;

export const OtpVerificationScreen: React.FC<OtpVerificationScreenProps> = ({
  email,
  onVerifySuccess,
  onBackPress,
  onResendPress,
}) => {
  const router = useRouter();
  const { colors, isDark } = useTheme();
  const draft = useOnboardingDraftStore(state => state.draft);

  const resolvedContact = email || draft.email || draft.mobileNo || 'ashxxxxx@email.com';

  const [otp, setOtp] = useState('');
  const [error, setError] = useState<string | undefined>();
  const [isVerifying, setIsVerifying] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(RESEND_COOLDOWN_SECONDS);

  useEffect(() => {
    if (secondsLeft <= 0) return;
    const timer = setInterval(() => {
      setSecondsLeft(prev => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [secondsLeft]);

  const handleBack = () => {
    if (onBackPress) {
      onBackPress();
    } else if (router.canGoBack()) {
      router.back();
    } else {
      router.push('/(auth)/register');
    }
  };

  const handleVerify = async () => {
    if (otp.length < 4) {
      setError('Please enter the complete 4-digit code.');
      return;
    }

    setError(undefined);
    setIsVerifying(true);
    try {
      await authApi.verifyOtp({
        identifier: resolvedContact,
        code: otp,
      });

      if (onVerifySuccess) {
        onVerifySuccess();
      } else {
        router.push('/(onboarding)/profile-creation');
      }
    } catch (err) {
      const msg = (err as { message?: string })?.message || 'Invalid or expired verification code.';
      setError(msg);
    } finally {
      setIsVerifying(false);
    }
  };

  const handleResend = async () => {
    if (secondsLeft > 0) return;
    setSecondsLeft(RESEND_COOLDOWN_SECONDS);
    if (onResendPress) {
      onResendPress();
    } else {
      try {
        const res = await authApi.resendOtp({ identifier: resolvedContact });
        Alert.alert(
          'Code Resent',
          res.devOtp
            ? `New OTP sent to ${resolvedContact} (Dev OTP: ${res.devOtp})`
            : `A new verification code has been sent to ${resolvedContact}`
        );
      } catch (err) {
        const msg = (err as { message?: string })?.message || 'Unable to resend verification code.';
        Alert.alert('Resend Failed', msg);
      }
    }
  };

  return (
    <ScreenWrapper
      scrollable
      keyboardAvoiding
      contentContainerStyle={[styles.container, { backgroundColor: colors.background }]}
    >
      {/* Top Navigation Back Arrow */}
      <View style={styles.navRow}>
        <Pressable
          onPress={handleBack}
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
      </View>

      {/* Header Section */}
      <View style={styles.headerContainer}>
        <View
          style={[
            styles.brandBadge,
            {
              backgroundColor: isDark ? 'rgba(253, 76, 130, 0.16)' : '#FFF1F5',
              borderColor: isDark ? 'rgba(253, 76, 130, 0.3)' : '#FFE4EC',
            },
          ]}
        >
          <Ionicons name="shield-checkmark" size={22} color="#FD4C82" />
        </View>
        <Text style={[styles.title, { color: colors.text }]}>Enter Verification Code</Text>
        <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
          We have sent a 4-digit verification code to
        </Text>
        <Text style={[styles.emailText, { color: colors.text }]}>{resolvedContact}</Text>
      </View>

      {/* 4-Digit OTP Input */}
      <View style={styles.otpContainer}>
        <OtpInput
          length={4}
          value={otp}
          onChange={val => {
            setOtp(val);
            if (error) setError(undefined);
          }}
          error={error}
          autoFocus
        />
      </View>

      {/* Primary Action Button */}
      <View style={styles.actionContainer}>
        <CustomButton
          title="Verify & Continue"
          onPress={handleVerify}
          loading={isVerifying}
          size="lg"
          style={styles.verifyButton}
          textStyle={styles.verifyButtonText}
        />

        {/* Resend Code Action with Countdown */}
        <Pressable
          onPress={handleResend}
          disabled={secondsLeft > 0}
          hitSlop={8}
          style={styles.resendButton}
        >
          {secondsLeft > 0 ? (
            <Text style={[styles.resendCountdownText, { color: colors.textSecondary }]}>
              Resend code in <Text style={styles.resendTimerHighlight}>{secondsLeft}s</Text>
            </Text>
          ) : (
            <Text style={styles.resendText}>Resend Code</Text>
          )}
        </Pressable>
      </View>
    </ScreenWrapper>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 24,
    paddingTop: 10,
    paddingBottom: 32,
  },
  navRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 18,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerContainer: {
    marginBottom: 34,
  },
  brandBadge: {
    width: 48,
    height: 48,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  title: {
    fontSize: 26,
    fontWeight: '700',
    letterSpacing: -0.3,
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 14.5,
    lineHeight: 20,
    marginBottom: 4,
  },
  emailText: {
    fontSize: 15,
    fontWeight: '700',
  },
  otpContainer: {
    width: '100%',
    marginBottom: 34,
  },
  actionContainer: {
    width: '100%',
    alignItems: 'center',
  },
  verifyButton: {
    backgroundColor: '#FD4C82',
    borderColor: '#FD4C82',
    borderRadius: 14,
    height: 52,
    marginBottom: 22,
    shadowColor: '#FD4C82',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 4,
  },
  verifyButtonText: {
    fontSize: 16,
    fontWeight: '600',
  },
  resendButton: {
    paddingVertical: 8,
    paddingHorizontal: 16,
  },
  resendCountdownText: {
    fontSize: 14,
  },
  resendTimerHighlight: {
    color: '#FD4C82',
    fontWeight: '700',
  },
  resendText: {
    fontSize: 14.5,
    fontWeight: '700',
    color: '#FD4C82',
  },
});
