import { router } from 'expo-router';
import React, { useEffect, useMemo, useState } from 'react';
import {
  Pressable,
  ScrollView,
  SectionList,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AddTodoFab } from '@/components/todo/AddTodoFab';
import { AddTodoSheet } from '@/components/todo/AddTodoSheet';
import { TodoItem } from '@/components/todo/TodoItem';
import { TodoTabs } from '@/components/todo/TodoTabs';
import { BottomSheet } from '@/components/ui/BottomSheet';
import { Button } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';
import { EmptyIllustration } from '@/components/ui/svg/EmptyIllustration';
import { BorderWidth, Layout, Radius, Spacing, Typography } from '@/constants/theme';
import { daysUntil, isOverdue } from '@/lib/relativeDate';
import { useChatStore } from '@/store/chatStore';
import { SaveTodoInput, useTodoStore } from '@/store/todoStore';
import { useThemeColors, useUiStore } from '@/store/uiStore';
import { TodoCategoryItem, TodoGroupKey, TodoItem as TodoItemType } from '@/types';

const GROUP_ORDER: TodoGroupKey[] = [
  'TERLEWAT',
  'HARI INI',
  'BESOK',
  'MINGGU INI',
  'NANTI',
  'TANPA TANGGAL',
  'SELESAI',
];

function classifyTodoGroup(
  item: TodoItemType,
  now: Date,
  tz: string,
): TodoGroupKey {
  if (item.status === 'selesai') return 'SELESAI';
  if (!item.deadline) return 'TANPA TANGGAL';
  if (isOverdue(item.deadline, item.deadlineHasTime, now, tz)) return 'TERLEWAT';

  const diff = daysUntil(item.deadline, now, tz);
  if (diff === null) return 'TANPA TANGGAL';
  if (diff === 0) return 'HARI INI';
  if (diff === 1) return 'BESOK';
  if (diff >= 2 && diff <= 6) return 'MINGGU INI';
  return 'NANTI';
}

function TodoSkeletonList() {
  const colors = useThemeColors();
  return (
    <View style={styles.skeletonWrap}>
      {[0, 1, 2].map((idx) => (
        <View
          key={idx}
          style={[
            styles.skeletonCard,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
              borderRadius: Radius.md,
            },
          ]}
        >
          <View style={[styles.skeletonBox, { backgroundColor: colors.surfaceElevated }]} />
          <View style={styles.skeletonLines}>
            <View
              style={[
                styles.skeletonLineWide,
                { backgroundColor: colors.surfaceElevated },
              ]}
            />
            <View
              style={[
                styles.skeletonLineNarrow,
                { backgroundColor: colors.border },
              ]}
            />
          </View>
        </View>
      ))}
    </View>
  );
}

/**
 * Layar To Do List desain ulang:
 * - Progress tipis + bar 2px
 * - Filter kategori geser horizontal
 * - SectionList terkelompok: TERLEWAT, HARI INI, BESOK, MINGGU INI, NANTI, TANPA TANGGAL, SELESAI
 * - Swipe kiri (hapus), swipe kanan (selesai), tap kartu (edit)
 */
