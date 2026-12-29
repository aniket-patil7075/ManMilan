import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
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
}) => {
  const { colors, isDark } = useTheme();
  const {
    name,
    avatarSource,
    lastMessage,
    isLastMessageMine,
    timestamp,
    unreadCount,
    isOnline,
    isVerified,
    isBlocked,
    isMuted,
  } = conversation;
  const hasUnread = !!unreadCount && unreadCount > 0;

  return (
    <Pressable
      onPress={onPress}
      onLongPress={onLongPress}
      delayLongPress={260}
      accessibilityRole="button"
      accessibilityLabel={`Chat with ${name}, last message: ${lastMessage}`}
      style={({ pressed }) => [
        styles.card,
        {
          backgroundColor: isDark ? '#1A1921' : '#FFFFFF',
          borderColor: hasUnread
            ? 'rgba(253, 76, 130, 0.35)'
            : isDark
              ? 'rgba(255, 255, 255, 0.08)'
              : '#EFEFEF',
          opacity: pressed ? 0.85 : 1,
        },
      ]}
    >
      {/* Avatar + Online Ring / Dot */}
      <View style={styles.avatarWrapper}>
        <Image
          source={avatarSource}
          style={[
            styles.avatar,
            { backgroundColor: isDark ? '#252430' : '#F3F4F6' },
            isOnline ? styles.onlineAvatarBorder : undefined,
          ]}
          contentFit="cover"
          transition={200}
        />
        {isOnline ? (
          <View style={[styles.onlineDot, { borderColor: isDark ? '#1A1921' : '#FFFFFF' }]} />
        ) : null}
      </View>

      {/* Center Message Details */}
      <View style={styles.contentContainer}>
        <View style={styles.topLine}>
          <View style={styles.nameGroup}>
            <Text style={[styles.name, { color: colors.text }]} numberOfLines={1}>
              {name}
            </Text>
            {isVerified ? (
              <MaterialCommunityIcons name="check-decagram" size={15} color="#3B82F6" />
            ) : null}
            {isMuted ? (
              <Ionicons name="volume-mute-outline" size={14} color={colors.textMuted} />
            ) : null}
          </View>

          <Text
            style={[
              styles.timestamp,
              {
                color: hasUnread ? '#FD4C82' : colors.textMuted,
                fontWeight: hasUnread ? '700' : '500',
              },
            ]}
          >
            {timestamp}
          </Text>
        </View>

        <View style={styles.bottomLine}>
          <View style={styles.previewWrap}>
            {isBlocked ? (
              <View style={styles.blockedTag}>
                <Ionicons name="ban-outline" size={11} color="#EF4444" />
                <Text style={styles.blockedTagText}>Blocked</Text>
              </View>
            ) : null}
            <Text
              style={[
                styles.lastMessage,
                {
                  color: hasUnread ? colors.text : colors.textSecondary,
                  fontWeight: hasUnread ? '600' : '400',
                },
              ]}
              numberOfLines={1}
            >
              {isLastMessageMine ? `You: ${lastMessage}` : lastMessage}
            </Text>
          </View>

          {hasUnread ? (
            <View style={styles.unreadBadge}>
              <Text style={styles.unreadText}>{unreadCount > 9 ? '9+' : String(unreadCount)}</Text>
            </View>
          ) : null}
        </View>
      </View>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 18,
    borderWidth: 1,
    paddingHorizontal: 13,
    paddingVertical: 12,
    marginBottom: 10,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 1,
  },
  avatarWrapper: {
    position: 'relative',
  },
  avatar: {
    width: 54,
    height: 54,
    borderRadius: 27,
  },
  onlineAvatarBorder: {
    borderWidth: 2,
    borderColor: '#10B981',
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
    marginLeft: 13,
    justifyContent: 'center',
  },
  topLine: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: 5,
  },
  nameGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    flex: 1,
  },
  name: {
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: -0.2,
    flexShrink: 1,
  },
  timestamp: {
    fontSize: 11.5,
  },
  bottomLine: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  previewWrap: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  blockedTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: 'rgba(239, 68, 68, 0.12)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  blockedTagText: {
    fontSize: 10.5,
    fontWeight: '700',
    color: '#EF4444',
  },
  lastMessage: {
    fontSize: 13.5,
    lineHeight: 18,
    flex: 1,
  },
  unreadBadge: {
    minWidth: 22,
    height: 22,
    paddingHorizontal: 6,
    borderRadius: 11,
    backgroundColor: '#FD4C82',
    alignItems: 'center',
    justifyContent: 'center',
  },
  unreadText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});
