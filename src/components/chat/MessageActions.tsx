import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Icon } from '@/components/ui/Icon';
import { Layout, Radius, Spacing, Typography } from '@/constants/theme';
import { useThemeColors } from '@/store/uiStore';

export interface MessageActionsProps {
  liked?: boolean;
  copied?: boolean;
  showRegenerate?: boolean;
  onCopy: () => void;
  onRegenerate: () => void;
  onToggleLike: () => void;
}

/**
 * Deretan ikon aksi di bawah pesan AI: Salin, Ulangi (pada balasan terakhir), dan Suka.
 */
export function MessageActions({
  liked = false,
  copied = false,
  showRegenerate = true,
  onCopy,
  onRegenerate,
  onToggleLike,
}: MessageActionsProps) {
  const colors = useThemeColors();

  return (
    <View style={styles.row}>
      <Pressable
        onPress={onCopy}
        style={({ pressed }) => [
          styles.actionBtn,
          { borderRadius: Radius.sm },
          pressed && { backgroundColor: colors.surfaceElevated },
        ]}
        accessibilityRole="button"
        accessibilityLabel="Salin jawaban"
      >
        <Icon
          name={copied ? 'check' : 'copy'}
          variant={copied ? 'solid' : 'regular'}
          size={16}
          color={copied ? colors.textPure : colors.textSecondary}
        />
      </Pressable>

      {showRegenerate ? (
        <Pressable
          onPress={onRegenerate}
          style={({ pressed }) => [
            styles.actionBtn,
            { borderRadius: Radius.sm },
            pressed && { backgroundColor: colors.surfaceElevated },
          ]}
          accessibilityRole="button"
          accessibilityLabel="Buat ulang jawaban"
        >
          <Icon name="rotate" variant="solid" size={16} color={colors.textSecondary} />
        </Pressable>
      ) : null}

      <Pressable
        onPress={onToggleLike}
        style={({ pressed }) => [
          styles.actionBtn,
          { borderRadius: Radius.sm },
          pressed && { backgroundColor: colors.surfaceElevated },
        ]}
        accessibilityRole="button"
        accessibilityLabel="Suka jawaban"
        accessibilityState={{ selected: liked }}
      >
        <Icon
          name="thumbs-up"
          variant={liked ? 'solid' : 'regular'}
          size={16}
          color={liked ? colors.textPure : colors.textSecondary}
        />
      </Pressable>

      {copied ? (
        <Text style={[Typography.monoXs, { color: colors.textSecondary }]}>Disalin</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.gutterSm,
    paddingTop: Spacing.gutterXs,
  },
  actionBtn: {
    width: Layout.minTouchTarget - 6,
    height: Layout.minTouchTarget - 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
