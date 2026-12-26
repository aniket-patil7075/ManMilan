import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useTheme } from '@/theme';
import { InboxProfile } from '../types';

export interface InboxProfileCardProps {
  profile: InboxProfile;
  onSendMessage?: () => void;
  onCallPress?: () => void;
  onMorePress?: () => void;
  onPress?: () => void;
  onAccept?: () => void;
  onDecline?: () => void;
  onWithdraw?: () => void;
}

const STATUS_BADGE = {
  accepted: {
    label: 'Connected',
    bgLight: 'rgba(16, 185, 129, 0.12)',
    bgDark: 'rgba(16, 185, 129, 0.18)',
    text: '#10B981',
  },
  received: {
    label: 'New Request',
    bgLight: 'rgba(253, 76, 130, 0.12)',
    bgDark: 'rgba(253, 76, 130, 0.2)',
    text: '#FD4C82',
  },
  sent: {
    label: 'Awaiting',
    bgLight: 'rgba(245, 158, 11, 0.14)',
    bgDark: 'rgba(245, 158, 11, 0.2)',
    text: '#F59E0B',
  },
};

export const InboxProfileCard: React.FC<InboxProfileCardProps> = ({
  profile,
  onSendMessage,
  onCallPress,
  onMorePress,
  onPress,
  onAccept,
  onDecline,
  onWithdraw,
}) => {
  const { colors, isDark } = useTheme();
  const {
    name,
    profession,
    age,
    height,
    income,
    location,
    languages,
    imageSource,
    status,
    isVerified,
  } = profile;

  const badge = STATUS_BADGE[status];

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`Profile of ${name}`}
      style={({ pressed }) => [
        styles.card,
        {
          backgroundColor: isDark ? '#1A1921' : '#FFFFFF',
          borderColor: isDark ? 'rgba(255, 255, 255, 0.08)' : '#EFEFEF',
          opacity: pressed ? 0.96 : 1,
        },
      ]}
    >
      {/* Top Info Section */}
      <View style={styles.topRow}>
        <Image
          source={imageSource}
          style={[styles.image, { backgroundColor: isDark ? '#252430' : '#F3F4F6' }]}
          contentFit="cover"
          transition={200}
        />

        <View style={styles.detailsContainer}>
          {/* Name + Status + Menu */}
          <View style={styles.headerRow}>
            <View style={styles.nameGroup}>
              <Text style={[styles.name, { color: colors.text }]} numberOfLines={1}>
                {name}, {age}
              </Text>
              {isVerified ? (
                <MaterialCommunityIcons name="check-decagram" size={16} color="#3B82F6" />
              ) : null}
            </View>

            <View style={styles.headerRight}>
              <View
                style={[
                  styles.statusChip,
                  { backgroundColor: isDark ? badge.bgDark : badge.bgLight },
                ]}
              >
                <Text style={[styles.statusChipText, { color: badge.text }]}>{badge.label}</Text>
              </View>

              <Pressable
                onPress={onMorePress}
                hitSlop={8}
                accessibilityRole="button"
                accessibilityLabel="More options"
                style={styles.moreButton}
              >
                <Ionicons name="ellipsis-vertical" size={17} color={colors.textMuted} />
              </Pressable>
            </View>
          </View>

          {/* Profession */}
          <Text style={[styles.profession, { color: colors.textSecondary }]} numberOfLines={1}>
            {profession}
          </Text>

          {/* Clean Metadata Lines */}
          <View style={styles.metaStack}>
            <View style={styles.metaPairRow}>
              <View style={styles.metaItem}>
                <Ionicons name="resize-outline" size={13} color={colors.textMuted} />
                <Text style={[styles.metaText, { color: colors.textSecondary }]} numberOfLines={1}>
                  {height}
                </Text>
              </View>

              <View style={styles.metaItem}>
                <Ionicons name="location-outline" size={13} color={colors.textMuted} />
                <Text style={[styles.metaText, { color: colors.textSecondary }]} numberOfLines={1}>
                  {location}
                </Text>
              </View>
            </View>

            <View style={styles.metaPairRow}>
              <View style={styles.metaItem}>
                <Ionicons name="briefcase-outline" size={13} color={colors.textMuted} />
                <Text style={[styles.metaText, { color: colors.textSecondary }]} numberOfLines={1}>
                  {income}
                </Text>
              </View>

              <View style={styles.metaItem}>
                <Ionicons name="chatbubble-outline" size={13} color={colors.textMuted} />
                <Text style={[styles.metaText, { color: colors.textSecondary }]} numberOfLines={1}>
                  {languages}
                </Text>
              </View>
            </View>
          </View>
        </View>
      </View>

      {/* Bottom Action Bar */}
      <View
        style={[
          styles.divider,
          { backgroundColor: isDark ? 'rgba(255, 255, 255, 0.08)' : '#F3F4F6' },
        ]}
      />

      <View style={styles.actionsRow}>
        {status === 'accepted' ? (
          <>
            <Pressable
              onPress={onSendMessage}
              accessibilityRole="button"
              accessibilityLabel={`Send message to ${name}`}
              style={({ pressed }) => [styles.primaryButton, { opacity: pressed ? 0.85 : 1 }]}
            >
              <Ionicons name="chatbubble-ellipses" size={15} color="#FFFFFF" />
              <Text style={styles.primaryBtnText}>Send Message</Text>
            </Pressable>

            <Pressable
              onPress={onCallPress}
              hitSlop={6}
              accessibilityRole="button"
              accessibilityLabel={`Call ${name}`}
              style={({ pressed }) => [
                styles.callButton,
                {
                  backgroundColor: isDark ? 'rgba(253, 76, 130, 0.14)' : 'rgba(253, 76, 130, 0.08)',
                  borderColor: 'rgba(253, 76, 130, 0.45)',
                  opacity: pressed ? 0.78 : 1,
                },
              ]}
            >
              <Ionicons name="call-outline" size={16} color="#FD4C82" />
              <Text style={styles.callBtnText}>Call</Text>
            </Pressable>
          </>
        ) : status === 'received' ? (
          <>
            <Pressable
              onPress={onDecline}
              accessibilityRole="button"
              accessibilityLabel={`Decline request from ${name}`}
              style={({ pressed }) => [
                styles.declineButton,
                {
                  backgroundColor: isDark ? '#252430' : '#F3F4F6',
                  opacity: pressed ? 0.82 : 1,
                },
              ]}
            >
              <Ionicons name="close" size={16} color={colors.textSecondary} />
              <Text style={[styles.declineBtnText, { color: colors.textSecondary }]}>Decline</Text>
            </Pressable>

            <Pressable
              onPress={onAccept}
              accessibilityRole="button"
              accessibilityLabel={`Accept request from ${name}`}
              style={({ pressed }) => [styles.primaryButton, { opacity: pressed ? 0.85 : 1 }]}
            >
              <Ionicons name="checkmark" size={16} color="#FFFFFF" />
              <Text style={styles.primaryBtnText}>Accept</Text>
            </Pressable>
          </>
        ) : (
          <View style={styles.sentRow}>
            <View style={styles.sentStatusBadge}>
              <Ionicons name="checkmark-done" size={16} color="#FD4C82" />
              <Text style={styles.sentStatusText}>Interest Sent</Text>
            </View>

            {onWithdraw ? (
              <Pressable
                onPress={onWithdraw}
                hitSlop={6}
                accessibilityRole="button"
                accessibilityLabel={`Withdraw interest sent to ${name}`}
                style={({ pressed }) => [
                  styles.withdrawButton,
                  {
                    backgroundColor: isDark ? '#252430' : '#F9FAFB',
                    borderColor: isDark ? 'rgba(255, 255, 255, 0.1)' : '#E5E7EB',
                    opacity: pressed ? 0.78 : 1,
                  },
                ]}
              >
                <Text style={[styles.withdrawBtnText, { color: colors.textSecondary }]}>
                  Withdraw
                </Text>
              </Pressable>
            ) : null}
          </View>
        )}
      </View>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  card: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 14,
    marginBottom: 14,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 2,
  },
  topRow: {
    flexDirection: 'row',
    gap: 13,
  },
  image: {
    width: 92,
    height: 112,
    borderRadius: 15,
  },
  detailsContainer: {
    flex: 1,
    justifyContent: 'space-between',
    paddingVertical: 1,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
  },
  nameGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    flex: 1,
  },
  name: {
    fontSize: 16.5,
    fontWeight: '700',
    letterSpacing: -0.2,
    flexShrink: 1,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  statusChip: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  statusChipText: {
    fontSize: 10.5,
    fontWeight: '700',
  },
  moreButton: {
    padding: 2,
  },
  profession: {
    fontSize: 13,
    fontWeight: '500',
    marginTop: 2,
  },
  metaStack: {
    marginTop: 8,
    gap: 5,
  },
  metaPairRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  metaItem: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  metaText: {
    fontSize: 12,
    fontWeight: '400',
    flexShrink: 1,
  },
  divider: {
    height: 1,
    marginVertical: 12,
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  primaryButton: {
    flex: 1,
    height: 40,
    backgroundColor: '#FD4C82',
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 14,
  },
  primaryBtnText: {
    fontSize: 13.5,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  callButton: {
    height: 40,
    borderRadius: 12,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 16,
  },
  callBtnText: {
    fontSize: 13.5,
    fontWeight: '700',
    color: '#FD4C82',
  },
  declineButton: {
    flex: 1,
    height: 40,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 14,
  },
  declineBtnText: {
    fontSize: 13.5,
    fontWeight: '600',
  },
  sentRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sentStatusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 4,
  },
  sentStatusText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#FD4C82',
  },
  withdrawButton: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
  },
  withdrawBtnText: {
    fontSize: 12.5,
    fontWeight: '600',
  },
});
