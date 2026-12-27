import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { SafeAreaContainer } from '@/components/common/SafeAreaContainer';
import { EmptyState } from '@/components/common/EmptyState';
import { MatchBreakdownSkeleton } from '@/components/loaders/ScreenSkeletons';
import { LOGGED_IN_USER_PHOTO, USER_PROFILE_PHOTOS } from '@/constants';
import { useTheme } from '@/theme';
import { useAuthStore } from '@/store/useAuthStore';
import { useOnboardingDraftStore } from '@/features/profile/store/useOnboardingDraftStore';
import { BackendProfile, profilesApi, SavedFilterPreferences } from '@/services/api/manmilanApi';
import { evaluateCompatibility } from '../utils/compatibility';

type FilterTab = 'all' | 'matched' | 'unmatched';

export const MatchBreakdownScreen: React.FC = () => {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors, isDark } = useTheme();
  const { id, partnerName, partnerAvatar } = useLocalSearchParams<{
    id?: string;
    partnerName?: string;
    partnerAvatar?: string;
  }>();
  const isAuthenticated = useAuthStore(state => state.isAuthenticated);
  const authUser = useAuthStore(state => state.user);
  const draft = useOnboardingDraftStore(state => state.draft);

  const [partnerProfile, setPartnerProfile] = useState<BackendProfile | null>(null);
  const [myProfile, setMyProfile] = useState<BackendProfile | null>(
    (authUser?.profile as BackendProfile | undefined) || null
  );
  const [savedFilters, setSavedFilters] = useState<SavedFilterPreferences | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(Boolean(isAuthenticated && id));
  const [activeTab, setActiveTab] = useState<FilterTab>('all');
  const chatNavLockRef = useRef(false);

  useEffect(() => {
    let active = true;
    void Promise.resolve().then(async () => {
      if (!active) return;
      if (!isAuthenticated || !id) {
        setIsLoading(false);
        return;
      }

      setIsLoading(true);
      try {
        const [target, me, filters] = await Promise.all([
          profilesApi.getProfileById(id),
          profilesApi.getMyProfile().catch(() => null),
          profilesApi.getMyFilters().catch(() => null),
        ]);
        if (!active) return;
        setPartnerProfile(target);
        if (me) setMyProfile(me);
        if (filters) setSavedFilters(filters);
      } catch {
        if (active) setPartnerProfile(null);
      } finally {
        if (active) setIsLoading(false);
      }
    });

    return () => {
      active = false;
    };
  }, [id, isAuthenticated]);

  const breakdown = useMemo(() => {
    if (!partnerProfile) return null;
    return evaluateCompatibility(partnerProfile, myProfile, draft, savedFilters);
  }, [partnerProfile, myProfile, draft, savedFilters]);

  const visibleItems = useMemo(() => {
    if (!breakdown) return [];
    if (activeTab === 'matched') return breakdown.items.filter(item => item.isMatched);
    if (activeTab === 'unmatched') return breakdown.items.filter(item => !item.isMatched);
    return breakdown.items;
  }, [breakdown, activeTab]);

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/(tabs)');
    }
  };

  const handleOpenChat = () => {
    if (!partnerProfile || chatNavLockRef.current) return;
    chatNavLockRef.current = true;
    setTimeout(() => {
      chatNavLockRef.current = false;
    }, 800);

    router.push({
      pathname: '/chat/[id]',
      params: {
        id: partnerProfile.id,
        partnerUserId: partnerProfile.userId,
        partnerName: partnerProfile.displayName || partnerProfile.fullName,
        partnerAvatar: partnerProfile.avatarUrl || USER_PROFILE_PHOTOS[0],
        isOnline: partnerProfile.isOnline ? '1' : '0',
      },
    } as never);
  };

  const displayPartnerName =
    partnerProfile?.displayName || partnerProfile?.fullName || partnerName || 'Match';
  const partnerFirstName = displayPartnerName.split(' ')[0] || 'Match';
  const resolvedPartnerAvatar =
    partnerProfile?.avatarUrl || partnerAvatar || USER_PROFILE_PHOTOS[0];
  const resolvedMyAvatar = myProfile?.avatarUrl || draft.profileImageUri || LOGGED_IN_USER_PHOTO;

  const cardBg = isDark ? colors.surface : '#FFFFFF';
  const cardBorder = isDark ? colors.borderSubtle : '#EFEFEF';
  const compareBoxBg = isDark ? colors.background : '#F9FAFB';

  return (
    <SafeAreaContainer edges={['top', 'left', 'right']} style={styles.root}>
      <StatusBar style={isDark ? 'light' : 'dark'} />

      {/* Top Header */}
      <View
        style={[
          styles.header,
          {
            backgroundColor: colors.background,
            borderBottomColor: isDark ? colors.borderSubtle : '#F3F4F6',
          },
        ]}
      >
        <Pressable
          onPress={handleBack}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel="Go back"
          style={[styles.iconCircleBtn, { backgroundColor: cardBg, borderColor: cardBorder }]}
        >
          <Ionicons name="arrow-back" size={20} color={colors.text} />
        </Pressable>

        <View style={styles.headerCenter}>
          <Text style={[styles.headerTitle, { color: colors.text }]} numberOfLines={1}>
            Match Breakdown
          </Text>
          <Text style={[styles.headerSubtitle, { color: colors.textSecondary }]} numberOfLines={1}>
            You &amp; {partnerFirstName}
          </Text>
        </View>

        {id ? (
          <Pressable
            onPress={() => router.push(`/profile/${id}` as never)}
            hitSlop={6}
            style={[
              styles.profileBtn,
              {
                backgroundColor: isDark ? 'rgba(253, 76, 130, 0.16)' : '#FFF1F5',
                borderColor: isDark ? 'rgba(253, 76, 130, 0.35)' : '#FCE7F3',
              },
            ]}
          >
            <Text style={styles.profileBtnText}>Profile</Text>
          </Pressable>
        ) : (
          <View style={styles.headerSpacer} />
        )}
      </View>

      {isLoading ? (
        <MatchBreakdownSkeleton />
      ) : !partnerProfile || !breakdown ? (
        <View style={styles.emptyWrap}>
          <EmptyState
            iconName="analytics-outline"
            title="Breakdown Unavailable"
            description="Could not load compatibility details right now. Please try again."
          />
        </View>
      ) : (
        <>
          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={[
              styles.scrollContent,
              { paddingBottom: Math.max(insets.bottom, 16) + 90 },
            ]}
          >
            {/* Hero Score Summary Card */}
            <View
              style={[styles.summaryCard, { backgroundColor: cardBg, borderColor: cardBorder }]}
            >
              <View style={styles.avatarsScoreRow}>
                <View style={styles.avatarBlock}>
                  <Image
                    source={{ uri: resolvedMyAvatar }}
                    style={[styles.avatarImg, { borderColor: '#FD4C82' }]}
                    contentFit="cover"
                  />
                  <Text style={[styles.avatarLabel, { color: colors.textSecondary }]}>You</Text>
                </View>

                <View style={styles.scoreCenter}>
                  <View style={styles.scoreBadge}>
                    <Ionicons name="flame" size={16} color="#FFFFFF" />
                    <Text style={styles.scoreBadgeValue}>{breakdown.score}%</Text>
                  </View>
                  <Text style={[styles.scoreCaption, { color: colors.textSecondary }]}>
                    Overall Match
                  </Text>
                </View>

                <View style={styles.avatarBlock}>
                  <Image
                    source={{ uri: resolvedPartnerAvatar }}
                    style={[styles.avatarImg, { borderColor: '#3B82F6' }]}
                    contentFit="cover"
                  />
                  <Text
                    style={[styles.avatarLabel, { color: colors.textSecondary }]}
                    numberOfLines={1}
                  >
                    {partnerFirstName}
                  </Text>
                </View>
              </View>

              {/* Progress Bar */}
              <View
                style={[styles.progressTrack, { backgroundColor: isDark ? '#2B2934' : '#F3F4F6' }]}
              >
                <View
                  style={[styles.progressFill, { width: `${Math.max(8, breakdown.score)}%` }]}
                />
              </View>

              {/* Matched vs Not Matched Summary Counts */}
              <View style={styles.countsRow}>
                <View
                  style={[
                    styles.countBox,
                    {
                      backgroundColor: isDark
                        ? 'rgba(16, 185, 129, 0.14)'
                        : 'rgba(16, 185, 129, 0.09)',
                    },
                  ]}
                >
                  <Ionicons name="checkmark-circle" size={18} color="#10B981" />
                  <Text style={styles.countMatchedText}>
                    {breakdown.matchedCount} Sections Matched
                  </Text>
                </View>

                <View
                  style={[
                    styles.countBox,
                    {
                      backgroundColor: isDark
                        ? 'rgba(239, 68, 68, 0.14)'
                        : 'rgba(239, 68, 68, 0.08)',
                    },
                  ]}
                >
                  <Ionicons name="close-circle" size={18} color="#EF4444" />
                  <Text style={styles.countMismatchText}>
                    {breakdown.notMatchedCount} Not Matched
                  </Text>
                </View>
              </View>
            </View>

            {/* Filter Tabs */}
            <View style={styles.tabsRow}>
              {(
                [
                  { key: 'all', label: `All (${breakdown.totalCount})` },
                  { key: 'matched', label: `Matched (${breakdown.matchedCount})` },
                  { key: 'unmatched', label: `Not Matched (${breakdown.notMatchedCount})` },
                ] as const
              ).map(tab => {
                const selected = activeTab === tab.key;
                return (
                  <Pressable
                    key={tab.key}
                    onPress={() => setActiveTab(tab.key)}
                    style={[
                      styles.tabPill,
                      {
                        backgroundColor: selected ? '#FD4C82' : cardBg,
                        borderColor: selected ? '#FD4C82' : cardBorder,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.tabPillText,
                        { color: selected ? '#FFFFFF' : colors.textSecondary },
                      ]}
                    >
                      {tab.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            {/* Criteria Breakdown Cards */}
            {visibleItems.length === 0 ? (
              <View
                style={[styles.allGoodCard, { backgroundColor: cardBg, borderColor: cardBorder }]}
              >
                <Ionicons
                  name={activeTab === 'unmatched' ? 'sparkles' : 'information-circle-outline'}
                  size={24}
                  color={activeTab === 'unmatched' ? '#10B981' : colors.textMuted}
                />
                <Text style={[styles.allGoodTitle, { color: colors.text }]}>
                  {activeTab === 'unmatched'
                    ? 'Every section matched!'
                    : 'No matched sections found'}
                </Text>
                <Text style={[styles.allGoodSub, { color: colors.textSecondary }]}>
                  {activeTab === 'unmatched'
                    ? `All ${breakdown.totalCount} compatibility sections align with ${partnerFirstName}.`
                    : 'Try adjusting your partner filter preferences to widen results.'}
                </Text>
              </View>
            ) : (
              visibleItems.map(item => (
                <View
                  key={item.id}
                  style={[
                    styles.criterionCard,
                    { backgroundColor: cardBg, borderColor: cardBorder },
                  ]}
                >
                  <View style={styles.criterionHeader}>
                    <View style={styles.criterionTitleRow}>
                      <View
                        style={[
                          styles.criterionIconWrap,
                          {
                            backgroundColor: item.isMatched
                              ? isDark
                                ? 'rgba(16, 185, 129, 0.16)'
                                : '#ECFDF5'
                              : isDark
                                ? 'rgba(239, 68, 68, 0.16)'
                                : '#FEF2F2',
                          },
                        ]}
                      >
                        <Ionicons
                          name={item.icon as keyof typeof Ionicons.glyphMap}
                          size={18}
                          color={item.isMatched ? '#10B981' : '#EF4444'}
                        />
                      </View>
                      <View>
                        <Text style={[styles.criterionTitle, { color: colors.text }]}>
                          {item.label}
                        </Text>
                        <Text style={[styles.criterionCategory, { color: colors.textMuted }]}>
                          {item.category}
                        </Text>
                      </View>
                    </View>

                    <View
                      style={[
                        styles.statusBadge,
                        {
                          backgroundColor: item.isMatched
                            ? isDark
                              ? 'rgba(16, 185, 129, 0.18)'
                              : '#ECFDF5'
                            : isDark
                              ? 'rgba(239, 68, 68, 0.18)'
                              : '#FEF2F2',
                        },
                      ]}
                    >
                      <Ionicons
                        name={item.isMatched ? 'checkmark' : 'close'}
                        size={13}
                        color={item.isMatched ? '#10B981' : '#EF4444'}
                      />
                      <Text
                        style={[
                          styles.statusBadgeText,
                          { color: item.isMatched ? '#10B981' : '#EF4444' },
                        ]}
                      >
                        {item.isMatched ? 'Matched' : 'Not Matched'}
                      </Text>
                    </View>
                  </View>

                  {/* Side-by-side comparison */}
                  <View style={styles.compareRow}>
                    <View
                      style={[
                        styles.compareBox,
                        { backgroundColor: compareBoxBg, borderColor: cardBorder },
                      ]}
                    >
                      <Text style={[styles.compareLabel, { color: colors.textMuted }]}>
                        YOU / PREFERENCE
                      </Text>
                      <Text style={[styles.compareValue, { color: colors.text }]} numberOfLines={2}>
                        {item.yourValue}
                      </Text>
                    </View>

                    <View
                      style={[
                        styles.compareBox,
                        { backgroundColor: compareBoxBg, borderColor: cardBorder },
                      ]}
                    >
                      <Text style={[styles.compareLabel, { color: colors.textMuted }]}>
                        {partnerFirstName.toUpperCase()}
                      </Text>
                      <Text style={[styles.compareValue, { color: colors.text }]} numberOfLines={2}>
                        {item.theirValue}
                      </Text>
                    </View>
                  </View>

                  <Text style={[styles.reasonText, { color: colors.textSecondary }]}>
                    {item.reason}
                  </Text>

                  {item.sharedTags && item.sharedTags.length > 0 ? (
                    <View style={styles.sharedTagsRow}>
                      {item.sharedTags.map(tag => (
                        <View
                          key={tag}
                          style={[
                            styles.sharedTagChip,
                            {
                              backgroundColor: isDark ? 'rgba(253, 76, 130, 0.16)' : '#FFF1F5',
                            },
                          ]}
                        >
                          <Text style={styles.sharedTagText}>{tag}</Text>
                        </View>
                      ))}
                    </View>
                  ) : null}
                </View>
              ))
            )}
          </ScrollView>

          {/* Bottom Floating Action Bar */}
          <View
            style={[
              styles.bottomDock,
              {
                backgroundColor: cardBg,
                borderTopColor: cardBorder,
                paddingBottom: Math.max(insets.bottom, 12),
              },
            ]}
          >
            <Pressable
              onPress={() => router.push(`/profile/${partnerProfile.id}` as never)}
              style={[styles.secondaryDockBtn, { borderColor: cardBorder }]}
            >
              <Text style={[styles.secondaryDockText, { color: colors.text }]}>View Profile</Text>
            </Pressable>

            <Pressable onPress={handleOpenChat} style={styles.primaryDockBtn}>
              <Ionicons name="chatbubbles" size={17} color="#FFFFFF" />
              <Text style={styles.primaryDockText}>Message {partnerFirstName}</Text>
            </Pressable>
          </View>
        </>
      )}
    </SafeAreaContainer>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  iconCircleBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerCenter: {
    flex: 1,
    alignItems: 'center',
    paddingHorizontal: 8,
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: '700',
  },
  headerSubtitle: {
    fontSize: 12,
    marginTop: 1,
  },
  profileBtn: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 16,
    borderWidth: 1,
  },
  profileBtnText: {
    color: '#FD4C82',
    fontSize: 12.5,
    fontWeight: '600',
  },
  headerSpacer: {
    width: 58,
  },
  emptyWrap: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 16,
    gap: 12,
  },
  summaryCard: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 18,
  },
  avatarsScoreRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  avatarBlock: {
    alignItems: 'center',
    width: 80,
  },
  avatarImg: {
    width: 58,
    height: 58,
    borderRadius: 29,
    borderWidth: 2.5,
  },
  avatarLabel: {
    fontSize: 12,
    fontWeight: '600',
    marginTop: 6,
  },
  scoreCenter: {
    alignItems: 'center',
  },
  scoreBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#FD4C82',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
  },
  scoreBadgeValue: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '800',
  },
  scoreCaption: {
    fontSize: 12,
    fontWeight: '500',
    marginTop: 6,
  },
  progressTrack: {
    height: 8,
    borderRadius: 4,
    overflow: 'hidden',
    marginTop: 18,
  },
  progressFill: {
    height: '100%',
    borderRadius: 4,
    backgroundColor: '#FD4C82',
  },
  countsRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 14,
  },
  countBox: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 9,
    paddingHorizontal: 8,
    borderRadius: 12,
  },
  countMatchedText: {
    color: '#10B981',
    fontSize: 12.5,
    fontWeight: '700',
  },
  countMismatchText: {
    color: '#EF4444',
    fontSize: 12.5,
    fontWeight: '700',
  },
  tabsRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 2,
  },
  tabPill: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 18,
    borderWidth: 1,
  },
  tabPillText: {
    fontSize: 12.5,
    fontWeight: '600',
  },
  allGoodCard: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 24,
    alignItems: 'center',
  },
  allGoodTitle: {
    fontSize: 16,
    fontWeight: '700',
    marginTop: 10,
  },
  allGoodSub: {
    fontSize: 13,
    textAlign: 'center',
    marginTop: 4,
  },
  criterionCard: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 15,
  },
  criterionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  criterionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  criterionIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  criterionTitle: {
    fontSize: 14.5,
    fontWeight: '700',
  },
  criterionCategory: {
    fontSize: 11.5,
    marginTop: 1,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
  },
  statusBadgeText: {
    fontSize: 11.5,
    fontWeight: '700',
  },
  compareRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 12,
  },
  compareBox: {
    flex: 1,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 11,
    paddingVertical: 9,
  },
  compareLabel: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.4,
  },
  compareValue: {
    fontSize: 13,
    fontWeight: '600',
    marginTop: 4,
  },
  reasonText: {
    fontSize: 12.5,
    marginTop: 10,
    lineHeight: 18,
  },
  sharedTagsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 10,
  },
  sharedTagChip: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  sharedTagText: {
    color: '#FD4C82',
    fontSize: 11.5,
    fontWeight: '600',
  },
  bottomDock: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 16,
    paddingTop: 12,
    borderTopWidth: 1,
  },
  secondaryDockBtn: {
    flex: 0.9,
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryDockText: {
    fontSize: 14,
    fontWeight: '600',
  },
  primaryDockBtn: {
    flex: 1.4,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#FD4C82',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  primaryDockText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
});
