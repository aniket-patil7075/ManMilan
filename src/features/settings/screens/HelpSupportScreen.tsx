import React, { useEffect, useState } from 'react';
import { Alert, Linking, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useTheme } from '@/theme';
import { useAuthStore } from '@/store/useAuthStore';
import {
  BackendSupportTicket,
  supportApi,
  SupportTicketCategory,
} from '@/services/api/manmilanApi';
import { ScreenWrapper } from '@/components/common/ScreenWrapper';
import { InlineButtonSkeleton, SkeletonBox } from '@/components/loaders/SkeletonLoader';

const FAQS = [
  {
    q: 'How do I get my profile verified?',
    a: 'Complete all 4 steps of your profile, verify your email/phone via OTP, and upload a clear primary photo. Our team reviews profiles regularly.',
  },
  {
    q: 'How do interests and chats work?',
    a: 'Send an Interest from Home or Matches. Once the other member accepts your request in their Inbox, you can chat freely.',
  },
  {
    q: 'What happens when I block or mute someone?',
    a: 'Blocked users are removed from recommendations and cannot send you messages, while their existing chat shows a blocked notice. Muted users stay active but without alerts.',
  },
  {
    q: 'Can I edit my profile or partner preferences later?',
    a: 'Yes! Open My Profile -> Edit Profile anytime to update your personal details, bio, photos, or desired match criteria.',
  },
];

const CATEGORIES: { key: SupportTicketCategory; label: string }[] = [
  { key: 'GENERAL', label: 'General' },
  { key: 'ACCOUNT', label: 'Account' },
  { key: 'BILLING', label: 'Billing' },
  { key: 'SAFETY', label: 'Safety' },
  { key: 'BUG', label: 'Bug' },
];

const STATUS_STYLE = {
  OPEN: { label: 'Open', color: '#FD4C82', bg: 'rgba(253, 76, 130, 0.14)' },
  IN_PROGRESS: { label: 'In Progress', color: '#F59E0B', bg: 'rgba(245, 158, 11, 0.16)' },
  RESOLVED: { label: 'Resolved', color: '#10B981', bg: 'rgba(16, 185, 129, 0.14)' },
  CLOSED: { label: 'Closed', color: '#6B7280', bg: 'rgba(107, 114, 128, 0.14)' },
};

