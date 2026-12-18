import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Icon } from '@/components/ui/Icon';
import { BorderWidth, Layout, Spacing, Typography } from '@/constants/theme';
import { useThemeColors } from '@/store/uiStore';

export interface SettingsRowProps {
  label: string;
  subtitleMono?: string;
  valueText?: string;
  valueMono?: string;
  rightElement?: React.ReactNode;
  onPress?: () => void;
  showDivider?: boolean;
}

/**
 * Baris pengaturan monokrom sesuai ProfileSettings.html.
 */
export function SettingsRow({
  label,
  subtitleMono,
  valueText,
  valueMono,
  rightElement,
  onPress,
  showDivider = false,
}: SettingsRowProps) {
  const colors = useThemeColors();

  const content = (
    <View
      style={[
        styles.row,
        showDivider && {
          borderBottomWidth: BorderWidth.hairline,
          borderBottomColor: colors.border,
        },
      ]}
    >
      <View style={styles.leftGroup}>
        <Text style={[Typography.bodySm, { color: colors.textPure }]}>{label}</Text>
        {subtitleMono ? (
          <Text style={[Typography.monoXs, { color: colors.textSecondary }]}>
            {subtitleMono}
          </Text>
        ) : null}
      </View>

      <View style={styles.rightGroup}>
        {valueText ? (
          <Text style={[Typography.bodySm, { color: colors.textSecondary }]}>{valueText}</Text>
        ) : null}
        {valueMono ? (
          <Text style={[Typography.monoXs, { color: colors.textSecondary }]}>{valueMono}</Text>
        ) : null}
        {rightElement !== undefined ? (
          rightElement
        ) : onPress ? (
          <Icon name="chevron-right" variant="solid" size={16} color={colors.textSecondary} />
        ) : null}
      </View>
    </View>
  );

  if (!onPress) {
    return content;
  }

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [
        pressed && { backgroundColor: colors.surfaceElevated },
      ]}
    >
      {content}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: Layout.minTouchTarget + 4,
    paddingHorizontal: Spacing.gutterLg,
    paddingVertical: Spacing.gutterMd,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.gutterMd,
  },
  leftGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.gutterSm,
    flex: 1,
  },
  rightGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.gutterSm,
  },
});
