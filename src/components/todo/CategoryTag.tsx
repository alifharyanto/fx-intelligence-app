import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { BorderWidth, Radius, Spacing, Typography } from '@/constants/theme';
import { useThemeColors } from '@/store/uiStore';

export interface CategoryTagProps {
  category: string;
}

/**
 * Tag kategori outline monokrom.
 */
export function CategoryTag({ category }: CategoryTagProps) {
  const colors = useThemeColors();

  return (
    <View
      style={[
        styles.tag,
        {
          borderColor: colors.borderStrong,
          borderRadius: Radius.full,
        },
      ]}
    >
      <Text style={[Typography.monoXs, { color: colors.textPure }]}>{category}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  tag: {
    borderWidth: BorderWidth.hairline,
    paddingHorizontal: Spacing.gutterSm,
    paddingVertical: 2,
  },
});
