import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/theme';

export interface ChatsHeaderProps {
  title?: string;
  onComposePress?: () => void;
}

export const ChatsHeader: React.FC<ChatsHeaderProps> = ({ title = 'Chats', onComposePress }) => {
  const { colors } = useTheme();

  return (
    <View style={styles.container}>
      <Text style={[styles.title, { color: colors.text }]}>{title}</Text>
      <Pressable
        onPress={onComposePress}
        hitSlop={8}
        accessibilityRole="button"
        accessibilityLabel="New message"
        style={({ pressed }) => [styles.composeButton, { opacity: pressed ? 0.75 : 1 }]}
      >
        <Ionicons name="create-outline" size={26} color="#FD4C82" />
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
  composeButton: {
    padding: 4,
  },
});
