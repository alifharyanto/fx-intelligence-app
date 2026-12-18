import React from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';
import { Icon, IconName, IconVariant } from '@/components/ui/Icon';
import { BorderWidth, Layout, Radius, Spacing, Typography } from '@/constants/theme';
import { useThemeColors } from '@/store/uiStore';

export interface SuggestionCardProps {
  text: string;
  icon: IconName;
  iconVariant?: IconVariant;
  onPress: () => void;
  fullWidth?: boolean;
}

/**
 * Kartu shortcut monokrom di halaman utama beranda FX Intelligence.
 */
export function SuggestionCard({
  text,
  icon,
  iconVariant = 'regular',
  onPress,
  fullWidth = false,
}: SuggestionCardProps) {
  const colors = useThemeColors();

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={text}
      style={({ pressed }) => [
        styles.card,
        fullWidth && styles.fullWidthCard,
        {
          backgroundColor: pressed ? colors.surfaceElevated : colors.surface,
          borderColor: pressed ? colors.borderStrong : colors.border,
          borderRadius: Radius.md,
        },
      ]}
    >
      <Icon name={icon} variant={iconVariant} size={16} color={colors.textPure} />
      <Text style={[Typography.bodySm, styles.label, { color: colors.textPrimary }]}>
        {text}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    width: '48.5%',
    minHeight: Layout.minTouchTarget + 24,
    borderWidth: BorderWidth.hairline,
    padding: Spacing.gutterMd,
    justifyContent: 'space-between',
    gap: Spacing.gutterSm,
  },
  fullWidthCard: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-start',
    minHeight: Layout.minTouchTarget + 8,
  },
  label: {
    flexShrink: 1,
  },
});
