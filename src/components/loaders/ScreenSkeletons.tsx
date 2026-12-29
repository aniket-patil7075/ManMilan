import React from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useTheme } from '@/theme';
import { SkeletonBox, SkeletonCircle } from './SkeletonLoader';

interface HomeFeedSkeletonProps {
  bottomClearance?: number;
}

export const HomeFeedSkeleton: React.FC<HomeFeedSkeletonProps> = ({ bottomClearance = 100 }) => {
  const { colors, isDark } = useTheme();

  return (
    <View style={[styles.homeContainer, { paddingBottom: bottomClearance }]}>
      <View
        style={[
          styles.homeCard,
          {
            backgroundColor: isDark ? colors.surface : '#F3F4F6',
            borderColor: isDark ? colors.borderSubtle : '#E5E7EB',
          },
        ]}
      >
        <View style={styles.homeTopRow}>
          <SkeletonBox width={92} height={26} borderRadius={13} />
          <SkeletonCircle size={36} />
        </View>

        <View style={styles.homeBottomInfo}>
          <SkeletonBox width={116} height={18} borderRadius={9} />
          <SkeletonBox width="62%" height={26} borderRadius={8} style={styles.mt8} />
          <SkeletonBox width="48%" height={14} borderRadius={7} style={styles.mt8} />

          <View style={styles.homeActionsRow}>
            <SkeletonCircle size={50} />
            <SkeletonCircle size={50} />
            <SkeletonBox width={120} height={46} borderRadius={23} tone="accent" />
            <SkeletonCircle size={50} />
          </View>
        </View>
      </View>
    </View>
  );
};

export const InboxSkeleton: React.FC = () => {
  const { colors, isDark } = useTheme();

  return (
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.listPad}>
      {[0, 1, 2].map(idx => (
        <View
          key={idx}
          style={[
            styles.card,
            {
              backgroundColor: isDark ? colors.surface : '#FFFFFF',
              borderColor: isDark ? colors.borderSubtle : '#F3F4F6',
            },
          ]}
        >
          <View style={styles.row}>
            <SkeletonBox width={74} height={86} borderRadius={16} />
            <View style={styles.flexCol}>
              <SkeletonBox width="58%" height={18} borderRadius={6} />
              <SkeletonBox width="42%" height={13} borderRadius={6} style={styles.mt8} />
              <SkeletonBox width="72%" height={13} borderRadius={6} style={styles.mt8} />
            </View>
          </View>

          <View style={styles.twoBtnRow}>
            <SkeletonBox width="48%" height={40} borderRadius={20} />
            <SkeletonBox width="48%" height={40} borderRadius={20} tone="accent" />
          </View>
        </View>
      ))}
    </ScrollView>
  );
};

export const MatchesSkeleton: React.FC = () => {
  const { colors, isDark } = useTheme();

  return (
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.listPad}>
      {[0, 1, 2, 3].map(idx => (
        <View
          key={idx}
          style={[
            styles.card,
            {
              backgroundColor: isDark ? colors.surface : '#FFFFFF',
              borderColor: isDark ? colors.borderSubtle : '#F3F4F6',
            },
          ]}
        >
          <View style={styles.row}>
            <SkeletonBox width={96} height={118} borderRadius={16} />
            <View style={styles.flexCol}>
              <SkeletonBox width="62%" height={17} borderRadius={6} />
              <SkeletonBox width="48%" height={13} borderRadius={6} style={styles.mt8} />
              <SkeletonBox width="78%" height={13} borderRadius={6} style={styles.mt8} />
              <View style={styles.chipRow}>
                <SkeletonBox width={70} height={22} borderRadius={8} />
                <SkeletonBox width={64} height={22} borderRadius={8} />
              </View>
            </View>
          </View>

          <View style={styles.twoBtnRow}>
            <SkeletonBox width="68%" height={40} borderRadius={13} tone="accent" />
            <SkeletonBox width={40} height={40} borderRadius={13} />
            <SkeletonBox width={40} height={40} borderRadius={13} />
          </View>
        </View>
      ))}
    </ScrollView>
  );
};

