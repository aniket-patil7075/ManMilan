import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Image, ImageSource } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/theme';
import { LOGGED_IN_USER_PHOTO } from '@/constants';

export interface HomeHeaderProps {
  userName?: string;
  subtitle?: string;
  avatarUri?: string;
  avatarSource?: ImageSource | number | string;
  onAvatarPress?: () => void;
  onNotificationPress?: () => void;
  onFilterPress?: () => void;
  hasUnreadNotifications?: boolean;
}

export const HomeHeader: React.FC<HomeHeaderProps> = ({
  userName = 'Ashish',
  subtitle,
  avatarUri,
  avatarSource,
  onAvatarPress,
  onNotificationPress,
  onFilterPress,
  hasUnreadNotifications = true,
}) => {
  const { colors, isDark } = useTheme();

  const resolvedAvatar =
    avatarSource || (avatarUri ? { uri: avatarUri } : { uri: LOGGED_IN_USER_PHOTO });

  return (
    <View style={styles.container}>
      <Pressable onPress={onAvatarPress} style={styles.userSection}>
        <View style={styles.avatarWrapper}>
          <Image
            source={resolvedAvatar}
            style={[styles.avatar, { backgroundColor: isDark ? colors.surface : '#F3F4F6' }]}
            contentFit="cover"
          />
          <View style={[styles.onlineDot, { borderColor: colors.surface }]} />
        </View>
        <View style={styles.textContainer}>
          <Text style={[styles.greeting, { color: colors.text }]} numberOfLines={1}>
            Hi, {userName}
          </Text>
          {subtitle ? (
            <Text style={[styles.subtitle, { color: colors.textSecondary }]} numberOfLines={1}>
              {subtitle}
            </Text>
          ) : null}
        </View>
      </Pressable>

      <View style={styles.actionsContainer}>
        {onFilterPress ? (
          <Pressable
            onPress={onFilterPress}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel="Filter matches"
            style={[
              styles.actionButton,
              {
                backgroundColor: isDark ? colors.surface : '#F9FAFB',
                borderColor: isDark ? colors.borderSubtle : '#E5E7EB',
              },
            ]}
          >
            <Ionicons name="options-outline" size={20} color={colors.text} />
          </Pressable>
        ) : null}

        <Pressable
          onPress={onNotificationPress}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel="Notifications"
          style={[
            styles.actionButton,
            {
              backgroundColor: isDark ? colors.surface : '#F9FAFB',
              borderColor: isDark ? colors.borderSubtle : '#E5E7EB',
            },
          ]}
        >
          <Ionicons name="notifications-outline" size={21} color={colors.text} />
          {hasUnreadNotifications ? (
            <View
              style={[
                styles.notificationBadge,
                { borderColor: isDark ? colors.surface : '#FFFFFF' },
              ]}
            />
          ) : null}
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
    paddingVertical: 8,
  },
  userSection: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  avatarWrapper: {
    position: 'relative',
  },
  avatar: {
    width: 38,
    height: 38,
    borderRadius: 19,
  },
  onlineDot: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#10B981',
    borderWidth: 2,
  },
  textContainer: {
    marginLeft: 10,
    flex: 1,
  },
  greeting: {
    fontSize: 17,
    fontWeight: '700',
    letterSpacing: -0.2,
  },
  subtitle: {
    fontSize: 12,
    marginTop: 1,
    fontWeight: '400',
  },
  actionsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  actionButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    position: 'relative',
  },
  notificationBadge: {
    position: 'absolute',
    top: 7,
    right: 8,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#FD4C82',
    borderWidth: 1.5,
  },
});
