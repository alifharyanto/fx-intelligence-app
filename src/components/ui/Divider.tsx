import React from 'react';
import { StyleProp, StyleSheet, Text, View, ViewStyle } from 'react-native';
import { BorderWidth, Spacing, Typography } from '@/constants/theme';
import { useThemeColors } from '@/store/uiStore';

export interface DividerProps {
  label?: string;
  style?: StyleProp<ViewStyle>;
}

/**
 * Pemisah hairline 1px monokrom, mendukung label tengah (mis. "atau").
 */
export function Divider({ label, style }: DividerProps) {
  const colors = useThemeColors();

  if (!label) {
    return (
      <View
        style={[
          styles.line,
          { backgroundColor: colors.border },
          style,
        ]}
      />
    );
  }

  return (
    <View style={[styles.row, style]} accessibilityRole="none">
      <View style={[styles.flexLine, { backgroundColor: colors.border }]} />
      <Text style={[Typography.monoXs, { color: colors.textSecondary }]}>{label}</Text>
      <View style={[styles.flexLine, { backgroundColor: colors.border }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  line: {
    height: BorderWidth.hairline,
    width: '100%',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.gutterMd,
  },
  flexLine: {
    flex: 1,
    height: BorderWidth.hairline,
  },
});
