import React, { useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/theme';
import { useAuthStore } from '@/store/useAuthStore';
import { authApi } from '@/services/api/manmilanApi';
import { ScreenWrapper } from '@/components/common/ScreenWrapper';
import { CustomTextInput } from '@/components/inputs/CustomTextInput';
import { CustomCheckbox } from '@/components/inputs/CustomCheckbox';
import { CustomButton } from '@/components/buttons/CustomButton';
import { useOnboardingDraftStore } from '@/features/profile/store/useOnboardingDraftStore';
import { SocialLoginButtons } from '../components/SocialLoginButtons';

export interface RegisterScreenProps {
  onSignInPress?: () => void;
  onSignUpSuccess?: () => void;
}

export const RegisterScreen: React.FC<RegisterScreenProps> = ({
  onSignInPress,
  onSignUpSuccess,
}) => {
  const router = useRouter();
  const { ref: initialReferralParam } = useLocalSearchParams<{ ref?: string }>();
  const { colors, isDark } = useTheme();
  const updateDraft = useOnboardingDraftStore(state => state.updateDraft);
  const setAuth = useAuthStore(state => state.setAuth);

  const [fullName, setFullName] = useState('');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [referralCodeOverride, setReferralCodeOverride] = useState<string | null>(null);
  const referralCode =
    referralCodeOverride ??
    (typeof initialReferralParam === 'string' ? initialReferralParam.trim().toUpperCase() : '');
  const [agreedToTerms, setAgreedToTerms] = useState(false);

  const [errors, setErrors] = useState<{
    fullName?: string;
    identifier?: string;
    password?: string;
    agreedToTerms?: string;
  }>({});

  const [isLoading, setIsLoading] = useState(false);

  const validateForm = (): boolean => {
    const newErrors: typeof errors = {};

    if (!fullName.trim()) {
      newErrors.fullName = 'Full Name is required.';
    }

    if (!identifier.trim()) {
      newErrors.identifier = 'Phone number or Email is required.';
    }

    if (!password) {
      newErrors.password = 'Password is required.';
    } else if (password.length < 6) {
      newErrors.password = 'Password must be at least 6 characters.';
    }

    if (!agreedToTerms) {
      newErrors.agreedToTerms = 'You must agree to the Terms of use and Privacy Policy.';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSignUp = async () => {
    if (!validateForm()) return;

    const trimmedName = fullName.trim();
    const trimmedId = identifier.trim();
    const isEmail = trimmedId.includes('@');

    updateDraft({
      fullName: trimmedName,
      displayName: trimmedName,
      ...(isEmail ? { email: trimmedId } : { mobileNo: trimmedId }),
    });

    setIsLoading(true);
    try {
      const trimmedReferral = referralCode.trim().toUpperCase();
      const session = await authApi.register({
        fullName: trimmedName,
        identifier: trimmedId,
        password,
        ...(trimmedReferral ? { referralCode: trimmedReferral } : {}),
      });

      await setAuth(
        session.accessToken,
        {
          id: session.user.id,
          email: session.user.email ?? undefined,
          phone: session.user.phone ?? undefined,
          name: trimmedName,
          role: session.user.role,
          isVerified: session.user.isVerified,
        },
        session.refreshToken
      );

      if (session.devOtp) {
        Alert.alert('Verification Code (Dev)', `Use OTP code: ${session.devOtp}`);
      }

      if (onSignUpSuccess) {
        onSignUpSuccess();
      } else {
        router.push('/(auth)/verify-otp');
      }
    } catch (error) {
      const msg =
        (error as { message?: string })?.message || 'Unable to create account. Please try again.';
      Alert.alert('Registration Failed', msg);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSignIn = () => {
    if (onSignInPress) {
      onSignInPress();
    } else {
      router.push('/(auth)/login');
    }
  };

  const handleOpenTerms = () => {
    Alert.alert('Terms of Use', 'Terms of Use modal or web view.');
  };

  const handleOpenPrivacy = () => {
    Alert.alert('Privacy Policy', 'Privacy Policy modal or web view.');
  };

  return (
    <ScreenWrapper
      scrollable
      keyboardAvoiding
      contentContainerStyle={[styles.container, { backgroundColor: colors.background }]}
    >
      {/* Top Navigation Row */}
      <View style={styles.topRow}>
        {router.canGoBack() ? (
          <Pressable
            onPress={() => router.back()}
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
        ) : (
          <View style={styles.backPlaceholder} />
        )}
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
          <Ionicons name="sparkles" size={22} color="#FD4C82" />
        </View>
        <Text style={[styles.title, { color: colors.text }]}>Create an account</Text>
        <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
          Begin your journey toward finding your life partner.
        </Text>
      </View>

      {/* Input Fields */}
      <View style={styles.formContainer}>
        <CustomTextInput
          label="Full Name"
          placeholder="Ashish Singh"
          value={fullName}
          onChangeText={text => {
            setFullName(text);
            if (errors.fullName) setErrors(prev => ({ ...prev, fullName: undefined }));
          }}
          leftIcon={<Ionicons name="person-outline" size={18} color={colors.textMuted} />}
          error={errors.fullName}
          autoCapitalize="words"
          containerStyle={styles.inputSpacing}
        />

        <CustomTextInput
          label="Phone no. / E-mail"
          placeholder="ashish@mail.com"
          value={identifier}
          onChangeText={text => {
            setIdentifier(text);
            if (errors.identifier) setErrors(prev => ({ ...prev, identifier: undefined }));
          }}
          leftIcon={<Ionicons name="mail-outline" size={18} color={colors.textMuted} />}
          error={errors.identifier}
          autoCapitalize="none"
          keyboardType="email-address"
          containerStyle={styles.inputSpacing}
        />

        <CustomTextInput
          label="Password"
          placeholder="Minimum 6 characters"
          value={password}
          onChangeText={text => {
            setPassword(text);
            if (errors.password) setErrors(prev => ({ ...prev, password: undefined }));
          }}
          leftIcon={<Ionicons name="lock-closed-outline" size={18} color={colors.textMuted} />}
          error={errors.password}
          secureTextEntry
          showPasswordToggle
          containerStyle={styles.inputSpacing}
        />

        <CustomTextInput
          label="Referral Code (Optional)"
          placeholder="e.g. MM8X4K2P"
          value={referralCode}
          onChangeText={text => setReferralCodeOverride(text.toUpperCase())}
          leftIcon={<Ionicons name="gift-outline" size={18} color={colors.textMuted} />}
          autoCapitalize="characters"
          maxLength={24}
          containerStyle={styles.inputSpacing}
        />

        {/* Terms of Use & Privacy Policy Checkbox */}
        <View style={styles.termsWrapper}>
          <CustomCheckbox
            checked={agreedToTerms}
            onChange={checked => {
              setAgreedToTerms(checked);
              if (errors.agreedToTerms) setErrors(prev => ({ ...prev, agreedToTerms: undefined }));
            }}
          >
            <Text style={[styles.termsText, { color: colors.textSecondary }]}>
              I agree to the{' '}
              <Text style={styles.termsLink} onPress={handleOpenTerms}>
                Terms of use
              </Text>{' '}
              and{' '}
              <Text style={styles.termsLink} onPress={handleOpenPrivacy}>
                Privacy Policy
              </Text>
            </Text>
          </CustomCheckbox>

          {errors.agreedToTerms ? (
            <Text style={[styles.errorText, { color: colors.error }]}>{errors.agreedToTerms}</Text>
          ) : null}
        </View>

        {/* Primary Action Button */}
        <CustomButton
          title="Sign up"
          onPress={handleSignUp}
          loading={isLoading}
          size="lg"
          style={styles.signUpButton}
          textStyle={styles.signUpButtonText}
        />

        {/* Divider */}
        <View style={styles.dividerRow}>
          <View style={[styles.dividerLine, { backgroundColor: colors.divider }]} />
          <Text style={[styles.dividerText, { color: colors.textSecondary }]}>
            Or Continue with
          </Text>
          <View style={[styles.dividerLine, { backgroundColor: colors.divider }]} />
        </View>

        {/* Social Login Buttons */}
        <SocialLoginButtons
          onGooglePress={() => {}}
          onApplePress={() => {}}
          onFacebookPress={() => {}}
        />

        {/* Footer: Already have an account? Sign in */}
        <View style={styles.footerRow}>
          <Text style={[styles.footerText, { color: colors.textSecondary }]}>
            Already have an account?{' '}
          </Text>
          <Pressable onPress={handleSignIn} hitSlop={8}>
            <Text style={styles.signInLink}>Sign in</Text>
          </Pressable>
        </View>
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
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 14,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backPlaceholder: {
    height: 40,
  },
  headerContainer: {
    marginBottom: 24,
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
    fontSize: 27,
    fontWeight: '700',
    letterSpacing: -0.3,
    marginBottom: 6,
  },
  subtitle: {
    fontSize: 15,
    lineHeight: 21,
  },
  formContainer: {
    width: '100%',
  },
  inputSpacing: {
    marginBottom: 16,
  },
  termsWrapper: {
    marginTop: 4,
    marginBottom: 22,
  },
  termsText: {
    fontSize: 13,
    lineHeight: 18,
  },
  termsLink: {
    color: '#FD4C82',
    fontWeight: '600',
  },
  errorText: {
    fontSize: 12,
    marginTop: 6,
    marginLeft: 28,
  },
  signUpButton: {
    backgroundColor: '#FD4C82',
    borderColor: '#FD4C82',
    borderRadius: 14,
    height: 52,
    marginBottom: 28,
    shadowColor: '#FD4C82',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 4,
  },
  signUpButtonText: {
    fontSize: 16,
    fontWeight: '600',
  },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 24,
  },
  dividerLine: {
    flex: 1,
    height: 1,
  },
  dividerText: {
    paddingHorizontal: 14,
    fontSize: 13,
    fontWeight: '400',
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 32,
    marginBottom: 12,
  },
  footerText: {
    fontSize: 14,
  },
  signInLink: {
    fontSize: 14,
    color: '#FD4C82',
    fontWeight: '700',
  },
});
