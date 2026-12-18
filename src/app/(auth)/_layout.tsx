import { Stack } from 'expo-router';
import React from 'react';
import { useThemeColors } from '@/store/uiStore';

export const unstable_settings = {
  anchor: 'login',
};

export default function AuthLayout() {
  const colors = useThemeColors();

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: colors.background },
      }}
    >
      <Stack.Screen name="login" />
      <Stack.Screen name="register" />
    </Stack>
  );
}
