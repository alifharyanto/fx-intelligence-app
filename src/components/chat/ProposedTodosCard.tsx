import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { CategoryTag } from '@/components/todo/CategoryTag';
import { DeadlineLabel } from '@/components/todo/DeadlineLabel';
import { Button } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';
import { BorderWidth, Layout, Radius, Spacing, Typography } from '@/constants/theme';
import { relativeLabel } from '@/lib/relativeDate';
import { useThemeColors, useUiStore } from '@/store/uiStore';
import { ChatMessageActionMeta } from '@/types';

export interface ProposedTodosCardProps {
  messageId: string;
  action: ChatMessageActionMeta;
  onConfirm: (messageId: string, selectedIndices: number[]) => Promise<void>;
  onDismiss: (messageId: string) => Promise<void>;
  onOpenTodos: () => void;
}

/**
 * Kartu konfirmasi tugas usulan AI di bawah pesan asisten:
 * Checkbox per item, label tanggal relatif, kategori, tombol Simpan (n) & Batal.
 */
export function ProposedTodosCard({
  messageId,
  action,
  onConfirm,
  onDismiss,
  onOpenTodos,
}: ProposedTodosCardProps) {
  const colors = useThemeColors();
  const timezone = useUiStore((state) => state.user.timezone);

  const [deselectedSet, setDeselectedSet] = useState<Set<number>>(() => new Set());
  const [submitting, setSubmitting] = useState(false);

  const itemCount =
    action.type === 'manage_todos' ? action.operations.length : action.todos.length;

  const selectedIndices = useMemo(
    () =>
      Array.from({ length: itemCount }, (_, idx) => idx).filter(
        (idx) => !deselectedSet.has(idx),
      ),
    [itemCount, deselectedSet],
  );

  const toggleIndex = (idx: number) => {
    if (action.status !== 'pending' || submitting) return;
    setDeselectedSet((prev) => {
      const next = new Set(prev);
      if (next.has(idx)) {
        next.delete(idx);
      } else {
        next.add(idx);
      }
      return next;
    });
  };

  const handleSave = async () => {
    if (selectedIndices.length === 0 || submitting) return;
    setSubmitting(true);
    try {
      await onConfirm(messageId, selectedIndices);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDismiss = async () => {
    if (submitting) return;
    setSubmitting(true);
    try {
      await onDismiss(messageId);
    } finally {
      setSubmitting(false);
    }
  };

  if (action.status === 'dismissed') {
    return (
      <View
        style={[
          styles.card,
          {
            backgroundColor: colors.surface,
            borderColor: colors.border,
            borderRadius: Radius.md,
          },
        ]}
      >
        <Text style={[Typography.monoXs, { color: colors.textTertiary }]}>
          USULAN TUGAS DIBATALKAN
        </Text>
      </View>
    );
  }

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: colors.surface,
          borderColor:
            action.status === 'saved' ? colors.border : colors.borderStrong,
          borderRadius: Radius.md,
        },
      ]}
    >
      <View style={styles.headerRow}>
        <Text style={[Typography.monoXs, { color: colors.textPure }]}>
          {action.status === 'saved'
            ? action.type === 'manage_todos'
              ? 'PERUBAHAN DITERAPKAN'
              : 'TERSIMPAN KE TO DO LIST'
            : action.type === 'manage_todos'
              ? 'PERUBAHAN TUGAS YANG DISIAPKAN'
              : 'TUGAS YANG DISIAPKAN'}
        </Text>
        {action.status === 'saved' ? (
          <Icon name="check" variant="solid" size={14} color={colors.textPure} />
        ) : null}
      </View>

      <View style={styles.list}>
        {action.type === 'propose_todos'
          ? action.todos.map((item, idx) => {
              const checked = !deselectedSet.has(idx);
              const rel = relativeLabel(
                item.deadline,
                item.deadlineHasTime,
                new Date(),
                timezone,
              );

              return (
                <Pressable
                  key={`${item.title}-${idx}`}
                  onPress={() => toggleIndex(idx)}
                  disabled={action.status !== 'pending'}
                  style={[styles.itemRow, { borderTopColor: colors.border }]}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked }}
                >
                  {action.status === 'pending' ? (
                    <View style={styles.checkboxWrap}>
                      <Icon
                        name={checked ? 'square-check' : 'square'}
                        variant={checked ? 'solid' : 'regular'}
                        size={18}
                        color={checked ? colors.primary : colors.borderStrong}
                      />
                    </View>
                  ) : null}

                  <View style={styles.itemBody}>
                    <Text
                      style={[
                        Typography.titleSm,
                        {
                          color:
                            action.status === 'pending' && !checked
                              ? colors.textTertiary
                              : colors.textPure,
                        },
                      ]}
                    >
                      {item.title}
                    </Text>

                    <View style={styles.metaRow}>
                      <DeadlineLabel label={rel} />
                      <CategoryTag category={item.category} />
                    </View>
                  </View>
                </Pressable>
              );
            })
          : action.operations.map((op, idx) => {
              const checked = !deselectedSet.has(idx);
              const isDelete = op.op === 'delete';
              const newRel =
                !isDelete && op.deadline !== undefined
                  ? relativeLabel(
                      op.deadline,
                      op.deadlineHasTime ?? true,
                      new Date(),
                      timezone,
                    )
                  : null;

              return (
                <Pressable
                  key={`${op.todoId}-${idx}`}
                  onPress={() => toggleIndex(idx)}
                  disabled={action.status !== 'pending'}
                  style={[styles.itemRow, { borderTopColor: colors.border }]}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked }}
                >
                  {action.status === 'pending' ? (
                    <View style={styles.checkboxWrap}>
                      <Icon
                        name={checked ? 'square-check' : 'square'}
                        variant={checked ? 'solid' : 'regular'}
                        size={18}
                        color={checked ? colors.primary : colors.borderStrong}
                      />
                    </View>
                  ) : null}

                  <View style={styles.itemBody}>
                    <Text
                      style={[
                        Typography.titleSm,
                        {
                          color:
                            action.status === 'pending' && !checked
                              ? colors.textTertiary
                              : colors.textPure,
                          textDecorationLine: isDelete ? 'line-through' : 'none',
                        },
                      ]}
                    >
                      {!isDelete && op.title ? `${op.currentTitle} -> ${op.title}` : op.currentTitle}
                    </Text>

                    <View style={styles.metaRow}>
                      <CategoryTag category={isDelete ? 'HAPUS' : 'UBAH'} />
                      {newRel ? <DeadlineLabel label={newRel} /> : null}
                      {!isDelete && op.category ? (
                        <CategoryTag category={op.category} />
                      ) : null}
                      {!isDelete && op.status ? (
                        <CategoryTag category={op.status.toUpperCase()} />
                      ) : null}
                    </View>
                  </View>
                </Pressable>
              );
            })}
      </View>

      {action.status === 'pending' ? (
        <View style={styles.actionsRow}>
          <View style={styles.primaryAction}>
            <Button
              label={
                action.type === 'manage_todos'
                  ? `Terapkan (${selectedIndices.length})`
                  : `Simpan (${selectedIndices.length})`
              }
              variant="primary"
              fullWidth
              loading={submitting}
              disabled={selectedIndices.length === 0}
              onPress={() => void handleSave()}
            />
          </View>
          <Button
            label="Batal"
            variant="secondary"
            disabled={submitting}
            onPress={() => void handleDismiss()}
          />
        </View>
      ) : (
        <Pressable
          onPress={onOpenTodos}
          style={styles.savedLinkRow}
          accessibilityRole="link"
          accessibilityLabel="Lihat di To Do List"
        >
          <Text style={[Typography.labelMd, { color: colors.textPure }]}>
            Lihat di To Do List
          </Text>
          <Icon
            name="chevron-right"
            variant="solid"
            size={12}
            color={colors.textPure}
          />
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderWidth: BorderWidth.hairline,
    padding: Spacing.gutterLg,
    gap: Spacing.gutterMd,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  list: {
    gap: Spacing.gutterSm,
  },
  itemRow: {
    borderTopWidth: BorderWidth.hairline,
    paddingTop: Spacing.gutterSm,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.gutterSm,
  },
  checkboxWrap: {
    minWidth: 28,
    minHeight: 28,
    justifyContent: 'center',
    alignItems: 'center',
  },
  itemBody: {
    flex: 1,
    gap: Spacing.gutterXs,
  },
  metaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: Spacing.gutterSm,
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.gutterSm,
    paddingTop: Spacing.gutterXs,
  },
  primaryAction: {
    flex: 1,
  },
  savedLinkRow: {
    minHeight: Layout.minTouchTarget - 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.gutterXs,
  },
});
