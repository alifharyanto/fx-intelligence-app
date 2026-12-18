import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Icon } from '@/components/ui/Icon';
import { Layout, Radius, Spacing, Typography } from '@/constants/theme';
import { useThemeColors } from '@/store/uiStore';
import { ChatConversation, HistoryGroupKey } from '@/types';

export interface ChatHistoryGroupProps {
  title: HistoryGroupKey;
  conversations: ChatConversation[];
  activeConversationId: string | null;
  onSelect: (conversationId: string) => void;
  onOpenActions: (conversation: ChatConversation) => void;
}

/**
 * Kelompok riwayat obrolan di sidebar (DISEMATKAN / HARI INI / KEMARIN / 7 HARI TERAKHIR / LEBIH LAMA).
 */
export function ChatHistoryGroup({
  title,
  conversations,
  activeConversationId,
  onSelect,
  onOpenActions,
}: ChatHistoryGroupProps) {
  const colors = useThemeColors();

  if (conversations.length === 0) return null;

  return (
    <View style={styles.container}>
      <Text style={[Typography.monoXs, styles.heading, { color: colors.textSecondary }]}>
        {title}
      </Text>

      <View style={styles.list}>
        {conversations.map((item) => {
          const isActive = item.id === activeConversationId;
          const displayTitle = item.title?.trim() || 'Obrolan baru';

          return (
            <Pressable
              key={item.id}
              onPress={() => onSelect(item.id)}
              onLongPress={() => onOpenActions(item)}
              accessibilityRole="button"
              accessibilityState={{ selected: isActive }}
              style={({ pressed }) => [
                styles.itemRow,
                {
                  borderRadius: Radius.sm,
                  backgroundColor: isActive
                    ? colors.surfaceElevated
                    : pressed
                      ? colors.surfaceElevated
                      : 'transparent',
                },
              ]}
            >
              <View style={styles.textWrap}>
                <View style={styles.titleRow}>
                  {item.pinned ? (
                    <Icon
                      name="thumbtack"
                      variant="solid"
                      size={12}
                      color={colors.textSecondary}
                    />
                  ) : null}
                  <Text
                    numberOfLines={1}
                    style={[
                      Typography.bodySm,
                      styles.titleText,
                      { color: isActive ? colors.textPure : colors.textSecondary },
                    ]}
                  >
                    {displayTitle}
                  </Text>
                </View>

                {item.snippet ? (
                  <Text
                    numberOfLines={1}
                    style={[Typography.monoXs, { color: colors.textTertiary, fontSize: 11 }]}
                  >
                    {item.snippet}
                  </Text>
                ) : null}
              </View>

              <Pressable
                onPress={() => onOpenActions(item)}
                hitSlop={8}
                style={styles.moreBtn}
                accessibilityRole="button"
                accessibilityLabel={`Opsi untuk ${displayTitle}`}
              >
                <Icon
                  name="ellipsis"
                  variant="solid"
                  size={14}
                  color={colors.textTertiary}
                />
              </Pressable>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: Spacing.gutterXs,
  },
  heading: {
    paddingHorizontal: Spacing.gutterSm,
    paddingBottom: Spacing.gutterXs,
    textTransform: 'uppercase',
  },
  list: {
    gap: 2,
  },
  itemRow: {
    minHeight: Layout.minTouchTarget,
    paddingLeft: Spacing.gutterSm,
    paddingRight: Spacing.gutterXs,
    paddingVertical: Spacing.gutterXs,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.gutterXs,
  },
  textWrap: {
    flex: 1,
    gap: 2,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  titleText: {
    flex: 1,
  },
  moreBtn: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
