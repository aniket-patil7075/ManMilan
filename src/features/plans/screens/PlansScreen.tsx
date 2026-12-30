import React, { useEffect, useState } from 'react';
import { Alert, Modal, Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@/theme';
import { useAuthStore } from '@/store/useAuthStore';
import { useSubscriptionStore } from '@/store/useSubscriptionStore';
import { walletApi } from '@/services/api/manmilanApi';
import { ScreenWrapper } from '@/components/common/ScreenWrapper';
import { InlineButtonSkeleton } from '@/components/loaders/SkeletonLoader';
import {
  BILLING_OPTIONS,
  BillingCycle,
  formatPlanPrice,
  getPlanAmount,
  PLANS_CATALOG,
  PlanTier,
} from '../data/plansCatalog';

const PAYMENT_METHODS = [
  { id: 'upi', label: 'UPI (GPay / PhonePe / Paytm)', icon: 'qr-code-outline' as const },
  { id: 'card', label: 'Credit / Debit Card', icon: 'card-outline' as const },
  { id: 'netbanking', label: 'Net Banking', icon: 'business-outline' as const },
];

const TIER_LABEL: Record<PlanTier, string> = {
  free: 'Free',
  premium: 'Premium',
  vip: 'VIP',
};

const HISTORY_STATUS_CONFIG: Record<
  'ACTIVE' | 'SCHEDULED' | 'EXPIRED' | 'CANCELLED',
  { label: string; color: string; bg: string }
> = {
  ACTIVE: { label: 'ACTIVE', color: '#10B981', bg: 'rgba(16, 185, 129, 0.14)' },
  SCHEDULED: { label: 'SCHEDULED', color: '#3B82F6', bg: 'rgba(59, 130, 246, 0.14)' },
  EXPIRED: { label: 'EXPIRED', color: '#6B7280', bg: 'rgba(107, 114, 128, 0.16)' },
  CANCELLED: { label: 'CANCELLED', color: '#EF4444', bg: 'rgba(239, 68, 68, 0.14)' },
};

function getApiErrorMessage(err: unknown, fallback: string): string {
  if (err && typeof err === 'object' && 'message' in err) {
    const msg = (err as { message?: unknown }).message;
    if (typeof msg === 'string' && msg.trim()) {
      return msg;
    }
  }
  return fallback;
}

function formatBillingCycleLabel(cycle: string): string {
  return BILLING_OPTIONS.find(b => b.id === cycle)?.label || cycle.replace('_', ' ');
}

function formatDisplayDate(iso: string | null | undefined): string {
  if (!iso) return 'N/A';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 'N/A';
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

export const PlansScreen: React.FC = () => {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { plan: initialParam } = useLocalSearchParams<{ plan?: PlanTier }>();
  const { colors, isDark } = useTheme();
  const isAuthenticated = useAuthStore(state => state.isAuthenticated);
  const {
    planId: activePlanId,
    billingCycle: savedCycle,
    expiresAt,
    scheduledSubscriptions,
    history,
    isSyncing,
    syncFromBackend,
    selectPlan,
    expireActivePlan,
    cancelScheduledPlan,
  } = useSubscriptionStore();

  const [cycle, setCycle] = useState<BillingCycle>(savedCycle || 'monthly');
  const [selectedTier, setSelectedTier] = useState<PlanTier>(
    initialParam && ['free', 'premium', 'vip'].includes(initialParam)
      ? initialParam
      : activePlanId === 'free'
        ? 'premium'
        : activePlanId
  );
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState('upi');
  const [useWallet, setUseWallet] = useState(true);
  const [walletBalance, setWalletBalance] = useState(0);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    if (isAuthenticated) {
      syncFromBackend().catch(() => {});
      walletApi
        .getWallet()
        .then(w => setWalletBalance(w.availableBalance))
        .catch(() => {});
    }
  }, [isAuthenticated, syncFromBackend]);

  const selectedBilling = BILLING_OPTIONS.find(b => b.id === cycle) || BILLING_OPTIONS[0];
  const selectedPlan = PLANS_CATALOG.find(p => p.id === selectedTier) || PLANS_CATALOG[1];
  const selectedPlanPrice = getPlanAmount(selectedPlan, cycle);
  const walletAppliedAmount =
    selectedTier === 'free'
      ? 0
      : paymentMethod === 'wallet'
        ? Math.min(walletBalance, selectedPlanPrice)
        : useWallet
          ? Math.min(walletBalance, selectedPlanPrice)
          : 0;
  const remainingPayable = Math.max(0, selectedPlanPrice - walletAppliedAmount);

  const isUpgradeFromPremiumToVip = activePlanId === 'premium' && selectedTier === 'vip';
  const isPremiumQueuedAfterVip = activePlanId === 'vip' && selectedTier === 'premium';
  const isCurrentFree = activePlanId === 'free' && selectedTier === 'free';
  const isSameActivePlan =
    selectedTier === activePlanId && selectedTier !== 'free' && cycle === savedCycle;

  const previewHistory = history.slice(0, 4);

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/(tabs)' as never);
    }
  };

  const handleRefresh = async () => {
    if (!isAuthenticated) return;
    setRefreshing(true);
    const [summaryRes, walletRes] = await Promise.all([
      syncFromBackend().catch(() => {}),
      walletApi.getWallet().catch(() => null),
    ]);
    void summaryRes;
    if (walletRes) {
      setWalletBalance(walletRes.availableBalance);
    }
    setRefreshing(false);
  };

  const handleProceed = async () => {
    if (selectedTier === 'free') {
      try {
        const res = await selectPlan('free', cycle, { isAuthenticated });
        Alert.alert('Plan Updated', res.message);
      } catch (err) {
        Alert.alert('Error', getApiErrorMessage(err, 'Unable to switch plan.'));
      }
      return;
    }
    if (walletBalance > 0) {
      setUseWallet(true);
    }
    setCheckoutOpen(true);
  };

  const handleConfirmPurchase = async () => {
    if (paymentMethod === 'wallet' && walletBalance < selectedPlanPrice) {
      Alert.alert(
        'Insufficient Wallet Balance',
        `Your available wallet balance is ₹${walletBalance}. Select another method and enable "Use Wallet Balance" to pay the remaining ₹${selectedPlanPrice - walletBalance}.`
      );
      return;
    }
    try {
      const res = await selectPlan(selectedPlan.id, cycle, {
        isAuthenticated,
        paymentMethod,
        useWallet: paymentMethod === 'wallet' ? true : useWallet,
      });
      if (res.wallet) {
        setWalletBalance(res.wallet.availableBalance);
      } else if (isAuthenticated) {
        walletApi
          .getWallet()
          .then(w => setWalletBalance(w.availableBalance))
          .catch(() => {});
      }
      setCheckoutOpen(false);
      Alert.alert(
        res.mode === 'SCHEDULED_AFTER_CURRENT'
          ? `${selectedPlan.name} Scheduled!`
          : `${selectedPlan.name} Activated!`,
        res.message
      );
    } catch (err) {
      Alert.alert('Payment Failed', getApiErrorMessage(err, 'Unable to activate plan.'));
    }
  };

  const handleExpirePlan = () => {
    Alert.alert(
      'Expire Current Plan?',
      scheduledSubscriptions.length > 0
        ? `Expiring your ${TIER_LABEL[activePlanId]} plan now will immediately start your scheduled ${TIER_LABEL[scheduledSubscriptions[0].planId]} plan.`
        : `Your ${TIER_LABEL[activePlanId]} plan will be marked expired and your account will move to the Free plan.`,
      [
        { text: 'Keep Plan', style: 'cancel' },
        {
          text: 'Expire Now',
          style: 'destructive',
          onPress: async () => {
            try {
              const res = await expireActivePlan(isAuthenticated);
              Alert.alert('Plan Expired', res.message);
            } catch (err) {
              Alert.alert('Error', getApiErrorMessage(err, 'Could not expire plan.'));
            }
          },
        },
      ]
    );
  };

  const handleCancelScheduled = (subId: string, planTier: PlanTier) => {
    Alert.alert(
      `Cancel Scheduled ${TIER_LABEL[planTier]}?`,
      'This upcoming scheduled plan will be cancelled.',
      [
        { text: 'Keep', style: 'cancel' },
        {
          text: 'Cancel Plan',
          style: 'destructive',
          onPress: async () => {
            try {
              await cancelScheduledPlan(subId, isAuthenticated);
            } catch (err) {
              Alert.alert('Error', getApiErrorMessage(err, 'Could not cancel plan.'));
            }
          },
        },
      ]
    );
  };

  const cardBackground = isDark ? '#1C1B22' : '#FFFFFF';
  const cardBorder = isDark ? 'rgba(255, 255, 255, 0.08)' : '#ECECEC';
  const buttonDisabled = isCurrentFree || isSameActivePlan || isSyncing;

  const ctaLabel = isCurrentFree
    ? 'Current Plan (Free)'
    : isSameActivePlan
      ? `Active Plan (${selectedPlan.name})`
      : selectedPlan.id === 'free'
        ? 'Switch to Free Plan'
        : isUpgradeFromPremiumToVip
          ? `Upgrade to VIP Now • ${formatPlanPrice(selectedPlan, cycle)}`
          : isPremiumQueuedAfterVip
            ? `Schedule Premium After VIP • ${formatPlanPrice(selectedPlan, cycle)}`
            : `Activate ${selectedPlan.name} • ${formatPlanPrice(selectedPlan, cycle)}`;

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <ScreenWrapper
        scrollable
        refreshing={refreshing}
        onRefresh={isAuthenticated ? handleRefresh : undefined}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: Math.max(insets.bottom, 24) + 96 },
        ]}
      >
        {/* Top Header */}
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

          <Text style={[styles.headerTitle, { color: colors.text }]}>Membership Plans</Text>

          <View style={styles.headerRight}>
            <Pressable
              onPress={() => setHistoryOpen(true)}
              hitSlop={6}
              accessibilityRole="button"
              accessibilityLabel="View plan history"
              style={({ pressed }) => [
                styles.historyIconBtn,
                {
                  backgroundColor: isDark ? '#23222A' : '#F3F4F6',
                  borderColor: cardBorder,
                  opacity: pressed ? 0.78 : 1,
                },
              ]}
            >
              <Ionicons name="receipt-outline" size={16} color={colors.text} />
              <Text style={[styles.historyBtnLabel, { color: colors.text }]}>History</Text>
            </Pressable>

            <View
              style={[
                styles.activeBadge,
                {
                  backgroundColor:
                    activePlanId === 'vip'
                      ? 'rgba(245, 158, 11, 0.16)'
                      : activePlanId === 'premium'
                        ? 'rgba(253, 76, 130, 0.16)'
                        : isDark
                          ? '#23222A'
                          : '#F3F4F6',
                },
              ]}
            >
              <Text
                style={[
                  styles.activeBadgeText,
                  {
                    color:
                      activePlanId === 'vip'
                        ? '#F59E0B'
                        : activePlanId === 'premium'
                          ? '#FD4C82'
                          : colors.textSecondary,
                  },
                ]}
              >
                {activePlanId.toUpperCase()}
              </Text>
            </View>
          </View>
        </View>

        {/* Active Membership Status Banner */}
        {activePlanId !== 'free' ? (
          <View
            style={[
              styles.statusCard,
              {
                backgroundColor: isDark ? '#1E1B24' : '#FFF5F8',
                borderColor:
                  activePlanId === 'vip' ? 'rgba(245, 158, 11, 0.45)' : 'rgba(253, 76, 130, 0.35)',
              },
            ]}
          >
            <View style={styles.statusLeft}>
              <View style={styles.statusTitleRow}>
                <MaterialCommunityIcons
                  name="crown"
                  size={18}
                  color={activePlanId === 'vip' ? '#F59E0B' : '#FD4C82'}
                />
                <Text style={[styles.statusTitle, { color: colors.text }]}>
                  {TIER_LABEL[activePlanId]} Active
                </Text>
              </View>
              <Text style={[styles.statusSub, { color: colors.textSecondary }]}>
                Expires on {formatDisplayDate(expiresAt)}
              </Text>
            </View>

            <Pressable
              onPress={handleExpirePlan}
              disabled={isSyncing}
              style={({ pressed }) => [
                styles.expireBtn,
                {
                  backgroundColor: isDark ? '#2A2733' : '#FFFFFF',
                  borderColor: cardBorder,
                  opacity: pressed ? 0.78 : 1,
                },
              ]}
            >
              <Text style={styles.expireBtnText}>Expire Plan</Text>
            </Pressable>
          </View>
        ) : null}

        {/* Queued / Upcoming Scheduled Plans */}
        {scheduledSubscriptions.length > 0 ? (
          <View
            style={[
              styles.queueCard,
              {
                backgroundColor: cardBackground,
                borderColor: isDark ? 'rgba(96, 165, 250, 0.35)' : '#DBEAFE',
              },
            ]}
          >
            <View style={styles.queueHeader}>
              <Ionicons name="calendar-outline" size={16} color="#3B82F6" />
              <Text style={[styles.queueTitle, { color: colors.text }]}>Scheduled Upcoming</Text>
            </View>

            {scheduledSubscriptions.map(sub => (
              <View key={sub.id} style={styles.queueRow}>
                <View style={styles.queueInfo}>
                  <Text style={[styles.queuePlanName, { color: colors.text }]}>
                    {TIER_LABEL[sub.planId]} ({sub.billingCycle.replace('_', ' ')})
                  </Text>
                  <Text style={[styles.queueDateText, { color: colors.textSecondary }]}>
                    Starts {formatDisplayDate(sub.startsAt)} • Ends{' '}
                    {formatDisplayDate(sub.expiresAt)}
                  </Text>
                </View>

                <Pressable
                  onPress={() => handleCancelScheduled(sub.id, sub.planId)}
                  hitSlop={6}
                  style={styles.cancelQueueBtn}
                >
                  <Text style={styles.cancelQueueText}>Cancel</Text>
                </Pressable>
              </View>
            ))}
          </View>
        ) : null}

        {/* Hero Heading */}
        <View style={styles.heroBlock}>
          <Text style={[styles.heroTitle, { color: colors.text }]}>
            Choose Your Perfect Matchmaking Plan
          </Text>
          <Text style={[styles.heroSub, { color: colors.textSecondary }]}>
            Upgrade anytime for instant VIP benefits, or queue your next plan seamlessly.
          </Text>

          {/* Billing Cycle Selector: Monthly, 3 Months, 6 Months, Yearly */}
          <View
            style={[
              styles.cycleToggle,
              { backgroundColor: isDark ? '#1C1B22' : '#F3F4F6', borderColor: cardBorder },
            ]}
          >
            {BILLING_OPTIONS.map(option => {
              const active = cycle === option.id;
              return (
                <Pressable
                  key={option.id}
                  onPress={() => setCycle(option.id)}
                  style={[
                    styles.cycleBtn,
                    active && {
                      backgroundColor: isDark ? '#2B2934' : '#FFFFFF',
                      shadowColor: '#000',
                      shadowOpacity: 0.06,
                      shadowRadius: 4,
                      elevation: 2,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.cycleBtnText,
                      { color: active ? colors.text : colors.textSecondary },
                    ]}
                    numberOfLines={1}
                  >
                    {option.label}
                  </Text>
                  {option.savingsBadge ? (
                    <Text
                      style={[
                        styles.cycleSaveText,
                        { color: active ? '#FD4C82' : colors.textMuted },
                      ]}
                      numberOfLines={1}
                    >
                      {option.savingsBadge}
                    </Text>
                  ) : null}
                </Pressable>
              );
            })}
          </View>
        </View>

        {/* 3 Plan Cards: Free, Premium, VIP */}
        <View style={styles.plansStack}>
          {PLANS_CATALOG.map(plan => {
            const isSelected = selectedTier === plan.id;
            const isCurrent = activePlanId === plan.id;
            const isScheduled = scheduledSubscriptions.some(s => s.planId === plan.id);
            const amount = getPlanAmount(plan, cycle);
            const priceLabel = formatPlanPrice(plan, cycle);
            const periodLabel = amount === 0 ? '/ Forever' : selectedBilling.shortPeriod;
            const perMonthValue =
              amount > 0 && selectedBilling.months > 1
                ? Math.round(amount / selectedBilling.months)
                : null;

            return (
              <Pressable
                key={plan.id}
                onPress={() => setSelectedTier(plan.id)}
                style={({ pressed }) => [
                  styles.planCard,
                  {
                    backgroundColor: cardBackground,
                    borderColor: isSelected ? plan.accentColor : cardBorder,
                    borderWidth: isSelected ? 2 : 1,
                    opacity: pressed ? 0.96 : 1,
                  },
                ]}
              >
                <View style={styles.planTopRow}>
                  <View style={styles.planNameWrap}>
                    <View
                      style={[styles.planIconWrap, { backgroundColor: `${plan.accentColor}20` }]}
                    >
                      <MaterialCommunityIcons
                        name={
                          plan.id === 'vip'
                            ? 'crown'
                            : plan.id === 'premium'
                              ? 'star-four-points'
                              : 'leaf'
                        }
                        size={20}
                        color={plan.accentColor}
                      />
                    </View>
                    <View style={styles.planTitleCol}>
                      <View style={styles.planTitleInline}>
                        <Text style={[styles.planName, { color: colors.text }]}>{plan.name}</Text>
                        {isCurrent && (
                          <View style={styles.currentChip}>
                            <Text style={styles.currentChipText}>Active</Text>
                          </View>
                        )}
                        {!isCurrent && isScheduled && (
                          <View style={styles.scheduledChip}>
                            <Text style={styles.scheduledChipText}>Scheduled</Text>
                          </View>
                        )}
                      </View>
                      <Text style={[styles.planTagline, { color: colors.textSecondary }]}>
                        {plan.tagline}
                      </Text>
                    </View>
                  </View>

                  {plan.badge && (
                    <View style={[styles.planBadge, { backgroundColor: plan.accentColor }]}>
                      <Text style={styles.planBadgeText}>{plan.badge}</Text>
                    </View>
                  )}
                </View>

                <View style={styles.priceRow}>
                  <Text style={[styles.priceValue, { color: colors.text }]}>{priceLabel}</Text>
                  <Text style={[styles.pricePeriod, { color: colors.textSecondary }]}>
                    {periodLabel}
                  </Text>
                  {perMonthValue !== null && (
                    <View
                      style={[styles.perMonthPill, { backgroundColor: `${plan.accentColor}1A` }]}
                    >
                      <Text style={[styles.perMonthText, { color: plan.accentColor }]}>
                        ~₹{perMonthValue}/mo
                      </Text>
                    </View>
                  )}
                </View>

                <View style={styles.featureList}>
                  {plan.features.map(feature => (
                    <View key={feature} style={styles.featureRow}>
                      <Ionicons name="checkmark-circle" size={17} color={plan.accentColor} />
                      <Text style={[styles.featureText, { color: colors.text }]}>{feature}</Text>
                    </View>
                  ))}
                </View>
              </Pressable>
            );
          })}
        </View>

        {/* Plan History Section */}
        <View
          style={[styles.historyCard, { backgroundColor: cardBackground, borderColor: cardBorder }]}
        >
          <View style={styles.historyHeaderRow}>
            <Text style={[styles.historyHeader, { color: colors.textSecondary }]}>
              PLAN HISTORY ({history.length})
            </Text>
            {history.length > 0 ? (
              <Pressable onPress={() => setHistoryOpen(true)} hitSlop={6}>
                <Text style={styles.viewAllText}>View All</Text>
              </Pressable>
            ) : null}
          </View>

          {previewHistory.length === 0 ? (
            <Text style={[styles.historyEmptyText, { color: colors.textMuted }]}>
              Your active, scheduled, and expired plan purchases will appear here.
            </Text>
          ) : (
            previewHistory.map(item => {
              const statusStyle =
                HISTORY_STATUS_CONFIG[item.status] ?? HISTORY_STATUS_CONFIG.EXPIRED;
              const endDate = item.cancelledAt || item.expiresAt;
              return (
                <View key={item.id} style={styles.historyRow}>
                  <View style={styles.historyLeft}>
                    <View
                      style={[
                        styles.historyTierDot,
                        {
                          backgroundColor:
                            item.planId === 'vip'
                              ? 'rgba(245, 158, 11, 0.16)'
                              : 'rgba(253, 76, 130, 0.14)',
                        },
                      ]}
                    >
                      <MaterialCommunityIcons
                        name={item.planId === 'vip' ? 'crown' : 'star-four-points'}
                        size={15}
                        color={item.planId === 'vip' ? '#F59E0B' : '#FD4C82'}
                      />
                    </View>
                    <View style={styles.historyInfoCol}>
                      <Text style={[styles.historyTitle, { color: colors.text }]} numberOfLines={1}>
                        {TIER_LABEL[item.planId]} • {formatBillingCycleLabel(item.billingCycle)} • ₹
                        {item.amountPaid}
                      </Text>
                      <Text style={[styles.historyMeta, { color: colors.textMuted }]}>
                        {formatDisplayDate(item.startsAt)} → {formatDisplayDate(endDate)}
                        {item.paymentMethod ? ` • ${item.paymentMethod.toUpperCase()}` : ''}
                      </Text>
                    </View>
                  </View>

                  <View style={[styles.expiredBadge, { backgroundColor: statusStyle.bg }]}>
                    <Text style={[styles.expiredBadgeText, { color: statusStyle.color }]}>
                      {statusStyle.label}
                    </Text>
                  </View>
                </View>
              );
            })
          )}
        </View>
      </ScreenWrapper>

      {/* Bottom Sticky Purchase Bar */}
      <View
        style={[
          styles.stickyFooter,
          {
            paddingBottom: Math.max(insets.bottom, 14),
            backgroundColor: isDark ? 'rgba(20, 19, 24, 0.96)' : 'rgba(255, 255, 255, 0.96)',
            borderTopColor: cardBorder,
          },
        ]}
      >
        <Pressable
          onPress={handleProceed}
          disabled={buttonDisabled}
          style={({ pressed }) => [
            styles.ctaButton,
            {
              backgroundColor:
                isCurrentFree || isSameActivePlan
                  ? isDark
                    ? '#2B2934'
                    : '#D1D5DB'
                  : selectedPlan.accentColor === '#6B7280'
                    ? '#374151'
                    : selectedPlan.accentColor,
              opacity: pressed ? 0.9 : 1,
            },
          ]}
        >
          {isSyncing ? (
            <InlineButtonSkeleton tone="onPrimary" />
          ) : (
            <Text style={styles.ctaButtonText}>{ctaLabel}</Text>
          )}
        </Pressable>
      </View>

      {/* Payment Confirmation Modal */}
      <Modal
        transparent
        visible={checkoutOpen}
        animationType="slide"
        onRequestClose={() => setCheckoutOpen(false)}
      >
        <View style={styles.modalBackdrop}>
          <View
            style={[
              styles.modalSheet,
              {
                backgroundColor: cardBackground,
                paddingBottom: Math.max(insets.bottom, 20),
              },
            ]}
          >
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.text }]}>Confirm Membership</Text>
              <Pressable onPress={() => setCheckoutOpen(false)} hitSlop={8}>
                <Ionicons name="close" size={22} color={colors.textSecondary} />
              </Pressable>
            </View>

            <View
              style={[
                styles.summaryBox,
                {
                  backgroundColor: isDark ? '#23222A' : '#FFF1F5',
                  borderColor: isDark ? 'rgba(255, 255, 255, 0.08)' : '#FFE4EC',
                },
              ]}
            >
              <View>
                <Text style={[styles.summaryPlan, { color: colors.text }]}>
                  ManMilan {selectedPlan.name}
                </Text>
                <Text style={[styles.summaryCycle, { color: colors.textSecondary }]}>
                  {selectedBilling.billingLabel}
                </Text>
              </View>
              <Text style={[styles.summaryAmount, { color: selectedPlan.accentColor }]}>
                {formatPlanPrice(selectedPlan, cycle)}
              </Text>
            </View>

            {isUpgradeFromPremiumToVip ? (
              <View style={styles.transitionNotice}>
                <Ionicons name="flash" size={16} color="#F59E0B" />
                <Text style={[styles.transitionNoticeText, { color: colors.text }]}>
                  VIP activates immediately and your current Premium plan will expire now.
                </Text>
              </View>
            ) : isPremiumQueuedAfterVip ? (
              <View style={styles.transitionNotice}>
                <Ionicons name="time-outline" size={16} color="#3B82F6" />
                <Text style={[styles.transitionNoticeText, { color: colors.text }]}>
                  VIP remains active until {formatDisplayDate(expiresAt)}. Premium will start
                  automatically after VIP expires.
                </Text>
              </View>
            ) : null}

            {walletBalance > 0 ? (
              <View
                style={[
                  styles.walletApplyCard,
                  {
                    backgroundColor: isDark ? '#23222A' : '#F8FAFC',
                    borderColor: cardBorder,
                  },
                ]}
              >
                <View style={styles.walletApplyInfo}>
                  <View style={styles.walletApplyTitleRow}>
                    <Ionicons name="wallet-outline" size={16} color="#10B981" />
                    <Text style={[styles.walletApplyTitle, { color: colors.text }]}>
                      Use Wallet Balance (₹{walletBalance})
                    </Text>
                  </View>
                  <Text style={[styles.walletApplySub, { color: colors.textSecondary }]}>
                    {walletAppliedAmount > 0
                      ? `Applying ₹${walletAppliedAmount} • Payable ₹${remainingPayable}`
                      : 'Keep wallet balance unused'}
                  </Text>
                </View>
                <Switch
                  value={paymentMethod === 'wallet' ? true : useWallet}
                  disabled={paymentMethod === 'wallet'}
                  onValueChange={setUseWallet}
                  trackColor={{ false: isDark ? '#374151' : '#D1D5DB', true: '#10B981' }}
                  thumbColor="#FFFFFF"
                />
              </View>
            ) : null}

            <Text style={[styles.payMethodLabel, { color: colors.textSecondary }]}>
              PAYMENT METHOD
            </Text>
            <View style={styles.methodList}>
              {walletBalance >= selectedPlanPrice ? (
                <Pressable
                  onPress={() => {
                    setPaymentMethod('wallet');
                    setUseWallet(true);
                  }}
                  style={[
                    styles.methodRow,
                    {
                      borderColor: paymentMethod === 'wallet' ? '#10B981' : cardBorder,
                      backgroundColor: isDark ? '#23222A' : '#ECFDF5',
                    },
                  ]}
                >
                  <Ionicons
                    name="wallet-outline"
                    size={20}
                    color={paymentMethod === 'wallet' ? '#10B981' : colors.textSecondary}
                  />
                  <Text style={[styles.methodLabel, { color: colors.text }]}>
                    ManMilan Wallet (₹{walletBalance} available)
                  </Text>
                  <Ionicons
                    name={paymentMethod === 'wallet' ? 'radio-button-on' : 'radio-button-off'}
                    size={20}
                    color={paymentMethod === 'wallet' ? '#10B981' : colors.textMuted}
                  />
                </Pressable>
              ) : null}

              {PAYMENT_METHODS.map(method => {
                const chosen = paymentMethod === method.id;
                return (
                  <Pressable
                    key={method.id}
                    onPress={() => setPaymentMethod(method.id)}
                    style={[
                      styles.methodRow,
                      {
                        borderColor: chosen ? '#FD4C82' : cardBorder,
                        backgroundColor: isDark ? '#23222A' : '#F9FAFB',
                      },
                    ]}
                  >
                    <Ionicons
                      name={method.icon}
                      size={20}
                      color={chosen ? '#FD4C82' : colors.textSecondary}
                    />
                    <Text style={[styles.methodLabel, { color: colors.text }]}>{method.label}</Text>
                    <Ionicons
                      name={chosen ? 'radio-button-on' : 'radio-button-off'}
                      size={20}
                      color={chosen ? '#FD4C82' : colors.textMuted}
                    />
                  </Pressable>
                );
              })}
            </View>

            <Pressable
              onPress={handleConfirmPurchase}
              disabled={isSyncing}
              style={[styles.confirmPayBtn, { backgroundColor: selectedPlan.accentColor }]}
            >
              {isSyncing ? (
                <InlineButtonSkeleton tone="onPrimary" />
              ) : (
                <>
                  <Ionicons name="shield-checkmark" size={18} color="#FFFFFF" />
                  <Text style={styles.confirmPayText}>
                    {isPremiumQueuedAfterVip ? 'Schedule' : 'Activate'} {selectedPlan.name} • ₹
                    {remainingPayable}
                  </Text>
                </>
              )}
            </Pressable>
          </View>
        </View>
      </Modal>

      {/* Full Plan History Modal */}
      <Modal
        transparent
        visible={historyOpen}
        animationType="slide"
        onRequestClose={() => setHistoryOpen(false)}
      >
        <View style={styles.modalBackdrop}>
          <View
            style={[
              styles.historyModalSheet,
              {
                backgroundColor: cardBackground,
                paddingBottom: Math.max(insets.bottom, 20),
              },
            ]}
          >
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.text }]}>
                Membership History ({history.length})
              </Text>
              <Pressable onPress={() => setHistoryOpen(false)} hitSlop={8}>
                <Ionicons name="close" size={22} color={colors.textSecondary} />
              </Pressable>
            </View>

            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.historyModalList}
            >
              {history.length === 0 ? (
                <View style={styles.historyModalEmpty}>
                  <Ionicons name="receipt-outline" size={32} color={colors.textMuted} />
                  <Text style={[styles.historyEmptyTitle, { color: colors.text }]}>
                    No Plan Purchases Yet
                  </Text>
                  <Text style={[styles.historyEmptyText, { color: colors.textSecondary }]}>
                    When you activate Premium or VIP, every active, scheduled, and expired period
                    will be listed here.
                  </Text>
                </View>
              ) : (
                history.map(item => {
                  const statusStyle =
                    HISTORY_STATUS_CONFIG[item.status] ?? HISTORY_STATUS_CONFIG.EXPIRED;
                  const endDate = item.cancelledAt || item.expiresAt;
                  return (
                    <View
                      key={item.id}
                      style={[
                        styles.historyModalRow,
                        {
                          backgroundColor: isDark ? '#23222A' : '#F9FAFB',
                          borderColor: cardBorder,
                        },
                      ]}
                    >
                      <View style={styles.historyModalTop}>
                        <View style={styles.historyModalPlanWrap}>
                          <MaterialCommunityIcons
                            name={item.planId === 'vip' ? 'crown' : 'star-four-points'}
                            size={18}
                            color={item.planId === 'vip' ? '#F59E0B' : '#FD4C82'}
                          />
                          <Text style={[styles.historyModalTitle, { color: colors.text }]}>
                            ManMilan {TIER_LABEL[item.planId]} •{' '}
                            {formatBillingCycleLabel(item.billingCycle)}
                          </Text>
                        </View>
                        <View style={[styles.expiredBadge, { backgroundColor: statusStyle.bg }]}>
                          <Text style={[styles.expiredBadgeText, { color: statusStyle.color }]}>
                            {statusStyle.label}
                          </Text>
                        </View>
                      </View>

                      <View style={styles.historyModalMetaRow}>
                        <Text style={[styles.historyMeta, { color: colors.textSecondary }]}>
                          {formatDisplayDate(item.startsAt)} → {formatDisplayDate(endDate)}
                        </Text>
                        <Text style={[styles.historyAmountText, { color: colors.text }]}>
                          ₹{item.amountPaid}
                          {item.paymentMethod ? ` (${item.paymentMethod.toUpperCase()})` : ''}
                        </Text>
                      </View>
                    </View>
                  );
                })
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 6,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    marginBottom: 10,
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
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  historyIconBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 12,
    borderWidth: 1,
  },
  historyBtnLabel: {
    fontSize: 11.5,
    fontWeight: '700',
  },
  activeBadge: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
  },
  activeBadgeText: {
    fontSize: 11.5,
    fontWeight: '800',
  },
  statusCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
    marginBottom: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  statusLeft: {
    flex: 1,
  },
  statusTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  statusTitle: {
    fontSize: 15,
    fontWeight: '700',
  },
  statusSub: {
    fontSize: 12.5,
    marginTop: 2,
  },
  expireBtn: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
    borderWidth: 1,
  },
  expireBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#EF4444',
  },
  queueCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
    marginBottom: 14,
    gap: 10,
  },
  queueHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  queueTitle: {
    fontSize: 13.5,
    fontWeight: '700',
  },
  queueRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  queueInfo: {
    flex: 1,
  },
  queuePlanName: {
    fontSize: 13.5,
    fontWeight: '600',
    textTransform: 'capitalize',
  },
  queueDateText: {
    fontSize: 12,
    marginTop: 2,
  },
  cancelQueueBtn: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: 'rgba(239, 68, 68, 0.12)',
  },
  cancelQueueText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#EF4444',
  },
  heroBlock: {
    marginBottom: 18,
  },
  heroTitle: {
    fontSize: 22,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  heroSub: {
    fontSize: 13.5,
    lineHeight: 19,
    marginTop: 6,
    marginBottom: 14,
  },
  cycleToggle: {
    flexDirection: 'row',
    padding: 4,
    borderRadius: 14,
    borderWidth: 1,
  },
  cycleBtn: {
    flex: 1,
    paddingVertical: 8,
    paddingHorizontal: 4,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cycleBtnText: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  cycleSaveText: {
    fontSize: 10,
    fontWeight: '700',
    marginTop: 2,
  },
  plansStack: {
    gap: 14,
  },
  planCard: {
    borderRadius: 20,
    padding: 16,
  },
  planTopRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 10,
  },
  planNameWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  planIconWrap: {
    width: 42,
    height: 42,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  planTitleCol: {
    flex: 1,
  },
  planTitleInline: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  planName: {
    fontSize: 17,
    fontWeight: '800',
  },
  currentChip: {
    backgroundColor: 'rgba(16, 185, 129, 0.14)',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
  },
  currentChipText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#10B981',
  },
  scheduledChip: {
    backgroundColor: 'rgba(59, 130, 246, 0.14)',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
  },
  scheduledChipText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#3B82F6',
  },
  planTagline: {
    fontSize: 12,
    marginTop: 2,
  },
  planBadge: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 10,
  },
  planBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 4,
    marginTop: 14,
    marginBottom: 12,
  },
  priceValue: {
    fontSize: 28,
    fontWeight: '800',
  },
  pricePeriod: {
    fontSize: 13,
    fontWeight: '500',
  },
  perMonthPill: {
    marginLeft: 8,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  perMonthText: {
    fontSize: 11.5,
    fontWeight: '700',
  },
  featureList: {
    gap: 8,
  },
  featureRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  featureText: {
    fontSize: 13,
    flex: 1,
  },
  historyCard: {
    marginTop: 18,
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
    gap: 12,
  },
  historyHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  historyHeader: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.7,
  },
  viewAllText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#FD4C82',
  },
  historyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  historyLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  historyTierDot: {
    width: 32,
    height: 32,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  historyInfoCol: {
    flex: 1,
  },
  historyTitle: {
    fontSize: 13,
    fontWeight: '600',
  },
  historyMeta: {
    fontSize: 11.5,
    marginTop: 2,
  },
  expiredBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  expiredBadgeText: {
    fontSize: 10.5,
    fontWeight: '700',
  },
  historyModalSheet: {
    maxHeight: '78%',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
  },
  historyModalList: {
    gap: 10,
    paddingBottom: 8,
  },
  historyModalEmpty: {
    alignItems: 'center',
    paddingVertical: 28,
    gap: 8,
  },
  historyEmptyTitle: {
    fontSize: 15,
    fontWeight: '700',
  },
  historyEmptyText: {
    fontSize: 12.5,
    textAlign: 'center',
    lineHeight: 18,
  },
  historyModalRow: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 13,
    gap: 8,
  },
  historyModalTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  historyModalPlanWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flex: 1,
  },
  historyModalTitle: {
    fontSize: 13.5,
    fontWeight: '700',
    flexShrink: 1,
  },
  historyModalMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  historyAmountText: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  stickyFooter: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: 16,
    paddingTop: 12,
    borderTopWidth: 1,
  },
  ctaButton: {
    height: 50,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
  },
  ctaButtonText: {
    fontSize: 14.5,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
  },
  summaryBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    marginBottom: 14,
  },
  summaryPlan: {
    fontSize: 15,
    fontWeight: '700',
  },
  summaryCycle: {
    fontSize: 12,
    marginTop: 2,
  },
  summaryAmount: {
    fontSize: 22,
    fontWeight: '800',
  },
  transitionNotice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(59, 130, 246, 0.1)',
    padding: 10,
    borderRadius: 12,
    marginBottom: 14,
  },
  transitionNoticeText: {
    flex: 1,
    fontSize: 12.5,
    lineHeight: 17,
    fontWeight: '500',
  },
  walletApplyCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 14,
    gap: 10,
  },
  walletApplyInfo: {
    flex: 1,
  },
  walletApplyTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  walletApplyTitle: {
    fontSize: 13.5,
    fontWeight: '700',
  },
  walletApplySub: {
    fontSize: 11.5,
    marginTop: 2,
  },
  payMethodLabel: {
    fontSize: 11.5,
    fontWeight: '700',
    letterSpacing: 0.7,
    marginBottom: 10,
  },
  methodList: {
    gap: 10,
    marginBottom: 18,
  },
  methodRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 13,
    borderRadius: 12,
    borderWidth: 1,
    gap: 12,
  },
  methodLabel: {
    flex: 1,
    fontSize: 13.5,
    fontWeight: '600',
  },
  confirmPayBtn: {
    height: 50,
    borderRadius: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  confirmPayText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});
