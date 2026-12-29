import React, { useState } from 'react';
import { Alert, Linking, Modal, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useTheme } from '@/theme';
import { useAuthStore } from '@/store/useAuthStore';
import { supportApi } from '@/services/api/manmilanApi';
import { ScreenWrapper } from '@/components/common/ScreenWrapper';
import { InlineButtonSkeleton } from '@/components/loaders/SkeletonLoader';

const SAFETY_GUIDELINES = [
  {
    icon: 'cash-outline' as const,
    title: 'Never Send Money or OTPs',
    body: 'ManMilan will never ask for bank transfers or verification codes. Report anyone requesting financial help.',
  },
  {
    icon: 'cafe-outline' as const,
    title: 'Meet in Public Places',
    body: 'For initial meetings, choose well-lit public cafes and inform a trusted family member or friend.',
  },
  {
    icon: 'shield-checkmark-outline' as const,
    title: 'Verify Before Sharing Contact',
    body: 'Keep conversations inside ManMilan chat until you feel confident about sharing your personal phone number.',
  },
];

export const SafetyCenterScreen: React.FC = () => {
  const router = useRouter();
  const { colors, isDark } = useTheme();
  const isAuthenticated = useAuthStore(state => state.isAuthenticated);
  const [deskOpen, setDeskOpen] = useState(false);
  const [safetyMessage, setSafetyMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/(tabs)' as never);
    }
  };

  const handleSubmitSafetyTicket = async () => {
    const clean = safetyMessage.trim();
    if (clean.length < 6) {
      Alert.alert(
        'Provide Details',
        'Please write at least 6 characters describing the safety concern.'
      );
      return;
    }

    if (!isAuthenticated) {
      Linking.openURL('mailto:safety@manmilan.app?subject=Urgent%20Safety%20Concern').catch(() => {
        Alert.alert('Safety Desk', 'Please email safety@manmilan.app directly.');
      });
      return;
    }

    setSubmitting(true);
    try {
      await supportApi.createTicket({
        category: 'SAFETY',
        subject: 'Emergency Safety Concern',
        message: clean,
      });
      setSafetyMessage('');
      setDeskOpen(false);
      Alert.alert(
        'Priority Report Submitted',
        'Our Trust & Safety team has received your concern and will respond promptly.'
      );
    } catch (err) {
      const msg =
        (err as { message?: string })?.message ||
        'Unable to submit safety report right now. You can also email safety@manmilan.app.';
      Alert.alert('Submission Failed', msg);
    } finally {
      setSubmitting(false);
    }
  };

  const cardBackground = isDark ? '#1C1B22' : '#FFFFFF';
  const cardBorder = isDark ? 'rgba(255, 255, 255, 0.08)' : '#EFEFEF';
  const divider = isDark ? 'rgba(255, 255, 255, 0.06)' : '#F3F4F6';
  const inputBg = isDark ? '#23222A' : '#F9FAFB';

  return (
    <ScreenWrapper
      scrollable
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
        <Text style={[styles.headerTitle, { color: colors.text }]}>Safety Center</Text>
        <View style={styles.spacer} />
      </View>

      {/* Hero Trust Banner */}
      <View
        style={[
          styles.heroCard,
          {
            backgroundColor: isDark ? '#1B2522' : '#ECFDF5',
            borderColor: isDark ? 'rgba(16, 185, 129, 0.3)' : '#A7F3D0',
          },
        ]}
      >
        <View style={styles.heroIcon}>
          <Ionicons name="shield-checkmark" size={26} color="#10B981" />
        </View>
        <View style={styles.heroBody}>
          <Text style={[styles.heroTitle, { color: colors.text }]}>Your Safety Comes First</Text>
          <Text style={[styles.heroSub, { color: colors.textSecondary }]}>
            Every report is reviewed by our moderation team within 24 hours. Use Block or Report on
            any profile or chat anytime.
          </Text>
        </View>
      </View>

      {/* Safe Matchmaking Checklist */}
      <Text style={[styles.groupLabel, { color: colors.textSecondary }]}>SAFETY GUIDELINES</Text>
      <View style={[styles.card, { backgroundColor: cardBackground, borderColor: cardBorder }]}>
        {SAFETY_GUIDELINES.map((item, idx) => (
          <View
            key={item.title}
            style={[
              styles.tipRow,
              idx < SAFETY_GUIDELINES.length - 1
                ? { borderBottomWidth: 1, borderBottomColor: divider }
                : undefined,
            ]}
          >
            <View
              style={[
                styles.tipIconWrap,
                { backgroundColor: isDark ? 'rgba(253, 76, 130, 0.14)' : '#FFF1F5' },
              ]}
            >
              <Ionicons name={item.icon} size={20} color="#FD4C82" />
            </View>
            <View style={styles.tipTextWrap}>
              <Text style={[styles.tipTitle, { color: colors.text }]}>{item.title}</Text>
              <Text style={[styles.tipBody, { color: colors.textSecondary }]}>{item.body}</Text>
            </View>
          </View>
        ))}
      </View>

      {/* Quick Actions */}
      <Text style={[styles.groupLabel, { color: colors.textSecondary }]}>SAFETY TOOLS</Text>
      <View style={[styles.card, { backgroundColor: cardBackground, borderColor: cardBorder }]}>
        <Pressable
          onPress={() => router.push('/blocked-users' as never)}
          style={[styles.actionRow, { borderBottomWidth: 1, borderBottomColor: divider }]}
        >
          <Ionicons name="ban-outline" size={20} color="#FD4C82" />
          <Text style={[styles.actionTitle, { color: colors.text }]}>Blocked Users</Text>
          <Ionicons name="chevron-forward" size={18} color={colors.textSecondary} />
        </Pressable>

        <Pressable
          onPress={() => router.push('/muted-users' as never)}
          style={[styles.actionRow, { borderBottomWidth: 1, borderBottomColor: divider }]}
        >
          <Ionicons name="volume-mute-outline" size={20} color="#F59E0B" />
          <Text style={[styles.actionTitle, { color: colors.text }]}>Muted Users</Text>
          <Ionicons name="chevron-forward" size={18} color={colors.textSecondary} />
        </Pressable>

        <Pressable onPress={() => setDeskOpen(true)} style={styles.actionRow}>
          <Ionicons name="flag-outline" size={20} color="#EF4444" />
          <Text style={[styles.actionTitle, { color: colors.text }]}>Emergency Safety Desk</Text>
          <Ionicons name="chevron-forward" size={18} color={colors.textSecondary} />
        </Pressable>
      </View>

      {/* Emergency Safety Ticket Modal */}
      <Modal
        transparent
        visible={deskOpen}
        animationType="fade"
        onRequestClose={() => setDeskOpen(false)}
      >
        <View style={styles.modalBackdrop}>
          <View
            style={[styles.modalCard, { backgroundColor: cardBackground, borderColor: cardBorder }]}
          >
            <View style={styles.modalHeader}>
              <View style={styles.modalTitleRow}>
                <Ionicons name="shield-half" size={20} color="#EF4444" />
                <Text style={[styles.modalTitle, { color: colors.text }]}>
                  Emergency Safety Desk
                </Text>
              </View>
              <Pressable onPress={() => setDeskOpen(false)} hitSlop={8}>
                <Ionicons name="close" size={20} color={colors.textSecondary} />
              </Pressable>
            </View>

            <Text style={[styles.modalDesc, { color: colors.textSecondary }]}>
              Describe any harassment, impersonation, or urgent safety issue. This sends a priority
              SAFETY ticket directly to our moderation team.
            </Text>

            <TextInput
              value={safetyMessage}
              onChangeText={setSafetyMessage}
              placeholder="Write details of the incident (names, what happened, etc.)..."
              placeholderTextColor={colors.textMuted}
              multiline
              numberOfLines={4}
              textAlignVertical="top"
              style={[
                styles.modalInput,
                { backgroundColor: inputBg, borderColor: cardBorder, color: colors.text },
              ]}
            />

            <View style={styles.modalActions}>
              <Pressable
                onPress={() => setDeskOpen(false)}
                style={[
                  styles.modalCancelBtn,
                  { backgroundColor: inputBg, borderColor: cardBorder },
                ]}
              >
                <Text style={[styles.modalCancelText, { color: colors.text }]}>Cancel</Text>
              </Pressable>

              <Pressable
                onPress={() => void handleSubmitSafetyTicket()}
                disabled={submitting}
                style={({ pressed }) => [
                  styles.modalSubmitBtn,
                  { opacity: pressed || submitting ? 0.85 : 1 },
                ]}
              >
                {submitting ? (
                  <InlineButtonSkeleton tone="onPrimary" />
                ) : (
                  <Text style={styles.modalSubmitText}>Send Priority Report</Text>
                )}
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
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
  heroCard: {
    flexDirection: 'row',
    padding: 15,
    borderRadius: 18,
    borderWidth: 1,
    gap: 12,
    marginBottom: 20,
  },
  heroIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: 'rgba(16, 185, 129, 0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroBody: {
    flex: 1,
  },
  heroTitle: {
    fontSize: 15.5,
    fontWeight: '700',
    marginBottom: 4,
  },
  heroSub: {
    fontSize: 12.5,
    lineHeight: 18,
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
  tipRow: {
    flexDirection: 'row',
    paddingVertical: 14,
    gap: 12,
  },
  tipIconWrap: {
    width: 38,
    height: 38,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tipTextWrap: {
    flex: 1,
  },
  tipTitle: {
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 3,
  },
  tipBody: {
    fontSize: 12.5,
    lineHeight: 18,
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 15,
    gap: 12,
  },
  actionTitle: {
    flex: 1,
    fontSize: 14,
    fontWeight: '600',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.55)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
  },
  modalCard: {
    width: '100%',
    borderRadius: 20,
    borderWidth: 1,
    padding: 18,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  modalTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  modalTitle: {
    fontSize: 16.5,
    fontWeight: '700',
  },
  modalDesc: {
    fontSize: 12.5,
    lineHeight: 18,
    marginBottom: 12,
  },
  modalInput: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 12,
    minHeight: 104,
    fontSize: 14,
    marginBottom: 14,
  },
  modalActions: {
    flexDirection: 'row',
    gap: 10,
  },
  modalCancelBtn: {
    flex: 0.8,
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalCancelText: {
    fontSize: 13.5,
    fontWeight: '600',
  },
  modalSubmitBtn: {
    flex: 1.4,
    height: 44,
    borderRadius: 12,
    backgroundColor: '#EF4444',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalSubmitText: {
    color: '#FFFFFF',
    fontSize: 13.5,
    fontWeight: '700',
  },
});
