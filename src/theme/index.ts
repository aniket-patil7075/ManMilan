import { useColorScheme } from 'react-native';
import { useAppStore } from '@/store/useAppStore';
import { ColorTheme, darkColors, lightColors } from './colors';
import { borderRadius, shadows, spacing, zIndex } from './spacing';
import { fontSizes, fontWeights, lineHeights, typographyPresets } from './typography';

export * from './colors';
export * from './typography';
export * from './spacing';

export interface Theme {
  colors: ColorTheme;
  isDark: boolean;
  spacing: typeof spacing;
  borderRadius: typeof borderRadius;
  shadows: typeof shadows;
  zIndex: typeof zIndex;
  fontSizes: typeof fontSizes;
  lineHeights: typeof lineHeights;
  fontWeights: typeof fontWeights;
  typography: typeof typographyPresets;
}

export const createTheme = (isDark: boolean): Theme => ({
  colors: isDark ? darkColors : lightColors,
  isDark,
  spacing,
  borderRadius,
  shadows,
  zIndex,
  fontSizes,
  lineHeights,
  fontWeights,
  typography: typographyPresets,
});

/**
 * Custom hook to get the active theme based on user preference or system color scheme.
 */
export const useTheme = (): Theme => {
  const scheme = useColorScheme();
  const themePreference = useAppStore(state => state.themePreference);
  const isDark = themePreference === 'system' ? scheme === 'dark' : themePreference === 'dark';
  return createTheme(isDark);
};
