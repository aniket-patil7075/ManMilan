import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useTheme } from '@/theme';

export interface MatchesHeaderProps {
  title?: string;
  onFilterPress?: () => void;
}

export const MatchesHeader: React.FC<MatchesHeaderProps> = ({
  title = 'Matches',
  onFilterPress,
}) => {
  const { colors, isDark } = useTheme();

  return (
    <View style={styles.container}>
      <Text style={[styles.title, { color: colors.text }]}>{title}</Text>
      <Pressable
        onPress={onFilterPress}
        hitSlop={8}
        accessibilityRole="button"
        accessibilityLabel="Filter matches"
        style={({ pressed }) => [
          styles.filterButton,
          {
            backgroundColor: colors.surface,
            borderColor: isDark ? colors.border : '#E5E7EB',
            opacity: pressed ? 0.75 : 1,
          },
        ]}
      >
        <MaterialCommunityIcons name="tune-vertical" size={20} color="#FD4C82" />
      </Pressable>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 8,
    paddingBottom: 14,
  },
  title: {
    fontSize: 26,
    fontWeight: '700',
    letterSpacing: -0.3,
  },
  filterButton: {
    width: 40,
    height: 40,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
