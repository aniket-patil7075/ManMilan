import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTheme } from '@/theme';

export interface ProfileSectionHeaderProps {
  title: string;
}

export const ProfileSectionHeader: React.FC<ProfileSectionHeaderProps> = ({ title }) => {
  const { colors } = useTheme();

  return (
    <View style={styles.container}>
      <Text style={[styles.title, { color: colors.text }]}>{title}</Text>
      <View style={styles.accentBar} />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginTop: 20,
    marginBottom: 10,
  },
  title: {
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: -0.2,
  },
  accentBar: {
    width: 28,
    height: 2.5,
    backgroundColor: '#FD4C82',
    borderRadius: 2,
    marginTop: 4,
  },
});
