import React from 'react';
import { StyleSheet, Text, View, ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/theme';
import { CustomButton } from '@/components/buttons/CustomButton';

export interface EmptyStateProps {
  title: string;
  description?: string;
  iconName?: keyof typeof Ionicons.glyphMap;
  customIcon?: React.ReactNode;
  actionTitle?: string;
  onActionPress?: () => void;
  style?: ViewStyle;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  title,
  description,
  iconName = 'file-tray-outline',
  customIcon,
  actionTitle,
  onActionPress,
  style,
}) => {
  const { colors, spacing, typography } = useTheme();

  return (
    <View style={[styles.container, { padding: spacing.xl }, style]}>
      <View
        style={[
          styles.iconCircle,
          {
            backgroundColor: colors.primaryLight,
            marginBottom: spacing.md,
          },
        ]}
      >
        {customIcon ? customIcon : <Ionicons name={iconName} size={36} color={colors.primary} />}
      </View>

      <Text
        style={[
          typography.h3,
          { color: colors.text, textAlign: 'center', marginBottom: spacing.xs },
        ]}
      >
        {title}
      </Text>

      {description ? (
        <Text
          style={[
            typography.body2,
            { color: colors.textSecondary, textAlign: 'center', marginBottom: spacing.lg },
          ]}
        >
          {description}
        </Text>
      ) : null}

      {actionTitle && onActionPress ? (
        <CustomButton
          title={actionTitle}
          onPress={onActionPress}
          size="sm"
          fullWidth={false}
          style={{ minWidth: 140, marginTop: spacing.sm }}
        />
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    flex: 1,
  },
  iconCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
