import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useTheme } from '@/theme';

export interface MatchesHeaderProps {
  title?: string;
  subtitle?: string;
  hasActiveFilter?: boolean;
  onShortlistPress?: () => void;
  onFilterPress?: () => void;
}

export const MatchesHeader: React.FC<MatchesHeaderProps> = ({
  title = 'Matches',
  subtitle,
  hasActiveFilter = false,
  onShortlistPress,
  onFilterPress,
}) => {
  const { colors, isDark } = useTheme();

  return (
    <View style={styles.container}>
      <View style={styles.titleBlock}>
        <Text style={[styles.title, { color: colors.text }]}>{title}</Text>
        {subtitle ? (
          <Text style={[styles.subtitle, { color: colors.textSecondary }]} numberOfLines={1}>
            {subtitle}
          </Text>
        ) : null}
      </View>

      <View style={styles.actionsRow}>
        {onShortlistPress ? (
          <Pressable
            onPress={onShortlistPress}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel="Shortlisted profiles"
            style={({ pressed }) => [
              styles.iconButton,
              {
                backgroundColor: isDark ? '#1A1921' : '#FFFFFF',
                borderColor: isDark ? 'rgba(255, 255, 255, 0.1)' : '#E5E7EB',
                opacity: pressed ? 0.75 : 1,
              },
            ]}
          >
            <Ionicons name="bookmark-outline" size={19} color={colors.text} />
          </Pressable>
        ) : null}

        <Pressable
          onPress={onFilterPress}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel="Filter matches"
          style={({ pressed }) => [
            styles.iconButton,
            {
              backgroundColor: isDark ? '#1A1921' : '#FFFFFF',
              borderColor: isDark ? 'rgba(255, 255, 255, 0.1)' : '#E5E7EB',
              opacity: pressed ? 0.75 : 1,
            },
          ]}
        >
          <MaterialCommunityIcons name="tune-vertical" size={20} color="#FD4C82" />
          {hasActiveFilter ? <View style={styles.filterDot} /> : null}
        </Pressable>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 6,
    paddingBottom: 12,
  },
  titleBlock: {
    flex: 1,
    paddingRight: 12,
  },
  title: {
    fontSize: 26,
    fontWeight: '800',
    letterSpacing: -0.4,
  },
  subtitle: {
    fontSize: 12.5,
    fontWeight: '500',
    marginTop: 2,
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  iconButton: {
    width: 42,
    height: 42,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  filterDot: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: '#FD4C82',
  },
});
