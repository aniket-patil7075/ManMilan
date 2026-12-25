import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@/theme';
import { CustomButton } from '@/components/buttons/CustomButton';

export interface OnboardingStickyFooterProps {
  title: string;
  onPress: () => void;
  loading?: boolean;
}

/**
 * Persistent bottom action dock shared across all 4 onboarding screens so the
 * primary CTA always stays visible at thumb height.
 */
export const OnboardingStickyFooter: React.FC<OnboardingStickyFooterProps> = ({
  title,
  onPress,
  loading = false,
}) => {
  const insets = useSafeAreaInsets();
  const { colors, isDark } = useTheme();

  return (
    <View
      style={[
        styles.footerDock,
        {
          backgroundColor: colors.background,
          borderTopColor: isDark ? 'rgba(255, 255, 255, 0.08)' : '#F0F0F2',
          paddingBottom: Math.max(insets.bottom, 14) + 4,
        },
      ]}
    >
      <CustomButton
        title={title}
        onPress={onPress}
        loading={loading}
        size="lg"
        style={styles.button}
        textStyle={styles.buttonText}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  footerDock: {
    paddingHorizontal: 22,
    paddingTop: 12,
    borderTopWidth: 1,
  },
  button: {
    backgroundColor: '#FD4C82',
    borderColor: '#FD4C82',
    borderRadius: 14,
    height: 52,
    shadowColor: '#FD4C82',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 4,
  },
  buttonText: {
    fontSize: 16,
    fontWeight: '700',
  },
});
