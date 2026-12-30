import React, { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import { useRouter } from 'expo-router';
import { useTheme } from '@/theme';
import { useAuthStore } from '@/store/useAuthStore';
import { InlineButtonSkeleton } from '@/components/loaders/SkeletonLoader';

export const LogoutScreen: React.FC = () => {
  const router = useRouter();
  const { colors, isDark } = useTheme();
  const logout = useAuthStore(state => state.logout);
  const [status, setStatus] = useState<'signing_out' | 'signed_out'>('signing_out');
  const hasStartedRef = useRef(false);

  useEffect(() => {
    if (hasStartedRef.current) return;
    hasStartedRef.current = true;

    let active = true;
    let redirectTimer: ReturnType<typeof setTimeout> | undefined;

    void logout()
      .catch(() => {})
      .finally(() => {
        if (!active) return;
        setStatus('signed_out');
        redirectTimer = setTimeout(() => {
          if (active) {
            router.replace('/(auth)/login' as never);
          }
        }, 700);
      });

    return () => {
      active = false;
      if (redirectTimer) clearTimeout(redirectTimer);
    };
  }, [logout, router]);

  const isDone = status === 'signed_out';

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <StatusBar style={isDark ? 'light' : 'dark'} />

      <View
        style={[
          styles.card,
          {
            backgroundColor: isDark ? '#1C1B22' : '#FFFFFF',
            borderColor: isDark ? 'rgba(255, 255, 255, 0.08)' : '#F1F5F9',
          },
        ]}
      >
        <View
          style={[
            styles.iconCircle,
            {
              backgroundColor: isDone ? 'rgba(16, 185, 129, 0.14)' : 'rgba(253, 76, 130, 0.14)',
            },
          ]}
        >
          <Ionicons
            name={isDone ? 'checkmark-circle' : 'log-out-outline'}
            size={34}
            color={isDone ? '#10B981' : '#FD4C82'}
          />
        </View>

        <Text style={[styles.title, { color: colors.text }]}>
          {isDone ? 'Logged Out Successfully' : 'Logging Out...'}
        </Text>

        <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
          {isDone
            ? 'Your ManMilan session has ended securely. Redirecting to sign in...'
            : 'Clearing your session tokens and notifications safely.'}
        </Text>

        {!isDone ? (
          <View style={styles.loaderWrap}>
            <InlineButtonSkeleton tone="accent" />
          </View>
        ) : (
          <Pressable
            onPress={() => router.replace('/(auth)/login' as never)}
            style={({ pressed }) => [styles.loginBtn, { opacity: pressed ? 0.88 : 1 }]}
          >
            <Text style={styles.loginBtnText}>Go to Sign In</Text>
          </Pressable>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  card: {
    width: '100%',
    maxWidth: 360,
    borderRadius: 24,
    borderWidth: 1,
    paddingHorizontal: 24,
    paddingVertical: 30,
    alignItems: 'center',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.06,
    shadowRadius: 18,
    elevation: 4,
  },
  iconCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 18,
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    textAlign: 'center',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 13.5,
    lineHeight: 20,
    textAlign: 'center',
    marginBottom: 22,
  },
  loaderWrap: {
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loginBtn: {
    width: '100%',
    height: 46,
    borderRadius: 14,
    backgroundColor: '#FD4C82',
    alignItems: 'center',
    justifyContent: 'center',
  },
  loginBtnText: {
    color: '#FFFFFF',
    fontSize: 14.5,
    fontWeight: '700',
  },
});
