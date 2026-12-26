import React, { useState } from 'react';
import { Alert, Linking, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useTheme } from '@/theme';
import { ScreenWrapper } from '@/components/common/ScreenWrapper';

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

export const HelpSupportScreen: React.FC = () => {
  const router = useRouter();
  const { colors, isDark } = useTheme();
  const [expandedIndex, setExpandedIndex] = useState<number | null>(0);
  const [issueText, setIssueText] = useState('');

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/(tabs)' as never);
    }
  };

  const handleSendSupport = () => {
    if (issueText.trim().length < 6) {
      Alert.alert('Describe Your Issue', 'Please write a short message so our team can help you.');
      return;
    }
    setIssueText('');
    Alert.alert(
      'Support Request Received',
      'Thank you! Our ManMilan support team will respond to your registered email within 24 hours.'
    );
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
              Report abuse, manage blocked & muted users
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
      <Text style={[styles.groupLabel, { color: colors.textSecondary }]}>SEND US A MESSAGE</Text>
      <View
        style={[
          styles.card,
          { backgroundColor: cardBackground, borderColor: cardBorder, padding: 14 },
        ]}
      >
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
          onPress={handleSendSupport}
          style={({ pressed }) => [styles.submitBtn, { opacity: pressed ? 0.9 : 1 }]}
        >
          <Ionicons name="paper-plane-outline" size={16} color="#FFFFFF" />
          <Text style={styles.submitText}>Submit Request</Text>
        </Pressable>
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
});
