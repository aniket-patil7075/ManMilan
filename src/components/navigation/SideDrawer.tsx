import React, { useEffect, useState } from 'react';
import {
  Animated,
  Easing,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { Image, ImageSource } from 'expo-image';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LOGGED_IN_USER_PHOTO } from '@/constants';
import { useSubscriptionStore } from '@/store/useSubscriptionStore';
import { useTheme } from '@/theme';

export type DrawerRouteId =
  | 'home'
  | 'profile'
  | 'dark_mode'
  | 'blocked'
  | 'muted'
  | 'alerts'
  | 'privacy'
  | 'safety'
  | 'help'
  | 'settings';

export interface SideDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  userName?: string;
  profileId?: string;
  avatarSource?: ImageSource | number | string;
  activeRoute?: DrawerRouteId;
  unreadAlertsCount?: number;
  onHomePress?: () => void;
  onMyProfilePress?: () => void;
  onUpgradePress?: () => void;
  onWalletPress?: () => void;
  onReferralPress?: () => void;
  onDarkModePress?: () => void;
  onBlockedUsersPress?: () => void;
  onMutedUsersPress?: () => void;
  onAlertsPress?: () => void;
  onPrivacyPress?: () => void;
  onSafetyCenterPress?: () => void;
  onHelpPress?: () => void;
  onSettingsPress?: () => void;
  onLogoutPress?: () => void;
}

interface MenuItemConfig {
  id: string;
  label: string;
  iconName: keyof typeof Ionicons.glyphMap;
  iconColor: string;
  iconBgLight: string;
  iconBgDark: string;
  onPress?: () => void;
}

interface PlanBannerCopy {
  title: string;
  subtitle: string;
}

const PLAN_BANNER_COPY: Record<'free' | 'premium' | 'vip', PlanBannerCopy> = {
  free: {
    title: 'Upgrade to Premium',
    subtitle: 'Unlock chat, calls & VIP badge',
  },
  premium: {
    title: 'Upgrade to VIP',
    subtitle: 'Get priority spotlight',
  },
  vip: {
    title: 'VIP Member',
    subtitle: 'View plan & billing cycle',
  },
};

