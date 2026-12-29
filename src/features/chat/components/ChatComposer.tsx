import React from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@/theme';
import { InlineButtonSkeleton } from '@/components/loaders/SkeletonLoader';

export interface ChatComposerProps {
  value: string;
  onChangeText: (text: string) => void;
  onSend: () => void;
  onMicPress?: () => void;
  onAttachPress?: () => void;
  onEmojiPress?: () => void;
  isRecording?: boolean;
  recordingDurationMs?: number;
  isUploading?: boolean;
  onCancelRecording?: () => void;
}

function formatRecordingTimer(ms: number): string {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

export const ChatComposer: React.FC<ChatComposerProps> = ({
  value,
  onChangeText,
  onSend,
  onMicPress,
  onAttachPress,
  onEmojiPress,
  isRecording = false,
  recordingDurationMs = 0,
  isUploading = false,
  onCancelRecording,
}) => {
  const insets = useSafeAreaInsets();
  const { colors, isDark } = useTheme();
  const hasText = value.trim().length > 0;

  return (
    <View
      style={[
        styles.container,
        {
          paddingBottom: Math.max(insets.bottom, 12) + 6,
          backgroundColor: colors.surface,
          borderTopColor: isDark ? colors.borderSubtle : '#F3F4F6',
        },
      ]}
    >
      {/* Input / Recording Pill */}
      <View
        style={[
          styles.inputPill,
          {
            backgroundColor: isDark ? colors.background : '#F3F4F6',
            borderColor: isRecording
              ? 'rgba(253, 76, 130, 0.45)'
              : isDark
                ? colors.borderSubtle
                : 'transparent',
            borderWidth: isRecording || isDark ? 1 : 0,
          },
        ]}
      >
        {isRecording ? (
          <View style={styles.recordingRow}>
            <View style={styles.recordingLeft}>
              <View style={styles.recordingDot} />
              <Text style={[styles.recordingTimer, { color: colors.text }]}>
                {formatRecordingTimer(recordingDurationMs)}
              </Text>
              <Text style={[styles.recordingLabel, { color: colors.textSecondary }]}>
                Recording voice note...
              </Text>
            </View>
            <Pressable
              onPress={onCancelRecording}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel="Cancel recording"
              style={styles.cancelRecordingBtn}
            >
              <Text style={styles.cancelRecordingText}>Cancel</Text>
            </Pressable>
          </View>
        ) : (
          <>
            {/* Emoji Button */}
            <Pressable
              onPress={onEmojiPress}
              disabled={isUploading}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel="Insert emoji"
              style={[styles.iconButton, isUploading ? { opacity: 0.45 } : undefined]}
            >
              <Ionicons name="happy-outline" size={22} color={colors.textSecondary} />
            </Pressable>

            {/* Text Input */}
            <TextInput
              value={value}
              onChangeText={onChangeText}
              placeholder="Write a message..."
              placeholderTextColor={colors.textSecondary}
              style={[styles.input, { color: colors.text }]}
              multiline
              editable={!isUploading}
            />

            {/* Attachment Button */}
            <Pressable
              onPress={onAttachPress}
              disabled={isUploading}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel="Attach file"
              style={[styles.iconButton, isUploading ? { opacity: 0.45 } : undefined]}
            >
              <Ionicons name="attach-outline" size={22} color={colors.textSecondary} />
            </Pressable>
          </>
        )}
      </View>

      {/* Floating Action Button (Mic / Send / Stop & Send Recording) */}
      <Pressable
        onPress={isRecording || hasText ? (isRecording ? onMicPress : onSend) : onMicPress}
        disabled={isUploading}
        accessibilityRole="button"
        accessibilityLabel={
          isRecording ? 'Send voice note' : hasText ? 'Send message' : 'Record voice note'
        }
        style={({ pressed }) => [
          styles.actionButton,
          { opacity: pressed || isUploading ? 0.8 : 1 },
        ]}
      >
        {isUploading ? (
          <InlineButtonSkeleton tone="onPrimary" />
        ) : (
          <Ionicons
            name={isRecording || hasText ? 'send' : 'mic'}
            size={isRecording || hasText ? 19 : 22}
            color="#FFFFFF"
          />
        )}
      </Pressable>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 8,
    borderTopWidth: 1,
  },
  inputPill: {
    flex: 1,
    minHeight: 48,
    borderRadius: 24,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
  },
  iconButton: {
    padding: 4,
  },
  input: {
    flex: 1,
    fontSize: 15,
    paddingHorizontal: 8,
    paddingVertical: 10,
    maxHeight: 100,
  },
  recordingRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 4,
  },
  recordingLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  recordingDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#EF4444',
  },
  recordingTimer: {
    fontSize: 14,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  recordingLabel: {
    fontSize: 13,
    fontWeight: '500',
  },
  cancelRecordingBtn: {
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  cancelRecordingText: {
    color: '#EF4444',
    fontSize: 13,
    fontWeight: '700',
  },
  actionButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#FD4C82',
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 10,
    shadowColor: '#FD4C82',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 4,
  },
});
