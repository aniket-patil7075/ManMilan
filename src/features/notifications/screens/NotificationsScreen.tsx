import React from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useRouter } from 'expo-router';
import { SafeAreaContainer } from '@/components/common/SafeAreaContainer';
import { USER_PROFILE_PHOTOS } from '@/constants';
import { useTheme } from '@/theme';
import { NotificationsHeader } from '../components/NotificationsHeader';
import { NotificationSectionHeader } from '../components/NotificationSectionHeader';
import { NotificationItem } from '../components/NotificationItem';
import { NotificationItemData, NotificationSectionData } from '../types';

const NOTIFICATION_SECTIONS: NotificationSectionData[] = [
  {
    id: 'recent',
    title: 'Recent',
    items: [
      {
        id: '1',
        name: 'Shanaya Gupta',
        message: 'Shanaya Gupta recently viewed\nyour profile',
        timestamp: 'Now',
        avatar: { uri: USER_PROFILE_PHOTOS[0] },
        type: 'view',
        targetRoute: '/profile/1',
      },
      {
        id: '2',
        name: 'Anshika',
        message: 'Anshika had sent you an interest\nShe is waiting for your response',
        timestamp: '5 Min',
        avatar: { uri: USER_PROFILE_PHOTOS[5] },
        type: 'interest',
        targetRoute: '/(tabs)/inbox',
      },
      {
        id: '3',
        name: 'Ishani',
        message: 'Ishani & 2 others have shortlisted\nyour profile know more about them',
        timestamp: '10 Min',
        avatar: { uri: USER_PROFILE_PHOTOS[7] },
        type: 'shortlist',
        targetRoute: '/(tabs)/matches',
      },
    ],
  },
  {
    id: 'earlier',
    title: 'Earlier',
    items: [
      {
        id: '4',
        name: 'Manasvi Goyal',
        message: 'Manasvi Goyal recently viewed your\nprofile',
        timestamp: '4 PM',
        avatar: { uri: USER_PROFILE_PHOTOS[1] },
        type: 'view',
        targetRoute: '/profile/1',
      },
      {
        id: '5',
        name: 'Vrinda',
        message: 'Vrinda had sent you an interest\nShe is waiting for your response',
        timestamp: '3 PM',
        avatar: { uri: USER_PROFILE_PHOTOS[6] },
        type: 'interest',
        targetRoute: '/(tabs)/inbox',
      },
      {
        id: '6',
        name: 'Isha',
        message: 'Isha & 2 others have shortlisted\nyour profile know more about them',
        timestamp: '1 PM',
        avatar: { uri: USER_PROFILE_PHOTOS[2] },
        type: 'shortlist',
        targetRoute: '/(tabs)/matches',
      },
    ],
  },
];

export const NotificationsScreen: React.FC = () => {
  const router = useRouter();
  const { colors, isDark } = useTheme();

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/(tabs)');
    }
  };

  const handleItemPress = (notification: NotificationItemData) => {
    if (notification.targetRoute) {
      router.push(notification.targetRoute as never);
    }
  };

  return (
    <SafeAreaContainer edges={['top', 'left', 'right', 'bottom']} style={styles.safeArea}>
      <StatusBar style={isDark ? 'light' : 'dark'} />

      {/* Screen Header */}
      <NotificationsHeader onBackPress={handleBack} />

      {/* Notifications Grouped List */}
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
        style={{ backgroundColor: colors.background }}
      >
        {NOTIFICATION_SECTIONS.map((section, index) => (
          <View
            key={section.id}
            style={[styles.sectionBlock, index > 0 && styles.subsequentSection]}
          >
            <NotificationSectionHeader title={section.title} />

            {section.items.map(item => (
              <NotificationItem key={item.id} notification={item} onPress={handleItemPress} />
            ))}
          </View>
        ))}
      </ScrollView>
    </SafeAreaContainer>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingBottom: 24,
  },
  sectionBlock: {
    marginBottom: 8,
  },
  subsequentSection: {
    marginTop: 8,
  },
});
