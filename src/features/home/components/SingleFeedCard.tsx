import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Image, ImageSource } from 'expo-image';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useTheme } from '@/theme';

export interface SingleFeedProfile {
  id: string;
  userId?: string;
  name: string;
  age: number;
  height?: string;
  occupation: string;
  education?: string;
  location: string;
  diet?: string;
  maritalStatus?: string;
  motherTongue?: string;
  religion?: string;
  caste?: string;
  subCaste?: string;
  nativeDistrict?: string;
  profileFor?: string;
  managedBy?: string;
  bio?: string;
  matchPercentage: number;
  isVerified: boolean;
  isOnline?: boolean;
  hasPhoto?: boolean;
  imageSource: ImageSource | string;
}

export interface SingleFeedCardProps {
  profile: SingleFeedProfile;
  isInterestSent: boolean;
  isShortlisted: boolean;
  onPressProfile: () => void;
  onMatchPress?: () => void;
  onIgnorePress: () => void;
  onShortlistPress: () => void;
  onMessagePress: () => void;
  onInterestPress: () => void;
}

const MANAGED_BY_MAP: Record<string, string> = {
  son: 'Parents',
  daughter: 'Parents',
  child: 'Parents',
  parent: 'Parents',
  brother: 'Sibling',
  sister: 'Sibling',
  sibling: 'Sibling',
  friend: 'Friend',
  relative: 'Relative',
  myself: 'Self',
  self: 'Self',
};

function formatManagedBy(managedBy?: string, profileFor?: string): string {
  if (managedBy?.trim()) return managedBy.trim();
  if (!profileFor?.trim()) return 'Self';
  return MANAGED_BY_MAP[profileFor.trim().toLowerCase()] ?? 'Self';
}

