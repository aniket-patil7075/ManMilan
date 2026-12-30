import React, { useRef, useState } from 'react';
import {
  FlatList,
  NativeScrollEvent,
  NativeSyntheticEvent,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CustomButton } from '@/components/buttons/CustomButton';
import { USER_PROFILE_PHOTOS } from '@/constants';
import { useTheme } from '@/theme';
import { PaginationDots } from '../components/PaginationDots';

export interface OnboardingWelcomeScreenProps {
  onCreateAccountPress?: () => void;
  onSignInPress?: () => void;
}

interface WelcomeSlide {
  id: string;
  badge: string;
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  subtitle: string;
  image: number | { uri: string };
}

const WELCOME_SLIDES: WelcomeSlide[] = [
  {
    id: 'discover',
    badge: 'TRUSTED MARATHI MATRIMONY',
    icon: 'heart',
    title: 'Discover Your\nIdeal Life Partner',
    subtitle:
      'Find meaningful, compatible Marathi matches tailored to your family values, culture, and lifestyle.',
    image: require('@/assets/images/onboarding-bg.jpg'),
  },
  {
    id: 'verified',
    badge: '100% VERIFIED PROFILES',
    icon: 'shield-checkmark',
    title: 'Verified Profiles,\nTrusted Families',
    subtitle:
      'Every member is ID and mobile verified for a safe, authentic Marathi matrimony experience.',
    image: { uri: USER_PROFILE_PHOTOS[0] },
  },
  {
    id: 'connect',
    badge: 'PATRIKA & PRIVACY FIRST',
    icon: 'chatbubbles',
    title: 'Start Conversations\nEffortlessly',
    subtitle:
      'Check Gun Milan compatibility, connect with families, and chat privately with your matches.',
    image: { uri: USER_PROFILE_PHOTOS[2] },
  },
];

