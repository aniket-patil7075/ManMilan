import React, { useEffect, useState } from 'react';
import {
  Animated,
  Easing,
  Modal,
  Pressable,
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
import { useTheme } from '@/theme';

export type DrawerRouteId = 'home' | 'profile' | 'alerts' | 'privacy' | 'settings';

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
  onDarkModePress?: () => void;
  onAlertsPress?: () => void;
  onPrivacyPress?: () => void;
  onSettingsPress?: () => void;
  onLogoutPress?: () => void;
}

interface MenuItemConfig {
  id: string;
  label: string;
  iconName: keyof typeof Ionicons.glyphMap;
  onPress?: () => void;
}

export const SideDrawer: React.FC<SideDrawerProps> = ({
  isOpen,
  onClose,
  userName = 'Ashish Singh',
  profileId = 'MM-42839',
  avatarSource = { uri: LOGGED_IN_USER_PHOTO },
  activeRoute,
  unreadAlertsCount = 3,
  onHomePress,
  onMyProfilePress,
  onDarkModePress,
  onAlertsPress,
  onPrivacyPress,
  onSettingsPress,
  onLogoutPress,
}) => {
  const { width: screenWidth } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const { colors, isDark } = useTheme();
  const drawerWidth = Math.min(screenWidth * 0.78, 320);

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
      id: 'home',
      label: 'Home & Matches',
      iconName: 'home-outline',
      onPress: onHomePress,
    },
    {
      id: 'profile',
      label: 'My Profile',
      iconName: 'person-outline',
      onPress: onMyProfilePress,
    },
    {
      id: 'dark_mode',
      label: 'Dark mode',
      iconName: isDark ? 'moon' : 'moon-outline',
      onPress: onDarkModePress,
    },
    {
      id: 'alerts',
      label: 'Alerts & Updates',
      iconName: 'notifications-outline',
      onPress: onAlertsPress,
    },
    {
      id: 'privacy',
      label: 'Privacy & Security',
      iconName: 'lock-closed-outline',
      onPress: onPrivacyPress,
    },
    {
      id: 'settings',
      label: 'Settings',
      iconName: 'settings-outline',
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
              backgroundColor: colors.surface,
              paddingTop: Math.max(insets.top, 20) + 10,
              paddingBottom: Math.max(insets.bottom, 16) + 8,
              transform: [{ translateX }],
            },
          ]}
        >
          {/* Tinted Header Profile Card */}
          <Pressable
            onPress={onMyProfilePress}
            style={[
              styles.headerCard,
              {
                backgroundColor: isDark ? '#1C1B22' : '#FFF1F5',
                borderColor: isDark ? 'rgba(255, 255, 255, 0.08)' : '#FFE4EC',
              },
            ]}
          >
            <View style={styles.avatarRing}>
              <Image source={avatarSource} style={styles.avatar} contentFit="cover" />
            </View>
            <View style={styles.userInfo}>
              <View style={styles.nameRow}>
                <Text style={[styles.userName, { color: colors.text }]} numberOfLines={1}>
                  {userName}
                </Text>
                <MaterialCommunityIcons name="check-decagram" size={16} color="#3B82F6" />
              </View>
              <View
                style={[
                  styles.idChip,
                  { backgroundColor: isDark ? 'rgba(253, 76, 130, 0.16)' : '#FFFFFF' },
                ]}
              >
                <Text style={styles.profileId} numberOfLines={1}>
                  ID: {profileId}
                </Text>
              </View>
            </View>
          </Pressable>

          {/* Menu Items List */}
          <View style={styles.menuList}>
            {menuItems.map(item => {
              const isActive = activeRoute === item.id;
              return (
                <Pressable
                  key={item.id}
                  onPress={() => item.onPress?.()}
                  accessibilityRole="button"
                  accessibilityLabel={item.label}
                  style={({ pressed }) => [
                    styles.menuItem,
                    {
                      backgroundColor: isActive
                        ? isDark
                          ? 'rgba(253, 76, 130, 0.16)'
                          : '#FFF1F5'
                        : 'transparent',
                      opacity: pressed ? 0.75 : 1,
                    },
                  ]}
                >
                  <View style={styles.iconContainer}>
                    <Ionicons
                      name={item.iconName}
                      size={21}
                      color={isActive ? '#FD4C82' : colors.textSecondary}
                    />
                  </View>

                  <Text
                    style={[
                      styles.menuLabel,
                      {
                        color: isActive ? '#FD4C82' : colors.text,
                        fontWeight: isActive ? '700' : '500',
                      },
                    ]}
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
                  ) : null}
                </Pressable>
              );
            })}
          </View>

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
    shadowColor: '#000000',
    shadowOffset: { width: 4, height: 0 },
    shadowOpacity: 0.16,
    shadowRadius: 14,
    elevation: 18,
  },
  headerCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    borderRadius: 18,
    borderWidth: 1,
    marginBottom: 18,
  },
  avatarRing: {
    width: 56,
    height: 56,
    borderRadius: 28,
    padding: 2,
    backgroundColor: '#FD4C82',
  },
  avatar: {
    width: '100%',
    height: '100%',
    borderRadius: 26,
    backgroundColor: '#F3F4F6',
  },
  userInfo: {
    marginLeft: 12,
    flex: 1,
    justifyContent: 'center',
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  userName: {
    fontSize: 16.5,
    fontWeight: '700',
    letterSpacing: -0.2,
    flexShrink: 1,
  },
  idChip: {
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 2.5,
    borderRadius: 8,
    marginTop: 5,
  },
  profileId: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#FD4C82',
  },
  menuList: {
    flex: 1,
    gap: 4,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 13,
    paddingHorizontal: 12,
    borderRadius: 14,
  },
  iconContainer: {
    width: 26,
    alignItems: 'center',
    justifyContent: 'center',
  },
  menuLabel: {
    fontSize: 15,
    marginLeft: 14,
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
