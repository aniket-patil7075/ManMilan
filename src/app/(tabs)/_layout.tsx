import React from 'react';
import { Tabs } from 'expo-router';
import { FloatingCapsuleTabBar } from '@/components/navigation/FloatingCapsuleTabBar';

export default function TabsLayout() {
  return (
    <Tabs
      tabBar={props => <FloatingCapsuleTabBar {...props} />}
      screenOptions={{
        headerShown: false,
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Home',
        }}
      />

      <Tabs.Screen
        name="matches"
        options={{
          title: 'Matches',
        }}
      />

      <Tabs.Screen
        name="inbox"
        options={{
          title: 'Inbox',
        }}
      />

      <Tabs.Screen
        name="chats"
        options={{
          title: 'Chats',
        }}
      />
    </Tabs>
  );
}
