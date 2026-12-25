import React from 'react';
import { Pressable, StyleProp, StyleSheet, Text, TextStyle, View, ViewStyle } from 'react-native';
import { useTheme } from '@/theme';

export interface CustomRadioButtonProps {
  selected: boolean;
  onSelect: () => void;
  label?: string;
  disabled?: boolean;
  color?: string;
  style?: StyleProp<ViewStyle>;
  labelStyle?: StyleProp<TextStyle>;
}

export const CustomRadioButton: React.FC<CustomRadioButtonProps> = ({
  selected,
  onSelect,
  label,
  disabled = false,
  color,
  style,
  labelStyle,
}) => {
  const { colors, spacing, borderRadius, typography } = useTheme();

  const activeColor = color || colors.primary;

  return (
    <Pressable
      onPress={() => !disabled && onSelect()}
      disabled={disabled}
      accessibilityRole="radio"
      accessibilityState={{ selected, disabled }}
      style={[styles.container, { opacity: disabled ? 0.5 : 1 }, style]}
    >
      <View
        style={[
          styles.outerCircle,
          {
            borderRadius: borderRadius.full,
            borderColor: activeColor,
            backgroundColor: colors.surface,
          },
        ]}
      >
        {selected ? (
          <View
            style={[
              styles.innerDot,
              {
                borderRadius: borderRadius.full,
                backgroundColor: activeColor,
              },
            ]}
          />
        ) : null}
      </View>
      {label ? (
        <Text
          style={[
            typography.body1,
            { color: colors.textSecondary, marginLeft: spacing.sm, fontSize: 15 },
            labelStyle,
          ]}
        >
          {label}
        </Text>
      ) : null}
    </Pressable>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  outerCircle: {
    width: 20,
    height: 20,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  innerDot: {
    width: 10,
    height: 10,
  },
});
