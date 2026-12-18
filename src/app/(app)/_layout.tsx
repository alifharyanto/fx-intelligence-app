import { Drawer } from 'expo-router/drawer';
import React from 'react';
import { DrawerContent } from '@/components/drawer/DrawerContent';
import { Layout } from '@/constants/theme';
import { useThemeColors } from '@/store/uiStore';

/**
 * Navigator Drawer utama setelah login.
 * Memakai react-native-gesture-handler + react-native-reanimated melalui expo-router/drawer.
 */
export default function AppDrawerLayout() {
  const colors = useThemeColors();

  return (
    <Drawer
      drawerContent={(props) => (
        <DrawerContent onClose={() => props.navigation.closeDrawer()} />
      )}
      screenOptions={{
        headerShown: false,
        drawerType: 'front',
        overlayColor: colors.overlay,
        drawerStyle: {
          width: '82%',
          maxWidth: Layout.drawerMaxWidth,
          backgroundColor: colors.background,
        },
        sceneStyle: {
          backgroundColor: colors.background,
        },
      }}
    >
      <Drawer.Screen name="index" options={{ title: 'Obrolan' }} />
      <Drawer.Screen name="todo" options={{ title: 'Todo List' }} />
      <Drawer.Screen name="profile" options={{ title: 'Profil & Pengaturan' }} />
      <Drawer.Screen name="personalization" options={{ title: 'Personalisasi AI' }} />
      <Drawer.Screen name="about" options={{ title: 'Tentang Aplikasi' }} />
    </Drawer>
  );
}
