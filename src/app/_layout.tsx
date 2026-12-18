import {
  Geist_400Regular,
  Geist_500Medium,
  Geist_600SemiBold,
} from '@expo-google-fonts/geist';
import {
  GeistMono_400Regular,
  GeistMono_500Medium,
} from '@expo-google-fonts/geist-mono';
import { useFonts } from 'expo-font';
import * as Notifications from 'expo-notifications';
import { router, Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect } from 'react';
import { AppState, AppStateStatus, Platform } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { syncReminders } from '@/services/notifications';
import { useThemeColors, useUiStore } from '@/store/uiStore';

void SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const theme = useUiStore((state) => state.theme);
  const isHydrated = useUiStore((state) => state.isHydrated);
  const isAuthenticated = useUiStore((state) => state.isAuthenticated);
  const hydrateApp = useUiStore((state) => state.hydrateApp);
  const setHighlightedTodoId = useUiStore((state) => state.setHighlightedTodoId);
  const colors = useThemeColors();

  const [fontsLoaded, fontError] = useFonts({
    Geist_400Regular,
    Geist_500Medium,
    Geist_600SemiBold,
    GeistMono_400Regular,
    GeistMono_500Medium,
  });

  useEffect(() => {
    void hydrateApp();
  }, [hydrateApp]);

  useEffect(() => {
    if ((fontsLoaded || fontError) && isHydrated) {
      void SplashScreen.hideAsync();
    }
  }, [fontsLoaded, fontError, isHydrated]);

  // Sinkronisasi pengingat saat aplikasi kembali aktif di foreground (maks 1x per 30 menit)
  useEffect(() => {
    if (!isAuthenticated) return;
    const sub = AppState.addEventListener('change', (nextState: AppStateStatus) => {
      if (nextState === 'active') {
        const st = useUiStore.getState();
        void syncReminders({
          force: false,
          reminderTasksEnabled: st.reminderTasksEnabled,
          reminderDigestEnabled: st.reminderDigestEnabled,
        });
      }
    });
    return () => sub.remove();
  }, [isAuthenticated]);

  // Menangani ketukan notifikasi -> buka layar To Do List & sorot tugas terkait
  useEffect(() => {
    if (Platform.OS === 'web') return;
    const sub = Notifications.addNotificationResponseReceivedListener((response) => {
      const data = response.notification.request.content.data as
        | { todoId?: string | null }
        | undefined;
      if (data?.todoId) {
        setHighlightedTodoId(data.todoId);
      }
      if (useUiStore.getState().isAuthenticated) {
        router.navigate('/(app)/todo');
      }
    });
    return () => sub.remove();
  }, [setHighlightedTodoId]);

  if ((!fontsLoaded && !fontError) || !isHydrated) {
    return null;
  }

  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: colors.background }}>
      <SafeAreaProvider>
        <StatusBar style={theme === 'dark' ? 'light' : 'dark'} />
        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: colors.background },
          }}
        >
          <Stack.Protected guard={!isAuthenticated}>
            <Stack.Screen name="(auth)" />
          </Stack.Protected>

          <Stack.Protected guard={isAuthenticated}>
            <Stack.Screen name="(app)" />
          </Stack.Protected>

          <Stack.Screen name="dev" />
        </Stack>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
