import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTheme } from '@/theme';

export interface ProfileDetailRowProps {
  label: string;
  value: string;
}

export const ProfileDetailRow: React.FC<ProfileDetailRowProps> = ({ label, value }) => {
  const { colors } = useTheme();

  return (
    <View style={styles.row}>
      <Text style={[styles.label, { color: colors.textSecondary }]}>{label}</Text>
      <Text style={[styles.value, { color: colors.text }]} numberOfLines={2}>
        {value}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingVertical: 7,
  },
  label: {
    width: 115,
    fontSize: 14,
    fontWeight: '400',
  },
  value: {
    flex: 1,
    fontSize: 14.5,
    fontWeight: '500',
    lineHeight: 20,
  },
});
