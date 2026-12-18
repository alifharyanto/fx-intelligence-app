import React from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { BorderWidth, Radius, Spacing, Typography } from '@/constants/theme';
import { useThemeColors } from '@/store/uiStore';
import { ChatMessage } from '@/types';

export interface MessageUserProps {
  message: ChatMessage;
  onLongPress: (message: ChatMessage) => void;
}

function formatClock(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return `${String(date.getHours()).padStart(2, '0')}.${String(date.getMinutes()).padStart(2, '0')}`;
}

/**
 * Bubble pesan user rata kanan monokrom.
 */
export const MessageUser = React.memo(function MessageUser({
  message,
  onLongPress,
}: MessageUserProps) {
  const colors = useThemeColors();

  return (
    <Animated.View entering={FadeIn.duration(150)} style={styles.wrapper}>
      <Pressable
        onLongPress={() => onLongPress(message)}
        style={({ pressed }) => [
          styles.bubble,
          {
            backgroundColor: pressed ? colors.surface : colors.surfaceElevated,
            borderColor: colors.border,
            borderRadius: Radius.md,
          },
        ]}
        accessibilityRole="text"
      >
        <Text style={[Typography.bodyMd, { color: colors.textPrimary }]}>
          {message.content}
        </Text>
      </Pressable>

      <Text style={[Typography.monoXs, styles.time, { color: colors.textSecondary }]}>
        {formatClock(message.createdAt)}
      </Text>
    </Animated.View>
  );
});

const styles = StyleSheet.create({
  wrapper: {
    alignItems: 'flex-end',
    gap: Spacing.gutterXs,
  },
  bubble: {
    maxWidth: '85%',
    borderWidth: BorderWidth.hairline,
    paddingHorizontal: Spacing.gutterLg,
    paddingVertical: Spacing.gutterMd,
  },
  time: {
    paddingHorizontal: Spacing.gutterXs,
  },
});
