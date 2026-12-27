import React, { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useRouter } from 'expo-router';
import { SafeAreaContainer } from '@/components/common/SafeAreaContainer';
import { EmptyState } from '@/components/common/EmptyState';
import { NotificationsSkeleton } from '@/components/loaders/ScreenSkeletons';
import { USER_PROFILE_PHOTOS } from '@/constants';
import { useTheme } from '@/theme';
import { useAuthStore } from '@/store/useAuthStore';
import { notificationsApi } from '@/services/api/manmilanApi';
import { NotificationsHeader } from '../components/NotificationsHeader';
import { NotificationSectionHeader } from '../components/NotificationSectionHeader';
import { NotificationItem } from '../components/NotificationItem';
import { NotificationItemData, NotificationSectionData } from '../types';

export const NotificationsScreen: React.FC = () => {
  const router = useRouter();
  const { colors, isDark } = useTheme();
  const isAuthenticated = useAuthStore(state => state.isAuthenticated);
  const [sections, setSections] = useState<NotificationSectionData[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(isAuthenticated);

  useEffect(() => {
    let active = true;
    void Promise.resolve().then(() => {
      if (!active) return;
      if (!isAuthenticated) {
        setSections([]);
        setIsLoading(false);
        return;
      }

      setIsLoading(true);

      notificationsApi
        .list()
        .then(({ items }) => {
          if (!active) return;
          const now = Date.now();
          const recent: NotificationItemData[] = [];
          const earlier: NotificationItemData[] = [];

          items.forEach((n, idx) => {
            const ageHours = (now - new Date(n.createdAt).getTime()) / (1000 * 60 * 60);
            const mappedType =
              n.type === 'INTEREST_RECEIVED' || n.type === 'INTEREST_ACCEPTED'
                ? 'interest'
                : n.type === 'MESSAGE'
                  ? 'shortlist'
                  : 'view';

            const targetRoute =
              n.type === 'MESSAGE'
                ? '/(tabs)/chats'
                : n.type === 'INTEREST_RECEIVED' || n.type === 'INTEREST_ACCEPTED'
                  ? '/(tabs)/inbox'
                  : '/(tabs)/matches';

            const item: NotificationItemData = {
              id: n.id,
              name: n.title,
              message: `${n.title}\n${n.body}`,
              timestamp: new Date(n.createdAt).toLocaleTimeString([], {
                hour: '2-digit',
                minute: '2-digit',
              }),
              avatar: { uri: USER_PROFILE_PHOTOS[idx % USER_PROFILE_PHOTOS.length] },
              type: mappedType,
              targetRoute,
              read: n.isRead,
            };

            if (ageHours < 24) {
              recent.push(item);
            } else {
              earlier.push(item);
            }
          });

          const nextSections: NotificationSectionData[] = [];
          if (recent.length > 0) {
            nextSections.push({ id: 'recent', title: 'Recent', items: recent });
          }
          if (earlier.length > 0) {
            nextSections.push({ id: 'earlier', title: 'Earlier', items: earlier });
          }
          setSections(nextSections);
        })
        .catch(() => {
          // Keep current alerts on transient network errors
        })
        .finally(() => {
          if (active) setIsLoading(false);
        });
    });

    return () => {
      active = false;
    };
  }, [isAuthenticated]);

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/(tabs)');
    }
  };

  const handleItemPress = (notification: NotificationItemData) => {
    if (isAuthenticated) {
      notificationsApi.markRead(notification.id).catch(() => {});
    }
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
      {isLoading ? (
        <NotificationsSkeleton />
      ) : sections.length === 0 ? (
        <EmptyState
          iconName="notifications-off-outline"
          title="No Alerts Yet"
          description="When members view your profile, shortlist you, or send an interest, you will see updates here."
        />
      ) : (
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
          style={{ backgroundColor: colors.background }}
        >
          {sections.map((section, index) => (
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
      )}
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