export default function TodoListScreen() {
  const colors = useThemeColors();
  const timezone = useUiStore((state) => state.user.timezone);
  const highlightedTodoId = useUiStore((state) => state.highlightedTodoId);
  const setHighlightedTodoId = useUiStore((state) => state.setHighlightedTodoId);
  const hasAskedNotificationPermission = useUiStore(
    (state) => state.hasAskedNotificationPermission,
  );
  const markNotificationPermissionAsked = useUiStore(
    (state) => state.markNotificationPermissionAsked,
  );
  const requestAndEnableReminders = useUiStore((state) => state.requestAndEnableReminders);

  const todos = useTodoStore((state) => state.todos);
  const categories = useTodoStore((state) => state.categories);
  const activeTab = useTodoStore((state) => state.activeTab);
  const categoryFilter = useTodoStore((state) => state.categoryFilter);
  const isLoading = useTodoStore((state) => state.isLoading);
  const error = useTodoStore((state) => state.error);
  const setActiveTab = useTodoStore((state) => state.setActiveTab);
  const setCategoryFilter = useTodoStore((state) => state.setCategoryFilter);
  const fetchTodos = useTodoStore((state) => state.fetchTodos);
  const fetchCategories = useTodoStore((state) => state.fetchCategories);
  const createTodo = useTodoStore((state) => state.createTodo);
  const updateTodo = useTodoStore((state) => state.updateTodo);
  const toggleTodo = useTodoStore((state) => state.toggleTodo);
  const deleteTodo = useTodoStore((state) => state.deleteTodo);
  const createCategory = useTodoStore((state) => state.createCategory);
  const deleteCategory = useTodoStore((state) => state.deleteCategory);

  const triggerPriorityAnalysis = useChatStore((state) => state.triggerPriorityAnalysis);

  const [sheetVisible, setSheetVisible] = useState(false);
  const [editingTodo, setEditingTodo] = useState<TodoItemType | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<TodoItemType | null>(null);
  const [notifExplainVisible, setNotifExplainVisible] = useState(false);

  useEffect(() => {
    void fetchTodos();
    void fetchCategories();
  }, [fetchTodos, fetchCategories]);

  useEffect(() => {
    if (!highlightedTodoId) return;
    const timer = setTimeout(() => setHighlightedTodoId(null), 4000);
    return () => clearTimeout(timer);
  }, [highlightedTodoId, setHighlightedTodoId]);

  const filteredTodos = useMemo(() => {
    if (categoryFilter === 'Semua') return todos;
    return todos.filter(
      (item) => item.category.toLowerCase() === categoryFilter.toLowerCase(),
    );
  }, [todos, categoryFilter]);

  const sections = useMemo(() => {
    const now = new Date();
    const groups: Record<TodoGroupKey, TodoItemType[]> = {
      TERLEWAT: [],
      'HARI INI': [],
      BESOK: [],
      'MINGGU INI': [],
      NANTI: [],
      'TANPA TANGGAL': [],
      SELESAI: [],
    };
    for (const item of filteredTodos) {
      groups[classifyTodoGroup(item, now, timezone)].push(item);
    }
    return GROUP_ORDER.filter((key) => groups[key].length > 0).map((key) => ({
      title: key,
      count: groups[key].length,
      data: groups[key],
    }));
  }, [filteredTodos, timezone]);

  const doneCount = useMemo(
    () => filteredTodos.filter((t) => t.status === 'selesai').length,
    [filteredTodos],
  );
  const totalCount = filteredTodos.length;
  const progressRatio = totalCount > 0 ? doneCount / totalCount : 0;

  const handleSaveTodo = async (input: SaveTodoInput, editingId?: string) => {
    if (editingId) {
      await updateTodo(editingId, input);
      return;
    }
    const wasEmpty = todos.length === 0;
    await createTodo(input);
    if (wasEmpty && !hasAskedNotificationPermission) {
      setNotifExplainVisible(true);
    }
  };

  const handleDeleteCategory = async (cat: TodoCategoryItem) => {
    await deleteCategory(cat.id);
  };

  return (
    <SafeAreaView
      edges={['top', 'bottom']}
      style={[styles.safeArea, { backgroundColor: colors.background }]}
    >
      {/* Header */}
      <View style={[styles.header, { borderBottomColor: colors.border }]}>
        <Pressable
          onPress={() => router.navigate('/(app)')}
          style={({ pressed }) => [
            styles.headerIconBtn,
            { borderRadius: Radius.sm },
            pressed && { backgroundColor: colors.surfaceElevated },
          ]}
          accessibilityRole="button"
          accessibilityLabel="Kembali ke obrolan"
        >
          <Icon name="arrow-left" variant="solid" size={20} color={colors.textPrimary} />
        </Pressable>

        <Text style={[Typography.titleSm, { color: colors.textPure }]}>To Do List</Text>

        <Pressable
          onPress={() => void fetchTodos()}
          style={({ pressed }) => [
            styles.headerIconBtn,
            { borderRadius: Radius.sm },
            pressed && { backgroundColor: colors.surfaceElevated },
          ]}
          accessibilityRole="button"
          accessibilityLabel="Muat ulang daftar tugas"
        >
          <Icon name="rotate" variant="solid" size={16} color={colors.textPrimary} />
        </Pressable>
      </View>

      {/* CTA Analisis Prioritas + Tabs + Ringkasan Progres + Chip Kategori */}
      <View style={[styles.topControls, { backgroundColor: colors.background }]}>
        <Button
          label="Analisis Prioritas"
          variant="primary"
          leftIcon="wand-magic-sparkles"
          leftIconVariant="solid"
          iconSize={16}
          fullWidth
          onPress={() => {
            void triggerPriorityAnalysis();
            router.navigate('/(app)');
          }}
        />

        <TodoTabs activeTab={activeTab} onChangeTab={setActiveTab} />

        {/* Ringkasan Progres Tipis */}
        <View style={styles.progressBlock}>
          <View style={styles.progressHeader}>
            <Text style={[Typography.monoXs, { color: colors.textSecondary }]}>
              {`${doneCount} dari ${totalCount} selesai`}
            </Text>
          </View>
          <View style={[styles.progressTrack, { backgroundColor: colors.border }]}>
            <View
              style={[
                styles.progressFill,
                {
                  backgroundColor: colors.primary,
                  width: `${Math.round(progressRatio * 100)}%`,
                },
              ]}
            />
          </View>
        </View>

        {/* Baris Chip Kategori Horizontal */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterChipsRow}
        >
          {['Semua', ...categories.map((c) => c.name)].map((catName) => {
            const active = catName.toLowerCase() === categoryFilter.toLowerCase();
            return (
              <Pressable
                key={catName}
                onPress={() => setCategoryFilter(catName)}
                style={[
                  styles.filterChip,
                  {
                    backgroundColor: active ? colors.primary : colors.surface,
                    borderColor: active ? colors.primary : colors.border,
                    borderRadius: Radius.full,
                  },
                ]}
              >
                <Text
                  style={[
                    Typography.monoXs,
                    { color: active ? colors.onPrimary : colors.textSecondary },
                  ]}
                >
                  {catName}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      {/* Error Banner bila gagal muat */}
      {error ? (
        <View style={styles.errorWrap}>
          <Text style={[Typography.bodySm, { color: colors.textSecondary }]}>{error}</Text>
          <Button label="Coba lagi" variant="secondary" onPress={() => void fetchTodos()} />
        </View>
      ) : isLoading && todos.length === 0 ? (
        <TodoSkeletonList />
      ) : (
        <SectionList
          sections={sections}
          keyExtractor={(item) => item.id}
          refreshing={isLoading}
          onRefresh={() => void fetchTodos()}
          stickySectionHeadersEnabled={false}
          contentContainerStyle={[
            styles.listContent,
            sections.length === 0 && styles.emptyListContent,
          ]}
          renderSectionHeader={({ section }) => (
            <View style={styles.sectionHeader}>
              <Text style={[Typography.monoXs, { color: colors.textSecondary }]}>
                {`${section.title} (${section.count})`}
              </Text>
            </View>
          )}
          renderItem={({ item }) => (
            <View style={styles.itemSpacer}>
              <TodoItem
                item={item}
                highlighted={highlightedTodoId === item.id}
                onToggle={(id) => void toggleTodo(id)}
                onPressEdit={(target) => {
                  setEditingTodo(target);
                  setSheetVisible(true);
                }}
                onRequestDelete={setDeleteTarget}
              />
            </View>
          )}
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <EmptyIllustration size={72} />
              <Text style={[Typography.titleSm, { color: colors.textPure }]}>
                Belum ada tugas di sini
              </Text>
              <Text
                style={[
                  Typography.bodySm,
                  styles.emptySubtitle,
                  { color: colors.textSecondary },
                ]}
              >
                Tekan tombol + di kanan bawah atau minta AI menyiapkan tugas di obrolan.
              </Text>
            </View>
          }
          showsVerticalScrollIndicator={false}
        />
      )}

      {/* FAB + */}
      <View pointerEvents="box-none" style={styles.fabContainer}>
        <AddTodoFab
          onPress={() => {
            setEditingTodo(null);
            setSheetVisible(true);
          }}
        />
      </View>

      {/* Sheet Tambah / Ubah Tugas */}
      {sheetVisible ? (
        <AddTodoSheet
          key={editingTodo?.id ?? 'new-todo'}
          visible={sheetVisible}
          editingTodo={editingTodo}
          categories={categories}
          onClose={() => {
            setSheetVisible(false);
            setEditingTodo(null);
          }}
          onSave={handleSaveTodo}
          onCreateCategory={createCategory}
          onDeleteCategory={handleDeleteCategory}
        />
      ) : null}

      {/* Sheet Konfirmasi Hapus */}
      <BottomSheet
        visible={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Hapus Tugas"
      >
        <Text style={[Typography.bodySm, { color: colors.textPrimary }]}>
          Hapus tugas &ldquo;{deleteTarget?.title}&rdquo;?
        </Text>
        <View style={styles.confirmRow}>
          <View style={styles.halfBtn}>
            <Button
              label="Batal"
              variant="secondary"
              fullWidth
              onPress={() => setDeleteTarget(null)}
            />
          </View>
          <View style={styles.halfBtn}>
            <Button
              label="Hapus"
              variant="primary"
              fullWidth
              onPress={() => {
                if (!deleteTarget) return;
                const id = deleteTarget.id;
                setDeleteTarget(null);
                void deleteTodo(id);
              }}
            />
          </View>
        </View>
      </BottomSheet>

      {/* Sheet Penjelasan Izin Notifikasi */}
      <BottomSheet
        visible={notifExplainVisible}
        onClose={() => {
          markNotificationPermissionAsked();
          setNotifExplainVisible(false);
        }}
        title="Aktifkan Pengingat Tugas"
      >
        <Text style={[Typography.bodySm, { color: colors.textPrimary }]}>
          Tugas pertamamu sudah tersimpan! Izinkan notifikasi supaya FX Intelligence dapat
          mengingatkanmu sebelum tenggat tiba.
        </Text>
        <View style={styles.confirmRow}>
          <View style={styles.halfBtn}>
            <Button
              label="Nanti saja"
              variant="secondary"
              fullWidth
              onPress={() => {
                markNotificationPermissionAsked();
                setNotifExplainVisible(false);
              }}
            />
          </View>
          <View style={styles.halfBtn}>
            <Button
              label="Izinkan"
              variant="primary"
              fullWidth
              onPress={() => {
                setNotifExplainVisible(false);
                void requestAndEnableReminders();
              }}
            />
          </View>
        </View>
      </BottomSheet>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  header: {
    height: Layout.headerHeight,
    borderBottomWidth: BorderWidth.hairline,
    paddingHorizontal: Spacing.pageMargin,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerIconBtn: {
    width: Layout.minTouchTarget,
    height: Layout.minTouchTarget,
    alignItems: 'center',
    justifyContent: 'center',
  },
  topControls: {
    paddingHorizontal: Spacing.pageMargin,
    paddingTop: Spacing.gutterLg,
    gap: Spacing.gutterMd,
  },
  progressBlock: {
    gap: 6,
  },
  progressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  progressTrack: {
    height: 2,
    width: '100%',
    borderRadius: Radius.full,
    overflow: 'hidden',
  },
  progressFill: {
    height: 2,
  },
  filterChipsRow: {
    gap: Spacing.gutterSm,
    paddingBottom: Spacing.gutterXs,
  },
  filterChip: {
    minHeight: 32,
    borderWidth: BorderWidth.hairline,
    paddingHorizontal: Spacing.gutterMd,
    alignItems: 'center',
    justifyContent: 'center',
  },
  listContent: {
    paddingHorizontal: Spacing.pageMargin,
    paddingTop: Spacing.gutterMd,
    paddingBottom: 104,
  },
  emptyListContent: {
    flexGrow: 1,
    justifyContent: 'center',
  },
  sectionHeader: {
    paddingTop: Spacing.gutterMd,
    paddingBottom: Spacing.gutterSm,
  },
  itemSpacer: {
    marginBottom: Spacing.gutterSm,
  },
  emptyState: {
    alignItems: 'center',
    gap: Spacing.gutterSm,
    paddingHorizontal: Spacing.section,
  },
  emptySubtitle: {
    textAlign: 'center',
  },
  errorWrap: {
    padding: Spacing.pageMargin,
    gap: Spacing.gutterMd,
    alignItems: 'center',
  },
  fabContainer: {
    position: 'absolute',
    right: Spacing.pageMargin,
    bottom: Spacing.section + 8,
  },
  confirmRow: {
    flexDirection: 'row',
    gap: Spacing.gutterSm,
  },
  halfBtn: {
    flex: 1,
  },
  skeletonWrap: {
    padding: Spacing.pageMargin,
    gap: Spacing.gutterMd,
  },
  skeletonCard: {
    borderWidth: BorderWidth.hairline,
    padding: Spacing.gutterLg,
    flexDirection: 'row',
    gap: Spacing.gutterMd,
    alignItems: 'flex-start',
  },
  skeletonBox: {
    width: 20,
    height: 20,
    borderRadius: 4,
  },
  skeletonLines: {
    flex: 1,
    gap: Spacing.gutterSm,
  },
  skeletonLineWide: {
    height: 16,
    width: '78%',
    borderRadius: 4,
  },
  skeletonLineNarrow: {
    height: 12,
    width: '48%',
    borderRadius: 4,
  },
});