export const HelpSupportScreen: React.FC = () => {
  const router = useRouter();
  const { colors, isDark } = useTheme();
  const isAuthenticated = useAuthStore(state => state.isAuthenticated);
  const [expandedIndex, setExpandedIndex] = useState<number | null>(0);
  const [category, setCategory] = useState<SupportTicketCategory>('GENERAL');
  const [subject, setSubject] = useState('');
  const [issueText, setIssueText] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [tickets, setTickets] = useState<BackendSupportTicket[]>([]);
  const [loadingTickets, setLoadingTickets] = useState<boolean>(isAuthenticated);

  useEffect(() => {
    let active = true;
    void Promise.resolve().then(() => {
      if (!active) return;
      if (!isAuthenticated) {
        setTickets([]);
        setLoadingTickets(false);
        return;
      }

      setLoadingTickets(true);
      supportApi
        .getMyTickets()
        .then(list => {
          if (active) setTickets(list);
        })
        .catch(() => {})
        .finally(() => {
          if (active) setLoadingTickets(false);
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
      router.replace('/(tabs)' as never);
    }
  };

  const handleSendSupport = async () => {
    const cleanMessage = issueText.trim();
    if (cleanMessage.length < 6) {
      Alert.alert(
        'Describe Your Issue',
        'Please write at least 6 characters so our team can help you.'
      );
      return;
    }

    if (!isAuthenticated) {
      handleEmailSupport();
      return;
    }

    setIsSubmitting(true);
    try {
      const created = await supportApi.createTicket({
        category,
        ...(subject.trim().length >= 3 ? { subject: subject.trim() } : {}),
        message: cleanMessage,
      });
      setTickets(prev => [created, ...prev]);
      setSubject('');
      setIssueText('');
      Alert.alert(
        'Ticket Submitted',
        'Your support request has been logged. You can track replies right here.'
      );
    } catch (err) {
      const msg =
        (err as { message?: string })?.message ||
        'Unable to submit support ticket right now. Please try again.';
      Alert.alert('Submission Failed', msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleEmailSupport = () => {
    Linking.openURL('mailto:support@manmilan.app?subject=ManMilan%20Support%20Request').catch(
      () => {
        Alert.alert('Contact Email', 'Reach us anytime at support@manmilan.app');
      }
    );
  };

  const cardBackground = isDark ? '#1C1B22' : '#FFFFFF';
  const cardBorder = isDark ? 'rgba(255, 255, 255, 0.08)' : '#EFEFEF';
  const divider = isDark ? 'rgba(255, 255, 255, 0.06)' : '#F3F4F6';
  const inputBg = isDark ? '#23222A' : '#F9FAFB';

  return (
    <ScreenWrapper
      scrollable
      keyboardAvoiding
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
        <Text style={[styles.headerTitle, { color: colors.text }]}>Help & Support</Text>
        <View style={styles.spacer} />
      </View>

      {/* Direct Support Channels */}
      <Text style={[styles.groupLabel, { color: colors.textSecondary }]}>QUICK CONTACT</Text>
      <View style={[styles.card, { backgroundColor: cardBackground, borderColor: cardBorder }]}>
        <Pressable
          onPress={handleEmailSupport}
          style={[styles.contactRow, { borderBottomWidth: 1, borderBottomColor: divider }]}
        >
          <View style={[styles.iconBox, { backgroundColor: '#EFF6FF' }]}>
            <Ionicons name="mail-outline" size={20} color="#3B82F6" />
          </View>
          <View style={styles.contactBody}>
            <Text style={[styles.contactTitle, { color: colors.text }]}>Email Support</Text>
            <Text style={[styles.contactSub, { color: colors.textSecondary }]}>
              support@manmilan.app • Replies within 24 hrs
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={colors.textSecondary} />
        </Pressable>

        <Pressable onPress={() => router.push('/safety-center' as never)} style={styles.contactRow}>
          <View style={[styles.iconBox, { backgroundColor: '#ECFDF5' }]}>
            <Ionicons name="shield-checkmark-outline" size={20} color="#10B981" />
          </View>
          <View style={styles.contactBody}>
            <Text style={[styles.contactTitle, { color: colors.text }]}>Safety Center</Text>
            <Text style={[styles.contactSub, { color: colors.textSecondary }]}>
              Report abuse, manage blocked &amp; muted users
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={colors.textSecondary} />
        </Pressable>
      </View>

      {/* FAQs */}
      <Text style={[styles.groupLabel, { color: colors.textSecondary }]}>
        FREQUENTLY ASKED QUESTIONS
      </Text>
      <View style={[styles.card, { backgroundColor: cardBackground, borderColor: cardBorder }]}>
        {FAQS.map((item, idx) => {
          const isOpen = expandedIndex === idx;
          return (
            <Pressable
              key={item.q}
              onPress={() => setExpandedIndex(isOpen ? null : idx)}
              style={[
                styles.faqRow,
                idx < FAQS.length - 1
                  ? { borderBottomWidth: 1, borderBottomColor: divider }
                  : undefined,
              ]}
            >
              <View style={styles.faqHeader}>
                <Text style={[styles.faqQ, { color: colors.text }]}>{item.q}</Text>
                <Ionicons
                  name={isOpen ? 'chevron-up' : 'chevron-down'}
                  size={18}
                  color={colors.textSecondary}
                />
              </View>
              {isOpen && (
                <Text style={[styles.faqA, { color: colors.textSecondary }]}>{item.a}</Text>
              )}
            </Pressable>
          );
        })}
      </View>

      {/* Send a Support Message */}
      <Text style={[styles.groupLabel, { color: colors.textSecondary }]}>
        SUBMIT SUPPORT TICKET
      </Text>
      <View
        style={[
          styles.card,
          { backgroundColor: cardBackground, borderColor: cardBorder, padding: 14 },
        ]}
      >
        <View style={styles.categoryRow}>
          {CATEGORIES.map(item => {
            const active = category === item.key;
            return (
              <Pressable
                key={item.key}
                onPress={() => setCategory(item.key)}
                style={[
                  styles.categoryChip,
                  {
                    backgroundColor: active ? '#FD4C82' : inputBg,
                    borderColor: active ? '#FD4C82' : cardBorder,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.categoryChipText,
                    { color: active ? '#FFFFFF' : colors.textSecondary },
                  ]}
                >
                  {item.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <TextInput
          value={subject}
          onChangeText={setSubject}
          placeholder="Subject (optional)"
          placeholderTextColor={colors.textMuted}
          maxLength={120}
          style={[
            styles.subjectInput,
            { backgroundColor: inputBg, borderColor: cardBorder, color: colors.text },
          ]}
        />

        <TextInput
          value={issueText}
          onChangeText={setIssueText}
          placeholder="Tell us what you need help with..."
          placeholderTextColor={colors.textMuted}
          multiline
          numberOfLines={4}
          textAlignVertical="top"
          style={[
            styles.messageInput,
            { backgroundColor: inputBg, borderColor: cardBorder, color: colors.text },
          ]}
        />
        <Pressable
          onPress={() => void handleSendSupport()}
          disabled={isSubmitting}
          style={({ pressed }) => [
            styles.submitBtn,
            { opacity: pressed || isSubmitting ? 0.85 : 1 },
          ]}
        >
          {isSubmitting ? (
            <InlineButtonSkeleton tone="onPrimary" />
          ) : (
            <>
              <Ionicons name="paper-plane-outline" size={16} color="#FFFFFF" />
              <Text style={styles.submitText}>Submit Request</Text>
            </>
          )}
        </Pressable>
      </View>

      {/* My Recent Tickets */}
      {isAuthenticated ? (
        <>
          <Text style={[styles.groupLabel, { color: colors.textSecondary }]}>
            MY RECENT TICKETS
          </Text>
          {loadingTickets ? (
            <View
              style={[
                styles.card,
                { backgroundColor: cardBackground, borderColor: cardBorder, padding: 14, gap: 10 },
              ]}
            >
              <SkeletonBox width="55%" height={15} borderRadius={6} />
              <SkeletonBox width="90%" height={12} borderRadius={6} />
            </View>
          ) : tickets.length === 0 ? (
            <View
              style={[
                styles.card,
                { backgroundColor: cardBackground, borderColor: cardBorder, padding: 16 },
              ]}
            >
              <Text style={[styles.emptyTicketsText, { color: colors.textSecondary }]}>
                No support tickets submitted yet.
              </Text>
            </View>
          ) : (
            <View
              style={[styles.card, { backgroundColor: cardBackground, borderColor: cardBorder }]}
            >
              {tickets.map((ticket, idx) => {
                const badge = STATUS_STYLE[ticket.status];
                return (
                  <View
                    key={ticket.id}
                    style={[
                      styles.ticketRow,
                      idx < tickets.length - 1
                        ? { borderBottomWidth: 1, borderBottomColor: divider }
                        : undefined,
                    ]}
                  >
                    <View style={styles.ticketHeader}>
                      <Text
                        style={[styles.ticketSubject, { color: colors.text }]}
                        numberOfLines={1}
                      >
                        {ticket.subject}
                      </Text>
                      <View style={[styles.statusBadge, { backgroundColor: badge.bg }]}>
                        <Text style={[styles.statusBadgeText, { color: badge.color }]}>
                          {badge.label}
                        </Text>
                      </View>
                    </View>
                    <Text
                      style={[styles.ticketMessage, { color: colors.textSecondary }]}
                      numberOfLines={2}
                    >
                      {ticket.message}
                    </Text>
                    {ticket.adminNote ? (
                      <View
                        style={[
                          styles.adminReplyBox,
                          {
                            backgroundColor: isDark ? '#23222A' : '#F9FAFB',
                            borderColor: cardBorder,
                          },
                        ]}
                      >
                        <Text style={styles.adminReplyLabel}>Support Team Reply:</Text>
                        <Text style={[styles.adminReplyText, { color: colors.text }]}>
                          {ticket.adminNote}
                        </Text>
                      </View>
                    ) : null}
                    <Text style={[styles.ticketDate, { color: colors.textMuted }]}>
                      {ticket.category} • {new Date(ticket.createdAt).toLocaleDateString()}
                    </Text>
                  </View>
                );
              })}
            </View>
          )}
        </>
      ) : null}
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
  spacer: {
    width: 40,
  },
  groupLabel: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.7,
    marginLeft: 4,
    marginBottom: 8,
  },
  card: {
    borderRadius: 18,
    borderWidth: 1,
    paddingHorizontal: 14,
    marginBottom: 18,
  },
  contactRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    gap: 12,
  },
  iconBox: {
    width: 38,
    height: 38,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  contactBody: {
    flex: 1,
  },
  contactTitle: {
    fontSize: 14,
    fontWeight: '600',
  },
  contactSub: {
    fontSize: 12,
    marginTop: 2,
  },
  faqRow: {
    paddingVertical: 14,
  },
  faqHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  faqQ: {
    flex: 1,
    fontSize: 14,
    fontWeight: '600',
  },
  faqA: {
    fontSize: 12.5,
    lineHeight: 18,
    marginTop: 8,
  },
  categoryRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 10,
  },
  categoryChip: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 14,
    borderWidth: 1,
  },
  categoryChipText: {
    fontSize: 12,
    fontWeight: '600',
  },
  subjectInput: {
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    marginBottom: 10,
  },
  messageInput: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 12,
    minHeight: 96,
    fontSize: 14,
    marginBottom: 12,
  },
  submitBtn: {
    height: 46,
    borderRadius: 12,
    backgroundColor: '#FD4C82',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  submitText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  emptyTicketsText: {
    fontSize: 13,
    textAlign: 'center',
  },
  ticketRow: {
    paddingVertical: 13,
    gap: 6,
  },
  ticketHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  ticketSubject: {
    fontSize: 14,
    fontWeight: '700',
    flex: 1,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  statusBadgeText: {
    fontSize: 11,
    fontWeight: '700',
  },
  ticketMessage: {
    fontSize: 12.5,
    lineHeight: 18,
  },
  adminReplyBox: {
    borderRadius: 10,
    borderWidth: 1,
    padding: 10,
    marginTop: 2,
  },
  adminReplyLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: '#FD4C82',
    marginBottom: 2,
  },
  adminReplyText: {
    fontSize: 12.5,
    lineHeight: 17,
  },
  ticketDate: {
    fontSize: 11,
    marginTop: 2,
  },
});
