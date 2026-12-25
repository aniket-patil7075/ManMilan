import React, { useEffect, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useTheme } from '@/theme';
import { useAuthStore } from '@/store/useAuthStore';
import { BlockedUserEntry, useBlockStore } from '@/store/useBlockStore';
import { ScreenWrapper } from '@/components/common/ScreenWrapper';

export const BlockedUsersScreen: React.FC = () => {
  const router = useRouter();
  const { colors, isDark } = useTheme();
  const isAuthenticated = useAuthStore(state => state.isAuthenticated);
  const { blockedUsers, syncFromBackend, unblockUser } = useBlockStore();

  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    if (!isAuthenticated) return;
    syncFromBackend().catch(() => {});
  }, [isAuthenticated, syncFromBackend]);

  const handleRefresh = async () => {
    setRefreshing(true);
    if (isAuthenticated) {
      await syncFromBackend();
    }
    setRefreshing(false);
  };

  const handleUnblock = (entry: BlockedUserEntry) => {
    Alert.alert('Unblock User', `Remove ${entry.name} from your blocked users list?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Unblock',
        onPress: () => {
          void unblockUser(entry, isAuthenticated);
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
      onRefresh={handleRefresh}
      contentContainerStyle={[styles.container, { backgroundColor: colors.background }]}
    >
      {/* Header */}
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

        <Text style={[styles.headerTitle, { color: colors.text }]}>Blocked Users</Text>
        <View
          style={[
            styles.countBadge,
            { backgroundColor: isDark ? 'rgba(253, 76, 130, 0.16)' : '#FFF1F5' },
          ]}
        >
          <Text style={styles.countText}>{blockedUsers.length}</Text>
        </View>
      </View>

      {/* Blocked Users Card */}
      <View style={[styles.card, { backgroundColor: cardBackground, borderColor: cardBorder }]}>
        {blockedUsers.length === 0 ? (
          <View style={styles.emptyWrap}>
            <Ionicons name="ban-outline" size={32} color={colors.textMuted} />
            <Text style={[styles.emptyTitle, { color: colors.text }]}>No Blocked Users</Text>
            <Text style={[styles.emptySub, { color: colors.textSecondary }]}>
              Users you block from Matches, Inbox, Chat, or Profile screens will appear here.
            </Text>
          </View>
        ) : (
          blockedUsers.map((entry, idx) => (
            <View
              key={entry.id}
              style={[
                styles.blockedRow,
                idx < blockedUsers.length - 1
                  ? { borderBottomWidth: 1, borderBottomColor: rowDivider }
                  : undefined,
              ]}
            >
              <Image
                source={{ uri: entry.avatarUri }}
                style={styles.blockedAvatar}
                contentFit="cover"
              />
              <View style={styles.blockedInfo}>
                <Text style={[styles.rowTitle, { color: colors.text }]} numberOfLines={1}>
                  {entry.name}
                </Text>
                <Text style={[styles.rowSub, { color: colors.textSecondary }]} numberOfLines={1}>
                  {entry.reason} • {entry.dateLabel}
                </Text>
              </View>
              <Pressable
                onPress={() => handleUnblock(entry)}
                style={[styles.unblockBtn, { borderColor: cardBorder }]}
              >
                <Text style={styles.unblockText}>Unblock</Text>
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
  blockedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    gap: 12,
  },
  blockedAvatar: {
    width: 46,
    height: 46,
    borderRadius: 23,
  },
  blockedInfo: {
    flex: 1,
  },
  rowTitle: {
    fontSize: 14,
    fontWeight: '600',
  },
  rowSub: {
    fontSize: 12,
    marginTop: 2,
  },
  unblockBtn: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  unblockText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#FD4C82',
  },
});
