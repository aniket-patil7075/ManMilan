import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/theme';

export interface ChatsHeaderProps {
  title?: string;
  subtitle?: string;
  onComposePress?: () => void;
}

export const ChatsHeader: React.FC<ChatsHeaderProps> = ({
  title = 'Chats',
  subtitle,
  onComposePress,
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

      {onComposePress ? (
        <Pressable
          onPress={onComposePress}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel="Start a new chat"
          style={({ pressed }) => [
            styles.composeButton,
            {
              backgroundColor: isDark ? '#1A1921' : '#FFFFFF',
              borderColor: isDark ? 'rgba(255, 255, 255, 0.1)' : '#E5E7EB',
              opacity: pressed ? 0.78 : 1,
            },
          ]}
        >
          <Ionicons name="create-outline" size={20} color="#FD4C82" />
        </Pressable>
      ) : null}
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
  composeButton: {
    width: 42,
    height: 42,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
