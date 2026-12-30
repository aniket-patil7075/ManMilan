import React, { useCallback, useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useTheme } from '@/theme';
import { useAuthStore } from '@/store/useAuthStore';
import {
  BackendWalletSummary,
  BackendWalletTransactionSource,
  walletApi,
} from '@/services/api/manmilanApi';
import { ScreenWrapper } from '@/components/common/ScreenWrapper';
import { SkeletonBox } from '@/components/loaders/SkeletonLoader';

const SOURCE_LABELS: Record<BackendWalletTransactionSource, string> = {
  REFERRAL: 'Referral Reward',
  PACKAGE_PURCHASE: 'Package Purchase',
  ADMIN_ADJUSTMENT: 'Admin Credit',
  REFUND: 'Refund',
  WITHDRAWAL: 'Withdrawal',
};

function formatDateTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return `${date.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })} • ${date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
}

export const WalletScreen: React.FC = () => {
  const router = useRouter();
  const { colors, isDark } = useTheme();
  const isAuthenticated = useAuthStore(state => state.isAuthenticated);

  const [wallet, setWallet] = useState<BackendWalletSummary | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(isAuthenticated);
  const [refreshing, setRefreshing] = useState(false);

  const loadWallet = useCallback(async () => {
    if (!isAuthenticated) return;
    try {
      const data = await walletApi.getWallet();
      setWallet(data);
    } catch {
      // Keep cached wallet on transient error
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
      loadWallet().finally(() => {
        if (active) setIsLoading(false);
      });
    });
    return () => {
      active = false;
    };
  }, [isAuthenticated, loadWallet]);

  const handleRefresh = async () => {
    setRefreshing(true);
    await loadWallet();
    setRefreshing(false);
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

        <Text style={[styles.headerTitle, { color: colors.text }]}>ManMilan Wallet</Text>

        <Pressable
          onPress={() => router.push('/referral' as never)}
          style={[
            styles.referralShortcut,
            {
              backgroundColor: isDark ? 'rgba(253, 76, 130, 0.14)' : '#FFF1F5',
              borderColor: isDark ? 'rgba(253, 76, 130, 0.35)' : '#FECDD3',
            },
          ]}
        >
          <Ionicons name="gift-outline" size={16} color="#FD4C82" />
          <Text style={styles.referralShortcutText}>Refer</Text>
        </Pressable>
      </View>

      {isLoading ? (
        <View style={styles.skeletonStack}>
          <SkeletonBox width="100%" height={175} borderRadius={22} />
          <View style={styles.summarySkeletonRow}>
            <SkeletonBox width="48%" height={84} borderRadius={16} />
            <SkeletonBox width="48%" height={84} borderRadius={16} />
          </View>
          <SkeletonBox width="100%" height={230} borderRadius={20} />
        </View>
      ) : !isAuthenticated ? (
        <View
          style={[styles.emptyCard, { backgroundColor: cardBackground, borderColor: cardBorder }]}
        >
          <Ionicons name="wallet-outline" size={38} color="#FD4C82" />
          <Text style={[styles.emptyTitle, { color: colors.text }]}>Sign In to View Wallet</Text>
          <Text style={[styles.emptySubtitle, { color: colors.textSecondary }]}>
            Sign in to view your wallet balance, referral credits, and membership deductions.
          </Text>
        </View>
      ) : (
        <>
          {/* Wallet Balance Hero */}
          <View
            style={[
              styles.balanceCard,
              {
                backgroundColor: isDark ? '#1F1B2C' : '#111827',
              },
            ]}
          >
            <View style={styles.balanceTopRow}>
              <View>
                <Text style={styles.balanceLabel}>Total Wallet Balance</Text>
                <Text style={styles.balanceValue}>₹{wallet?.balance ?? 0}</Text>
              </View>
              <View style={styles.walletIconBadge}>
                <Ionicons name="wallet" size={24} color="#FD4C82" />
              </View>
            </View>

            <View style={styles.availableRow}>
              <Text style={styles.availableLabel}>Available for Plans</Text>
              <Text style={styles.availableAmount}>₹{wallet?.availableBalance ?? 0}</Text>
            </View>

            <Text style={styles.policyNote}>
              Wallet balance can be applied directly toward ManMilan Premium & VIP packages.
            </Text>

            <View style={styles.heroActionsRow}>
              <Pressable
                onPress={() => router.push('/plans' as never)}
                style={({ pressed }) => [styles.usePlansBtn, { opacity: pressed ? 0.9 : 1 }]}
              >
                <Ionicons name="sparkles" size={16} color="#FFFFFF" />
                <Text style={styles.usePlansBtnText}>Use on Membership Plans</Text>
              </Pressable>
            </View>
          </View>

          {/* Credits vs Deductions */}
          <View style={styles.statsRow}>
            <View
              style={[styles.statBox, { backgroundColor: cardBackground, borderColor: cardBorder }]}
            >
              <View style={styles.statTop}>
                <Ionicons name="arrow-down-circle-outline" size={18} color="#10B981" />
                <Text style={[styles.statLabel, { color: colors.textSecondary }]}>
                  Referral Credits
                </Text>
              </View>
              <Text style={[styles.statAmount, { color: '#10B981' }]}>
                +₹{wallet?.referralCreditsTotal ?? 0}
              </Text>
            </View>

            <View
              style={[styles.statBox, { backgroundColor: cardBackground, borderColor: cardBorder }]}
            >
              <View style={styles.statTop}>
                <Ionicons name="arrow-up-circle-outline" size={18} color="#FD4C82" />
                <Text style={[styles.statLabel, { color: colors.textSecondary }]}>
                  Plan Deductions
                </Text>
              </View>
              <Text style={[styles.statAmount, { color: '#FD4C82' }]}>
                -₹{wallet?.packageDeductionsTotal ?? 0}
              </Text>
            </View>
          </View>

          {/* Transaction History */}
          <View
            style={[styles.txCard, { backgroundColor: cardBackground, borderColor: cardBorder }]}
          >
            <Text style={[styles.sectionTitle, { color: colors.text }]}>Transaction History</Text>

            {!wallet || wallet.transactions.length === 0 ? (
              <View style={[styles.emptyTxBox, { backgroundColor: subSurface }]}>
                <Ionicons name="receipt-outline" size={26} color={colors.textMuted} />
                <Text style={[styles.emptyTxText, { color: colors.textSecondary }]}>
                  No wallet transactions yet. Refer friends or activate a plan to see activity here.
                </Text>
              </View>
            ) : (
              wallet.transactions.map((tx, idx) => {
                const isCredit = tx.type === 'CREDIT';
                const isLast = idx === wallet.transactions.length - 1;
                return (
                  <View
                    key={tx.id}
                    style={[
                      styles.txRow,
                      !isLast
                        ? {
                            borderBottomWidth: 1,
                            borderBottomColor: isDark ? 'rgba(255,255,255,0.06)' : '#F1F5F9',
                          }
                        : undefined,
                    ]}
                  >
                    <View
                      style={[
                        styles.txIconWrap,
                        {
                          backgroundColor: isCredit
                            ? 'rgba(16, 185, 129, 0.14)'
                            : 'rgba(253, 76, 130, 0.14)',
                        },
                      ]}
                    >
                      <Ionicons
                        name={isCredit ? 'gift-outline' : 'cart-outline'}
                        size={18}
                        color={isCredit ? '#10B981' : '#FD4C82'}
                      />
                    </View>

                    <View style={styles.txInfoCol}>
                      <View style={styles.txTitleRow}>
                        <Text style={[styles.txSourcePill, { color: '#FD4C82' }]}>
                          {SOURCE_LABELS[tx.source] || tx.source}
                        </Text>
                        <Text style={[styles.txBalanceAfter, { color: colors.textMuted }]}>
                          Bal: ₹{tx.balanceAfter}
                        </Text>
                      </View>
                      <Text style={[styles.txDescription, { color: colors.text }]}>
                        {tx.description}
                      </Text>
                      <Text style={[styles.txDate, { color: colors.textSecondary }]}>
                        {formatDateTime(tx.createdAt)}
                      </Text>
                    </View>

                    <Text style={[styles.txAmount, { color: isCredit ? '#10B981' : '#EF4444' }]}>
                      {isCredit ? `+₹${tx.amount}` : `-₹${tx.amount}`}
                    </Text>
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
  referralShortcut: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 14,
    borderWidth: 1,
  },
  referralShortcutText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#FD4C82',
  },
  skeletonStack: {
    gap: 14,
  },
  summarySkeletonRow: {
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
  balanceCard: {
    borderRadius: 22,
    padding: 20,
    marginBottom: 16,
  },
  balanceTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  balanceLabel: {
    color: 'rgba(255, 255, 255, 0.72)',
    fontSize: 12.5,
    fontWeight: '600',
    marginBottom: 4,
  },
  balanceValue: {
    color: '#FFFFFF',
    fontSize: 34,
    fontWeight: '800',
  },
  walletIconBadge: {
    width: 48,
    height: 48,
    borderRadius: 16,
    backgroundColor: 'rgba(253, 76, 130, 0.16)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  availableRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    marginBottom: 10,
  },
  availableLabel: {
    color: 'rgba(255, 255, 255, 0.8)',
    fontSize: 12.5,
    fontWeight: '600',
  },
  availableAmount: {
    color: '#10B981',
    fontSize: 15,
    fontWeight: '800',
  },
  policyNote: {
    color: 'rgba(255, 255, 255, 0.65)',
    fontSize: 11.5,
    lineHeight: 16,
    marginBottom: 14,
  },
  heroActionsRow: {
    flexDirection: 'row',
  },
  usePlansBtn: {
    flex: 1,
    height: 44,
    borderRadius: 12,
    backgroundColor: '#FD4C82',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  usePlansBtnText: {
    color: '#FFFFFF',
    fontSize: 13.5,
    fontWeight: '700',
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
    marginBottom: 16,
  },
  statBox: {
    flex: 1,
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
  },
  statTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 6,
  },
  statLabel: {
    fontSize: 12,
    fontWeight: '600',
  },
  statAmount: {
    fontSize: 20,
    fontWeight: '800',
  },
  txCard: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 16,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 12,
  },
  emptyTxBox: {
    borderRadius: 14,
    padding: 20,
    alignItems: 'center',
    gap: 8,
  },
  emptyTxText: {
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 19,
  },
  txRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingVertical: 12,
    gap: 12,
  },
  txIconWrap: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  txInfoCol: {
    flex: 1,
  },
  txTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 2,
  },
  txSourcePill: {
    fontSize: 11,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  txBalanceAfter: {
    fontSize: 11,
    fontWeight: '600',
  },
  txDescription: {
    fontSize: 13.5,
    fontWeight: '600',
    lineHeight: 18,
  },
  txDate: {
    fontSize: 11.5,
    marginTop: 3,
  },
  txAmount: {
    fontSize: 14.5,
    fontWeight: '800',
    marginTop: 2,
  },
});
