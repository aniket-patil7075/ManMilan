import React, { useCallback, useEffect, useState } from 'react';
import { Alert, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { USER_PROFILE_PHOTOS } from '@/constants';
import { useTheme } from '@/theme';
import { useAuthStore } from '@/store/useAuthStore';
import { useBlockStore } from '@/store/useBlockStore';
import { matchesApi } from '@/services/api/manmilanApi';
import { ScreenWrapper } from '@/components/common/ScreenWrapper';
import { EmptyState } from '@/components/common/EmptyState';
import { ShortlistedSkeleton } from '@/components/loaders/ScreenSkeletons';

interface ShortlistedCardData {
  id: string;
  userId: string;
  name: string;
  age: number;
  occupation: string;
  city: string;
  religion: string;
  height: string;
  avatarUri: string;
  isVerified: boolean;
  isInterestSent?: boolean;
}

export const ShortlistedScreen: React.FC = () => {
  const router = useRouter();
  const { colors, isDark } = useTheme();
  const isAuthenticated = useAuthStore(state => state.isAuthenticated);
  const blockedUsers = useBlockStore(state => state.blockedUsers);

  const [items, setItems] = useState<ShortlistedCardData[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(isAuthenticated);
  const [refreshing, setRefreshing] = useState(false);

  const fetchShortlist = useCallback(async (): Promise<ShortlistedCardData[] | null> => {
    if (!isAuthenticated) return null;
    try {
      const [shortlist, sent] = await Promise.all([
        matchesApi.getShortlist(),
        matchesApi.getSentInterests().catch(() => []),
      ]);

      const sentSet = new Set(sent.filter(s => s.status !== 'WITHDRAWN').map(s => s.receiverId));

      const mapped: ShortlistedCardData[] = [];
      shortlist.forEach((entry, idx) => {
        const p = entry.target?.profile;
        if (!p) return;
        mapped.push({
          id: p.id,
          userId: entry.targetUserId,
          name: p.displayName || p.fullName,
          age: p.age ?? 26,
          occupation: p.occupation || 'Professional',
          city: p.currentCity || 'India',
          religion: p.religion || 'Hindu',
          height: p.height || '5\'4"',
          avatarUri: p.avatarUrl || USER_PROFILE_PHOTOS[idx % USER_PROFILE_PHOTOS.length],
          isVerified: Boolean(entry.target?.isVerified),
          isInterestSent: sentSet.has(entry.targetUserId),
        });
      });

      return mapped;
    } catch {
      return null;
    }
  }, [isAuthenticated]);

  useEffect(() => {
    let active = true;
    void Promise.resolve().then(() => {
      if (!active) return;
      if (!isAuthenticated) {
        setItems([]);
        setIsLoading(false);
        return;
      }

      setIsLoading(true);
      fetchShortlist()
        .then(mapped => {
          if (active && mapped !== null) {
            setItems(mapped);
          }
        })
        .finally(() => {
          if (active) {
            setIsLoading(false);
          }
        });
    });
    return () => {
      active = false;
    };
  }, [fetchShortlist, isAuthenticated]);

  const handleRefresh = async () => {
    setRefreshing(true);
    const mapped = await fetchShortlist();
    if (mapped !== null) {
      setItems(mapped);
    }
    setRefreshing(false);
  };

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/(tabs)' as never);
    }
  };

  const handleRemove = async (item: ShortlistedCardData) => {
    const previous = items;
    setItems(prev => prev.filter(entry => entry.id !== item.id));

    if (isAuthenticated && !item.userId.startsWith('demo-')) {
      try {
        await matchesApi.toggleShortlist(item.userId);
      } catch {
        setItems(previous);
        Alert.alert('Error', 'Unable to update shortlist right now.');
      }
    }
  };

  const handleSendInterest = async (item: ShortlistedCardData) => {
    if (item.isInterestSent) return;
    setItems(prev =>
      prev.map(entry => (entry.id === item.id ? { ...entry, isInterestSent: true } : entry))
    );
    if (isAuthenticated && !item.userId.startsWith('demo-')) {
      try {
        await matchesApi.sendInterest(item.userId);
      } catch (err) {
        setItems(prev =>
          prev.map(entry => (entry.id === item.id ? { ...entry, isInterestSent: false } : entry))
        );
        const msg = (err as { message?: string })?.message || 'Unable to send interest.';
        Alert.alert('Error', msg);
      }
    }
  };

  const visibleItems = React.useMemo(() => {
    const blockedSet = new Set(
      blockedUsers.flatMap(b => [b.userId, b.profileId].filter(Boolean) as string[])
    );
    return items.filter(entry => !blockedSet.has(entry.id) && !blockedSet.has(entry.userId));
  }, [items, blockedUsers]);

  const cardBackground = isDark ? '#1C1B22' : '#FFFFFF';
  const cardBorder = isDark ? 'rgba(255, 255, 255, 0.08)' : '#EFEFEF';

  return (
    <ScreenWrapper
      scrollable={false}
      style={[styles.root, { backgroundColor: colors.background }]}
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

        <Text style={[styles.headerTitle, { color: colors.text }]}>Shortlisted Profiles</Text>

        <View
          style={[
            styles.countBadge,
            { backgroundColor: isDark ? 'rgba(253, 76, 130, 0.16)' : '#FFF1F5' },
          ]}
        >
          <Text style={styles.countBadgeText}>{visibleItems.length}</Text>
        </View>
      </View>

      {isLoading ? (
        <ShortlistedSkeleton />
      ) : (
        <FlatList
          data={visibleItems}
          keyExtractor={item => item.id}
          showsVerticalScrollIndicator={false}
          refreshing={refreshing}
          onRefresh={handleRefresh}
          contentContainerStyle={styles.listContent}
          renderItem={({ item }) => (
            <Pressable
              onPress={() => router.push(`/profile/${item.id}` as never)}
              style={({ pressed }) => [
                styles.card,
                {
                  backgroundColor: cardBackground,
                  borderColor: cardBorder,
                  opacity: pressed ? 0.94 : 1,
                },
              ]}
            >
              <Image source={{ uri: item.avatarUri }} style={styles.avatar} contentFit="cover" />

              <View style={styles.cardBody}>
                <View style={styles.nameRow}>
                  <Text style={[styles.nameText, { color: colors.text }]} numberOfLines={1}>
                    {item.name}, {item.age}
                  </Text>
                  {item.isVerified && (
                    <MaterialCommunityIcons name="check-decagram" size={16} color="#3B82F6" />
                  )}
                </View>

                <Text style={[styles.metaText, { color: colors.textSecondary }]} numberOfLines={1}>
                  {item.occupation} • {item.height}
                </Text>
                <Text style={[styles.subMetaText, { color: colors.textMuted }]} numberOfLines={1}>
                  {item.city} • {item.religion}
                </Text>

                <View style={styles.actionsRow}>
                  <Pressable
                    onPress={() => handleSendInterest(item)}
                    style={[
                      styles.interestBtn,
                      {
                        backgroundColor: item.isInterestSent
                          ? isDark
                            ? '#23222A'
                            : '#F3F4F6'
                          : '#FD4C82',
                      },
                    ]}
                  >
                    <Ionicons
                      name={item.isInterestSent ? 'checkmark-circle' : 'heart-outline'}
                      size={15}
                      color={item.isInterestSent ? '#10B981' : '#FFFFFF'}
                    />
                    <Text
                      style={[
                        styles.interestBtnText,
                        { color: item.isInterestSent ? colors.text : '#FFFFFF' },
                      ]}
                    >
                      {item.isInterestSent ? 'Interest Sent' : 'Send Interest'}
                    </Text>
                  </Pressable>

                  <Pressable
                    onPress={() => handleRemove(item)}
                    hitSlop={8}
                    accessibilityRole="button"
                    accessibilityLabel="Remove from shortlist"
                    style={[
                      styles.removeBtn,
                      {
                        backgroundColor: isDark ? '#23222A' : '#F9FAFB',
                        borderColor: cardBorder,
                      },
                    ]}
                  >
                    <Ionicons name="bookmark" size={16} color="#FD4C82" />
                  </Pressable>
                </View>
              </View>
            </Pressable>
          )}
          ListEmptyComponent={
            <EmptyState
              title="No Shortlisted Profiles Yet"
              description="Tap the heart or bookmark icon on profiles you like to save them here for later."
            />
          }
        />
      )}
    </ScreenWrapper>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  container: {
    flex: 1,
    paddingHorizontal: 16,
    paddingTop: 6,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    marginBottom: 12,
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
  countBadgeText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FD4C82',
  },
  listContent: {
    paddingBottom: 32,
    gap: 12,
  },
  card: {
    flexDirection: 'row',
    borderRadius: 18,
    borderWidth: 1,
    padding: 12,
    gap: 14,
  },
  avatar: {
    width: 88,
    height: 108,
    borderRadius: 14,
  },
  cardBody: {
    flex: 1,
    justifyContent: 'space-between',
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  nameText: {
    fontSize: 16,
    fontWeight: '700',
    flexShrink: 1,
  },
  metaText: {
    fontSize: 13,
    fontWeight: '500',
    marginTop: 2,
  },
  subMetaText: {
    fontSize: 12,
    marginTop: 2,
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 10,
  },
  interestBtn: {
    flex: 1,
    height: 36,
    borderRadius: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  interestBtnText: {
    fontSize: 13,
    fontWeight: '700',
  },
  removeBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
