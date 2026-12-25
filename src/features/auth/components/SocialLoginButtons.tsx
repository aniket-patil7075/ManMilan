import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/theme';

export interface SocialLoginButtonsProps {
  onGooglePress?: () => void;
  onApplePress?: () => void;
  onFacebookPress?: () => void;
}

export const SocialLoginButtons: React.FC<SocialLoginButtonsProps> = ({
  onGooglePress,
  onApplePress,
  onFacebookPress,
}) => {
  const { colors, isDark, borderRadius } = useTheme();
  const buttonBorder = isDark ? colors.border : '#E5E7EB';

  return (
    <View style={styles.container}>
      {/* Google */}
      <Pressable
        onPress={onGooglePress}
        accessibilityRole="button"
        accessibilityLabel="Sign in with Google"
        style={({ pressed }) => [
          styles.socialButton,
          {
            borderRadius: borderRadius.md + 2,
            backgroundColor: colors.surface,
            borderColor: buttonBorder,
            opacity: pressed ? 0.8 : 1,
          },
        ]}
      >
        <Ionicons name="logo-google" size={24} color="#EA4335" />
      </Pressable>

      {/* Apple */}
      <Pressable
        onPress={onApplePress}
        accessibilityRole="button"
        accessibilityLabel="Sign in with Apple"
        style={({ pressed }) => [
          styles.socialButton,
          {
            borderRadius: borderRadius.md + 2,
            backgroundColor: colors.surface,
            borderColor: buttonBorder,
            opacity: pressed ? 0.8 : 1,
          },
        ]}
      >
        <Ionicons name="logo-apple" size={26} color={isDark ? '#FFFFFF' : '#000000'} />
      </Pressable>

      {/* Facebook */}
      <Pressable
        onPress={onFacebookPress}
        accessibilityRole="button"
        accessibilityLabel="Sign in with Facebook"
        style={({ pressed }) => [
          styles.socialButton,
          {
            borderRadius: borderRadius.md + 2,
            backgroundColor: colors.surface,
            borderColor: buttonBorder,
            opacity: pressed ? 0.8 : 1,
          },
        ]}
      >
        <Ionicons name="logo-facebook" size={24} color="#1877F2" />
      </Pressable>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 16,
  },
  socialButton: {
    width: 72,
    height: 52,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
