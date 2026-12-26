import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useTheme } from '@/theme';
import { ChatMessage } from '../types';

export interface MessageBubbleProps {
  message: ChatMessage;
  onLongPress?: () => void;
}

export const MessageBubble: React.FC<MessageBubbleProps> = ({ message, onLongPress }) => {
  const { colors, isDark } = useTheme();
  const { text, time, isSender, replyTo } = message;

  return (
    <View style={[styles.container, isSender ? styles.senderContainer : styles.receiverContainer]}>
      <Pressable
        onLongPress={onLongPress}
        delayLongPress={250}
        style={({ pressed }) => [
          styles.bubble,
          isSender
            ? styles.senderBubble
            : [
                styles.receiverBubble,
                {
                  backgroundColor: isDark ? colors.surface : '#F3F4F6',
                  borderColor: isDark ? colors.borderSubtle : 'transparent',
                  borderWidth: isDark ? 1 : 0,
                },
              ],
          pressed && onLongPress ? { opacity: 0.85 } : undefined,
        ]}
      >
        {/* Reply / Quoted Message */}
        {replyTo ? (
          <View
            style={[styles.replyBox, { backgroundColor: isDark ? colors.background : '#FFFFFF' }]}
          >
            <View style={styles.replyBar} />
            <View style={styles.replyContent}>
              <Text style={styles.replySender}>{replyTo.sender}</Text>
              <Text
                style={[styles.replyText, { color: isDark ? colors.textSecondary : '#4B5563' }]}
                numberOfLines={1}
              >
                {replyTo.text}
              </Text>
            </View>
          </View>
        ) : null}

        {/* Message Text and Timestamp Row */}
        <View style={styles.textTimeRow}>
          <Text
            style={[
              styles.messageText,
              isSender ? styles.senderText : [styles.receiverText, { color: colors.text }],
            ]}
          >
            {text}
          </Text>
          <Text
            style={[
              styles.timeText,
              isSender
                ? styles.senderTimeText
                : [styles.receiverTimeText, { color: colors.textMuted }],
            ]}
          >
            {time}
          </Text>
        </View>
      </Pressable>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginVertical: 4,
    paddingHorizontal: 16,
  },
  senderContainer: {
    alignItems: 'flex-end',
  },
  receiverContainer: {
    alignItems: 'flex-start',
  },
  bubble: {
    maxWidth: '82%',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 18,
  },
  senderBubble: {
    backgroundColor: '#FD4C82',
    borderBottomRightRadius: 4,
  },
  receiverBubble: {
    borderBottomLeftRadius: 4,
  },
  replyBox: {
    flexDirection: 'row',
    borderRadius: 8,
    paddingVertical: 6,
    paddingHorizontal: 8,
    marginBottom: 6,
  },
  replyBar: {
    width: 3,
    backgroundColor: '#FD4C82',
    borderRadius: 2,
    marginRight: 8,
  },
  replyContent: {
    flex: 1,
    justifyContent: 'center',
  },
  replySender: {
    fontSize: 12,
    fontWeight: '600',
    color: '#FD4C82',
    marginBottom: 2,
  },
  replyText: {
    fontSize: 12,
  },
  textTimeRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
  },
  messageText: {
    fontSize: 14.5,
    lineHeight: 20,
    flexShrink: 1,
    marginRight: 10,
  },
  senderText: {
    color: '#FFFFFF',
    fontWeight: '400',
  },
  receiverText: {
    fontWeight: '400',
  },
  timeText: {
    fontSize: 11,
    alignSelf: 'flex-end',
    marginBottom: -1,
  },
  senderTimeText: {
    color: 'rgba(255, 255, 255, 0.85)',
  },
  receiverTimeText: {},
});
