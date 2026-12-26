import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useTheme } from '@/theme';
import { InboxTabType } from '../types';

export interface InboxTabsProps {
  activeTab: InboxTabType;
  onSelectTab: (tab: InboxTabType) => void;
  counts?: Partial<Record<InboxTabType, number>>;
}

interface TabConfig {
  id: InboxTabType;
  label: string;
}

const TABS: TabConfig[] = [
  { id: 'accepted', label: 'Accepted' },
  { id: 'sent', label: 'Sent' },
  { id: 'received', label: 'Received' },
];

export const InboxTabs: React.FC<InboxTabsProps> = ({ activeTab, onSelectTab, counts }) => {
  const { colors, isDark } = useTheme();

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: isDark ? '#1A1921' : '#F3F4F6',
          borderColor: isDark ? 'rgba(255, 255, 255, 0.08)' : '#E5E7EB',
        },
      ]}
    >
      {TABS.map(tab => {
        const isActive = activeTab === tab.id;
        const count = counts?.[tab.id];

        return (
          <Pressable
            key={tab.id}
            onPress={() => onSelectTab(tab.id)}
            accessibilityRole="tab"
            accessibilityState={{ selected: isActive }}
            style={({ pressed }) => [
              styles.tabItem,
              isActive && [
                styles.activeTabItem,
                {
                  backgroundColor: isDark ? '#282634' : '#FFFFFF',
                },
              ],
              { opacity: pressed ? 0.85 : 1 },
            ]}
          >
            <Text
              numberOfLines={1}
              style={[
                styles.tabLabel,
                {
                  color: isActive ? '#FD4C82' : colors.textSecondary,
                  fontWeight: isActive ? '700' : '500',
                },
              ]}
            >
              {tab.label}
            </Text>

            {typeof count === 'number' ? (
              <View
                style={[
                  styles.countPill,
                  {
                    backgroundColor: isActive
                      ? 'rgba(253, 76, 130, 0.14)'
                      : isDark
                        ? 'rgba(255, 255, 255, 0.08)'
                        : '#E5E7EB',
                  },
                ]}
              >
                <Text
                  style={[styles.countText, { color: isActive ? '#FD4C82' : colors.textSecondary }]}
                >
                  {count}
                </Text>
              </View>
            ) : null}
          </Pressable>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 16,
    borderWidth: 1,
    padding: 4,
    marginBottom: 14,
    gap: 4,
  },
  tabItem: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 9,
    paddingHorizontal: 6,
    borderRadius: 12,
    gap: 6,
  },
  activeTabItem: {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 2,
  },
  tabLabel: {
    fontSize: 13.5,
    letterSpacing: -0.1,
  },
  countPill: {
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    paddingHorizontal: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  countText: {
    fontSize: 11,
    fontWeight: '700',
  },
});
