import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTheme } from '@/theme';

export interface InterestChipProps {
  label: string;
  backgroundColor: string;
  textColor?: string;
  iconName?: string;
}

export const InterestChip: React.FC<InterestChipProps> = ({
  label,
  backgroundColor,
  textColor = '#374151',
}) => {
  const { isDark, colors } = useTheme();

  return (
    <View
      style={[
        styles.chip,
        {
          backgroundColor: isDark ? 'rgba(255, 255, 255, 0.08)' : backgroundColor,
          borderColor: isDark ? colors.borderSubtle : 'transparent',
          borderWidth: isDark ? 1 : 0,
        },
      ]}
    >
      <Text style={[styles.label, { color: isDark ? colors.text : textColor }]}>{label}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  chip: {
    paddingHorizontal: 20,
    paddingVertical: 9,
    borderRadius: 20,
    alignSelf: 'flex-start',
  },
  label: {
    fontSize: 14,
    fontWeight: '500',
    letterSpacing: -0.1,
  },
});