export const OnboardingWelcomeScreen: React.FC<OnboardingWelcomeScreenProps> = ({
  onCreateAccountPress,
  onSignInPress,
}) => {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width: screenWidth, height: screenHeight } = useWindowDimensions();
  const { colors, isDark } = useTheme();

  const flatListRef = useRef<FlatList<WelcomeSlide>>(null);
  const [activeIndex, setActiveIndex] = useState(0);

  const isLastSlide = activeIndex === WELCOME_SLIDES.length - 1;
  const activeSlide = WELCOME_SLIDES[activeIndex];

  const handleCreateAccount = () => {
    if (onCreateAccountPress) {
      onCreateAccountPress();
    } else {
      router.push('/(auth)/register');
    }
  };

  const handleSignIn = () => {
    if (onSignInPress) {
      onSignInPress();
    } else {
      router.push('/(auth)/login');
    }
  };

  const handlePrimaryPress = () => {
    if (!isLastSlide) {
      const nextIndex = activeIndex + 1;
      flatListRef.current?.scrollToIndex({ index: nextIndex, animated: true });
      setActiveIndex(nextIndex);
    } else {
      handleCreateAccount();
    }
  };

  const handleScrollEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const offsetX = e.nativeEvent.contentOffset.x;
    const index = Math.round(offsetX / screenWidth);
    if (index >= 0 && index < WELCOME_SLIDES.length) {
      setActiveIndex(index);
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar style="light" />

      {/* Swipeable Background Image Carousel */}
      <View style={[styles.imageContainer, { height: screenHeight * 0.62 }]}>
        <FlatList
          ref={flatListRef}
          data={WELCOME_SLIDES}
          keyExtractor={item => item.id}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          bounces={false}
          onMomentumScrollEnd={handleScrollEnd}
          renderItem={({ item }) => (
            <View style={{ width: screenWidth, height: screenHeight * 0.62 }}>
              <Image
                source={item.image}
                style={styles.backgroundImage}
                contentFit="cover"
                priority="high"
              />
              <View style={styles.imageScrim} />
            </View>
          )}
        />

        {/* Top Skip Action */}
        {!isLastSlide ? (
          <Pressable
            onPress={handleCreateAccount}
            hitSlop={10}
            accessibilityRole="button"
            accessibilityLabel="Skip intro"
            style={[styles.skipPill, { top: Math.max(insets.top, 16) + 8 }]}
          >
            <Text style={styles.skipPillText}>Skip</Text>
          </Pressable>
        ) : null}
      </View>

      {/* Bottom Floating Sheet */}
      <View
        style={[
          styles.bottomSheet,
          {
            backgroundColor: isDark ? '#16151A' : '#FFFFFF',
            paddingBottom: Math.max(insets.bottom + 14, 28),
          },
        ]}
      >
        {/* Pagination Dots */}
        <PaginationDots
          total={WELCOME_SLIDES.length}
          activeIndex={activeIndex}
          style={styles.pagination}
        />

        {/* Slide Feature Badge */}
        <View
          style={[
            styles.featureBadge,
            { backgroundColor: isDark ? 'rgba(253, 76, 130, 0.16)' : '#FFF1F5' },
          ]}
        >
          <Ionicons name={activeSlide.icon} size={13} color="#FD4C82" />
          <Text style={styles.featureBadgeText}>{activeSlide.badge}</Text>
        </View>

        {/* Text Section */}
        <View style={styles.contentSection}>
          <Text style={[styles.title, { color: colors.text }]}>{activeSlide.title}</Text>
          <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
            {activeSlide.subtitle}
          </Text>
        </View>

        {/* Primary Action Button */}
        <View style={styles.buttonContainer}>
          <CustomButton
            title={isLastSlide ? 'Create an account' : 'Continue'}
            onPress={handlePrimaryPress}
            size="lg"
            style={styles.actionButton}
            textStyle={styles.buttonText}
          />

          <View style={styles.signInRow}>
            <Text style={[styles.signInPrompt, { color: colors.textSecondary }]}>
              Already have an account?{' '}
            </Text>
            <Pressable onPress={handleSignIn} hitSlop={8}>
              <Text style={styles.signInLink}>Sign in</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000000',
  },
  imageContainer: {
    width: '100%',
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
  },
  backgroundImage: {
    width: '100%',
    height: '100%',
  },
  imageScrim: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(0, 0, 0, 0.22)',
  },
  skipPill: {
    position: 'absolute',
    right: 20,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 18,
    backgroundColor: 'rgba(0, 0, 0, 0.45)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.25)',
  },
  skipPillText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '600',
  },
  bottomSheet: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    borderTopLeftRadius: 34,
    borderTopRightRadius: 34,
    paddingTop: 22,
    paddingHorizontal: 26,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.12,
    shadowRadius: 16,
    elevation: 14,
  },
  pagination: {
    marginBottom: 16,
  },
  featureBadge: {
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 14,
    marginBottom: 14,
  },
  featureBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#FD4C82',
    letterSpacing: 0.6,
  },
  contentSection: {
    alignItems: 'center',
    marginBottom: 26,
    minHeight: 112,
  },
  title: {
    fontSize: 27,
    lineHeight: 34,
    fontWeight: '700',
    textAlign: 'center',
    letterSpacing: -0.3,
    marginBottom: 10,
  },
  subtitle: {
    fontSize: 14.5,
    lineHeight: 21,
    fontWeight: '400',
    textAlign: 'center',
    paddingHorizontal: 8,
  },
  buttonContainer: {
    width: '100%',
  },
  actionButton: {
    backgroundColor: '#FD4C82',
    borderColor: '#FD4C82',
    borderRadius: 14,
    height: 52,
    shadowColor: '#FD4C82',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 4,
  },
  buttonText: {
    fontSize: 16,
    fontWeight: '600',
    letterSpacing: 0.1,
  },
  signInRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 16,
  },
  signInPrompt: {
    fontSize: 14,
  },
  signInLink: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FD4C82',
  },
});
