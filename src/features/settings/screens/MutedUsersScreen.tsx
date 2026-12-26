import React, { useEffect, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useTheme } from '@/theme';
import { useAuthStore } from '@/store/useAuthStore';
import { MutedUserEntry, useMuteStore } from '@/store/useMuteStore';
import { ScreenWrapper } from '@/components/common/ScreenWrapper';

export const MutedUsersScreen: React.FC = () => {
  const router = useRouter();
  const { colors, isDark } = useTheme();
  const isAuthenticated = useAuthStore(state => state.isAuthenticated);
  const { mutedUsers, unmuteUser, syncFromBackend } = useMuteStore();
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    if (isAuthenticated) {
      syncFromBackend().catch(() => {});
    }
  }, [isAuthenticated, syncFromBackend]);

  const handleRefresh = async () => {
    if (!isAuthenticated) return;
    setRefreshing(true);
    await syncFromBackend();
    setRefreshing(false);
  };

  const handleUnmute = (entry: MutedUserEntry) => {
    Alert.alert('Unmute Notifications', `Resume notifications from ${entry.name}?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Unmute',
        onPress: () => {
          void unmuteUser(entry.userId, isAuthenticated);
        },
      },
    ]);
  };

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/(tabs)' as never);
    }
  };

  const cardBackground = isDark ? '#1C1B22' : '#FFFFFF';
  const cardBorder = isDark ? 'rgba(255, 255, 255, 0.08)' : '#EFEFEF';
  const rowDivider = isDark ? 'rgba(255, 255, 255, 0.06)' : '#F3F4F6';

  return (
    <ScreenWrapper
      scrollable
      refreshing={refreshing}
      onRefresh={isAuthenticated ? handleRefresh : undefined}
      contentContainerStyle={[styles.container, { backgroundColor: colors.background }]}
    >
      <View style={styles.header}>
        <Pressable
          onPress={handleBack}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel="Back"
          style={[
            styles.backBtn,
            { backgroundColor: isDark ? '#23222A' : '#F3F4F6', borderColor: cardBorder },
          ]}
        >
          <Ionicons name="arrow-back" size={20} color={colors.text} />
        </Pressable>

        <Text style={[styles.headerTitle, { color: colors.text }]}>Muted Users</Text>

        <View
          style={[
            styles.countBadge,
            { backgroundColor: isDark ? 'rgba(253, 76, 130, 0.16)' : '#FFF1F5' },
          ]}
        >
          <Text style={styles.countText}>{mutedUsers.length}</Text>
        </View>
      </View>

      <View style={[styles.card, { backgroundColor: cardBackground, borderColor: cardBorder }]}>
        {mutedUsers.length === 0 ? (
          <View style={styles.emptyWrap}>
            <Ionicons name="volume-mute-outline" size={32} color={colors.textMuted} />
            <Text style={[styles.emptyTitle, { color: colors.text }]}>No Muted Users</Text>
            <Text style={[styles.emptySub, { color: colors.textSecondary }]}>
              Mute any conversation from its chat menu to silence alerts while keeping the chat
              open.
            </Text>
          </View>
        ) : (
          mutedUsers.map((entry, idx) => (
            <View
              key={entry.id}
              style={[
                styles.row,
                idx < mutedUsers.length - 1
                  ? { borderBottomWidth: 1, borderBottomColor: rowDivider }
                  : undefined,
              ]}
            >
              <Image source={{ uri: entry.avatarUri }} style={styles.avatar} contentFit="cover" />
              <View style={styles.info}>
                <Text style={[styles.nameText, { color: colors.text }]} numberOfLines={1}>
                  {entry.name}
                </Text>
                <Text style={[styles.subText, { color: colors.textSecondary }]} numberOfLines={1}>
                  Muted on {entry.dateLabel}
                </Text>
              </View>
              <Pressable
                onPress={() => handleUnmute(entry)}
                style={[styles.unmuteBtn, { borderColor: cardBorder }]}
              >
                <Text style={styles.unmuteText}>Unmute</Text>
              </Pressable>
            </View>
          ))
        )}
      </View>
    </ScreenWrapper>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 16,
    paddingTop: 6,
    paddingBottom: 32,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    marginBottom: 14,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
  },
  countBadge: {
    minWidth: 34,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 10,
  },
  countText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FD4C82',
  },
  card: {
    borderRadius: 18,
    borderWidth: 1,
    paddingHorizontal: 14,
  },
  emptyWrap: {
    alignItems: 'center',
    paddingVertical: 36,
    paddingHorizontal: 16,
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: '700',
    marginTop: 12,
  },
  emptySub: {
    fontSize: 12.5,
    textAlign: 'center',
    lineHeight: 18,
    marginTop: 4,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    gap: 12,
  },
  avatar: {
    width: 46,
    height: 46,
    borderRadius: 23,
  },
  info: {
    flex: 1,
  },
  nameText: {
    fontSize: 14,
    fontWeight: '600',
  },
  subText: {
    fontSize: 12,
    marginTop: 2,
  },
  unmuteBtn: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  unmuteText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#FD4C82',
  },
});
