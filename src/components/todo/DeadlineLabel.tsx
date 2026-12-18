import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Icon } from '@/components/ui/Icon';
import { Spacing, Typography } from '@/constants/theme';
import { useThemeColors } from '@/store/uiStore';

export interface DeadlineLabelProps {
  label: string;
  overdue?: boolean;
}

/**
 * Label tenggat waktu relatif dengan ikon jam monokrom dalam Geist Mono.
 */
export function DeadlineLabel({ label, overdue = false }: DeadlineLabelProps) {
  const colors = useThemeColors();

  return (
    <View style={styles.row}>
      <Icon
        name="clock"
        variant="regular"
        size={12}
        color={overdue ? colors.textPure : colors.textSecondary}
      />
      <Text
        style={[
          Typography.monoXs,
          { color: overdue ? colors.textPure : colors.textSecondary },
        ]}
      >
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.gutterXs,
  },
});
