import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { useTheme } from '@/theme';
import { Conversation } from '../types';

export interface ConversationItemProps {
  conversation: Conversation;
  onPress?: () => void;
  onLongPress?: () => void;
  showDivider?: boolean;
}

export const ConversationItem: React.FC<ConversationItemProps> = ({
  conversation,
  onPress,
  onLongPress,
  showDivider = true,
}) => {
  const { colors, isDark } = useTheme();
  const { name, avatarSource, lastMessage, timestamp, unreadCount, isOnline } = conversation;
  const hasUnread = !!unreadCount && unreadCount > 0;

  return (
    <View>
      <Pressable
        onPress={onPress}
        onLongPress={onLongPress}
        delayLongPress={260}
        accessibilityRole="button"
        accessibilityLabel={`Chat with ${name}, last message: ${lastMessage}`}
        style={({ pressed }) => [styles.container, { opacity: pressed ? 0.75 : 1 }]}
      >
        {/* Avatar + Active Online Dot */}
        <View style={styles.avatarWrapper}>
          <Image source={avatarSource} style={styles.avatar} contentFit="cover" transition={200} />
          {isOnline ? (
            <View style={[styles.onlineDot, { borderColor: colors.background }]} />
          ) : null}
        </View>

        {/* Conversation details */}
        <View style={styles.contentContainer}>
          <Text style={[styles.name, { color: colors.text }]} numberOfLines={1}>
            {name}
          </Text>
          <Text style={[styles.lastMessage, { color: colors.textSecondary }]} numberOfLines={1}>
            {lastMessage}
          </Text>
        </View>

        {/* Right side metadata */}
        <View style={styles.metaContainer}>
          <Text style={styles.timestamp}>{timestamp}</Text>
          {hasUnread ? (
            <View style={styles.unreadBadge}>
              <Text style={styles.unreadText}>{unreadCount}</Text>
            </View>
          ) : (
            <View style={styles.badgeSpacer} />
          )}
        </View>
      </Pressable>

      {/* Divider */}
      {showDivider ? (
        <View
          style={[styles.divider, { backgroundColor: isDark ? colors.borderSubtle : '#F3F4F6' }]}
        />
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
  },
  avatarWrapper: {
    position: 'relative',
  },
  avatar: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: '#F3F4F6',
  },
  onlineDot: {
    position: 'absolute',
    bottom: 1,
    right: 1,
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: '#10B981',
    borderWidth: 2.5,
  },
  contentContainer: {
    flex: 1,
    marginLeft: 14,
    justifyContent: 'center',
  },
  name: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 4,
    letterSpacing: -0.2,
  },
  lastMessage: {
    fontSize: 14,
    fontWeight: '400',
    lineHeight: 18,
  },
  metaContainer: {
    alignItems: 'flex-end',
    justifyContent: 'center',
    minWidth: 55,
  },
  timestamp: {
    fontSize: 12,
    color: '#9CA3AF',
    marginBottom: 6,
    fontWeight: '400',
  },
  unreadBadge: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#FD4C82',
    alignItems: 'center',
    justifyContent: 'center',
  },
  unreadText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  badgeSpacer: {
    height: 20,
  },
  divider: {
    height: 1,
    marginLeft: 68,
  },
});
