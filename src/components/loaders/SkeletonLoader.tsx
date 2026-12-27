import React, { useEffect, useState } from 'react';
import {
  Animated,
  DimensionValue,
  Easing,
  StyleProp,
  StyleSheet,
  View,
  ViewStyle,
} from 'react-native';
import { useTheme } from '@/theme';

export interface SkeletonBoxProps {
  width?: DimensionValue;
  height: DimensionValue;
  borderRadius?: number;
  tone?: 'default' | 'accent' | 'onPrimary';
  style?: StyleProp<ViewStyle>;
}

export const SkeletonBox: React.FC<SkeletonBoxProps> = ({
  width = '100%',
  height,
  borderRadius = 10,
  tone = 'default',
  style,
}) => {
  const { isDark } = useTheme();
  const [pulse] = useState(() => new Animated.Value(0.45));

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 1,
          duration: 750,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(pulse, {
          toValue: 0.45,
          duration: 750,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    );
    loop.start();
    return () => {
      loop.stop();
    };
  }, [pulse]);

  const backgroundColor =
    tone === 'onPrimary'
      ? 'rgba(255, 255, 255, 0.55)'
      : tone === 'accent'
        ? isDark
          ? 'rgba(253, 76, 130, 0.28)'
          : 'rgba(253, 76, 130, 0.16)'
        : isDark
          ? '#2C2A35'
          : '#E5E7EB';

  return (
    <Animated.View
      accessibilityRole="progressbar"
      style={[
        {
          width,
          height,
          borderRadius,
          backgroundColor,
          opacity: pulse,
        },
        style,
      ]}
    />
  );
};

export interface SkeletonCircleProps {
  size: number;
  tone?: 'default' | 'accent' | 'onPrimary';
  style?: StyleProp<ViewStyle>;
}

export const SkeletonCircle: React.FC<SkeletonCircleProps> = ({
  size,
  tone = 'default',
  style,
}) => {
  return (
    <SkeletonBox width={size} height={size} borderRadius={size / 2} tone={tone} style={style} />
  );
};

export interface InlineButtonSkeletonProps {
  tone?: 'default' | 'accent' | 'onPrimary';
}

export const InlineButtonSkeleton: React.FC<InlineButtonSkeletonProps> = ({
  tone = 'onPrimary',
}) => {
  return (
    <View style={styles.inlineRow}>
      <SkeletonCircle size={7} tone={tone} />
      <SkeletonBox width={36} height={7} borderRadius={4} tone={tone} />
      <SkeletonCircle size={7} tone={tone} />
    </View>
  );
};

const styles = StyleSheet.create({
  inlineRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
});
