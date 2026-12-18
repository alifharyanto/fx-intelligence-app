import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { BorderWidth, Layout, Spacing, Typography } from '@/constants/theme';
import { useThemeColors } from '@/store/uiStore';
import { TodoFilterTab } from '@/types';

const TABS: { key: TodoFilterTab; label: string }[] = [
  { key: 'semua', label: 'Semua' },
  { key: 'hari_ini', label: 'Hari ini' },
  { key: 'selesai', label: 'Selesai' },
];

export interface TodoTabsProps {
  activeTab: TodoFilterTab;
  onChangeTab: (tab: TodoFilterTab) => void;
}

/**
 * Segmented tabs To Do List dengan indikator garis bawah 2px.
 */
export function TodoTabs({ activeTab, onChangeTab }: TodoTabsProps) {
  const colors = useThemeColors();

  return (
    <View style={[styles.container, { borderBottomColor: colors.border }]}>
      {TABS.map((tab) => {
        const active = tab.key === activeTab;
        return (
          <Pressable
            key={tab.key}
            onPress={() => onChangeTab(tab.key)}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            style={[
              styles.tab,
              {
                borderBottomColor: active ? colors.primary : 'transparent',
              },
            ]}
          >
            <Text
              style={[
                Typography.labelMd,
                { color: active ? colors.textPure : colors.textSecondary },
              ]}
            >
              {tab.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    borderBottomWidth: BorderWidth.hairline,
  },
  tab: {
    flex: 1,
    minHeight: Layout.minTouchTarget,
    paddingVertical: Spacing.gutterMd,
    alignItems: 'center',
    justifyContent: 'center',
    borderBottomWidth: BorderWidth.tabIndicator,
  },
});
