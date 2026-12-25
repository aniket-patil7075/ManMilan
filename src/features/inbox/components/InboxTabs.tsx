import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { InboxTabType } from '../types';

export interface InboxTabsProps {
  activeTab: InboxTabType;
  onSelectTab: (tab: InboxTabType) => void;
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

export const InboxTabs: React.FC<InboxTabsProps> = ({ activeTab, onSelectTab }) => {
  return (
    <View style={styles.container}>
      {TABS.map(tab => {
        const isActive = activeTab === tab.id;
        return (
          <Pressable
            key={tab.id}
            onPress={() => onSelectTab(tab.id)}
            accessibilityRole="tab"
            accessibilityState={{ selected: isActive }}
            style={styles.tabItem}
          >
            <Text
              style={[styles.tabLabel, isActive ? styles.activeTabLabel : styles.inactiveTabLabel]}
            >
              {tab.label}
            </Text>
            {isActive ? (
              <View style={styles.activeIndicator} />
            ) : (
              <View style={styles.inactiveSpacer} />
            )}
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
    justifyContent: 'space-between',
    paddingHorizontal: 8,
    paddingTop: 4,
    paddingBottom: 16,
  },
  tabItem: {
    alignItems: 'center',
    paddingHorizontal: 12,
  },
  tabLabel: {
    fontSize: 16,
    letterSpacing: -0.2,
  },
  activeTabLabel: {
    color: '#FD4C82',
    fontWeight: '600',
  },
  inactiveTabLabel: {
    color: '#6B7280',
    fontWeight: '400',
  },
  activeIndicator: {
    width: 38,
    height: 2.5,
    borderRadius: 2,
    backgroundColor: '#FD4C82',
    marginTop: 6,
  },
  inactiveSpacer: {
    height: 2.5,
    marginTop: 6,
  },
});
