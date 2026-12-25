/**
 * Centralized color palette and semantic tokens.
 */

export const palette = {
  // Neutral base
  white: '#FFFFFF',
  black: '#000000',
  transparent: 'transparent',

  // Grays
  gray50: '#F9FAFB',
  gray100: '#F3F4F6',
  gray200: '#E5E7EB',
  gray300: '#D1D5DB',
  gray400: '#9CA3AF',
  gray500: '#6B7280',
  gray600: '#4B5563',
  gray700: '#374151',
  gray800: '#1F2937',
  gray900: '#111827',

  // Primary / Brand (Matrimony Rose Pink)
  primary50: '#FFF1F5',
  primary100: '#FFE4EC',
  primary500: '#FD4C82',
  primary600: '#E8396E',
  primary700: '#C92558',

  // Secondary / Accent
  secondary50: '#F0FDFA',
  secondary500: '#14B8A6',
  secondary600: '#0D9488',

  // Status colors
  success: '#10B981',
  successLight: '#ECFDF5',
  warning: '#F59E0B',
  warningLight: '#FFFBEB',
  error: '#EF4444',
  errorLight: '#FEF2F2',
  info: '#3B82F6',
  infoLight: '#EFF6FF',
} as const;

export interface ColorTheme {
  primary: string;
  primaryLight: string;
  primaryDark: string;
  secondary: string;
  background: string;
  surface: string;
  card: string;
  text: string;
  textSecondary: string;
  textMuted: string;
  textInverse: string;
  border: string;
  borderSubtle: string;
  divider: string;
  error: string;
  errorLight: string;
  success: string;
  successLight: string;
  warning: string;
  warningLight: string;
  info: string;
  infoLight: string;
  disabled: string;
  disabledText: string;
  backdrop: string;
  ripple: string;
}

export const lightColors: ColorTheme = {
  primary: palette.primary500,
  primaryLight: palette.primary100,
  primaryDark: palette.primary700,
  secondary: palette.secondary500,
  background: palette.gray50,
  surface: palette.white,
  card: palette.white,
  text: palette.gray900,
  textSecondary: palette.gray600,
  textMuted: palette.gray400,
  textInverse: palette.white,
  border: palette.gray200,
  borderSubtle: palette.gray100,
  divider: palette.gray200,
  error: palette.error,
  errorLight: palette.errorLight,
  success: palette.success,
  successLight: palette.successLight,
  warning: palette.warning,
  warningLight: palette.warningLight,
  info: palette.info,
  infoLight: palette.infoLight,
  disabled: palette.gray200,
  disabledText: palette.gray400,
  backdrop: 'rgba(0, 0, 0, 0.5)',
  ripple: 'rgba(0, 0, 0, 0.08)',
};

export const darkColors: ColorTheme = {
  primary: palette.primary500,
  primaryLight: palette.primary700,
  primaryDark: palette.primary600,
  secondary: palette.secondary500,
  background: '#0B0F19',
  surface: palette.gray900,
  card: palette.gray800,
  text: palette.gray50,
  textSecondary: palette.gray300,
  textMuted: palette.gray500,
  textInverse: palette.gray900,
  border: palette.gray700,
  borderSubtle: palette.gray800,
  divider: palette.gray700,
  error: palette.error,
  errorLight: '#451A1A',
  success: palette.success,
  successLight: '#064E3B',
  warning: palette.warning,
  warningLight: '#78350F',
  info: palette.info,
  infoLight: '#1E3A8A',
  disabled: palette.gray800,
  disabledText: palette.gray600,
  backdrop: 'rgba(0, 0, 0, 0.75)',
  ripple: 'rgba(255, 255, 255, 0.08)',
};