export const ShortlistedSkeleton: React.FC = () => {
  const { colors, isDark } = useTheme();

  return (
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.listPad}>
      {[0, 1, 2, 3].map(idx => (
        <View
          key={idx}
          style={[
            styles.card,
            {
              backgroundColor: isDark ? colors.surface : '#FFFFFF',
              borderColor: isDark ? colors.borderSubtle : '#F3F4F6',
            },
          ]}
        >
          <View style={styles.rowBetween}>
            <View style={styles.row}>
              <SkeletonBox width={66} height={76} borderRadius={14} />
              <View style={styles.flexCol}>
                <SkeletonBox width={132} height={17} borderRadius={6} />
                <SkeletonBox width={104} height={13} borderRadius={6} style={styles.mt8} />
                <SkeletonBox width={148} height={12} borderRadius={6} style={styles.mt8} />
              </View>
            </View>
            <SkeletonCircle size={36} tone="accent" />
          </View>
        </View>
      ))}
    </ScrollView>
  );
};

export const ChatsSkeleton: React.FC = () => {
  const { colors, isDark } = useTheme();

  return (
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.chatsPad}>
      {[0, 1, 2, 3, 4, 5].map(idx => (
        <View
          key={idx}
          style={[
            styles.card,
            {
              backgroundColor: isDark ? colors.surface : '#FFFFFF',
              borderColor: isDark ? colors.borderSubtle : '#F3F4F6',
              marginBottom: 10,
            },
          ]}
        >
          <View style={styles.row}>
            <SkeletonCircle size={54} />
            <View style={styles.flexCol}>
              <View style={styles.rowBetween}>
                <SkeletonBox width="44%" height={15} borderRadius={6} />
                <SkeletonBox width={44} height={12} borderRadius={6} />
              </View>
              <SkeletonBox width="74%" height={13} borderRadius={6} style={styles.mt10} />
            </View>
          </View>
        </View>
      ))}
    </ScrollView>
  );
};

export const ChatDetailSkeleton: React.FC = () => {
  const bubbles = [
    { isSender: false, width: '62%' as const },
    { isSender: true, width: '54%' as const },
    { isSender: false, width: '74%' as const },
    { isSender: false, width: '46%' as const },
    { isSender: true, width: '66%' as const },
    { isSender: false, width: '58%' as const },
  ];

  return (
    <View style={styles.chatDetailContainer}>
      {bubbles.map((b, idx) => (
        <View
          key={idx}
          style={[styles.bubbleWrap, b.isSender ? styles.bubbleRight : styles.bubbleLeft]}
        >
          <SkeletonBox
            width={b.width}
            height={idx === 2 ? 58 : 44}
            borderRadius={18}
            tone={b.isSender ? 'accent' : 'default'}
          />
        </View>
      ))}
    </View>
  );
};

export const NotificationsSkeleton: React.FC = () => {
  const { colors, isDark } = useTheme();

  return (
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.notifPad}>
      {[0, 1].map(section => (
        <View key={section} style={section > 0 ? styles.mt20 : undefined}>
          <SkeletonBox width={76} height={16} borderRadius={6} style={styles.mb12} />
          {[0, 1, 2].map(row => (
            <View
              key={row}
              style={[
                styles.notifRow,
                { borderBottomColor: isDark ? colors.borderSubtle : '#F3F4F6' },
              ]}
            >
              <SkeletonCircle size={48} />
              <View style={styles.flexCol}>
                <SkeletonBox width="86%" height={14} borderRadius={6} />
                <SkeletonBox width="62%" height={13} borderRadius={6} style={styles.mt8} />
              </View>
              <SkeletonBox width={34} height={11} borderRadius={5} />
            </View>
          ))}
        </View>
      ))}
    </ScrollView>
  );
};

