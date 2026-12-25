import React from 'react';
import { Redirect, useRouter } from 'expo-router';
import { useAppStore } from '@/store/useAppStore';
import { OnboardingWelcomeScreen } from '@/features/onboarding/screens/OnboardingWelcomeScreen';

export default function IndexRoute() {
  const router = useRouter();
  const isOnboarded = useAppStore(state => state.isOnboarded);

  if (isOnboarded) {
    return <Redirect href="/(tabs)" />;
  }

  const handleCreateAccount = () => {
    try {
      router.push('/(auth)/register');
    } catch {
      // Fallback during early route initialization
    }
  };

  return <OnboardingWelcomeScreen onCreateAccountPress={handleCreateAccount} />;
}
