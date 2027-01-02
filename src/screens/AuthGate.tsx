import React from 'react';
import { Redirect } from 'expo-router';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { urTheme, urTypography } from '@/constants/urTheme';
import { useAuth } from '@/src/auth/useAuth';

import AuthenticatedHome from './AuthenticatedHome';
import LoginScreen from './LoginScreen';

export default function AuthGate() {
  const {
    user,
    isLoading,
    isUsernameOnboardingLoading,
    isUsernameOnboardingRequired,
  } = useAuth();

  const isCheckingGoogleOnboarding = user?.provider === 'google' && isUsernameOnboardingLoading;

  if (isLoading || isCheckingGoogleOnboarding) {
    return (
      <View style={styles.screen}>
        <ActivityIndicator color={urTheme.colors.parchment} size="large" />
        <Text style={styles.message}>Restoring your session...</Text>
      </View>
    );
  }

  if (!user) {
    return <LoginScreen />;
  }

  if (isUsernameOnboardingRequired) {
    return <Redirect href="/username-onboarding" />;
  }

  return <AuthenticatedHome />;
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: urTheme.spacing.sm,
    backgroundColor: urTheme.colors.night,
    paddingHorizontal: urTheme.spacing.lg,
  },
  message: {
    ...urTypography.label,
    color: urTheme.colors.parchment,
    textAlign: 'center',
  },
});
