import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { PriorityCard } from '@/components/priority/PriorityCard';
import { Button } from '@/components/ui/Button';
import { Spacing, Typography } from '@/constants/theme';
import { useThemeColors } from '@/store/uiStore';
import { PriorityItem } from '@/types';

export interface PriorityAnalysisMessageProps {
  priorities: PriorityItem[];
  summary?: string;
  onOpenTodos: () => void;
  onResetPlan: () => void;
}

/**
 * Blok hasil Analisis Prioritas dari /todos/analyze (applied ke DB).
 */
export function PriorityAnalysisMessage({
  priorities,
  summary,
  onOpenTodos,
  onResetPlan,
}: PriorityAnalysisMessageProps) {
  const colors = useThemeColors();

  return (
    <View style={styles.container}>
      <View style={styles.cardsStack}>
        {priorities.map((item) => (
          <PriorityCard key={item.todoId} item={item} />
        ))}
      </View>

      <View style={styles.footer}>
        {summary ? (
          <Text style={[Typography.bodySm, { color: colors.textPrimary }]}>
            {summary}
          </Text>
        ) : null}

        <View style={styles.actionsRow}>
          <View style={styles.primaryAction}>
            <Button
              label="Lihat di To Do List"
              variant="primary"
              leftIcon="check"
              leftIconVariant="solid"
              onPress={onOpenTodos}
              fullWidth
            />
          </View>

          <Button
            label="Analisis ulang"
            variant="secondary"
            onPress={onResetPlan}
          />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: Spacing.gutterLg,
  },
  cardsStack: {
    gap: Spacing.gutterMd,
  },
  footer: {
    gap: Spacing.gutterMd,
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.gutterSm,
  },
  primaryAction: {
    flex: 1,
  },
});
