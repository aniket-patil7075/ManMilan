import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@/theme';
import { ChatPartner } from '../types';

export interface ChatDetailHeaderProps {
  partner: ChatPartner;
  onBackPress?: () => void;
  onProfilePress?: () => void;
  onVideoPress?: () => void;
  onCallPress?: () => void;
  onMorePress?: () => void;
}

export const ChatDetailHeader: React.FC<ChatDetailHeaderProps> = ({
  partner,
  onBackPress,
  onProfilePress,
  onVideoPress,
  onCallPress,
  onMorePress,
}) => {
  const insets = useSafeAreaInsets();
  const { colors, isDark } = useTheme();

  return (
    <View
      style={[
        styles.container,
        {
          paddingTop: Math.max(insets.top, 12) + 6,
          backgroundColor: colors.surface,
          borderBottomColor: isDark ? colors.borderSubtle : '#F3F4F6',
        },
      ]}
    >
      {/* Left Back button & Partner Info */}
      <View style={styles.leftSection}>
        <Pressable
          onPress={onBackPress}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel="Go back"
          style={styles.backButton}
        >
          <Ionicons name="arrow-back" size={24} color={colors.text} />
        </Pressable>

        <Pressable
          onPress={onProfilePress}
          accessibilityRole="button"
          accessibilityLabel={`View ${partner.name}'s profile`}
          style={styles.profileRow}
        >
          <Image source={partner.avatarSource} style={styles.avatar} contentFit="cover" />

          <View style={styles.partnerInfo}>
            <Text style={[styles.name, { color: colors.text }]} numberOfLines={1}>
              {partner.name}
            </Text>
            <Text style={[styles.status, { color: colors.textSecondary }]}>
              {partner.isOnline ? 'Online' : 'Offline'}
            </Text>
          </View>
        </Pressable>
      </View>

      {/* Right Action Icons (Video Call & Voice Call) */}
      <View style={styles.rightSection}>
        <Pressable
          onPress={onVideoPress}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel={`Video call ${partner.name}`}
          style={styles.actionButton}
        >
          <Ionicons name="videocam" size={24} color={isDark ? colors.textSecondary : '#374151'} />
        </Pressable>

        <Pressable
          onPress={onCallPress}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel={`Call ${partner.name}`}
          style={styles.actionButton}
        >
          <Ionicons name="call" size={21} color={isDark ? colors.textSecondary : '#374151'} />
        </Pressable>

        {onMorePress ? (
          <Pressable
            onPress={onMorePress}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel="Chat options"
            style={styles.actionButton}
          >
            <Ionicons
              name="ellipsis-vertical"
              size={20}
              color={isDark ? colors.textSecondary : '#374151'}
            />
          </Pressable>
        ) : null}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
  },
  leftSection: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  profileRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  backButton: {
    padding: 4,
    marginRight: 8,
  },
  avatar: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: '#F3F4F6',
  },
  partnerInfo: {
    marginLeft: 12,
    justifyContent: 'center',
  },
  name: {
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: -0.2,
  },
  status: {
    fontSize: 12,
    marginTop: 2,
    fontWeight: '400',
  },
  rightSection: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 18,
  },
  actionButton: {
    padding: 4,
  },
});
