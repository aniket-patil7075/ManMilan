import React, { useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/theme';
import { useAppStore } from '@/store/useAppStore';
import { useAuthStore } from '@/store/useAuthStore';
import { authApi } from '@/services/api/manmilanApi';
import { useOnboardingDraftStore } from '@/features/profile/store/useOnboardingDraftStore';
import { ScreenWrapper } from '@/components/common/ScreenWrapper';
import { CustomTextInput } from '@/components/inputs/CustomTextInput';
import { CustomButton } from '@/components/buttons/CustomButton';
import { SocialLoginButtons } from '../components/SocialLoginButtons';

export interface LoginScreenProps {
  onSignUpPress?: () => void;
  onForgotPasswordPress?: () => void;
  onLoginSuccess?: () => void;
}

export const LoginScreen: React.FC<LoginScreenProps> = ({
  onSignUpPress,
  onForgotPasswordPress,
  onLoginSuccess,
}) => {
  const router = useRouter();
  const { colors, isDark } = useTheme();
  const setOnboarded = useAppStore(state => state.setOnboarded);
  const setAuth = useAuthStore(state => state.setAuth);
  const updateDraft = useOnboardingDraftStore(state => state.updateDraft);

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');

  const [errors, setErrors] = useState<{
    identifier?: string;
    password?: string;
  }>({});

  const [isLoading, setIsLoading] = useState(false);

  const validateForm = (): boolean => {
    const newErrors: typeof errors = {};

    if (!identifier.trim()) {
      newErrors.identifier = 'Phone number or Email is required.';
    }

    if (!password) {
      newErrors.password = 'Password is required.';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSignIn = async () => {
    if (!validateForm()) return;

    setIsLoading(true);
    try {
      const session = await authApi.login({
        identifier: identifier.trim(),
        password,
      });

      await setAuth(
        session.accessToken,
        {
          id: session.user.id,
          email: session.user.email ?? undefined,
          phone: session.user.phone ?? undefined,
          name: session.user.profile?.displayName || session.user.profile?.fullName,
          role: session.user.role,
          isVerified: session.user.isVerified,
        },
        session.refreshToken
      );

      if (session.user.profile) {
        updateDraft({
          fullName: session.user.profile.fullName,
          displayName: session.user.profile.displayName,
          gender: session.user.profile.gender,
          dateOfBirth: session.user.profile.dateOfBirth || '',
          email: session.user.email || '',
          mobileNo: session.user.phone || '',
          highestDegree: session.user.profile.highestDegree || '',
          occupation: session.user.profile.occupation || '',
          employedIn: session.user.profile.employedIn || '',
          annualIncome: session.user.profile.annualIncome || '',
          workLocation: session.user.profile.workLocation || '',
          maritalStatus: session.user.profile.maritalStatus || 'Never Married',
          height: session.user.profile.height || '',
          religion: session.user.profile.religion || '',
          motherTongue: session.user.profile.motherTongue || '',
          diet: session.user.profile.diet || 'Vegetarian',
          currentCity: session.user.profile.currentCity || '',
          bio: session.user.profile.bio || '',
          interests: session.user.profile.interests || [],
          profileImageUri: session.user.profile.avatarUrl || null,
        });
      }

      await setOnboarded(true);
      if (onLoginSuccess) {
        onLoginSuccess();
      } else {
        router.replace('/(tabs)' as never);
      }
    } catch (error) {
      const msg =
        (error as { message?: string })?.message || 'Unable to sign in. Please try again.';
      Alert.alert('Sign In Failed', msg);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSignUp = () => {
    if (onSignUpPress) {
      onSignUpPress();
    } else {
      router.push('/(auth)/register');
    }
  };

  const handleForgotPassword = () => {
    if (onForgotPasswordPress) {
      onForgotPasswordPress();
    } else {
      Alert.alert(
        'Forgot Password',
        'Password recovery options will be available in the next release.'
      );
    }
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

      {/* Branded Hero Title Section */}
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
          <Ionicons name="heart" size={22} color="#FD4C82" />
        </View>
        <Text style={[styles.title, { color: colors.text }]}>Hello Again!</Text>
        <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
          {"Welcome back, you've been missed."}
        </Text>
      </View>

      {/* Form Section */}
      <View style={styles.formContainer}>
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
          placeholder="Enter your password"
          value={password}
          onChangeText={text => {
            setPassword(text);
            if (errors.password) setErrors(prev => ({ ...prev, password: undefined }));
          }}
          leftIcon={<Ionicons name="lock-closed-outline" size={18} color={colors.textMuted} />}
          error={errors.password}
          secureTextEntry
          showPasswordToggle
          containerStyle={styles.passwordSpacing}
        />

        {/* Forgot Password Link */}
        <View style={styles.forgotPasswordContainer}>
          <Pressable onPress={handleForgotPassword} hitSlop={8}>
            <Text style={styles.forgotPasswordText}>Forgot Password?</Text>
          </Pressable>
        </View>

        {/* Primary Sign In Button */}
        <CustomButton
          title="Sign in"
          onPress={handleSignIn}
          loading={isLoading}
          size="lg"
          style={styles.signInButton}
          textStyle={styles.signInButtonText}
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

        {/* Footer: Don't have an account? Sign up */}
        <View style={styles.footerRow}>
          <Text style={[styles.footerText, { color: colors.textSecondary }]}>
            {"Don't have an account? "}
          </Text>
          <Pressable onPress={handleSignUp} hitSlop={8}>
            <Text style={styles.signUpLink}>Sign up</Text>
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
    marginBottom: 28,
  },
  brandBadge: {
    width: 48,
    height: 48,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    letterSpacing: -0.3,
    marginBottom: 6,
  },
  subtitle: {
    fontSize: 16,
    lineHeight: 23,
    fontWeight: '400',
  },
  formContainer: {
    width: '100%',
  },
  inputSpacing: {
    marginBottom: 18,
  },
  passwordSpacing: {
    marginBottom: 12,
  },
  forgotPasswordContainer: {
    alignItems: 'flex-end',
    marginBottom: 26,
  },
  forgotPasswordText: {
    fontSize: 13.5,
    fontWeight: '600',
    color: '#FD4C82',
  },
  signInButton: {
    backgroundColor: '#FD4C82',
    borderColor: '#FD4C82',
    borderRadius: 14,
    height: 52,
    marginBottom: 30,
    shadowColor: '#FD4C82',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 4,
  },
  signInButtonText: {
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
    marginTop: 36,
    marginBottom: 12,
  },
  footerText: {
    fontSize: 14,
  },
  signUpLink: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FD4C82',
  },
});
