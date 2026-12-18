import React from 'react';
import { Pressable, StyleSheet } from 'react-native';
import { Icon } from '@/components/ui/Icon';
import { Layout, Radius } from '@/constants/theme';
import { useThemeColors } from '@/store/uiStore';

export interface AddTodoFabProps {
  onPress: () => void;
}

/**
 * Floating Action Button bulat solid untuk menambah todo baru sesuai TodoList.html.
 */
export function AddTodoFab({ onPress }: AddTodoFabProps) {
  const colors = useThemeColors();

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel="Tambah tugas baru"
      style={({ pressed }) => [
        styles.fab,
        {
          backgroundColor: pressed ? colors.textPrimary : colors.primary,
        },
      ]}
    >
      <Icon name="plus" variant="solid" size={24} color={colors.onPrimary} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  fab: {
    width: Layout.fabSize,
    height: Layout.fabSize,
    borderRadius: Radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
