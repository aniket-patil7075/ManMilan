import React from 'react';
import { Pressable, StyleProp, StyleSheet, Text, TextStyle, View, ViewStyle } from 'react-native';
import { useTheme } from '@/theme';
import { InlineButtonSkeleton } from '@/components/loaders/SkeletonLoader';

export type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';
export type ButtonSize = 'sm' | 'md' | 'lg';

export interface CustomButtonProps {
  title: string;
  onPress: () => void;
  variant?: ButtonVariant;
  size?: ButtonSize;
  disabled?: boolean;
  loading?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
  accessibilityLabel?: string;
  fullWidth?: boolean;
}

export const CustomButton: React.FC<CustomButtonProps> = ({
  title,
  onPress,
  variant = 'primary',
  size = 'md',
  disabled = false,
  loading = false,
  leftIcon,
  rightIcon,
  style,
  textStyle,
  accessibilityLabel,
  fullWidth = true,
}) => {
  const { colors, spacing, borderRadius, typography } = useTheme();

  const isInteractive = !disabled && !loading;

  // Resolve styles based on variant
  const getVariantStyles = (): { container: ViewStyle; text: TextStyle; loaderColor: string } => {
    switch (variant) {
      case 'secondary':
        return {
          container: {
            backgroundColor: colors.secondary,
            borderColor: colors.secondary,
          },
          text: {
            color: colors.textInverse,
          },
          loaderColor: colors.textInverse,
        };
      case 'outline':
        return {
          container: {
            backgroundColor: 'transparent',
            borderColor: colors.border,
            borderWidth: 1.5,
          },
          text: {
            color: colors.text,
          },
          loaderColor: colors.primary,
        };
      case 'ghost':
        return {
          container: {
            backgroundColor: 'transparent',
            borderColor: 'transparent',
          },
          text: {
            color: colors.primary,
          },
          loaderColor: colors.primary,
        };
      case 'danger':
        return {
          container: {
            backgroundColor: colors.error,
            borderColor: colors.error,
          },
          text: {
            color: colors.textInverse,
          },
          loaderColor: colors.textInverse,
        };
      case 'primary':
      default:
        return {
          container: {
            backgroundColor: colors.primary,
            borderColor: colors.primary,
          },
          text: {
            color: colors.textInverse,
          },
          loaderColor: colors.textInverse,
        };
    }
  };

  // Resolve styles based on size
  const getSizeStyles = (): { container: ViewStyle; text: TextStyle } => {
    switch (size) {
      case 'sm':
        return {
          container: {
            paddingVertical: spacing.xs + 2,
            paddingHorizontal: spacing.md,
            minHeight: 36,
          },
          text: {
            ...typography.buttonSmall,
          },
        };
      case 'lg':
        return {
          container: {
            paddingVertical: spacing.md,
            paddingHorizontal: spacing.xl,
            minHeight: 54,
          },
          text: {
            ...typography.button,
            fontSize: 18,
          },
        };
      case 'md':
      default:
        return {
          container: {
            paddingVertical: spacing.sm + 4,
            paddingHorizontal: spacing.lg,
            minHeight: 46,
          },
          text: {
            ...typography.button,
          },
        };
    }
  };

  const variantStyles = getVariantStyles();
  const sizeStyles = getSizeStyles();

  return (
    <Pressable
      onPress={onPress}
      disabled={!isInteractive}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel || title}
      accessibilityState={{ disabled: !isInteractive, busy: loading }}
      style={({ pressed }) => [
        styles.base,
        {
          borderRadius: borderRadius.md,
          width: fullWidth ? '100%' : 'auto',
          opacity: disabled ? 0.5 : pressed ? 0.8 : 1,
        },
        variantStyles.container,
        sizeStyles.container,
        style,
      ]}
    >
      {loading ? (
        <InlineButtonSkeleton
          tone={variant === 'outline' || variant === 'ghost' ? 'accent' : 'onPrimary'}
        />
      ) : (
        <View style={styles.contentRow}>
          {leftIcon ? <View style={{ marginRight: spacing.sm }}>{leftIcon}</View> : null}
          <Text style={[variantStyles.text, sizeStyles.text, textStyle]} numberOfLines={1}>
            {title}
          </Text>
          {rightIcon ? <View style={{ marginLeft: spacing.sm }}>{rightIcon}</View> : null}
        </View>
      )}
    </Pressable>
  );
};

const styles = StyleSheet.create({
  base: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  contentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
