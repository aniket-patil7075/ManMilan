import React from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@/theme';

export interface ChatComposerProps {
  value: string;
  onChangeText: (text: string) => void;
  onSend: () => void;
  onMicPress?: () => void;
  onAttachPress?: () => void;
  onEmojiPress?: () => void;
}

export const ChatComposer: React.FC<ChatComposerProps> = ({
  value,
  onChangeText,
  onSend,
  onMicPress,
  onAttachPress,
  onEmojiPress,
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
      {/* Input Pill */}
      <View
        style={[
          styles.inputPill,
          {
            backgroundColor: isDark ? colors.background : '#F3F4F6',
            borderColor: isDark ? colors.borderSubtle : 'transparent',
            borderWidth: isDark ? 1 : 0,
          },
        ]}
      >
        {/* Emoji Button */}
        <Pressable
          onPress={onEmojiPress}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel="Insert emoji"
          style={styles.iconButton}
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
        />

        {/* Attachment Button */}
        <Pressable
          onPress={onAttachPress}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel="Attach file"
          style={styles.iconButton}
        >
          <Ionicons name="attach-outline" size={22} color={colors.textSecondary} />
        </Pressable>
      </View>

      {/* Floating Action Button (Mic / Send) */}
      <Pressable
        onPress={hasText ? onSend : onMicPress}
        accessibilityRole="button"
        accessibilityLabel={hasText ? 'Send message' : 'Record voice note'}
        style={({ pressed }) => [styles.actionButton, { opacity: pressed ? 0.85 : 1 }]}
      >
        <Ionicons name={hasText ? 'send' : 'mic'} size={hasText ? 19 : 22} color="#FFFFFF" />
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
    height: 48,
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
