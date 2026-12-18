import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { BorderWidth, Radius, Spacing, Typography } from '@/constants/theme';
import { useThemeColors } from '@/store/uiStore';
import { PriorityItem } from '@/types';

export interface PriorityCardProps {
  item: PriorityItem;
}

/**
 * Kartu prioritas monokrom: pembeda lewat ketebalan border kiri & kontras teks.
 */
export function PriorityCard({ item }: PriorityCardProps) {
  const colors = useThemeColors();

  const isHigh = item.level === 'TINGGI';
  const isMedium = item.level === 'SEDANG';

  const cardBackground = isHigh ? colors.surfaceElevated : colors.surface;
  const cardBorder = isHigh
    ? colors.primary
    : isMedium
      ? colors.borderStrong
      : colors.border;
  const leftAccentColor = isHigh
    ? colors.priorityHighBorder
    : isMedium
      ? colors.priorityMediumBorder
      : colors.priorityLowBorder;

  const slotLabel = item.suggestedSlot
    ? `${item.suggestedSlot.start} - ${item.suggestedSlot.end}`
    : 'FLEKSIBEL';

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: cardBackground,
          borderColor: cardBorder,
          borderLeftColor: leftAccentColor,
          borderRadius: Radius.md,
        },
      ]}
    >
      <View style={styles.topRow}>
        <Text
          style={[
            Typography.monoXs,
            { color: isHigh ? colors.textPure : colors.textSecondary },
          ]}
        >
          {`#${item.rank} · PRIORITAS ${item.level}`}
        </Text>

        <View
          style={[
            styles.timeBadge,
            {
              borderColor: isHigh || isMedium ? colors.borderStrong : colors.border,
              borderRadius: Radius.sm,
            },
          ]}
        >
          <Text
            style={[
              Typography.monoXs,
              {
                color: isHigh
                  ? colors.textPure
                  : isMedium
                    ? colors.textPrimary
                    : colors.textSecondary,
              },
            ]}
          >
            {slotLabel}
          </Text>
        </View>
      </View>

      <Text
        style={[
          Typography.titleSm,
          { color: item.level === 'RENDAH' ? colors.textSecondary : colors.textPure },
        ]}
      >
        {item.title}
      </Text>

      <Text
        style={[
          Typography.bodySm,
          { color: isHigh ? colors.textPrimary : colors.textSecondary },
        ]}
      >
        {item.reason}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderWidth: BorderWidth.hairline,
    borderLeftWidth: BorderWidth.priorityAccent,
    padding: Spacing.gutterLg,
    gap: Spacing.gutterSm,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.gutterSm,
  },
  timeBadge: {
    borderWidth: BorderWidth.hairline,
    paddingHorizontal: Spacing.gutterSm,
    paddingVertical: 2,
  },
});
