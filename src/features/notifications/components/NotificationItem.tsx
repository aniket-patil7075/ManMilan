import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { useTheme } from '@/theme';
import { NotificationItemData } from '../types';

export interface NotificationItemProps {
  notification: NotificationItemData;
  onPress?: (notification: NotificationItemData) => void;
}

export const NotificationItem: React.FC<NotificationItemProps> = ({ notification, onPress }) => {
  const { colors, isDark } = useTheme();

  return (
    <Pressable
      onPress={() => onPress?.(notification)}
      accessibilityRole="button"
      accessibilityLabel={`${notification.message}, ${notification.timestamp}`}
      style={({ pressed }) => [styles.container, { opacity: pressed ? 0.75 : 1 }]}
    >
      <Image
        source={notification.avatar}
        style={[styles.avatar, { backgroundColor: isDark ? colors.surface : '#F3F4F6' }]}
        contentFit="cover"
        transition={150}
      />

      <View style={styles.contentContainer}>
        <Text style={[styles.messageText, { color: colors.text }]}>{notification.message}</Text>
      </View>

      <Text style={[styles.timestampText, { color: colors.textSecondary }]}>
        {notification.timestamp}
      </Text>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 20,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#F3F4F6',
    marginRight: 14,
  },
  contentContainer: {
    flex: 1,
    paddingRight: 10,
    justifyContent: 'flex-start',
  },
  messageText: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '400',
  },
  timestampText: {
    fontSize: 13,
    fontWeight: '400',
    paddingTop: 1,
    alignSelf: 'flex-start',
  },
});
