import React, { useEffect, useRef } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import ReanimatedSwipeable, {
  SwipeableMethods,
} from 'react-native-gesture-handler/ReanimatedSwipeable';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { CategoryTag } from '@/components/todo/CategoryTag';
import { DeadlineLabel } from '@/components/todo/DeadlineLabel';
import { Icon } from '@/components/ui/Icon';
import { BorderWidth, Layout, Radius, Spacing, Typography } from '@/constants/theme';
import { isOverdue, relativeLabel } from '@/lib/relativeDate';
import { useThemeColors, useUiStore } from '@/store/uiStore';
import { TodoItem as TodoItemType } from '@/types';

export interface TodoItemProps {
  item: TodoItemType;
  highlighted?: boolean;
  onToggle: (id: string) => void;
  onPressEdit: (item: TodoItemType) => void;
  onRequestDelete: (item: TodoItemType) => void;
}

/**
 * Kartu item Todo:
 * - Geser kanan = tandai selesai / belum
 * - Geser kiri = hapus (konfirmasi)
 * - Ketuk kartu = edit di sheet
 * - Terlewat = border kiri putih tebal + label "TERLEWAT ..."
 */
export const TodoItem = React.memo(function TodoItem({
  item,
  highlighted = false,
  onToggle,
  onPressEdit,
  onRequestDelete,
}: TodoItemProps) {
  const colors = useThemeColors();
  const timezone = useUiStore((state) => state.user.timezone);
  const swipeRef = useRef<SwipeableMethods>(null);

  const completed = item.status === 'selesai';
  const overdue =
    !completed &&
    isOverdue(item.deadline, item.deadlineHasTime, new Date(), timezone);
  const dateText = relativeLabel(
    item.deadline,
    item.deadlineHasTime,
    new Date(),
    timezone,
  );

  const checkScale = useSharedValue(1);
  useEffect(() => {
    checkScale.value = withSequence(
      withTiming(0.86, { duration: 75 }),
      withTiming(1, { duration: 120 }),
    );
  }, [completed, checkScale]);

  const checkAnimStyle = useAnimatedStyle(() => ({
    transform: [{ scale: checkScale.value }],
  }));

  const renderLeftActions = () => (
    <View
      style={[
        styles.swipeActionLeft,
        {
          backgroundColor: colors.surfaceElevated,
          borderColor: colors.borderStrong,
          borderRadius: Radius.md,
        },
      ]}
    >
      <Icon name="check" variant="solid" size={16} color={colors.textPure} />
      <Text style={[Typography.monoXs, { color: colors.textPure }]}>
        {completed ? 'BELUM' : 'SELESAI'}
      </Text>
    </View>
  );

  const renderRightActions = () => (
    <View
      style={[
        styles.swipeActionRight,
        {
          backgroundColor: colors.surfaceElevated,
          borderColor: colors.borderStrong,
          borderRadius: Radius.md,
        },
      ]}
    >
      <Icon name="trash-can" variant="regular" size={16} color={colors.textSecondary} />
      <Text style={[Typography.monoXs, { color: colors.textSecondary }]}>HAPUS</Text>
    </View>
  );

  return (
    <ReanimatedSwipeable
      ref={swipeRef}
      overshootLeft={false}
      overshootRight={false}
      renderLeftActions={renderLeftActions}
      renderRightActions={renderRightActions}
      onSwipeableOpen={(direction) => {
        swipeRef.current?.close();
        if (direction === 'right') {
          onToggle(item.id);
        } else {
          onRequestDelete(item);
        }
      }}
    >
      <Pressable
        onPress={() => onPressEdit(item)}
        style={({ pressed }) => [
          styles.card,
          {
            backgroundColor: pressed ? colors.surfaceElevated : colors.surface,
            borderColor: highlighted
              ? colors.primary
              : overdue
                ? colors.borderStrong
                : colors.border,
            borderRadius: Radius.md,
          },
          overdue && {
            borderLeftWidth: BorderWidth.priorityAccent,
            borderLeftColor: colors.priorityHighBorder,
          },
        ]}
      >
        <Pressable
          onPress={() => onToggle(item.id)}
          hitSlop={10}
          style={styles.checkboxHitArea}
          accessibilityRole="checkbox"
          accessibilityState={{ checked: completed }}
          accessibilityLabel={`Tandai ${item.title} ${completed ? 'belum selesai' : 'selesai'}`}
        >
          <Animated.View style={checkAnimStyle}>
            <Icon
              name={completed ? 'square-check' : 'square'}
              variant={completed ? 'solid' : 'regular'}
              size={20}
              color={completed ? colors.primary : colors.borderStrong}
            />
          </Animated.View>
        </Pressable>

        <View style={styles.content}>
          <Text
            style={[
              Typography.titleSm,
              {
                color: completed ? colors.textSecondary : colors.textPure,
                textDecorationLine: completed ? 'line-through' : 'none',
              },
            ]}
          >
            {item.title}
          </Text>

          <View style={styles.metaRow}>
            {item.deadline ? (
              <DeadlineLabel label={dateText} overdue={overdue} />
            ) : null}
            <CategoryTag category={item.category} />
          </View>
        </View>
      </Pressable>
    </ReanimatedSwipeable>
  );
});

const styles = StyleSheet.create({
  card: {
    borderWidth: BorderWidth.hairline,
    padding: Spacing.gutterLg,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.gutterMd,
  },
  checkboxHitArea: {
    minWidth: Layout.minTouchTarget - 12,
    minHeight: Layout.minTouchTarget - 12,
    alignItems: 'center',
    justifyContent: 'flex-start',
    paddingTop: 1,
    marginLeft: -4,
  },
  content: {
    flex: 1,
    gap: Spacing.gutterSm,
  },
  metaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: Spacing.gutterSm,
  },
  swipeActionLeft: {
    flex: 1,
    borderWidth: BorderWidth.hairline,
    paddingHorizontal: Spacing.gutterLg,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.gutterSm,
    marginRight: Spacing.gutterSm,
  },
  swipeActionRight: {
    flex: 1,
    borderWidth: BorderWidth.hairline,
    paddingHorizontal: Spacing.gutterLg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: Spacing.gutterSm,
    marginLeft: Spacing.gutterSm,
  },
});
