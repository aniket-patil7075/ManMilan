import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Tabs } from 'expo-router';
import { useTheme } from '@/theme';

type TabBarProps = Parameters<NonNullable<React.ComponentProps<typeof Tabs>['tabBar']>>[0];

interface TabConfig {
  name: string;
  label: string;
  activeIcon: keyof typeof Ionicons.glyphMap;
  inactiveIcon: keyof typeof Ionicons.glyphMap;
  hasBadge?: boolean;
}

const TAB_CONFIGS: Record<string, TabConfig> = {
  index: {
    name: 'index',
    label: 'Home',
    activeIcon: 'home',
    inactiveIcon: 'home-outline',
  },
  matches: {
    name: 'matches',
    label: 'Matches',
    activeIcon: 'heart',
    inactiveIcon: 'heart-outline',
  },
  inbox: {
    name: 'inbox',
    label: 'Inbox',
    activeIcon: 'paper-plane',
    inactiveIcon: 'paper-plane-outline',
    hasBadge: true,
  },
  chats: {
    name: 'chats',
    label: 'Chats',
    activeIcon: 'chatbubbles',
    inactiveIcon: 'chatbubbles-outline',
  },
};

export const FloatingCapsuleTabBar: React.FC<TabBarProps> = ({
  state,
  descriptors,
  emitter,
  navigateToTab,
  insets,
}) => {
  const safeInsets = useSafeAreaInsets();
  const bottomInset = insets?.bottom ?? safeInsets.bottom;
  const { isDark } = useTheme();

  return (
    <View
      style={[
        styles.floatingContainer,
        {
          bottom: Math.max(bottomInset, 12) + 6,
          backgroundColor: isDark ? '#1C1917' : '#FFFFFF',
          borderColor: isDark ? 'rgba(255, 255, 255, 0.15)' : 'rgba(0, 0, 0, 0.08)',
          shadowOpacity: isDark ? 0.35 : 0.1,
          shadowRadius: isDark ? 14 : 18,
          shadowOffset: { width: 0, height: isDark ? 6 : 8 },
          elevation: isDark ? 12 : 10,
        },
      ]}
    >
      {state.routes.map((route, index) => {
        const { options } = descriptors[route.key];
        const isFocused = state.index === index;
        const config = TAB_CONFIGS[route.name] || {
          name: route.name,
          label: options.title || route.name,
          activeIcon: 'grid',
          inactiveIcon: 'grid-outline',
        };

        const onPress = () => {
          const event = emitter.emit({
            type: 'tabPress',
            target: route.key,
            canPreventDefault: true,
          });

          if (!isFocused && !event.defaultPrevented) {
            navigateToTab(route.key);
          }
        };

        const onLongPress = () => {
          emitter.emit({
            type: 'tabLongPress',
            target: route.key,
          });
        };

        return (
          <Pressable
            key={route.key}
            onPress={onPress}
            onLongPress={onLongPress}
            accessibilityRole="tab"
            accessibilityState={{ selected: isFocused }}
            accessibilityLabel={config.label}
            style={({ pressed }) => [
              styles.tabButton,
              isFocused && {
                backgroundColor: isDark ? 'rgba(255, 255, 255, 0.18)' : '#FD4C82',
              },
              { opacity: pressed ? 0.85 : 1 },
            ]}
          >
            <View style={styles.iconWrapper}>
              <Ionicons
                name={isFocused ? config.activeIcon : config.inactiveIcon}
                size={24}
                color={isFocused ? '#FFFFFF' : isDark ? 'rgba(255, 255, 255, 0.65)' : '#64748B'}
              />
              {config.hasBadge ? (
                <View
                  style={[
                    styles.badgeDot,
                    {
                      borderColor: isFocused
                        ? isDark
                          ? '#1C1917'
                          : '#FD4C82'
                        : isDark
                          ? '#1C1917'
                          : '#FFFFFF',
                      backgroundColor: isFocused && !isDark ? '#FFFFFF' : '#FD4C82',
                    },
                  ]}
                />
              ) : null}
            </View>
          </Pressable>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  floatingContainer: {
    position: 'absolute',
    left: 12,
    right: 12,
    height: 64,
    borderRadius: 32,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingHorizontal: 10,
    borderWidth: 1,
    shadowColor: '#000000',
    zIndex: 999,
  },
  tabButton: {
    width: 68,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconWrapper: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
    width: 34,
    height: 34,
  },
  badgeDot: {
    position: 'absolute',
    bottom: 2,
    right: 0,
    width: 8,
    height: 8,
    borderRadius: 4,
    borderWidth: 1.5,
  },
});
