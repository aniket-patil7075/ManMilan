import React from 'react';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { setAudioModeAsync, useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';
import { useTheme } from '@/theme';
import { SkeletonBox } from '@/components/loaders/SkeletonLoader';
import { ChatMessage, ChatMessageType } from '../types';

export interface MessageBubbleProps {
  message: ChatMessage;
  onLongPress?: () => void;
  onImagePress?: (uri: string) => void;
}

function formatAudioSeconds(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

function formatFileSize(bytes?: number): string {
  if (!bytes || bytes <= 0) return 'Document';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function isDefaultAttachmentLabel(
  text: string,
  type?: ChatMessageType,
  attachmentName?: string
): boolean {
  if (!type || type === 'TEXT') return false;
  const trimmed = text.trim();
  if (type === 'IMAGE') return trimmed === '📷 Photo' || trimmed === 'Photo';
  if (type === 'AUDIO') return trimmed === '🎤 Voice message' || trimmed === 'Voice message';
  return trimmed === `📄 ${attachmentName}` || trimmed === attachmentName;
}

interface VoiceMessagePlayerProps {
  url: string;
  durationMs?: number;
  isSender: boolean;
  isUploading?: boolean;
}

const VoiceMessagePlayer: React.FC<VoiceMessagePlayerProps> = ({
  url,
  durationMs,
  isSender,
  isUploading,
}) => {
  const { colors, isDark } = useTheme();
  const player = useAudioPlayer(url);
  const status = useAudioPlayerStatus(player);

  const fallbackDurationSec = durationMs ? durationMs / 1000 : 0;
  const totalSec = status.duration > 0 ? status.duration : fallbackDurationSec;
  const currentSec = status.playing || status.currentTime > 0 ? status.currentTime : 0;
  const progressPct = totalSec > 0 ? Math.min(100, Math.max(0, (currentSec / totalSec) * 100)) : 0;

  const handleTogglePlay = async () => {
    if (isUploading) return;
    if (status.playing) {
      player.pause();
      return;
    }
    await setAudioModeAsync({
      allowsRecording: false,
      playsInSilentMode: true,
    }).catch(() => {});
    if (
      status.didJustFinish ||
      (status.duration > 0 && status.currentTime >= status.duration - 0.15)
    ) {
      await player.seekTo(0);
    }
    player.play();
  };

  const displayTime = status.playing || currentSec > 0 ? currentSec : totalSec;

  return (
    <View style={styles.voiceRow}>
      <Pressable
        onPress={() => void handleTogglePlay()}
        hitSlop={6}
        style={[
          styles.voicePlayBtn,
          {
            backgroundColor: isSender
              ? 'rgba(255, 255, 255, 0.24)'
              : isDark
                ? 'rgba(253, 76, 130, 0.2)'
                : 'rgba(253, 76, 130, 0.12)',
          },
        ]}
      >
        <Ionicons
          name={status.playing ? 'pause' : 'play'}
          size={18}
          color={isSender ? '#FFFFFF' : '#FD4C82'}
        />
      </Pressable>

      <View style={styles.voiceTrackWrap}>
        <View
          style={[
            styles.voiceTrackBg,
            {
              backgroundColor: isSender
                ? 'rgba(255, 255, 255, 0.3)'
                : isDark
                  ? 'rgba(255, 255, 255, 0.14)'
                  : '#D1D5DB',
            },
          ]}
        >
          <View
            style={[
              styles.voiceTrackFill,
              {
                width: `${progressPct}%`,
                backgroundColor: isSender ? '#FFFFFF' : '#FD4C82',
              },
            ]}
          />
        </View>
        <Text
          style={[
            styles.voiceDurationText,
            {
              color: isSender ? 'rgba(255, 255, 255, 0.88)' : colors.textSecondary,
            },
          ]}
        >
          {isUploading ? 'Sending...' : formatAudioSeconds(displayTime)}
        </Text>
      </View>
    </View>
  );
};

export const MessageBubble: React.FC<MessageBubbleProps> = ({
  message,
  onLongPress,
  onImagePress,
}) => {
  const { colors, isDark } = useTheme();
  const {
    text,
    time,
    isSender,
    replyTo,
    type = 'TEXT',
    attachmentUrl,
    attachmentName,
    attachmentSize,
    durationMs,
    isUploading,
  } = message;

  const showCaption = Boolean(text && !isDefaultAttachmentLabel(text, type, attachmentName));

  return (
    <View style={[styles.container, isSender ? styles.senderContainer : styles.receiverContainer]}>
      <Pressable
        onLongPress={onLongPress}
        delayLongPress={250}
        style={({ pressed }) => [
          styles.bubble,
          type === 'IMAGE' ? styles.imageBubble : undefined,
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

        {/* Image Attachment */}
        {type === 'IMAGE' && attachmentUrl ? (
          <Pressable
            onPress={() => onImagePress?.(attachmentUrl)}
            onLongPress={onLongPress}
            delayLongPress={250}
            style={styles.imageWrapper}
          >
            <Image
              source={{ uri: attachmentUrl }}
              style={styles.imagePreview}
              contentFit="cover"
              transition={150}
            />
            {isUploading ? (
              <View style={styles.uploadingOverlay}>
                <SkeletonBox width={72} height={22} borderRadius={11} />
              </View>
            ) : null}
          </Pressable>
        ) : null}

        {/* Audio / Voice Note Attachment */}
        {type === 'AUDIO' && attachmentUrl ? (
          <VoiceMessagePlayer
            url={attachmentUrl}
            durationMs={durationMs}
            isSender={isSender}
            isUploading={isUploading}
          />
        ) : null}

        {/* Document Attachment */}
        {type === 'DOCUMENT' && attachmentUrl ? (
          <Pressable
            onPress={() => {
              if (!isUploading) {
                void Linking.openURL(attachmentUrl).catch(() => {});
              }
            }}
            onLongPress={onLongPress}
            delayLongPress={250}
            style={[
              styles.docCard,
              {
                backgroundColor: isSender
                  ? 'rgba(255, 255, 255, 0.16)'
                  : isDark
                    ? 'rgba(255, 255, 255, 0.06)'
                    : '#FFFFFF',
              },
            ]}
          >
            <View
              style={[
                styles.docIconWrap,
                {
                  backgroundColor: isSender
                    ? 'rgba(255, 255, 255, 0.24)'
                    : 'rgba(253, 76, 130, 0.12)',
                },
              ]}
            >
              <Ionicons
                name="document-text-outline"
                size={20}
                color={isSender ? '#FFFFFF' : '#FD4C82'}
              />
            </View>
            <View style={styles.docMeta}>
              <Text
                style={[styles.docName, { color: isSender ? '#FFFFFF' : colors.text }]}
                numberOfLines={1}
              >
                {attachmentName || 'Attachment'}
              </Text>
              <Text
                style={[
                  styles.docSize,
                  { color: isSender ? 'rgba(255, 255, 255, 0.8)' : colors.textSecondary },
                ]}
              >
                {isUploading ? 'Uploading...' : `${formatFileSize(attachmentSize)} • Tap to open`}
              </Text>
            </View>
          </Pressable>
        ) : null}

        {/* Message Text and Timestamp Row */}
        <View style={[styles.textTimeRow, !showCaption ? styles.mediaOnlyTimeRow : undefined]}>
          {showCaption ? (
            <Text
              style={[
                styles.messageText,
                isSender ? styles.senderText : [styles.receiverText, { color: colors.text }],
              ]}
            >
              {text}
            </Text>
          ) : null}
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
  imageBubble: {
    paddingHorizontal: 6,
    paddingTop: 6,
    paddingBottom: 8,
  },
  senderBubble: {
    backgroundColor: '#FD4C82',
    borderBottomRightRadius: 4,
  },
  receiverBubble: {
    borderBottomLeftRadius: 4,
  },
  imageWrapper: {
    borderRadius: 14,
    overflow: 'hidden',
    position: 'relative',
  },
  imagePreview: {
    width: 220,
    height: 220,
    borderRadius: 14,
  },
  uploadingOverlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.32)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  voiceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    minWidth: 195,
    gap: 10,
    marginBottom: 4,
  },
  voicePlayBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  voiceTrackWrap: {
    flex: 1,
    gap: 5,
  },
  voiceTrackBg: {
    height: 4,
    borderRadius: 2,
    overflow: 'hidden',
  },
  voiceTrackFill: {
    height: '100%',
    borderRadius: 2,
  },
  voiceDurationText: {
    fontSize: 11,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
  },
  docCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 10,
    paddingVertical: 9,
    borderRadius: 12,
    minWidth: 205,
    marginBottom: 4,
  },
  docIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  docMeta: {
    flex: 1,
  },
  docName: {
    fontSize: 13.5,
    fontWeight: '600',
  },
  docSize: {
    fontSize: 11,
    marginTop: 2,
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
  mediaOnlyTimeRow: {
    justifyContent: 'flex-end',
    marginTop: 4,
    paddingHorizontal: 4,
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
