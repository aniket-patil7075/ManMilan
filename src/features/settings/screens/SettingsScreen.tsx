import React, { useEffect, useState } from 'react';
import { Alert, Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { LOGGED_IN_USER_PHOTO } from '@/constants';
import { STORAGE_KEYS } from '@/constants/storageKeys';
import { useTheme } from '@/theme';
import { asyncStorage } from '@/services/storage/asyncStorage';
import { profilesApi } from '@/services/api/manmilanApi';
import { useAuthStore } from '@/store/useAuthStore';
import { ThemePreference, useAppStore } from '@/store/useAppStore';
import { useSubscriptionStore } from '@/store/useSubscriptionStore';
import { ScreenWrapper } from '@/components/common/ScreenWrapper';
import { InlineButtonSkeleton } from '@/components/loaders/SkeletonLoader';
import { useOnboardingDraftStore } from '@/features/profile/store/useOnboardingDraftStore';

interface SettingsPreferences {
  matchAlerts: boolean;
  messageAlerts: boolean;
  interestAlerts: boolean;
  showOnlineStatus: boolean;
  hideContactUntilMatch: boolean;
  discoverableProfile: boolean;
}

const DEFAULT_PREFERENCES: SettingsPreferences = {
  matchAlerts: true,
  messageAlerts: true,
  interestAlerts: true,
  showOnlineStatus: true,
  hideContactUntilMatch: true,
  discoverableProfile: true,
};

const THEME_OPTIONS: {
  id: ThemePreference;
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
}[] = [
  { id: 'system', label: 'System', icon: 'phone-portrait-outline' },
  { id: 'light', label: 'Light', icon: 'sunny-outline' },
  { id: 'dark', label: 'Dark', icon: 'moon-outline' },
];

export const SettingsScreen: React.FC = () => {
  const router = useRouter();
  const { colors, isDark } = useTheme();
  const { user, isAuthenticated, logout, deactivateAccount, deleteAccount } = useAuthStore();
  const [isAccountActionLoading, setIsAccountActionLoading] = useState(false);
  const { themePreference, setThemePreference } = useAppStore();
  const activePlanId = useSubscriptionStore(state => state.planId);
  const { draft, resetDraft } = useOnboardingDraftStore();

  const [prefs, setPrefs] = useState<SettingsPreferences>(DEFAULT_PREFERENCES);

  useEffect(() => {
    let active = true;
    asyncStorage
      .getItem<Partial<SettingsPreferences>>(STORAGE_KEYS.SETTINGS_PREFERENCES)
      .then(saved => {
        if (active && saved) {
          setPrefs({ ...DEFAULT_PREFERENCES, ...saved });
        }
      })
      .catch(() => {});

    if (isAuthenticated) {
      profilesApi
        .getMySettings()
        .then(remote => {
          if (!active) return;
          const next: SettingsPreferences = {
            matchAlerts: remote.matchAlerts,
            messageAlerts: remote.messageAlerts,
            interestAlerts: remote.interestAlerts,
            showOnlineStatus: remote.showOnlineStatus,
            hideContactUntilMatch: remote.hideContactUntilMatch,
            discoverableProfile: remote.discoverableProfile,
          };
          setPrefs(next);
          void asyncStorage
            .getItem<Record<string, unknown>>(STORAGE_KEYS.SETTINGS_PREFERENCES)
            .then(existing =>
              asyncStorage.setItem(STORAGE_KEYS.SETTINGS_PREFERENCES, {
                ...(existing || {}),
                ...next,
              })
            )
            .catch(() => {});
        })
        .catch(() => {});
    }

    return () => {
      active = false;
    };
  }, [isAuthenticated]);

  const updatePref = async <K extends keyof SettingsPreferences>(
    key: K,
    value: SettingsPreferences[K]
  ) => {
    const previous = prefs;
    const next = { ...prefs, [key]: value };
    setPrefs(next);
    const existing =
      (await asyncStorage
        .getItem<Record<string, unknown>>(STORAGE_KEYS.SETTINGS_PREFERENCES)
        .catch(() => null)) || {};
    await asyncStorage
      .setItem(STORAGE_KEYS.SETTINGS_PREFERENCES, { ...existing, ...next })
      .catch(() => {});

    if (isAuthenticated) {
      try {
        await profilesApi.updateMySettings({ [key]: Boolean(value) });
      } catch {
        setPrefs(previous);
        await asyncStorage
          .setItem(STORAGE_KEYS.SETTINGS_PREFERENCES, { ...existing, ...previous })
          .catch(() => {});
        Alert.alert('Save Failed', 'Unable to update setting right now. Please try again.');
      }
    }
  };

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/(tabs)' as never);
    }
  };

  const handleClearCache = () => {
    Alert.alert(
      'Reset Local Preferences',
      'Clear locally cached notification/privacy toggles and onboarding draft?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clear',
          style: 'destructive',
          onPress: async () => {
            setPrefs(DEFAULT_PREFERENCES);
            await Promise.all([
              asyncStorage.removeItem(STORAGE_KEYS.SETTINGS_PREFERENCES).catch(() => {}),
              resetDraft(),
            ]);
            Alert.alert('Cleared', 'Local preferences have been reset.');
          },
        },
      ]
    );
  };

  const handleLogout = () => {
    Alert.alert('Log Out', 'Are you sure you want to log out of ManMilan?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Log Out',
        style: 'destructive',
        onPress: async () => {
          await logout();
          router.replace('/(auth)/login' as never);
        },
      },
    ]);
  };

  const runAccountAction = async (mode: 'deactivate' | 'delete') => {
    if (isAccountActionLoading) return;
    setIsAccountActionLoading(true);
    try {
      if (mode === 'deactivate') {
        await deactivateAccount();
      } else {
        await deleteAccount();
      }
      router.replace('/(auth)/login' as never);
    } catch (error) {
      const message =
        error instanceof Error && error.message
          ? error.message
          : 'Unable to complete this request right now. Please try again.';
      Alert.alert('Action Failed', message);
    } finally {
      setIsAccountActionLoading(false);
    }
  };

  const handleDeleteAccount = () => {
    if (isAccountActionLoading) return;
    Alert.alert(
      'Deactivate or Delete Account',
      'Deactivating pauses your profile and signs you out. Deleting permanently removes your profile, matches, and messages.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Deactivate Account',
          onPress: () => void runAccountAction('deactivate'),
        },
        {
          text: 'Delete Permanently',
          style: 'destructive',
          onPress: () => {
            Alert.alert(
              'Delete Account Permanently?',
              'This action cannot be undone. All your profile details, photos, matches, and messages will be permanently deleted.',
              [
                { text: 'Keep Account', style: 'cancel' },
                {
                  text: 'Confirm Delete',
                  style: 'destructive',
                  onPress: () => void runAccountAction('delete'),
                },
              ]
            );
          },
        },
      ]
    );
  };

  const displayName =
    draft.displayName.trim() || draft.fullName.trim() || user?.name || 'Ashish Singh';
  const contactSubtitle =
    user?.email || draft.email || user?.phone || draft.mobileNo || 'Verified Member';
  const avatarUri = draft.profileImageUri || LOGGED_IN_USER_PHOTO;

  const cardBackground = isDark ? '#1C1B22' : '#FFFFFF';
  const cardBorder = isDark ? 'rgba(255, 255, 255, 0.08)' : '#EFEFEF';
  const rowDivider = isDark ? 'rgba(255, 255, 255, 0.06)' : '#F3F4F6';

  return (
    <ScreenWrapper
      scrollable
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
            styles.backButton,
            { backgroundColor: isDark ? '#23222A' : '#F3F4F6', borderColor: cardBorder },
          ]}
        >
          <Ionicons name="arrow-back" size={20} color={colors.text} />
        </Pressable>

        <Text style={[styles.headerTitle, { color: colors.text }]}>Settings</Text>
        <View style={styles.headerSpacer} />
      </View>

      {/* Account Quick Card */}
      <Pressable
        onPress={() => router.push('/profile/edit' as never)}
        style={({ pressed }) => [
          styles.accountCard,
          {
            backgroundColor: cardBackground,
            borderColor: cardBorder,
            opacity: pressed ? 0.9 : 1,
          },
        ]}
      >
        <Image source={{ uri: avatarUri }} style={styles.accountAvatar} contentFit="cover" />
        <View style={styles.accountMeta}>
          <View style={styles.nameRow}>
            <Text style={[styles.accountName, { color: colors.text }]} numberOfLines={1}>
              {displayName}
            </Text>
            <MaterialCommunityIcons name="check-decagram" size={16} color="#3B82F6" />
          </View>
          <Text style={[styles.accountSub, { color: colors.textSecondary }]} numberOfLines={1}>
            {contactSubtitle}
          </Text>
          <Text style={styles.editHint}>Tap to edit profile details</Text>
        </View>
        <Ionicons name="chevron-forward" size={20} color={colors.textSecondary} />
      </Pressable>

      {/* Membership & Purchase Plans */}
      <Text style={[styles.groupLabel, { color: colors.textSecondary }]}>MEMBERSHIP PLAN</Text>
      <View style={[styles.card, { backgroundColor: cardBackground, borderColor: cardBorder }]}>
        <ActionRow
          icon="diamond-outline"
          title="Free, Premium & VIP Plans"
          trailingText={activePlanId.toUpperCase()}
          onPress={() => router.push('/plans' as never)}
          colors={colors}
          isLast
        />
      </View>

      {/* Appearance */}
      <Text style={[styles.groupLabel, { color: colors.textSecondary }]}>APPEARANCE</Text>
      <View style={[styles.card, { backgroundColor: cardBackground, borderColor: cardBorder }]}>
        <View style={styles.themeRow}>
          {THEME_OPTIONS.map(option => {
            const active = themePreference === option.id;
            return (
              <Pressable
                key={option.id}
                onPress={() => setThemePreference(option.id)}
                style={[
                  styles.themeChip,
                  {
                    backgroundColor: active ? '#FD4C82' : isDark ? '#23222A' : '#F9FAFB',
                    borderColor: active ? '#FD4C82' : cardBorder,
                  },
                ]}
              >
                <Ionicons
                  name={option.icon}
                  size={18}
                  color={active ? '#FFFFFF' : colors.textSecondary}
                />
                <Text style={[styles.themeChipText, { color: active ? '#FFFFFF' : colors.text }]}>
                  {option.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      {/* Notifications */}
      <Text style={[styles.groupLabel, { color: colors.textSecondary }]}>NOTIFICATIONS</Text>
      <View style={[styles.card, { backgroundColor: cardBackground, borderColor: cardBorder }]}>
        <ToggleRow
          icon="heart-outline"
          iconBg="#FFF1F5"
          iconColor="#FD4C82"
          title="New Match Alerts"
          subtitle="Daily recommendations and compatible matches"
          value={prefs.matchAlerts}
          onValueChange={val => updatePref('matchAlerts', val)}
          colors={colors}
          dividerColor={rowDivider}
        />
        <ToggleRow
          icon="chatbubble-ellipses-outline"
          iconBg="#EFF6FF"
          iconColor="#3B82F6"
          title="Chat Messages"
          subtitle="Instant alerts when matches reply"
          value={prefs.messageAlerts}
          onValueChange={val => updatePref('messageAlerts', val)}
          colors={colors}
          dividerColor={rowDivider}
        />
        <ToggleRow
          icon="notifications-outline"
          iconBg="#FEF3C7"
          iconColor="#D97706"
          title="Interests & Shortlists"
          subtitle="Get notified when someone accepts or sends interest"
          value={prefs.interestAlerts}
          onValueChange={val => updatePref('interestAlerts', val)}
          colors={colors}
          isLast
        />
      </View>

      {/* Privacy & Security */}
      <Text style={[styles.groupLabel, { color: colors.textSecondary }]}>PRIVACY & SECURITY</Text>
      <View style={[styles.card, { backgroundColor: cardBackground, borderColor: cardBorder }]}>
        <ToggleRow
          icon="radio-button-on-outline"
          iconBg="#ECFDF5"
          iconColor="#10B981"
          title="Show Online Status"
          subtitle="Let matches see when you are currently active"
          value={prefs.showOnlineStatus}
          onValueChange={val => updatePref('showOnlineStatus', val)}
          colors={colors}
          dividerColor={rowDivider}
        />
        <ToggleRow
          icon="lock-closed-outline"
          iconBg="#F3E8FF"
          iconColor="#7C3AED"
          title="Hide Contact Until Accepted"
          subtitle="Share email/phone only after mutual interest acceptance"
          value={prefs.hideContactUntilMatch}
          onValueChange={val => updatePref('hideContactUntilMatch', val)}
          colors={colors}
          dividerColor={rowDivider}
        />
        <ToggleRow
          icon="eye-outline"
          iconBg="#E0F2FE"
          iconColor="#0284C7"
          title="Discoverable Profile"
          subtitle="Appear in Homescreen and Matches recommendations"
          value={prefs.discoverableProfile}
          onValueChange={val => updatePref('discoverableProfile', val)}
          colors={colors}
          isLast
        />
      </View>

      {/* Support & Legal */}
      <Text style={[styles.groupLabel, { color: colors.textSecondary }]}>SUPPORT & ABOUT</Text>
      <View style={[styles.card, { backgroundColor: cardBackground, borderColor: cardBorder }]}>
        <ActionRow
          icon="document-text-outline"
          title="Privacy Policy"
          onPress={() =>
            Alert.alert(
              'Privacy Policy',
              'ManMilan encrypts credentials, hides unapproved contact details, and uses Supabase & TLS transport security.'
            )
          }
          colors={colors}
          dividerColor={rowDivider}
        />
        <ActionRow
          icon="shield-checkmark-outline"
          title="Terms of Service"
          onPress={() =>
            Alert.alert(
              'Terms of Service',
              'ManMilan is strictly for genuine matrimonial matchmaking for adults aged 18+.'
            )
          }
          colors={colors}
          dividerColor={rowDivider}
        />
        <ActionRow
          icon="trash-outline"
          title="Clear Local Preferences"
          onPress={handleClearCache}
          colors={colors}
          dividerColor={rowDivider}
        />
        <ActionRow
          icon="information-circle-outline"
          title="App Version"
          trailingText="v1.0.0"
          onPress={() => {}}
          colors={colors}
          isLast
        />
      </View>

      {/* Account Actions */}
      <Pressable
        onPress={handleLogout}
        style={({ pressed }) => [
          styles.logoutBtn,
          {
            backgroundColor: isDark ? '#271720' : '#FFF1F5',
            borderColor: isDark ? 'rgba(253, 76, 130, 0.35)' : '#FECDD3',
            opacity: pressed ? 0.85 : 1,
          },
        ]}
      >
        <Ionicons name="log-out-outline" size={20} color="#FD4C82" />
        <Text style={styles.logoutText}>Log Out</Text>
      </Pressable>

      <Pressable
        onPress={handleDeleteAccount}
        disabled={isAccountActionLoading}
        style={({ pressed }) => [
          styles.deleteAccountBtn,
          { opacity: pressed || isAccountActionLoading ? 0.7 : 1 },
        ]}
      >
        {isAccountActionLoading ? (
          <InlineButtonSkeleton tone="accent" />
        ) : (
          <Text style={styles.deleteAccountText}>Deactivate or Delete Account</Text>
        )}
      </Pressable>
    </ScreenWrapper>
  );
};

interface ToggleRowProps {
  icon: keyof typeof Ionicons.glyphMap;
  iconBg: string;
  iconColor: string;
  title: string;
  subtitle: string;
  value: boolean;
  onValueChange: (val: boolean) => void;
  colors: ReturnType<typeof useTheme>['colors'];
  dividerColor?: string;
  isLast?: boolean;
}

const ToggleRow: React.FC<ToggleRowProps> = ({
  icon,
  iconBg,
  iconColor,
  title,
  subtitle,
  value,
  onValueChange,
  colors,
  dividerColor,
  isLast,
}) => (
  <View
    style={[
      styles.settingRow,
      !isLast && dividerColor
        ? { borderBottomWidth: 1, borderBottomColor: dividerColor }
        : undefined,
    ]}
  >
    <View style={[styles.rowIconWrap, { backgroundColor: iconBg }]}>
      <Ionicons name={icon} size={18} color={iconColor} />
    </View>
    <View style={styles.rowTextWrap}>
      <Text style={[styles.rowTitle, { color: colors.text }]}>{title}</Text>
      <Text style={[styles.rowSub, { color: colors.textSecondary }]}>{subtitle}</Text>
    </View>
    <Switch
      value={value}
      onValueChange={onValueChange}
      trackColor={{ false: '#D1D5DB', true: '#FD4C82' }}
      thumbColor="#FFFFFF"
    />
  </View>
);

interface ActionRowProps {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  trailingText?: string;
  onPress: () => void;
  colors: ReturnType<typeof useTheme>['colors'];
  dividerColor?: string;
  isLast?: boolean;
}

const ActionRow: React.FC<ActionRowProps> = ({
  icon,
  title,
  trailingText,
  onPress,
  colors,
  dividerColor,
  isLast,
}) => (
  <Pressable
    onPress={onPress}
    style={({ pressed }) => [
      styles.actionRow,
      !isLast && dividerColor
        ? { borderBottomWidth: 1, borderBottomColor: dividerColor }
        : undefined,
      { opacity: pressed ? 0.75 : 1 },
    ]}
  >
    <Ionicons name={icon} size={20} color={colors.textSecondary} />
    <Text style={[styles.actionTitle, { color: colors.text }]}>{title}</Text>
    {trailingText ? (
      <Text style={[styles.trailingText, { color: colors.textSecondary }]}>{trailingText}</Text>
    ) : (
      <Ionicons name="chevron-forward" size={18} color={colors.textSecondary} />
    )}
  </Pressable>
);

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 16,
    paddingTop: 6,
    paddingBottom: 36,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    marginBottom: 14,
  },
  backButton: {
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
  headerSpacer: {
    width: 40,
  },
  accountCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    borderRadius: 18,
    borderWidth: 1,
    gap: 14,
    marginBottom: 20,
  },
  accountAvatar: {
    width: 58,
    height: 58,
    borderRadius: 29,
    borderWidth: 2,
    borderColor: '#FD4C82',
  },
  accountMeta: {
    flex: 1,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  accountName: {
    fontSize: 16,
    fontWeight: '700',
  },
  accountSub: {
    fontSize: 13,
    marginTop: 2,
  },
  editHint: {
    fontSize: 12,
    fontWeight: '600',
    color: '#FD4C82',
    marginTop: 4,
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
    paddingVertical: 4,
    marginBottom: 18,
  },
  themeRow: {
    flexDirection: 'row',
    gap: 10,
    paddingVertical: 10,
  },
  themeChip: {
    flex: 1,
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  themeChipText: {
    fontSize: 13,
    fontWeight: '600',
  },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 13,
    gap: 12,
  },
  rowIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowTextWrap: {
    flex: 1,
  },
  rowTitle: {
    fontSize: 14,
    fontWeight: '600',
  },
  rowSub: {
    fontSize: 12,
    marginTop: 2,
    lineHeight: 16,
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    gap: 12,
  },
  actionTitle: {
    flex: 1,
    fontSize: 14,
    fontWeight: '600',
  },
  trailingText: {
    fontSize: 13,
    fontWeight: '500',
  },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    height: 50,
    borderRadius: 14,
    borderWidth: 1,
    marginTop: 4,
  },
  logoutText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#FD4C82',
  },
  deleteAccountBtn: {
    alignItems: 'center',
    paddingVertical: 16,
  },
  deleteAccountText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#EF4444',
  },
});
