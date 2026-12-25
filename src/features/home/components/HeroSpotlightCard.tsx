import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Image, ImageSource } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/theme';

export interface HeroSpotlightProfile {
  id: string;
  name: string;
  age: number;
  occupation: string;
  location: string;
  matchScore: number;
  imageSource: ImageSource | string;
  isVerified?: boolean;
  tags?: string[];
  isLiked?: boolean;
}

export interface HeroSpotlightCardProps {
  profile: HeroSpotlightProfile;
  onPress: () => void;
  onLikePress?: () => void;
  onConnectPress?: () => void;
}

export const HeroSpotlightCard: React.FC<HeroSpotlightCardProps> = ({
  profile,
  onPress,
  onLikePress,
  onConnectPress,
}) => {
  const { colors, isDark } = useTheme();

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`Spotlight match: ${profile.name}, ${profile.age}`}
      style={({ pressed }) => [
        styles.cardContainer,
        {
          backgroundColor: isDark ? colors.surface : '#F9FAFB',
          borderColor: isDark ? colors.borderSubtle : '#F3F4F6',
          opacity: pressed ? 0.96 : 1,
        },
      ]}
    >
      <Image
        source={
          typeof profile.imageSource === 'string'
            ? { uri: profile.imageSource }
            : profile.imageSource
        }
        style={styles.heroImage}
        contentFit="cover"
        transition={200}
      />

      {/* Top Floating Badges */}
      <View style={styles.topBadgesRow}>
        <View style={styles.matchScoreBadge}>
          <Ionicons name="flame" size={14} color="#FFFFFF" style={styles.badgeIcon} />
          <Text style={styles.matchScoreText}>{profile.matchScore}% Match</Text>
        </View>

        {profile.isVerified ? (
          <View style={styles.verifiedBadge}>
            <Ionicons name="checkmark-circle" size={14} color="#3B82F6" style={styles.badgeIcon} />
            <Text style={styles.verifiedText}>Verified</Text>
          </View>
        ) : null}

        {/* Floating Heart Button */}
        <Pressable
          onPress={onLikePress}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel={profile.isLiked ? 'Unlike profile' : 'Like profile'}
          style={[styles.heartButton, profile.isLiked && styles.heartButtonActive]}
        >
          <Ionicons
            name={profile.isLiked ? 'heart' : 'heart-outline'}
            size={20}
            color={profile.isLiked ? '#FFFFFF' : '#FFFFFF'}
          />
        </Pressable>
      </View>

      {/* Bottom Gradient Overlay */}
      <View style={styles.gradientOverlay}>
        <View style={styles.infoRow}>
          <View style={styles.textContainer}>
            <Text style={styles.nameAgeText} numberOfLines={1}>
              {profile.name}, {profile.age}
            </Text>
            <Text style={styles.occupationText} numberOfLines={1}>
              {profile.occupation}
            </Text>
            <View style={styles.locationRow}>
              <Ionicons name="location-sharp" size={13} color="#FDA4AF" />
              <Text style={styles.locationText}>{profile.location}</Text>
            </View>
          </View>

          {/* Quick Connect CTA Button */}
          <Pressable
            onPress={onConnectPress || onPress}
            accessibilityRole="button"
            accessibilityLabel={`Connect with ${profile.name}`}
            style={styles.connectButton}
          >
            <Text style={styles.connectButtonText}>Connect</Text>
            <Ionicons name="arrow-forward" size={14} color="#FFFFFF" />
          </Pressable>
        </View>

        {/* Lifestyle Tags */}
        {profile.tags && profile.tags.length > 0 ? (
          <View style={styles.tagsRow}>
            {profile.tags.map((tag, idx) => (
              <View key={idx} style={styles.tagPill}>
                <Text style={styles.tagText}>{tag}</Text>
              </View>
            ))}
          </View>
        ) : null}
      </View>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  cardContainer: {
    borderRadius: 22,
    overflow: 'hidden',
    height: 320,
    position: 'relative',
    borderWidth: 1,
    marginVertical: 4,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 10,
    elevation: 4,
  },
  heroImage: {
    width: '100%',
    height: '100%',
  },
  topBadgesRow: {
    position: 'absolute',
    top: 14,
    left: 14,
    right: 14,
    flexDirection: 'row',
    alignItems: 'center',
  },
  matchScoreBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(253, 76, 130, 0.92)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 14,
    marginRight: 8,
  },
  verifiedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.92)',
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 14,
  },
  badgeIcon: {
    marginRight: 4,
  },
  matchScoreText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  verifiedText: {
    color: '#1F2937',
    fontSize: 12,
    fontWeight: '600',
  },
  heartButton: {
    marginLeft: 'auto',
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(0, 0, 0, 0.35)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  heartButtonActive: {
    backgroundColor: '#FD4C82',
  },
  gradientOverlay: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 16,
    paddingBottom: 16,
    paddingTop: 36,
    backgroundColor: 'rgba(0, 0, 0, 0.65)',
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
  },
  textContainer: {
    flex: 1,
    marginRight: 12,
  },
  nameAgeText: {
    fontSize: 20,
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: -0.3,
  },
  occupationText: {
    fontSize: 13,
    color: '#F3F4F6',
    marginTop: 2,
    fontWeight: '400',
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
    gap: 4,
  },
  locationText: {
    fontSize: 12,
    color: '#FDA4AF',
    fontWeight: '500',
  },
  connectButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FD4C82',
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 18,
    gap: 4,
  },
  connectButtonText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '600',
  },
  tagsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 10,
  },
  tagPill: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 10,
  },
  tagText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '500',
  },
});
