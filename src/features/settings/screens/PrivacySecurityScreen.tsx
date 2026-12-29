import React, { useEffect, useState } from 'react';
import { Alert, Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { STORAGE_KEYS } from '@/constants/storageKeys';
import { useTheme } from '@/theme';
import { asyncStorage } from '@/services/storage/asyncStorage';
import { profilesApi } from '@/services/api/manmilanApi';
import { useAuthStore } from '@/store/useAuthStore';
import { ScreenWrapper } from '@/components/common/ScreenWrapper';

interface PrivacySettingsState {
  showOnlineStatus: boolean;
  hideContactUntilMatch: boolean;
  discoverableProfile: boolean;
  blurPhotosUntilMatch: boolean;
  verifiedMessagesOnly: boolean;
}

const DEFAULT_PRIVACY: PrivacySettingsState = {
  showOnlineStatus: true,
  hideContactUntilMatch: true,
  discoverableProfile: true,
  blurPhotosUntilMatch: false,
  verifiedMessagesOnly: false,
};

export const PrivacySecurityScreen: React.FC = () => {
  const router = useRouter();
  const { colors, isDark } = useTheme();
  const isAuthenticated = useAuthStore(state => state.isAuthenticated);
  const [prefs, setPrefs] = useState<PrivacySettingsState>(DEFAULT_PRIVACY);

  useEffect(() => {
    let active = true;
    asyncStorage
      .getItem<Partial<PrivacySettingsState>>(STORAGE_KEYS.SETTINGS_PREFERENCES)
      .then(saved => {
        if (active && saved) {
          setPrefs({ ...DEFAULT_PRIVACY, ...saved });
        }
      })
      .catch(() => {});

    if (isAuthenticated) {
      profilesApi
        .getMySettings()
        .then(remote => {
          if (!active) return;
          const next: PrivacySettingsState = {
            showOnlineStatus: remote.showOnlineStatus,
            hideContactUntilMatch: remote.hideContactUntilMatch,
            discoverableProfile: remote.discoverableProfile,
            blurPhotosUntilMatch: remote.blurPhotosUntilMatch,
            verifiedMessagesOnly: remote.verifiedMessagesOnly,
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

  const updatePref = async <K extends keyof PrivacySettingsState>(
    key: K,
    value: PrivacySettingsState[K]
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
        Alert.alert('Save Failed', 'Unable to update privacy setting right now. Please try again.');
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
        <Text style={[styles.headerTitle, { color: colors.text }]}>Privacy & Security</Text>
        <View style={styles.spacer} />
      </View>

      <Text style={[styles.groupLabel, { color: colors.textSecondary }]}>PROFILE PRIVACY</Text>
      <View style={[styles.card, { backgroundColor: cardBackground, borderColor: cardBorder }]}>
        <PrivacyToggle
          icon="lock-closed-outline"
          title="Hide Phone & Email Until Accepted"
          subtitle="Keep contact details private until you accept an interest"
          value={prefs.hideContactUntilMatch}
          onChange={v => updatePref('hideContactUntilMatch', v)}
          colors={colors}
          divider={divider}
        />
        <PrivacyToggle
          icon="eye-off-outline"
          title="Protect Gallery Photos"
          subtitle="Show full gallery only to accepted matches"
          value={prefs.blurPhotosUntilMatch}
          onChange={v => updatePref('blurPhotosUntilMatch', v)}
          colors={colors}
          divider={divider}
        />
        <PrivacyToggle
          icon="compass-outline"
          title="Discoverable in Search & Home"
          subtitle="Allow compatible matches to see your profile"
          value={prefs.discoverableProfile}
          onChange={v => updatePref('discoverableProfile', v)}
          colors={colors}
          isLast
        />
      </View>

      <Text style={[styles.groupLabel, { color: colors.textSecondary }]}>ACTIVITY & SECURITY</Text>
      <View style={[styles.card, { backgroundColor: cardBackground, borderColor: cardBorder }]}>
        <PrivacyToggle
          icon="radio-button-on-outline"
          title="Show Online Status"
          subtitle="Display when you are currently active"
          value={prefs.showOnlineStatus}
          onChange={v => updatePref('showOnlineStatus', v)}
          colors={colors}
          divider={divider}
        />
        <PrivacyToggle
          icon="checkmark-done-circle-outline"
          title="Verified Member Priority"
          subtitle="Restrict incoming messages to verified profiles"
          value={prefs.verifiedMessagesOnly}
          onChange={v => updatePref('verifiedMessagesOnly', v)}
          colors={colors}
          isLast
        />
      </View>

      <View style={[styles.card, { backgroundColor: cardBackground, borderColor: cardBorder }]}>
        <Pressable
          onPress={() => router.push('/blocked-users' as never)}
          style={[styles.linkRow, { borderBottomWidth: 1, borderBottomColor: divider }]}
        >
          <Ionicons name="ban-outline" size={20} color="#FD4C82" />
          <Text style={[styles.linkText, { color: colors.text }]}>Manage Blocked Users</Text>
          <Ionicons name="chevron-forward" size={18} color={colors.textSecondary} />
        </Pressable>

        <Pressable
          onPress={() =>
            Alert.alert(
              'Account Encryption & Security',
              'Your session tokens are stored in encrypted SecureStore and API traffic is secured over HTTPS.'
            )
          }
          style={styles.linkRow}
        >
          <Ionicons name="key-outline" size={20} color="#3B82F6" />
          <Text style={[styles.linkText, { color: colors.text }]}>Session & Data Security</Text>
          <Ionicons name="chevron-forward" size={18} color={colors.textSecondary} />
        </Pressable>
      </View>
    </ScreenWrapper>
  );
};

interface PrivacyToggleProps {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  subtitle: string;
  value: boolean;
  onChange: (val: boolean) => void;
  colors: ReturnType<typeof useTheme>['colors'];
  divider?: string;
  isLast?: boolean;
}

const PrivacyToggle: React.FC<PrivacyToggleProps> = ({
  icon,
  title,
  subtitle,
  value,
  onChange,
  colors,
  divider,
  isLast,
}) => (
  <View
    style={[
      styles.toggleRow,
      !isLast && divider ? { borderBottomWidth: 1, borderBottomColor: divider } : undefined,
    ]}
  >
    <Ionicons name={icon} size={20} color="#FD4C82" />
    <View style={styles.toggleText}>
      <Text style={[styles.rowTitle, { color: colors.text }]}>{title}</Text>
      <Text style={[styles.rowSub, { color: colors.textSecondary }]}>{subtitle}</Text>
    </View>
    <Switch
      value={value}
      onValueChange={onChange}
      trackColor={{ false: '#D1D5DB', true: '#FD4C82' }}
      thumbColor="#FFFFFF"
    />
  </View>
);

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
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    gap: 12,
  },
  toggleText: {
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
  linkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 15,
    gap: 12,
  },
  linkText: {
    flex: 1,
    fontSize: 14,
    fontWeight: '600',
  },
});
