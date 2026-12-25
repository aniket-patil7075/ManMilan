import React, { useState } from 'react';
import { ActivityIndicator, StyleSheet, View, ViewStyle } from 'react-native';
import { Image, ImageProps } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/theme';

export interface ImageLoaderProps extends ImageProps {
  containerStyle?: ViewStyle;
}

export const ImageLoader: React.FC<ImageLoaderProps> = ({
  source,
  style,
  containerStyle,
  contentFit = 'cover',
  transition = 200,
  ...rest
}) => {
  const { colors } = useTheme();
  const [isLoading, setIsLoading] = useState(false);
  const [hasError, setHasError] = useState(false);

  return (
    <View style={[styles.container, containerStyle]}>
      {hasError ? (
        <View style={[styles.fallback, { backgroundColor: colors.borderSubtle }, style]}>
          <Ionicons name="image-outline" size={28} color={colors.textMuted} />
        </View>
      ) : (
        <Image
          source={source}
          style={style}
          contentFit={contentFit}
          transition={transition}
          onLoadStart={() => setIsLoading(true)}
          onLoad={() => setIsLoading(false)}
          onError={() => {
            setIsLoading(false);
            setHasError(true);
          }}
          {...rest}
        />
      )}

      {isLoading && (
        <View style={[styles.loaderOverlay, { backgroundColor: colors.borderSubtle }]}>
          <ActivityIndicator color={colors.primary} size="small" />
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    overflow: 'hidden',
    position: 'relative',
  },
  fallback: {
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
    height: '100%',
  },
  loaderOverlay: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
