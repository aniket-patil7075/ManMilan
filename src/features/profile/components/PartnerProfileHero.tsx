import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { Image, ImageSource } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@/theme';

export interface PartnerProfileHeroProps {
  imageSource?: ImageSource | number | string;
  photos?: (ImageSource | number | string)[];
  onBackPress: () => void;
  onSendMessagePress?: () => void;
  isLiked?: boolean;
  onLikePress?: () => void;
  onSharePress?: () => void;
  onMorePress?: () => void;
  activePhotoIndex?: number;
  totalPhotos?: number;
  onPhotoChange?: (index: number) => void;
}

export const PartnerProfileHero: React.FC<PartnerProfileHeroProps> = ({
  imageSource,
  photos,
  onBackPress,
  onSendMessagePress,
  isLiked = false,
  onLikePress,
  onSharePress,
  onMorePress,
  activePhotoIndex = 0,
  totalPhotos,
  onPhotoChange,
}) => {
  const { height: screenHeight } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const { colors, isDark } = useTheme();
  const heroHeight = Math.max(Math.round(screenHeight * 0.52), 430);

  const photoList: (ImageSource | number | string)[] =
    photos && photos.length > 0
      ? photos
      : imageSource
        ? [imageSource]
        : [require('@/assets/images/partner-shanaya.jpg')];

  const photoCount = totalPhotos || photoList.length;
  const [currentIndex, setCurrentIndex] = useState(activePhotoIndex);

  const safeCurrentIndex = Math.min(currentIndex, photoList.length - 1);
  const currentPhoto = photoList[safeCurrentIndex];

  const handlePrevPhoto = () => {
    if (safeCurrentIndex > 0) {
      const nextIndex = safeCurrentIndex - 1;
      setCurrentIndex(nextIndex);
      onPhotoChange?.(nextIndex);
    }
  };

  const handleNextPhoto = () => {
    if (safeCurrentIndex < photoCount - 1) {
      const nextIndex = safeCurrentIndex + 1;
      setCurrentIndex(nextIndex);
      onPhotoChange?.(nextIndex);
    }
  };

  const dashWidth = photoCount > 5 ? 18 : photoCount > 3 ? 24 : 32;

  const headerBtnBg = isDark ? 'rgba(17, 24, 39, 0.85)' : 'rgba(255, 255, 255, 0.88)';

  return (
    <View style={[styles.container, { height: heroHeight }]}>
      {/* Hero Image */}
      <Image
        source={typeof currentPhoto === 'string' ? { uri: currentPhoto } : currentPhoto}
        style={styles.image}
        contentFit="cover"
        transition={200}
      />

      {/* Tap Zones for Photo Navigation */}
      <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
        <View style={styles.tapZonesRow}>
          <Pressable
            onPress={handlePrevPhoto}
            style={styles.leftTapZone}
            accessibilityRole="button"
            accessibilityLabel="Previous photo"
          />
          <Pressable
            onPress={handleNextPhoto}
            style={styles.rightTapZone}
            accessibilityRole="button"
            accessibilityLabel="Next photo"
          />
        </View>
      </View>

      {/* Top Floating Header Row */}
      <View style={[styles.headerRow, { top: insets.top + 10 }]}>
        {/* Floating Back Button */}
        <Pressable
          onPress={onBackPress}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel="Go back"
          style={[styles.circleButton, { backgroundColor: headerBtnBg }]}
        >
          <Ionicons name="arrow-back" size={22} color={colors.text} />
        </Pressable>

        {/* Top Right Actions: Share, Like & More */}
        <View style={styles.topRightActions}>
          {onSharePress ? (
            <Pressable
              onPress={onSharePress}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel="Share profile"
              style={[styles.circleButton, { backgroundColor: headerBtnBg }]}
            >
              <Ionicons name="share-social-outline" size={20} color={colors.text} />
            </Pressable>
          ) : null}

          <Pressable
            onPress={onLikePress}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel={isLiked ? 'Unlike' : 'Like'}
            style={[
              styles.circleButton,
              isLiked ? styles.likedButton : { backgroundColor: headerBtnBg },
            ]}
          >
            <Ionicons
              name={isLiked ? 'heart' : 'heart-outline'}
              size={22}
              color={isLiked ? '#FFFFFF' : '#FD4C82'}
            />
          </Pressable>

          {onMorePress ? (
            <Pressable
              onPress={onMorePress}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel="More options"
              style={[styles.circleButton, { backgroundColor: headerBtnBg }]}
            >
              <Ionicons name="ellipsis-vertical" size={20} color={colors.text} />
            </Pressable>
          ) : null}
        </View>
      </View>

      {/* Bottom Photo Pagination Dashes */}
      <View style={styles.dashesContainer}>
        {Array.from({ length: photoCount }).map((_, index) => {
          const isActive = index === safeCurrentIndex;
          const isPassed = index < safeCurrentIndex;
          return (
            <View
              key={index}
              style={[
                styles.dash,
                { width: dashWidth },
                isActive ? styles.activeDash : isPassed ? styles.passedDash : styles.futureDash,
              ]}
            />
          );
        })}
      </View>

      {/* Overlapping "Send message" Pill Button */}
      <Pressable
        onPress={onSendMessagePress}
        accessibilityRole="button"
        accessibilityLabel="Send message"
        style={({ pressed }) => [styles.sendMessageButton, { opacity: pressed ? 0.9 : 1 }]}
      >
        <Ionicons name="chatbubble-ellipses" size={17} color="#FFFFFF" style={styles.sendIcon} />
        <Text style={styles.sendMessageText}>Send message</Text>
      </Pressable>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: '100%',
    position: 'relative',
    backgroundColor: '#FCE7F3',
  },
  image: {
    width: '100%',
    height: '100%',
  },
  tapZonesRow: {
    flex: 1,
    flexDirection: 'row',
  },
  leftTapZone: {
    flex: 0.4,
    height: '100%',
  },
  rightTapZone: {
    flex: 0.6,
    height: '100%',
  },
  headerRow: {
    position: 'absolute',
    left: 18,
    right: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    zIndex: 10,
  },
  topRightActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  circleButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 4,
  },
  likedButton: {
    backgroundColor: '#FD4C82',
  },
  dashesContainer: {
    position: 'absolute',
    bottom: 24,
    left: 24,
    flexDirection: 'row',
    alignItems: 'center',
    zIndex: 10,
  },
  dash: {
    height: 3.5,
    borderRadius: 2,
    marginRight: 6,
  },
  activeDash: {
    backgroundColor: '#FD4C82',
  },
  passedDash: {
    backgroundColor: '#FFFFFF',
  },
  futureDash: {
    backgroundColor: 'rgba(255, 255, 255, 0.65)',
  },
  sendMessageButton: {
    position: 'absolute',
    bottom: -22,
    right: 20,
    backgroundColor: '#FD4C82',
    paddingHorizontal: 22,
    paddingVertical: 12,
    borderRadius: 24,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 20,
    shadowColor: '#FD4C82',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35,
    shadowRadius: 10,
    elevation: 8,
  },
  sendIcon: {
    marginRight: 6,
  },
  sendMessageText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
    letterSpacing: -0.2,
  },
});
