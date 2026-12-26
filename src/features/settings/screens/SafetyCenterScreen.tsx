import React from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useTheme } from '@/theme';
import { ScreenWrapper } from '@/components/common/ScreenWrapper';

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

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/(tabs)' as never);
    }
  };

  const cardBackground = isDark ? '#1C1B22' : '#FFFFFF';
  const cardBorder = isDark ? 'rgba(255, 255, 255, 0.08)' : '#EFEFEF';
  const divider = isDark ? 'rgba(255, 255, 255, 0.06)' : '#F3F4F6';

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

        <Pressable
          onPress={() =>
            Alert.alert(
              'Report a Safety Concern',
              'If you experience harassment or suspicious activity, email safety@manmilan.app or tap the menu icon on any profile or conversation.'
            )
          }
          style={styles.actionRow}
        >
          <Ionicons name="flag-outline" size={20} color="#EF4444" />
          <Text style={[styles.actionTitle, { color: colors.text }]}>Emergency Safety Desk</Text>
          <Ionicons name="chevron-forward" size={18} color={colors.textSecondary} />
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
});