export const SideDrawer: React.FC<SideDrawerProps> = ({
  isOpen,
  onClose,
  userName = 'Ashish Singh',
  profileId = 'MM-42839',
  avatarSource = { uri: LOGGED_IN_USER_PHOTO },
  activeRoute,
  unreadAlertsCount = 3,
  onMyProfilePress,
  onUpgradePress,
  onWalletPress,
  onReferralPress,
  onDarkModePress,
  onBlockedUsersPress,
  onMutedUsersPress,
  onAlertsPress,
  onPrivacyPress,
  onSafetyCenterPress,
  onHelpPress,
  onSettingsPress,
  onLogoutPress,
}) => {
  const { width: screenWidth } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const { colors, isDark } = useTheme();
  const activePlanId = useSubscriptionStore(state => state.planId);
  const planBanner = PLAN_BANNER_COPY[activePlanId] ?? PLAN_BANNER_COPY.free;
  const drawerWidth = Math.min(screenWidth * 0.82, 330);

  const [translateX] = useState(() => new Animated.Value(-drawerWidth));
  const [backdropOpacity] = useState(() => new Animated.Value(0));

  useEffect(() => {
    if (isOpen) {
      Animated.parallel([
        Animated.timing(translateX, {
          toValue: 0,
          duration: 250,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(backdropOpacity, {
          toValue: 0.45,
          duration: 250,
          useNativeDriver: true,
        }),
      ]).start();
    } else {
      translateX.setValue(-drawerWidth);
      backdropOpacity.setValue(0);
    }
  }, [isOpen, drawerWidth, translateX, backdropOpacity]);

  const handleDismiss = () => {
    Animated.parallel([
      Animated.timing(translateX, {
        toValue: -drawerWidth,
        duration: 200,
        easing: Easing.in(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(backdropOpacity, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true,
      }),
    ]).start(() => {
      onClose();
    });
  };

  const menuItems: MenuItemConfig[] = [
    {
      id: 'dark_mode',
      label: 'Dark mode',
      iconName: isDark ? 'moon' : 'moon-outline',
      iconColor: isDark ? '#F59E0B' : '#6366F1',
      iconBgLight: '#EEF2FF',
      iconBgDark: 'rgba(99, 102, 241, 0.16)',
      onPress: onDarkModePress,
    },
    {
      id: 'blocked',
      label: 'Blocked Users',
      iconName: 'ban-outline',
      iconColor: '#EF4444',
      iconBgLight: '#FEF2F2',
      iconBgDark: 'rgba(239, 68, 68, 0.16)',
      onPress: onBlockedUsersPress,
    },
    {
      id: 'muted',
      label: 'Muted Users',
      iconName: 'volume-mute-outline',
      iconColor: '#D97706',
      iconBgLight: '#FFFBEB',
      iconBgDark: 'rgba(245, 158, 11, 0.16)',
      onPress: onMutedUsersPress,
    },
    {
      id: 'alerts',
      label: 'Alerts & Updates',
      iconName: 'notifications-outline',
      iconColor: '#FD4C82',
      iconBgLight: '#FFF1F5',
      iconBgDark: 'rgba(253, 76, 130, 0.16)',
      onPress: onAlertsPress,
    },
    {
      id: 'privacy',
      label: 'Privacy & Security',
      iconName: 'lock-closed-outline',
      iconColor: '#2563EB',
      iconBgLight: '#EFF6FF',
      iconBgDark: 'rgba(59, 130, 246, 0.16)',
      onPress: onPrivacyPress,
    },
    {
      id: 'safety',
      label: 'Safety Center',
      iconName: 'shield-checkmark-outline',
      iconColor: '#10B981',
      iconBgLight: '#ECFDF5',
      iconBgDark: 'rgba(16, 185, 129, 0.16)',
      onPress: onSafetyCenterPress,
    },
    {
      id: 'help',
      label: 'Help & Support',
      iconName: 'help-circle-outline',
      iconColor: '#8B5CF6',
      iconBgLight: '#F5F3FF',
      iconBgDark: 'rgba(139, 92, 246, 0.16)',
      onPress: onHelpPress,
    },
    {
      id: 'settings',
      label: 'Settings',
      iconName: 'settings-outline',
      iconColor: '#64748B',
      iconBgLight: '#F1F5F9',
      iconBgDark: 'rgba(148, 163, 184, 0.16)',
      onPress: onSettingsPress,
    },
  ];

  if (!isOpen) {
    return null;
  }

  return (
    <Modal
      transparent
      visible={isOpen}
      animationType="none"
      onRequestClose={handleDismiss}
      statusBarTranslucent
    >
      <View style={styles.modalRoot}>
        {/* Backdrop (tap to dismiss) */}
        <Animated.View style={[styles.backdrop, { opacity: backdropOpacity }]}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={handleDismiss}
            accessibilityLabel="Close navigation drawer"
            accessibilityRole="button"
          />
        </Animated.View>

        {/* Drawer Content */}
        <Animated.View
          style={[
            styles.drawerContainer,
            {
              width: drawerWidth,
              backgroundColor: isDark ? '#141318' : '#FFFFFF',
              borderRightColor: isDark ? 'rgba(255, 255, 255, 0.08)' : 'transparent',
              borderRightWidth: isDark ? 1 : 0,
              paddingTop: Math.max(insets.top, 16) + 8,
              paddingBottom: Math.max(insets.bottom, 16) + 8,
              transform: [{ translateX }],
            },
          ]}
        >
          {/* Profile Card */}
          <Pressable
            onPress={onMyProfilePress}
            style={({ pressed }) => [
              styles.headerCard,
              {
                backgroundColor: isDark ? '#1C1B22' : '#FFF5F8',
                borderColor: isDark ? 'rgba(255, 255, 255, 0.08)' : '#FFE4EC',
                opacity: pressed ? 0.92 : 1,
              },
            ]}
          >
            <View style={styles.avatarWrap}>
              <View style={styles.avatarRing}>
                <Image source={avatarSource} style={styles.avatar} contentFit="cover" />
              </View>
              <View
                style={[styles.onlineIndicator, { borderColor: isDark ? '#1C1B22' : '#FFF5F8' }]}
              />
            </View>
            <View style={styles.userInfo}>
              <View style={styles.nameRow}>
                <Text style={[styles.userName, { color: colors.text }]} numberOfLines={1}>
                  {userName}
                </Text>
                <MaterialCommunityIcons name="check-decagram" size={16} color="#3B82F6" />
              </View>
              <View style={styles.badgesRow}>
                <View
                  style={[
                    styles.idChip,
                    { backgroundColor: isDark ? 'rgba(253, 76, 130, 0.16)' : '#FFFFFF' },
                  ]}
                >
                  <Text style={styles.profileId} numberOfLines={1}>
                    {profileId}
                  </Text>
                </View>
                <View
                  style={[
                    styles.planChip,
                    {
                      backgroundColor:
                        activePlanId === 'vip'
                          ? 'rgba(245, 158, 11, 0.18)'
                          : activePlanId === 'premium'
                            ? 'rgba(253, 76, 130, 0.18)'
                            : isDark
                              ? '#272530'
                              : '#E5E7EB',
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.planChipText,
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
            <Ionicons name="chevron-forward" size={17} color={colors.textMuted} />
          </Pressable>

          {/* Tier-aware Plan CTA directly above Dark mode */}
          <Pressable
            onPress={onUpgradePress}
            accessibilityRole="button"
            accessibilityLabel={planBanner.title}
            style={({ pressed }) => [styles.upgradePressable, { opacity: pressed ? 0.9 : 1 }]}
          >
            <View
              style={[
                styles.upgradeGradient,
                { backgroundColor: activePlanId === 'vip' ? '#D97706' : '#FD4C82' },
              ]}
            >
              <View style={styles.upgradeGlowOrb} />
              <View style={styles.upgradeIconBubble}>
                <MaterialCommunityIcons name="crown" size={18} color="#FFFFFF" />
              </View>
              <View style={styles.upgradeTextCol}>
                <Text style={styles.upgradeBtnText}>{planBanner.title}</Text>
                <Text style={styles.upgradeSubText}>{planBanner.subtitle}</Text>
              </View>
              <Ionicons name="arrow-forward-circle" size={20} color="#FFFFFF" />
            </View>
          </Pressable>

          {/* Wallet & Referral Quick Access */}
          <View style={styles.quickShortcutsRow}>
            <Pressable
              onPress={onWalletPress}
              style={({ pressed }) => [
                styles.quickShortcutChip,
                {
                  backgroundColor: isDark ? '#1B1A21' : '#F8FAFC',
                  borderColor: isDark ? 'rgba(255, 255, 255, 0.08)' : '#E2E8F0',
                  opacity: pressed ? 0.8 : 1,
                },
              ]}
            >
              <Ionicons name="wallet-outline" size={16} color="#10B981" />
              <Text style={[styles.quickShortcutText, { color: colors.text }]}>Wallet</Text>
            </Pressable>

            <Pressable
              onPress={onReferralPress}
              style={({ pressed }) => [
                styles.quickShortcutChip,
                {
                  backgroundColor: isDark ? '#1B1A21' : '#FFF1F5',
                  borderColor: isDark ? 'rgba(253, 76, 130, 0.28)' : '#FECDD3',
                  opacity: pressed ? 0.8 : 1,
                },
              ]}
            >
              <Ionicons name="gift-outline" size={16} color="#FD4C82" />
              <Text style={[styles.quickShortcutText, { color: '#FD4C82' }]}>Refer & Earn</Text>
            </Pressable>
          </View>

          {/* Menu Items List */}
          <ScrollView
            style={styles.menuList}
            contentContainerStyle={styles.menuListContent}
            showsVerticalScrollIndicator={false}
          >
            <View
              style={[
                styles.menuCardGroup,
                {
                  backgroundColor: isDark ? '#1B1A21' : '#F9FAFB',
                  borderColor: isDark ? 'rgba(255, 255, 255, 0.06)' : '#F1F5F9',
                },
              ]}
            >
              {menuItems.map((item, idx) => {
                const isActive = activeRoute === item.id;
                const isLast = idx === menuItems.length - 1;
                return (
                  <Pressable
                    key={item.id}
                    onPress={() => item.onPress?.()}
                    accessibilityRole="button"
                    accessibilityLabel={item.label}
                    style={({ pressed }) => [
                      styles.menuItem,
                      !isLast && {
                        borderBottomWidth: 1,
                        borderBottomColor: isDark ? 'rgba(255, 255, 255, 0.05)' : '#EEF2F6',
                      },
                      isActive && {
                        backgroundColor: isDark
                          ? 'rgba(253, 76, 130, 0.14)'
                          : 'rgba(253, 76, 130, 0.08)',
                      },
                      pressed && { opacity: 0.72 },
                    ]}
                  >
                    <View
                      style={[
                        styles.iconBadge,
                        { backgroundColor: isDark ? item.iconBgDark : item.iconBgLight },
                      ]}
                    >
                      <Ionicons
                        name={item.iconName}
                        size={18}
                        color={isActive ? '#FD4C82' : item.iconColor}
                      />
                    </View>

                    <Text
                      style={[
                        styles.menuLabel,
                        {
                          color: isActive ? '#FD4C82' : colors.text,
                          fontWeight: isActive ? '700' : '600',
                        },
                      ]}
                      numberOfLines={1}
                    >
                      {item.label}
                    </Text>

                    {item.id === 'dark_mode' ? (
                      <View style={styles.switchWrapper}>
                        <Switch
                          value={isDark}
                          onValueChange={() => item.onPress?.()}
                          trackColor={{ false: '#D1D5DB', true: '#FD4C82' }}
                          thumbColor="#FFFFFF"
                        />
                      </View>
                    ) : item.id === 'alerts' && unreadAlertsCount > 0 ? (
                      <View style={styles.alertBadge}>
                        <Text style={styles.alertBadgeText}>{unreadAlertsCount}</Text>
                      </View>
                    ) : (
                      <Ionicons name="chevron-forward" size={16} color={colors.textMuted} />
                    )}
                  </Pressable>
                );
              })}
            </View>
          </ScrollView>

          {/* Bottom Pinned Footer with Logout */}
          <View
            style={[
              styles.footerSection,
              { borderTopColor: isDark ? 'rgba(255, 255, 255, 0.08)' : colors.borderSubtle },
            ]}
          >
            <Pressable
              onPress={onLogoutPress}
              accessibilityRole="button"
              accessibilityLabel="Logout"
              style={({ pressed }) => [
                styles.logoutBtn,
                {
                  backgroundColor: isDark ? 'rgba(239, 68, 68, 0.12)' : '#FEF2F2',
                  opacity: pressed ? 0.8 : 1,
                },
              ]}
            >
              <MaterialCommunityIcons name="logout" size={20} color="#EF4444" />
              <Text style={styles.logoutText}>Logout</Text>
            </Pressable>

            <Text style={[styles.versionText, { color: colors.textMuted }]}>
              ManMilan Matrimony • v1.0.0
            </Text>
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalRoot: {
    flex: 1,
  },
  backdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: '#000000',
  },
  drawerContainer: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    paddingHorizontal: 16,
    borderTopRightRadius: 28,
    borderBottomRightRadius: 28,
    shadowColor: '#000000',
    shadowOffset: { width: 4, height: 0 },
    shadowOpacity: 0.18,
    shadowRadius: 16,
    elevation: 18,
  },
  headerCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 18,
    borderWidth: 1,
    marginBottom: 12,
  },
  avatarWrap: {
    position: 'relative',
  },
  onlineIndicator: {
    position: 'absolute',
    bottom: 1,
    right: 1,
    width: 13,
    height: 13,
    borderRadius: 7,
    backgroundColor: '#10B981',
    borderWidth: 2,
  },
  badgesRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 5,
  },
  planChip: {
    paddingHorizontal: 7,
    paddingVertical: 2.5,
    borderRadius: 7,
  },
  planChipText: {
    fontSize: 10.5,
    fontWeight: '800',
  },
  upgradePressable: {
    marginBottom: 14,
    borderRadius: 16,
    overflow: 'hidden',
    shadowColor: '#FD4C82',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 5,
  },
  upgradeGradient: {
    position: 'relative',
    overflow: 'hidden',
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 13,
    gap: 10,
  },
  upgradeGlowOrb: {
    position: 'absolute',
    right: -18,
    top: -22,
    width: 78,
    height: 78,
    borderRadius: 39,
    backgroundColor: 'rgba(255, 255, 255, 0.16)',
  },
  upgradeIconBubble: {
    width: 34,
    height: 34,
    borderRadius: 11,
    backgroundColor: 'rgba(255, 255, 255, 0.22)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  upgradeTextCol: {
    flex: 1,
  },
  upgradeBtnText: {
    fontSize: 14,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  upgradeSubText: {
    fontSize: 11,
    color: 'rgba(255, 255, 255, 0.9)',
    marginTop: 1,
    fontWeight: '500',
  },
  quickShortcutsRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
  },
  quickShortcutChip: {
    flex: 1,
    height: 38,
    borderRadius: 12,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  quickShortcutText: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  avatarRing: {
    width: 50,
    height: 50,
    borderRadius: 25,
    padding: 2,
    backgroundColor: '#FD4C82',
  },
  avatar: {
    width: '100%',
    height: '100%',
    borderRadius: 23,
    backgroundColor: '#F3F4F6',
  },
  userInfo: {
    marginLeft: 11,
    flex: 1,
    justifyContent: 'center',
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  userName: {
    fontSize: 15.5,
    fontWeight: '700',
    letterSpacing: -0.2,
    flexShrink: 1,
  },
  idChip: {
    alignSelf: 'flex-start',
    paddingHorizontal: 7,
    paddingVertical: 2.5,
    borderRadius: 7,
  },
  profileId: {
    fontSize: 11,
    fontWeight: '700',
    color: '#FD4C82',
  },
  menuList: {
    flex: 1,
  },
  menuListContent: {
    paddingBottom: 10,
  },
  menuCardGroup: {
    borderRadius: 18,
    borderWidth: 1,
    overflow: 'hidden',
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 11,
    paddingHorizontal: 12,
  },
  iconBadge: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  menuLabel: {
    fontSize: 14.5,
    marginLeft: 12,
    flex: 1,
  },
  switchWrapper: {
    marginLeft: 8,
  },
  alertBadge: {
    minWidth: 22,
    height: 22,
    paddingHorizontal: 6,
    borderRadius: 11,
    backgroundColor: '#FD4C82',
    alignItems: 'center',
    justifyContent: 'center',
  },
  alertBadgeText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  footerSection: {
    borderTopWidth: 1,
    paddingTop: 14,
    gap: 10,
  },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    height: 44,
    borderRadius: 14,
  },
  logoutText: {
    fontSize: 14.5,
    fontWeight: '700',
    color: '#EF4444',
  },
  versionText: {
    fontSize: 11.5,
    textAlign: 'center',
  },
});
