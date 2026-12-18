import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { Icon } from '@/components/ui/Icon';
import { BorderWidth, Radius, Spacing, Typography } from '@/constants/theme';
import { ThinkingPhase } from '@/store/chatStore';
import { useThemeColors, useUiStore } from '@/store/uiStore';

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
  steps?: string[];
}

/**
 * Indikator berpikir monokrom dengan animasi pulsa opacity + titik bergerak,
 * serta dropdown detail proses berpikir AI.
 */
export function TypingIndicator({ phase, steps = [] }: TypingIndicatorProps) {
  const colors = useThemeColors();
  const aiName = useUiStore((state) => state.aiPersonalization.aiName);
  const [phraseIndex, setPhraseIndex] = useState(0);
  const [expanded, setExpanded] = useState(true);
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
      : phase === 'analyzing'
        ? 'Menganalisa jawaban...'
        : phase === 'preparing_todos'
          ? 'Menyiapkan tugas...'
          : THINKING_PHRASES[phraseIndex];

  const hasSteps = steps.length > 0;

  return (
    <View style={styles.container}>
      <View style={styles.brandRow}>
        <Text style={[Typography.monoXs, { color: colors.textSecondary }]}>
          {aiName.toUpperCase()}
        </Text>
      </View>

      <Pressable
        onPress={() => {
          if (hasSteps) setExpanded((prev) => !prev);
        }}
        style={styles.statusRow}
        accessibilityRole={hasSteps ? 'button' : 'text'}
        accessibilityLabel={label}
      >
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
        {hasSteps ? (
          <Icon
            name={expanded ? 'chevron-up' : 'chevron-down'}
            variant="solid"
            size={12}
            color={colors.textTertiary}
          />
        ) : null}
      </Pressable>

      {hasSteps && expanded ? (
        <View
          style={[
            styles.stepsDropdown,
            { borderLeftColor: colors.borderStrong },
          ]}
        >
          {steps.map((step, idx) => {
            const isLast = idx === steps.length - 1;
            return (
              <Text
                key={`${step}-${idx}`}
                style={[
                  Typography.monoXs,
                  {
                    color: isLast ? colors.textPrimary : colors.textTertiary,
                  },
                ]}
              >
                {step}
              </Text>
            );
          })}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: Spacing.gutterXs,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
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
  stepsDropdown: {
    marginLeft: Spacing.gutterXs,
    paddingLeft: Spacing.gutterMd,
    borderLeftWidth: BorderWidth.hairline,
    gap: Spacing.gutterXs,
    paddingVertical: 2,
  },
});
