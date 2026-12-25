import React from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  RefreshControl,
  ScrollView,
  StyleProp,
  StyleSheet,
  View,
  ViewStyle,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { Edge } from 'react-native-safe-area-context';
import { useTheme } from '@/theme';
import { SafeAreaContainer } from './SafeAreaContainer';

export interface ScreenWrapperProps {
  children: React.ReactNode;
  scrollable?: boolean;
  refreshing?: boolean;
  onRefresh?: () => void;
  style?: StyleProp<ViewStyle>;
  contentContainerStyle?: StyleProp<ViewStyle>;
  edges?: Edge[];
  keyboardAvoiding?: boolean;
  keyboardVerticalOffset?: number;
  statusBarColor?: 'light' | 'dark' | 'auto';
  backgroundColor?: string;
}

export const ScreenWrapper: React.FC<ScreenWrapperProps> = ({
  children,
  scrollable = false,
  refreshing = false,
  onRefresh,
  style,
  contentContainerStyle,
  edges = ['top', 'left', 'right'],
  keyboardAvoiding = Platform.OS === 'ios',
  keyboardVerticalOffset = Platform.OS === 'ios' ? 0 : 20,
  statusBarColor = 'auto',
  backgroundColor,
}) => {
  const { colors, isDark } = useTheme();

  const containerBg =
    backgroundColor !== undefined
      ? isDark && (backgroundColor === '#FFFFFF' || backgroundColor === colors.surface)
        ? colors.background
        : backgroundColor
      : colors.background;

  const statusBarStyle =
    statusBarColor === 'auto' ? (isDark ? 'light' : 'dark') : isDark ? 'light' : statusBarColor;

  const content = scrollable ? (
    <ScrollView
      style={[styles.scroll, { backgroundColor: containerBg }, style]}
      contentContainerStyle={[styles.scrollContent, contentContainerStyle]}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
      refreshControl={
        onRefresh ? (
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        ) : undefined
      }
    >
      {children}
    </ScrollView>
  ) : (
    <View style={[styles.flex, { backgroundColor: containerBg }, contentContainerStyle, style]}>
      {children}
    </View>
  );

  return (
    <SafeAreaContainer edges={edges} style={{ backgroundColor: containerBg }}>
      <StatusBar style={statusBarStyle} />
      {keyboardAvoiding ? (
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          keyboardVerticalOffset={keyboardVerticalOffset}
          style={styles.flex}
        >
          {content}
        </KeyboardAvoidingView>
      ) : (
        content
      )}
    </SafeAreaContainer>
  );
};

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
  },
});