export const SingleFeedCard: React.FC<SingleFeedCardProps> = ({
  profile,
  isInterestSent,
  isShortlisted,
  onPressProfile,
  onMatchPress,
  onIgnorePress,
  onShortlistPress,
  onMessagePress,
  onInterestPress,
}) => {
  const { colors, isDark } = useTheme();

  const quickTags = [profile.diet, profile.maritalStatus, profile.motherTongue].filter(
    Boolean
  ) as string[];
  const managedByLabel = formatManagedBy(profile.managedBy, profile.profileFor);

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: isDark ? colors.surface : '#111827',
          borderColor: isDark ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.08)',
        },
      ]}
    >
      {/* Background Photo & Profile Info Tap Area */}
      <Pressable
        onPress={onPressProfile}
        accessibilityRole="button"
        accessibilityLabel={`Open profile of ${profile.name}`}
        style={styles.profileTapArea}
      >
        <Image
          source={
            typeof profile.imageSource === 'string'
              ? { uri: profile.imageSource }
              : profile.imageSource
          }
          style={styles.photo}
          contentFit="cover"
          transition={220}
        />

        {/* Top Badges Row */}
        <View style={styles.topRow}>
          <View style={styles.topLeftGroup}>
            <Pressable
              onPress={e => {
                e?.stopPropagation?.();
                onMatchPress?.();
              }}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel={`View ${profile.matchPercentage}% match breakdown`}
              style={({ pressed }) => [styles.matchPill, { opacity: pressed ? 0.85 : 1 }]}
            >
              <Ionicons name="flame" size={13} color="#FFFFFF" />
              <Text style={styles.matchPillText}>{profile.matchPercentage}% Match</Text>
              <Ionicons name="chevron-forward" size={12} color="#FFFFFF" />
            </Pressable>

            {profile.isVerified ? (
              <View style={styles.verifiedPill}>
                <Ionicons name="checkmark-circle" size={13} color="#3B82F6" />
                <Text style={styles.verifiedPillText}>Verified</Text>
              </View>
            ) : null}
          </View>

          {profile.isOnline ? (
            <View style={styles.onlinePill}>
              <View style={styles.onlineDot} />
              <Text style={styles.onlineText}>Online</Text>
            </View>
          ) : null}
        </View>

        {/* Bottom Profile Details */}
        <View style={styles.bottomInfoOverlay}>
          <View style={styles.managedByRow}>
            <Ionicons name="person-circle-outline" size={13} color="#D1D5DB" />
            <Text style={styles.managedByText} numberOfLines={1}>
              Managed by {managedByLabel}
            </Text>
          </View>

          <View style={styles.nameRow}>
            <View style={styles.nameLeft}>
              <Text style={styles.nameText} numberOfLines={1}>
                {profile.name}, {profile.age}
              </Text>
              {profile.isVerified ? (
                <MaterialCommunityIcons name="check-decagram" size={20} color="#60A5FA" />
              ) : null}
            </View>

            <View style={styles.viewHintPill}>
              <Text style={styles.viewHintText}>Profile</Text>
              <Ionicons name="chevron-forward" size={13} color="#FFFFFF" />
            </View>
          </View>

          <Text style={styles.metaLine} numberOfLines={1}>
            {[profile.occupation, profile.height, profile.location].filter(Boolean).join('  •  ')}
          </Text>

          {quickTags.length > 0 ? (
            <View style={styles.tagsRow}>
              {quickTags.slice(0, 3).map(tag => (
                <View key={tag} style={styles.tagPill}>
                  <Text style={styles.tagText}>{tag}</Text>
                </View>
              ))}
            </View>
          ) : null}

          {profile.bio ? (
            <Text style={styles.bioText} numberOfLines={2}>
              {profile.bio}
            </Text>
          ) : null}
        </View>
      </Pressable>

      {/* Bottom 4-Action Dock */}
      <View style={styles.actionsBar}>
        <Pressable
          onPress={onIgnorePress}
          accessibilityRole="button"
          accessibilityLabel={`Ignore ${profile.name}`}
          style={({ pressed }) => [
            styles.actionButton,
            styles.ignoreButton,
            { opacity: pressed ? 0.78 : 1 },
          ]}
        >
          <Ionicons name="close" size={21} color="#FCA5A5" />
          <Text style={styles.actionLabel}>Ignore</Text>
        </Pressable>

        <Pressable
          onPress={onShortlistPress}
          accessibilityRole="button"
          accessibilityLabel={
            isShortlisted ? `Remove ${profile.name} from shortlist` : `Shortlist ${profile.name}`
          }
          style={({ pressed }) => [
            styles.actionButton,
            isShortlisted ? styles.shortlistButtonActive : styles.glassButton,
            { opacity: pressed ? 0.78 : 1 },
          ]}
        >
          <Ionicons
            name={isShortlisted ? 'bookmark' : 'bookmark-outline'}
            size={19}
            color={isShortlisted ? '#FCD34D' : '#FFFFFF'}
          />
          <Text style={[styles.actionLabel, isShortlisted && styles.shortlistLabelActive]}>
            {isShortlisted ? 'Saved' : 'Shortlist'}
          </Text>
        </Pressable>

        <Pressable
          onPress={onMessagePress}
          accessibilityRole="button"
          accessibilityLabel={`Message ${profile.name}`}
          style={({ pressed }) => [
            styles.actionButton,
            styles.glassButton,
            { opacity: pressed ? 0.78 : 1 },
          ]}
        >
          <Ionicons name="chatbubble-ellipses-outline" size={19} color="#93C5FD" />
          <Text style={styles.actionLabel}>Message</Text>
        </Pressable>

        <Pressable
          onPress={onInterestPress}
          disabled={isInterestSent}
          accessibilityRole="button"
          accessibilityLabel={
            isInterestSent ? `Interest sent to ${profile.name}` : `Send interest to ${profile.name}`
          }
          style={({ pressed }) => [
            styles.actionButton,
            isInterestSent ? styles.sentButton : styles.interestButton,
            { opacity: pressed ? 0.85 : 1 },
          ]}
        >
          <Ionicons
            name={isInterestSent ? 'checkmark-circle' : 'heart'}
            size={20}
            color="#FFFFFF"
          />
          <Text style={styles.actionLabel}>{isInterestSent ? 'Sent' : 'Interest'}</Text>
        </Pressable>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    flex: 1,
    borderRadius: 26,
    overflow: 'hidden',
    borderWidth: 1,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.18,
    shadowRadius: 16,
    elevation: 6,
  },
  profileTapArea: {
    flex: 1,
    position: 'relative',
  },
  photo: {
    width: '100%',
    height: '100%',
  },
  topRow: {
    position: 'absolute',
    top: 16,
    left: 16,
    right: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  topLeftGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexShrink: 1,
  },
  matchPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(253, 76, 130, 0.92)',
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 14,
  },
  matchPillText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  verifiedPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(255, 255, 255, 0.92)',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 14,
  },
  verifiedPillText: {
    color: '#111827',
    fontSize: 12,
    fontWeight: '700',
  },
  onlinePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(17, 24, 39, 0.65)',
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 14,
  },
  onlineDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: '#10B981',
  },
  onlineText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  bottomInfoOverlay: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: 18,
    paddingTop: 10,
    paddingBottom: 14,
    backgroundColor: 'rgba(12, 12, 18, 0.84)',
  },
  managedByRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginBottom: 4,
  },
  managedByText: {
    fontSize: 11.5,
    fontWeight: '500',
    color: '#D1D5DB',
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  nameLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flex: 1,
  },
  nameText: {
    fontSize: 24,
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: -0.4,
    flexShrink: 1,
  },
  viewHintPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.16)',
  },
  viewHintText: {
    color: '#FFFFFF',
    fontSize: 11.5,
    fontWeight: '600',
  },
  metaLine: {
    marginTop: 4,
    fontSize: 13.5,
    color: '#E5E7EB',
    fontWeight: '500',
  },
  tagsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 10,
  },
  tagPill: {
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
  },
  tagText: {
    color: '#FFFFFF',
    fontSize: 11.5,
    fontWeight: '600',
  },
  bioText: {
    marginTop: 8,
    fontSize: 12.5,
    lineHeight: 17,
    color: '#D1D5DB',
  },
  actionsBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    paddingTop: 10,
    paddingBottom: 14,
    backgroundColor: 'rgba(12, 12, 18, 0.94)',
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: 'rgba(255, 255, 255, 0.1)',
  },
  actionButton: {
    flex: 1,
    height: 54,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
  },
  ignoreButton: {
    backgroundColor: 'rgba(239, 68, 68, 0.16)',
    borderWidth: 1,
    borderColor: 'rgba(252, 165, 165, 0.25)',
  },
  glassButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.16)',
  },
  shortlistButtonActive: {
    backgroundColor: 'rgba(245, 158, 11, 0.24)',
    borderWidth: 1,
    borderColor: 'rgba(252, 211, 77, 0.5)',
  },
  interestButton: {
    backgroundColor: '#FD4C82',
  },
  sentButton: {
    backgroundColor: '#10B981',
  },
  actionLabel: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
  },
  shortlistLabelActive: {
    color: '#FCD34D',
  },
});