export const UserProfileSkeleton: React.FC = () => {
  const { colors } = useTheme();

  return (
    <ScrollView showsVerticalScrollIndicator={false} style={{ backgroundColor: colors.background }}>
      <SkeletonBox width="100%" height={360} borderRadius={0} />

      <View style={[styles.profileSheet, { backgroundColor: colors.surface }]}>
        <View style={styles.rowBetween}>
          <SkeletonBox width="56%" height={26} borderRadius={8} />
          <SkeletonBox width={74} height={24} borderRadius={12} tone="accent" />
        </View>
        <SkeletonBox width="42%" height={16} borderRadius={6} style={styles.mt10} />
        <SkeletonBox width="64%" height={14} borderRadius={6} style={styles.mt10} />

        <SkeletonBox width="100%" height={104} borderRadius={18} style={styles.mt20} />

        <SkeletonBox width={84} height={18} borderRadius={6} style={styles.mt20} />
        <SkeletonBox width="100%" height={14} borderRadius={6} style={styles.mt10} />
        <SkeletonBox width="92%" height={14} borderRadius={6} style={styles.mt8} />
        <SkeletonBox width="70%" height={14} borderRadius={6} style={styles.mt8} />

        <View style={styles.chipWrap}>
          {[74, 88, 68, 94, 80].map((w, idx) => (
            <SkeletonBox key={idx} width={w} height={32} borderRadius={16} />
          ))}
        </View>
      </View>
    </ScrollView>
  );
};

export const MatchBreakdownSkeleton: React.FC = () => {
  const { colors, isDark } = useTheme();

  return (
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.notifPad}>
      <View
        style={[
          styles.card,
          {
            backgroundColor: isDark ? colors.surface : '#FFFFFF',
            borderColor: isDark ? colors.borderSubtle : '#F3F4F6',
          },
        ]}
      >
        <View style={styles.rowBetween}>
          <SkeletonCircle size={56} />
          <SkeletonBox width={104} height={36} borderRadius={18} tone="accent" />
          <SkeletonCircle size={56} />
        </View>
        <SkeletonBox width="100%" height={8} borderRadius={4} style={styles.mt20} />
        <View style={styles.twoBtnRow}>
          <SkeletonBox width="48%" height={34} borderRadius={12} />
          <SkeletonBox width="48%" height={34} borderRadius={12} />
        </View>
      </View>

      <View style={styles.chipRow}>
        <SkeletonBox width={88} height={34} borderRadius={17} tone="accent" />
        <SkeletonBox width={106} height={34} borderRadius={17} />
        <SkeletonBox width={120} height={34} borderRadius={17} />
      </View>

      {[0, 1, 2, 3].map(idx => (
        <View
          key={idx}
          style={[
            styles.card,
            styles.mt10,
            {
              backgroundColor: isDark ? colors.surface : '#FFFFFF',
              borderColor: isDark ? colors.borderSubtle : '#F3F4F6',
            },
          ]}
        >
          <View style={styles.rowBetween}>
            <View style={styles.row}>
              <SkeletonCircle size={36} />
              <SkeletonBox width={124} height={16} borderRadius={6} />
            </View>
            <SkeletonBox width={78} height={24} borderRadius={12} />
          </View>
          <View style={styles.twoBtnRow}>
            <SkeletonBox width="48%" height={46} borderRadius={12} />
            <SkeletonBox width="48%" height={46} borderRadius={12} />
          </View>
        </View>
      ))}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  homeContainer: {
    flex: 1,
    paddingHorizontal: 14,
    paddingTop: 4,
  },
  homeCard: {
    flex: 1,
    borderRadius: 24,
    borderWidth: 1,
    padding: 18,
    justifyContent: 'space-between',
  },
  homeTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  homeBottomInfo: {
    paddingBottom: 6,
  },
  homeActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 20,
  },
  listPad: {
    paddingBottom: 96,
    gap: 12,
  },
  chatsPad: {
    paddingBottom: 96,
  },
  notifPad: {
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 24,
  },
  card: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 14,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  flexCol: {
    flex: 1,
  },
  twoBtnRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 14,
  },
  chipRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 10,
  },
  chatRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingVertical: 14,
    borderBottomWidth: 1,
  },
  chatDetailContainer: {
    flex: 1,
    paddingHorizontal: 16,
    paddingTop: 18,
    gap: 14,
  },
  bubbleWrap: {
    flexDirection: 'row',
  },
  bubbleLeft: {
    justifyContent: 'flex-start',
  },
  bubbleRight: {
    justifyContent: 'flex-end',
  },
  notifRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  profileSheet: {
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    marginTop: -16,
    paddingHorizontal: 22,
    paddingTop: 24,
    paddingBottom: 40,
  },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 18,
  },
  mt8: {
    marginTop: 8,
  },
  mt10: {
    marginTop: 10,
  },
  mt20: {
    marginTop: 20,
  },
  mb12: {
    marginBottom: 12,
  },
});
