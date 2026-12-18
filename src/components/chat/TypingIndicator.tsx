import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { LogoMark } from '@/components/ui/svg/LogoMark';
import { Radius, Spacing, Typography } from '@/constants/theme';
import { ThinkingPhase } from '@/store/chatStore';
import { useThemeColors } from '@/store/uiStore';

const THINKING_PHRASES = [
  'Sedang berpikir...',
  'Membaca tugasmu...',
  'Menyusun jawaban...',
];

function AnimatedDot({ delayMs, color }: { delayMs: number; color: string }) {
  const opacity = useSharedValue(0.25);

  useEffect(() => {
    opacity.value = withDelay(
      delayMs,
      withRepeat(
        withSequence(
          withTiming(1, { duration: 360 }),
          withTiming(0.25, { duration: 360 }),
        ),
        -1,
        false,
      ),
    );
  }, [delayMs, opacity]);

  const style = useAnimatedStyle(() => ({
    opacity: opacity.value,
  }));

  return <Animated.View style={[styles.dot, { backgroundColor: color }, style]} />;
}

export interface TypingIndicatorProps {
  phase: Exclude<ThinkingPhase, null>;
}

/**
 * Indikator berpikir monokrom dengan animasi pulsa opacity + titik bergerak,
 * berganti frasa setiap 3 detik saat menunggu respons AI.
 */
export function TypingIndicator({ phase }: TypingIndicatorProps) {
  const colors = useThemeColors();
  const [phraseIndex, setPhraseIndex] = useState(0);
  const labelOpacity = useSharedValue(1);

  useEffect(() => {
    labelOpacity.value = withRepeat(
      withSequence(
        withTiming(0.5, { duration: 750 }),
        withTiming(1, { duration: 750 }),
      ),
      -1,
      false,
    );
  }, [labelOpacity]);

  useEffect(() => {
    if (phase !== 'thinking') return;
    const interval = setInterval(() => {
      setPhraseIndex((prev) => (prev + 1) % THINKING_PHRASES.length);
    }, 3000);
    return () => clearInterval(interval);
  }, [phase]);

  const labelStyle = useAnimatedStyle(() => ({
    opacity: labelOpacity.value,
  }));

  const label =
    phase === 'searching_web'
      ? 'Mencari di internet...'
      : phase === 'preparing_todos'
        ? 'Menyiapkan tugas...'
        : THINKING_PHRASES[phraseIndex];

  return (
    <View style={styles.container}>
      <View style={styles.brandRow}>
        <LogoMark size={24} />
        <Text style={[Typography.monoXs, { color: colors.textSecondary }]}>
          FX INTELLIGENCE
        </Text>
      </View>

      <View style={styles.statusRow} accessibilityLabel={label}>
        <View style={styles.dotsRow}>
          <AnimatedDot delayMs={0} color={colors.textPure} />
          <AnimatedDot delayMs={160} color={colors.textPure} />
          <AnimatedDot delayMs={320} color={colors.textPure} />
        </View>
        <Animated.Text
          style={[Typography.bodySm, { color: colors.textSecondary }, labelStyle]}
        >
          {label}
        </Animated.Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: Spacing.gutterSm,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.gutterSm,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.gutterSm,
    paddingVertical: Spacing.gutterXs,
  },
  dotsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: Radius.full,
  },
});
