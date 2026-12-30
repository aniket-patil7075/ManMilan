import React, { useCallback, useEffect, useState } from 'react';
import { Alert, Pressable, Share, StyleSheet, Text, View } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useTheme } from '@/theme';
import { useAuthStore } from '@/store/useAuthStore';
import {
  BackendReferralStatus,
  BackendReferralSummary,
  referralsApi,
} from '@/services/api/manmilanApi';
import { ScreenWrapper } from '@/components/common/ScreenWrapper';
import { SkeletonBox } from '@/components/loaders/SkeletonLoader';

const STATUS_BADGE: Record<BackendReferralStatus, { label: string; color: string; bg: string }> = {
  PENDING: { label: 'Pending', color: '#D97706', bg: 'rgba(245, 158, 11, 0.14)' },
  QUALIFIED: { label: 'Qualified', color: '#2563EB', bg: 'rgba(59, 130, 246, 0.14)' },
  REWARDED: { label: 'Rewarded', color: '#059669', bg: 'rgba(16, 185, 129, 0.14)' },
  REJECTED: { label: 'Rejected', color: '#DC2626', bg: 'rgba(239, 68, 68, 0.14)' },
};

function formatDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export const ReferralScreen: React.FC = () => {
  const router = useRouter();
  const { colors, isDark } = useTheme();
  const isAuthenticated = useAuthStore(state => state.isAuthenticated);

  const [summary, setSummary] = useState<BackendReferralSummary | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(isAuthenticated);
  const [refreshing, setRefreshing] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);

  const loadReferrals = useCallback(async () => {
    if (!isAuthenticated) return;
    try {
      const data = await referralsApi.getMyReferrals();
      setSummary(data);
    } catch {
      // Keep last known summary on transient error
    }
  }, [isAuthenticated]);

  useEffect(() => {
    let active = true;
    void Promise.resolve().then(() => {
      if (!active) return;
      if (!isAuthenticated) {
        setIsLoading(false);
        return;
      }
      setIsLoading(true);
      loadReferrals().finally(() => {
        if (active) setIsLoading(false);
      });
    });
    return () => {
      active = false;
    };
  }, [isAuthenticated, loadReferrals]);

  const handleRefresh = async () => {
    setRefreshing(true);
    await loadReferrals();
    setRefreshing(false);
  };

  const handleCopyCode = async () => {
    if (!summary?.referralCode) return;
    await Clipboard.setStringAsync(summary.referralCode);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 1800);
  };

  const handleShareInvite = async () => {
    if (!summary) return;
    const rewardCopy = `Join ManMilan Marathi Matrimony with my referral code ${summary.referralCode} and unlock ₹${summary.config.referredRewardAmount} in your ManMilan Wallet on your first paid plan!`;
    try {
      await Share.share({
        message: `${rewardCopy}\n${summary.referralLink}`,
        title: 'Invite to ManMilan Matrimony',
      });
    } catch {
      Alert.alert('Share Unavailable', 'Could not open system share sheet.');
    }
  };

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/(tabs)' as never);
    }
  };

  const cardBackground = isDark ? '#1C1B22' : '#FFFFFF';
  const cardBorder = isDark ? 'rgba(255, 255, 255, 0.08)' : '#ECECEC';
  const subSurface = isDark ? '#23222A' : '#F8FAFC';

  return (
    <ScreenWrapper
      scrollable
      refreshing={refreshing}
      onRefresh={() => void handleRefresh()}
      contentContainerStyle={[styles.container, { backgroundColor: colors.background }]}
    >
      {/* Header */}
      <View style={styles.headerRow}>
        <Pressable
          onPress={handleBack}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel="Go back"
          style={[
            styles.backBtn,
            { backgroundColor: isDark ? '#23222A' : '#F3F4F6', borderColor: cardBorder },
          ]}
        >
          <Ionicons name="arrow-back" size={20} color={colors.text} />
        </Pressable>

        <Text style={[styles.headerTitle, { color: colors.text }]}>Referral & Earn</Text>

        <Pressable
          onPress={() => router.push('/wallet' as never)}
          style={[
            styles.walletShortcut,
            {
              backgroundColor: isDark ? 'rgba(253, 76, 130, 0.14)' : '#FFF1F5',
              borderColor: isDark ? 'rgba(253, 76, 130, 0.35)' : '#FECDD3',
            },
          ]}
        >
          <Ionicons name="wallet-outline" size={16} color="#FD4C82" />
          <Text style={styles.walletShortcutText}>Wallet</Text>
        </Pressable>
      </View>

      {isLoading ? (
        <View style={styles.skeletonStack}>
          <SkeletonBox width="100%" height={180} borderRadius={22} />
          <View style={styles.statsSkeletonRow}>
            <SkeletonBox width="48%" height={86} borderRadius={16} />
            <SkeletonBox width="48%" height={86} borderRadius={16} />
          </View>
          <SkeletonBox width="100%" height={220} borderRadius={20} />
        </View>
      ) : !isAuthenticated ? (
        <View
          style={[styles.emptyCard, { backgroundColor: cardBackground, borderColor: cardBorder }]}
        >
          <Ionicons name="gift-outline" size={38} color="#FD4C82" />
          <Text style={[styles.emptyTitle, { color: colors.text }]}>Sign In to Refer Friends</Text>
          <Text style={[styles.emptySubtitle, { color: colors.textSecondary }]}>
            Sign in or register to view your unique referral code and track wallet rewards.
          </Text>
        </View>
      ) : (
        <>
          {/* Hero Invite Card */}
          <View
            style={[
              styles.heroCard,
              {
                backgroundColor: isDark ? '#251722' : '#FFF1F5',
                borderColor: isDark ? 'rgba(253, 76, 130, 0.35)' : '#FECDD3',
              },
            ]}
          >
            <View style={styles.heroBadge}>
              <Ionicons name="gift" size={15} color="#FFFFFF" />
              <Text style={styles.heroBadgeText}>
                {summary?.config.isEnabled ? 'ACTIVE REWARDS' : 'PROGRAM PAUSED'}
              </Text>
            </View>

            <Text style={[styles.heroTitle, { color: colors.text }]}>
              Earn ₹{summary?.config.referrerRewardAmount ?? 50} per referral
            </Text>
            <Text style={[styles.heroSubtitle, { color: colors.textSecondary }]}>
              Share your code with friends joining ManMilan. They receive ₹
              {summary?.config.referredRewardAmount ?? 30} and you earn ₹
              {summary?.config.referrerRewardAmount ?? 50} in your wallet when they activate their
              first paid membership plan.
            </Text>

            {/* Referral Code Box */}
            <View
              style={[
                styles.codeBox,
                { backgroundColor: isDark ? '#14131A' : '#FFFFFF', borderColor: cardBorder },
              ]}
            >
              <View>
                <Text style={[styles.codeLabel, { color: colors.textMuted }]}>
                  YOUR REFERRAL CODE
                </Text>
                <Text style={[styles.codeText, { color: colors.text }]}>
                  {summary?.referralCode || '------'}
                </Text>
              </View>

              <Pressable
                onPress={() => void handleCopyCode()}
                style={({ pressed }) => [styles.copyBtn, { opacity: pressed ? 0.85 : 1 }]}
              >
                <Ionicons
                  name={copiedCode ? 'checkmark' : 'copy-outline'}
                  size={16}
                  color="#FD4C82"
                />
                <Text style={styles.copyBtnText}>{copiedCode ? 'Copied' : 'Copy'}</Text>
              </Pressable>
            </View>

            <Pressable
              onPress={() => void handleShareInvite()}
              style={({ pressed }) => [styles.shareBtn, { opacity: pressed ? 0.9 : 1 }]}
            >
              <Ionicons name="share-social-outline" size={18} color="#FFFFFF" />
              <Text style={styles.shareBtnText}>Share Referral Link</Text>
            </Pressable>
          </View>

          {/* Metrics Grid */}
          <View style={styles.metricsGrid}>
            <View
              style={[
                styles.metricCard,
                { backgroundColor: cardBackground, borderColor: cardBorder },
              ]}
            >
              <Text style={[styles.metricLabel, { color: colors.textMuted }]}>Total Referrals</Text>
              <Text style={[styles.metricValue, { color: colors.text }]}>
                {summary?.stats.totalReferrals ?? 0}
              </Text>
            </View>

            <View
              style={[
                styles.metricCard,
                { backgroundColor: cardBackground, borderColor: cardBorder },
              ]}
            >
              <Text style={[styles.metricLabel, { color: colors.textMuted }]}>
                Successful Referrals
              </Text>
              <Text style={[styles.metricValue, { color: '#10B981' }]}>
                {summary?.stats.successfulReferrals ?? 0}
              </Text>
            </View>

            <View
              style={[
                styles.metricCard,
                { backgroundColor: cardBackground, borderColor: cardBorder },
              ]}
            >
              <Text style={[styles.metricLabel, { color: colors.textMuted }]}>Pending Plans</Text>
              <Text style={[styles.metricValue, { color: '#F59E0B' }]}>
                {summary?.stats.pendingReferrals ?? 0}
              </Text>
            </View>

            <View
              style={[
                styles.metricCard,
                { backgroundColor: cardBackground, borderColor: cardBorder },
              ]}
            >
              <Text style={[styles.metricLabel, { color: colors.textMuted }]}>Total Earned</Text>
              <Text style={[styles.metricValue, { color: '#FD4C82' }]}>
                ₹{summary?.stats.totalRewardsEarned ?? 0}
              </Text>
            </View>
          </View>

          {/* Referral History */}
          <View
            style={[
              styles.historyCard,
              { backgroundColor: cardBackground, borderColor: cardBorder },
            ]}
          >
            <Text style={[styles.sectionTitle, { color: colors.text }]}>Referral History</Text>

            {!summary || summary.referrals.length === 0 ? (
              <View style={[styles.emptyHistoryBox, { backgroundColor: subSurface }]}>
                <Ionicons name="people-outline" size={26} color={colors.textMuted} />
                <Text style={[styles.emptyHistoryText, { color: colors.textSecondary }]}>
                  No referrals yet. Share your code above to start earning wallet credits!
                </Text>
              </View>
            ) : (
              summary.referrals.map((item, idx) => {
                const badge = STATUS_BADGE[item.status];
                const isLast = idx === summary.referrals.length - 1;
                return (
                  <View
                    key={item.id}
                    style={[
                      styles.referralRow,
                      !isLast
                        ? {
                            borderBottomWidth: 1,
                            borderBottomColor: isDark ? 'rgba(255,255,255,0.06)' : '#F1F5F9',
                          }
                        : undefined,
                    ]}
                  >
                    <View style={styles.referralMainCol}>
                      <Text style={[styles.referralName, { color: colors.text }]} numberOfLines={1}>
                        {item.referredUserName}
                      </Text>
                      <Text style={[styles.referralMeta, { color: colors.textSecondary }]}>
                        Joined {formatDate(item.registeredAt)}
                        {item.referredProfileCode ? ` • ${item.referredProfileCode}` : ''}
                      </Text>
                    </View>

                    <View style={styles.referralRightCol}>
                      <View style={[styles.statusPill, { backgroundColor: badge.bg }]}>
                        <Text style={[styles.statusPillText, { color: badge.color }]}>
                          {badge.label}
                        </Text>
                      </View>
                      <Text
                        style={[
                          styles.rewardValueText,
                          {
                            color: item.status === 'REWARDED' ? '#10B981' : colors.textSecondary,
                          },
                        ]}
                      >
                        {item.status === 'REWARDED' ? `+₹${item.rewardAmount}` : '₹0'}
                      </Text>
                    </View>
                  </View>
                );
              })
            )}
          </View>
        </>
      )}
    </ScreenWrapper>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 18,
    paddingBottom: 32,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 8,
    marginBottom: 18,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 19,
    fontWeight: '700',
  },
  walletShortcut: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 14,
    borderWidth: 1,
  },
  walletShortcutText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#FD4C82',
  },
  skeletonStack: {
    gap: 14,
  },
  statsSkeletonRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  emptyCard: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 28,
    alignItems: 'center',
    gap: 10,
  },
  emptyTitle: {
    fontSize: 17,
    fontWeight: '700',
  },
  emptySubtitle: {
    fontSize: 13.5,
    textAlign: 'center',
    lineHeight: 20,
  },
  heroCard: {
    borderRadius: 22,
    borderWidth: 1,
    padding: 18,
    marginBottom: 16,
  },
  heroBadge: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#FD4C82',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    marginBottom: 10,
  },
  heroBadgeText: {
    color: '#FFFFFF',
    fontSize: 10.5,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  heroTitle: {
    fontSize: 22,
    fontWeight: '800',
    marginBottom: 6,
  },
  heroSubtitle: {
    fontSize: 13,
    lineHeight: 19,
    marginBottom: 16,
  },
  codeBox: {
    borderRadius: 16,
    borderWidth: 1,
    paddingHorizontal: 16,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  codeLabel: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.7,
    marginBottom: 2,
  },
  codeText: {
    fontSize: 20,
    fontWeight: '800',
    letterSpacing: 1.4,
  },
  copyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    backgroundColor: 'rgba(253, 76, 130, 0.12)',
  },
  copyBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FD4C82',
  },
  shareBtn: {
    height: 48,
    borderRadius: 14,
    backgroundColor: '#FD4C82',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  shareBtnText: {
    color: '#FFFFFF',
    fontSize: 14.5,
    fontWeight: '700',
  },
  metricsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 12,
    marginBottom: 16,
  },
  metricCard: {
    width: '48.3%',
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
  },
  metricLabel: {
    fontSize: 11.5,
    fontWeight: '600',
    marginBottom: 6,
  },
  metricValue: {
    fontSize: 22,
    fontWeight: '800',
  },
  historyCard: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 16,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 12,
  },
  emptyHistoryBox: {
    borderRadius: 14,
    padding: 20,
    alignItems: 'center',
    gap: 8,
  },
  emptyHistoryText: {
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 19,
  },
  referralRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    gap: 12,
  },
  referralMainCol: {
    flex: 1,
  },
  referralName: {
    fontSize: 14.5,
    fontWeight: '700',
  },
  referralMeta: {
    fontSize: 12,
    marginTop: 2,
  },
  referralRightCol: {
    alignItems: 'flex-end',
    gap: 4,
  },
  statusPill: {
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 999,
  },
  statusPillText: {
    fontSize: 11,
    fontWeight: '700',
  },
  rewardValueText: {
    fontSize: 13.5,
    fontWeight: '700',
  },
});
