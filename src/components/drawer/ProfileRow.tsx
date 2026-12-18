import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Avatar } from '@/components/ui/Avatar';
import { Icon } from '@/components/ui/Icon';
import { BorderWidth, Layout, Radius, Spacing, Typography } from '@/constants/theme';
import { useThemeColors } from '@/store/uiStore';

export interface ProfileRowProps {
  name: string;
  onPressProfile: () => void;
}

/**
 * Baris profil pengguna di bagian bawah Navigation Drawer sesuai NavigationDrawer.html.
 */
export function ProfileRow({ name, onPressProfile }: ProfileRowProps) {
  const colors = useThemeColors();

  return (
    <View
      style={[
        styles.footer,
        {
          borderTopColor: colors.border,
          backgroundColor: colors.background,
        },
      ]}
    >
      <Pressable
        onPress={onPressProfile}
        style={({ pressed }) => [
          styles.userArea,
          { borderRadius: Radius.sm },
          pressed && { backgroundColor: colors.surfaceElevated },
        ]}
        accessibilityRole="button"
        accessibilityLabel={`Buka profil ${name}`}
      >
        <Avatar name={name} size={32} />
        <Text
          numberOfLines={1}
          style={[Typography.titleSm, styles.nameText, { color: colors.textPure }]}
        >
          {name}
        </Text>
      </Pressable>

      <Pressable
        onPress={onPressProfile}
        style={({ pressed }) => [
          styles.settingsBtn,
          { borderRadius: Radius.sm },
          pressed && { backgroundColor: colors.surfaceElevated },
        ]}
        accessibilityRole="button"
        accessibilityLabel="Pengaturan akun"
      >
        <Icon name="gear" variant="solid" size={16} color={colors.textSecondary} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  footer: {
    borderTopWidth: BorderWidth.hairline,
    paddingHorizontal: Spacing.pageMargin,
    paddingVertical: Spacing.gutterMd,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.gutterMd,
  },
  userArea: {
    flex: 1,
    minHeight: Layout.minTouchTarget,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.gutterMd,
    paddingHorizontal: Spacing.gutterXs,
  },
  nameText: {
    flex: 1,
  },
  settingsBtn: {
    width: Layout.minTouchTarget,
    height: Layout.minTouchTarget,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
