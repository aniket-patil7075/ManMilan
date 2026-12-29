import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Image, ImageSource } from 'expo-image';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useTheme } from '@/theme';

export interface MatchListItemProps {
  id: string;
  name: string;
  profession: string;
  education?: string;
  age: number;
  height: string;
  income: string;
  location: string;
  languages: string;
  religion?: string;
  diet?: string;
  maritalStatus?: string;
  imageSource: ImageSource | number | string;
  matchPercentage?: number;
  isVerified?: boolean;
  isOnline?: boolean;
  isInterestSent?: boolean;
  isShortlisted?: boolean;
  onSendInterest?: () => void;
  onShortlistPress?: () => void;
  onChatPress?: () => void;
  onMatchPress?: () => void;
  onMorePress?: () => void;
  onPress?: () => void;
}

export const MatchListItem: React.FC<MatchListItemProps> = ({
  name,
  profession,
  education,
  age,
  height,
  income,
  location,
  languages,
  religion,
  diet,
  imageSource,
  matchPercentage,
  isVerified = false,
  isOnline = false,
  isInterestSent = false,
  isShortlisted = false,
  onSendInterest,
  onShortlistPress,
  onChatPress,
  onMatchPress,
  onMorePress,
  onPress,
}) => {
  const { colors, isDark } = useTheme();

  const tags = [religion, diet, income !== 'Not specified' ? income : undefined].filter(
    Boolean
  ) as string[];

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`Match profile of ${name}`}
      style={({ pressed }) => [
        styles.card,
        {
          backgroundColor: isDark ? '#1A1921' : '#FFFFFF',
          borderColor: isDark ? 'rgba(255, 255, 255, 0.08)' : '#EFEFEF',
          opacity: pressed ? 0.96 : 1,
        },
      ]}
    >
      {/* Top Info Row */}
      <View style={styles.topRow}>
        {/* Portrait Photo + Match Pill + Online Dot */}
        <View style={styles.photoWrap}>
          <Image
            source={imageSource}
            style={[styles.image, { backgroundColor: isDark ? '#252430' : '#F3F4F6' }]}
            contentFit="cover"
            transition={200}
          />

          {matchPercentage ? (
            <Pressable
              onPress={e => {
                e?.stopPropagation?.();
                onMatchPress?.();
              }}
              hitSlop={6}
              accessibilityRole="button"
              accessibilityLabel={`View ${matchPercentage}% match breakdown`}
              style={styles.matchBadge}
            >
              <Ionicons name="flame" size={11} color="#FFFFFF" />
              <Text style={styles.matchBadgeText}>{matchPercentage}%</Text>
            </Pressable>
          ) : null}

          {isOnline ? (
            <View style={styles.onlinePill}>
              <View style={styles.onlineDot} />
              <Text style={styles.onlineText}>Online</Text>
            </View>
          ) : null}
        </View>

        {/* Right Profile Summary */}
        <View style={styles.detailsContainer}>
          <View style={styles.nameRow}>
            <View style={styles.nameLeft}>
              <Text style={[styles.name, { color: colors.text }]} numberOfLines={1}>
                {name}, {age}
              </Text>
              {isVerified ? (
                <MaterialCommunityIcons name="check-decagram" size={16} color="#3B82F6" />
              ) : null}
            </View>

            <Pressable
              onPress={e => {
                e?.stopPropagation?.();
                onMorePress?.();
              }}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel="More options"
              style={styles.moreButton}
            >
              <Ionicons name="ellipsis-vertical" size={17} color={colors.textMuted} />
            </Pressable>
          </View>

          <Text style={[styles.profession, { color: colors.textSecondary }]} numberOfLines={1}>
            {[profession, education].filter(Boolean).join(' • ')}
          </Text>

          {/* Compact Icon Metadata */}
          <View style={styles.metaList}>
            <View style={styles.metaRow}>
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

            <View style={styles.metaItem}>
              <Ionicons name="language-outline" size={13} color={colors.textMuted} />
              <Text style={[styles.metaText, { color: colors.textSecondary }]} numberOfLines={1}>
                {languages}
              </Text>
            </View>
          </View>

          {tags.length > 0 ? (
            <View style={styles.tagsRow}>
              {tags.slice(0, 2).map(tag => (
                <View
                  key={tag}
                  style={[styles.tagPill, { backgroundColor: isDark ? '#252430' : '#F3F4F6' }]}
                >
                  <Text style={[styles.tagText, { color: colors.textSecondary }]} numberOfLines={1}>
                    {tag}
                  </Text>
                </View>
              ))}
            </View>
          ) : null}
        </View>
      </View>

      {/* Bottom Action Bar */}
      <View
        style={[
          styles.actionsRow,
          { borderTopColor: isDark ? 'rgba(255, 255, 255, 0.06)' : '#F3F4F6' },
        ]}
      >
        <Pressable
          onPress={e => {
            e?.stopPropagation?.();
            onSendInterest?.();
          }}
          accessibilityRole="button"
          accessibilityLabel={isInterestSent ? 'Interest sent' : 'Send interest'}
          style={({ pressed }) => [
            styles.sendInterestButton,
            isInterestSent && {
              backgroundColor: isDark ? 'rgba(253, 76, 130, 0.14)' : '#FFF1F5',
              borderWidth: 1,
              borderColor: '#FD4C82',
            },
            { opacity: pressed ? 0.85 : 1 },
          ]}
        >
          <Ionicons
            name={isInterestSent ? 'checkmark-circle' : 'heart'}
            size={16}
            color={isInterestSent ? '#FD4C82' : '#FFFFFF'}
          />
          <Text style={[styles.sendInterestText, isInterestSent && styles.interestSentText]}>
            {isInterestSent ? 'Interest Sent' : 'Send Interest'}
          </Text>
        </Pressable>

        <Pressable
          onPress={e => {
            e?.stopPropagation?.();
            onChatPress?.();
          }}
          hitSlop={4}
          accessibilityRole="button"
          accessibilityLabel={`Message ${name}`}
          style={({ pressed }) => [
            styles.squareActionBtn,
            {
              backgroundColor: isDark ? '#23222A' : '#F9FAFB',
              borderColor: isDark ? 'rgba(255, 255, 255, 0.1)' : '#E5E7EB',
              opacity: pressed ? 0.78 : 1,
            },
          ]}
        >
          <Ionicons name="chatbubble-ellipses-outline" size={18} color="#3B82F6" />
        </Pressable>

        {onShortlistPress ? (
          <Pressable
            onPress={e => {
              e?.stopPropagation?.();
              onShortlistPress();
            }}
            hitSlop={4}
            accessibilityRole="button"
            accessibilityLabel={isShortlisted ? 'Remove from shortlist' : 'Shortlist profile'}
            style={({ pressed }) => [
              styles.squareActionBtn,
              {
                backgroundColor: isShortlisted
                  ? isDark
                    ? 'rgba(245, 158, 11, 0.18)'
                    : '#FFFBEB'
                  : isDark
                    ? '#23222A'
                    : '#F9FAFB',
                borderColor: isShortlisted
                  ? 'rgba(245, 158, 11, 0.5)'
                  : isDark
                    ? 'rgba(255, 255, 255, 0.1)'
                    : '#E5E7EB',
                opacity: pressed ? 0.78 : 1,
              },
            ]}
          >
            <Ionicons
              name={isShortlisted ? 'bookmark' : 'bookmark-outline'}
              size={18}
              color={isShortlisted ? '#F59E0B' : colors.textSecondary}
            />
          </Pressable>
        ) : null}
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
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.06,
    shadowRadius: 10,
    elevation: 2,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  photoWrap: {
    position: 'relative',
  },
  image: {
    width: 96,
    height: 118,
    borderRadius: 16,
  },
  matchBadge: {
    position: 'absolute',
    top: 7,
    left: 7,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: 'rgba(253, 76, 130, 0.92)',
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 10,
  },
  matchBadgeText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '800',
  },
  onlinePill: {
    position: 'absolute',
    bottom: 7,
    left: 7,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(17, 24, 39, 0.72)',
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 9,
  },
  onlineDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#10B981',
  },
  onlineText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '700',
  },
  detailsContainer: {
    flex: 1,
    marginLeft: 13,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
  },
  nameLeft: {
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
  moreButton: {
    padding: 2,
  },
  profession: {
    fontSize: 12.5,
    fontWeight: '500',
    marginTop: 2,
  },
  metaList: {
    marginTop: 8,
    gap: 4,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    flexShrink: 1,
  },
  metaText: {
    fontSize: 12,
    fontWeight: '400',
    flexShrink: 1,
  },
  tagsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 8,
  },
  tagPill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    maxWidth: '48%',
  },
  tagText: {
    fontSize: 11,
    fontWeight: '600',
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
  },
  sendInterestButton: {
    flex: 1,
    height: 40,
    backgroundColor: '#FD4C82',
    borderRadius: 13,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  sendInterestText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  interestSentText: {
    color: '#FD4C82',
  },
  squareActionBtn: {
    width: 40,
    height: 40,
    borderRadius: 13,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
