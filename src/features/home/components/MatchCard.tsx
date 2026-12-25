import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Image, ImageSource } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/theme';

export interface MatchCardProps {
  id: string;
  name: string;
  age: number;
  occupation: string;
  location?: string;
  distance?: string;
  matchPercentage?: number;
  isVerified?: boolean;
  imageSource: ImageSource | number | string;
  hasHeartBadge?: boolean;
  isLiked?: boolean;
  onLikePress?: () => void;
  onPress?: () => void;
  variant?: 'standard' | 'tall';
}

export const MatchCard: React.FC<MatchCardProps> = ({
  name,
  age,
  occupation,
  location,
  distance,
  matchPercentage,
  isVerified = false,
  imageSource,
  hasHeartBadge = false,
  isLiked = true,
  onLikePress,
  onPress,
  variant = 'standard',
}) => {
  const { colors, isDark } = useTheme();
  const isTall = variant === 'tall';

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${name}, ${age} years old, ${occupation}`}
      style={({ pressed }) => [
        styles.card,
        isTall ? styles.tallCard : styles.standardCard,
        {
          backgroundColor: isDark ? colors.surface : '#F3F4F6',
          borderColor: isDark ? colors.borderSubtle : 'transparent',
          borderWidth: isDark ? 1 : 0,
          opacity: pressed ? 0.95 : 1,
        },
      ]}
    >
      <Image source={imageSource} style={styles.image} contentFit="cover" transition={200} />

      {/* Top Floating Match Score / Verified Pill */}
      {matchPercentage ? (
        <View style={styles.matchScorePill}>
          <Text style={styles.matchScorePillText}>{matchPercentage}% Match</Text>
        </View>
      ) : isVerified ? (
        <View style={styles.verifiedPill}>
          <Ionicons name="checkmark-circle" size={12} color="#3B82F6" />
          <Text style={styles.verifiedPillText}>Verified</Text>
        </View>
      ) : null}

      {/* Heart Badge */}
      {hasHeartBadge ? (
        <Pressable
          onPress={onLikePress}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel="Liked match"
          style={[styles.heartButton, isLiked && styles.heartButtonLiked]}
        >
          <Ionicons name={isLiked ? 'heart' : 'heart-outline'} size={20} color="#FFFFFF" />
        </Pressable>
      ) : null}

      {/* Bottom Gradient / Vignette Overlay */}
      <View style={styles.overlay}>
        <View style={styles.nameRow}>
          <Text style={styles.nameText} numberOfLines={1}>
            {name}
          </Text>
          {isVerified && !matchPercentage ? (
            <Ionicons
              name="checkmark-circle"
              size={14}
              color="#3B82F6"
              style={styles.nameVerifiedIcon}
            />
          ) : null}
        </View>
        <Text style={styles.subText} numberOfLines={1}>
          {age} • {occupation}
        </Text>
        {location || distance ? (
          <View style={styles.locationRow}>
            <Ionicons name="location-sharp" size={11} color="#FDA4AF" />
            <Text style={styles.locationText} numberOfLines={1}>
              {distance ? `${distance} • ` : ''}
              {location || ''}
            </Text>
          </View>
        ) : null}
      </View>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  card: {
    borderRadius: 18,
    overflow: 'hidden',
    position: 'relative',
    backgroundColor: '#F3F4F6',
  },
  standardCard: {
    width: 165,
    height: 185,
  },
  tallCard: {
    width: 165,
    height: 245,
  },
  image: {
    width: '100%',
    height: '100%',
  },
  heartButton: {
    position: 'absolute',
    top: 10,
    right: 10,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(0, 0, 0, 0.35)',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.35,
    shadowRadius: 3,
    elevation: 3,
  },
  heartButtonLiked: {
    backgroundColor: '#FD4C82',
  },
  matchScorePill: {
    position: 'absolute',
    top: 10,
    left: 10,
    backgroundColor: 'rgba(253, 76, 130, 0.92)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  matchScorePillText: {
    color: '#FFFFFF',
    fontSize: 10.5,
    fontWeight: '700',
  },
  verifiedPill: {
    position: 'absolute',
    top: 10,
    left: 10,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.92)',
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 10,
    gap: 3,
  },
  verifiedPillText: {
    color: '#1F2937',
    fontSize: 10,
    fontWeight: '600',
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 2,
  },
  nameVerifiedIcon: {
    marginLeft: 4,
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 2,
    gap: 3,
  },
  overlay: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 12,
    paddingTop: 24,
    paddingBottom: 12,
    backgroundColor: 'rgba(0, 0, 0, 0.45)',
  },
  nameText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FFFFFF',
    marginBottom: 2,
    letterSpacing: -0.2,
  },
  subText: {
    fontSize: 12,
    color: '#F9FAFB',
    fontWeight: '400',
  },
  locationText: {
    fontSize: 12,
    color: '#E5E7EB',
    fontWeight: '400',
    marginTop: 2,
  },
});
