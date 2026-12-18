import { router } from 'expo-router';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ChatHistoryGroup } from '@/components/drawer/ChatHistoryGroup';
import { ProfileRow } from '@/components/drawer/ProfileRow';
import { BottomSheet } from '@/components/ui/BottomSheet';
import { Button } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';
import { LogoMark } from '@/components/ui/svg/LogoMark';
import { TextField } from '@/components/ui/TextField';
import { BorderWidth, Layout, Radius, Spacing, Typography } from '@/constants/theme';
import { daysUntil } from '@/lib/relativeDate';
import { useChatStore } from '@/store/chatStore';
import { useThemeColors, useUiStore } from '@/store/uiStore';
import { ChatConversation, HistoryGroupKey } from '@/types';

const GROUPS: HistoryGroupKey[] = [
  'DISEMATKAN',
  'HARI INI',
  'KEMARIN',
  '7 HARI TERAKHIR',
  'LEBIH LAMA',
];

export interface DrawerContentProps {
  onClose: () => void;
}

function classifyConversationGroup(
  conv: ChatConversation,
  now: Date,
  tz: string,
): HistoryGroupKey {
  if (conv.pinned) return 'DISEMATKAN';
  const diff = daysUntil(conv.lastMessageAt, now, tz);
  if (diff === null || diff >= 0) return 'HARI INI';
  if (diff === -1) return 'KEMARIN';
  if (diff >= -6) return '7 HARI TERAKHIR';
  return 'LEBIH LAMA';
}

/**
 * Sidebar navigasi FX Intelligence sesuai urutan:
 * (1) LogoMark + FX Intelligence, (2) To Do List, (3) Obrolan baru,
 * (4) Cari obrolan (debounce 300ms), (5) Daftar obrolan terkelompok + aksi, (6) Profil bawah.
 */
export function DrawerContent({ onClose }: DrawerContentProps) {
  const colors = useThemeColors();
  const user = useUiStore((state) => state.user);

  const conversations = useChatStore((state) => state.conversations);
  const searchResults = useChatStore((state) => state.searchResults);
  const isSearching = useChatStore((state) => state.isSearching);
  const activeConversationId = useChatStore((state) => state.activeConversationId);
  const searchConversations = useChatStore((state) => state.searchConversations);
  const selectConversation = useChatStore((state) => state.selectConversation);
  const startNewChat = useChatStore((state) => state.startNewChat);
  const renameConversation = useChatStore((state) => state.renameConversation);
  const togglePinConversation = useChatStore((state) => state.togglePinConversation);
  const deleteConversation = useChatStore((state) => state.deleteConversation);

  const [query, setQuery] = useState('');
  const [actionTarget, setActionTarget] = useState<ChatConversation | null>(null);
  const [renameTarget, setRenameTarget] = useState<ChatConversation | null>(null);
  const [renameInput, setRenameInput] = useState('');
  const [renameError, setRenameError] = useState<string | undefined>();
  const [deleteTarget, setDeleteTarget] = useState<ChatConversation | null>(null);

  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      void searchConversations(query);
    }, 300);
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [query, searchConversations]);

  const isSearchMode = query.trim().length >= 2;
  const sourceList = isSearchMode ? searchResults : conversations;

  const groupedConversations = useMemo(() => {
    const now = new Date();
    const map: Record<HistoryGroupKey, ChatConversation[]> = {
      DISEMATKAN: [],
      'HARI INI': [],
      KEMARIN: [],
      '7 HARI TERAKHIR': [],
      'LEBIH LAMA': [],
    };
    for (const item of sourceList) {
      const g = classifyConversationGroup(item, now, user.timezone);
      map[g].push(item);
    }
    return map;
  }, [sourceList, user.timezone]);

  const handleOpenTodo = () => {
    onClose();
    router.navigate('/(app)/todo');
  };

  const handleNewChat = () => {
    startNewChat();
    onClose();
    router.navigate('/(app)');
  };

  const handleSelectConversation = (id: string) => {
    void selectConversation(id);
    onClose();
    router.navigate('/(app)');
  };

  const handleOpenProfile = () => {
    onClose();
    router.navigate('/(app)/profile');
  };

  const handleSaveRename = async () => {
    if (!renameTarget) return;
    const trimmed = renameInput.trim();
    if (!trimmed || trimmed.length > 80) {
      setRenameError('Judul harus 1–80 karakter.');
      return;
    }
    try {
      await renameConversation(renameTarget.id, trimmed);
      setRenameTarget(null);
      setRenameError(undefined);
    } catch {
      setRenameError('Gagal menyimpan nama obrolan.');
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    const id = deleteTarget.id;
    setDeleteTarget(null);
    await deleteConversation(id).catch(() => {});
  };

  return (
    <SafeAreaView
      edges={['top', 'bottom']}
      style={[
        styles.safeArea,
        {
          backgroundColor: colors.background,
          borderRightColor: colors.border,
        },
      ]}
    >
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* 1. Baris Merek */}
        <View style={styles.brandHeader}>
          <LogoMark size={24} />
          <Text style={[Typography.titleSm, { color: colors.textPure }]}>
            FX Intelligence
          </Text>
        </View>

        {/* 2. Tombol To Do List */}
        <Pressable
          onPress={handleOpenTodo}
          accessibilityRole="button"
          accessibilityLabel="Buka To Do List"
          style={({ pressed }) => [
            styles.todoButton,
            {
              backgroundColor: pressed ? colors.surfaceElevated : colors.surface,
              borderColor: colors.border,
              borderRadius: Radius.sm,
            },
          ]}
        >
          <Icon name="list-check" variant="solid" size={16} color={colors.textPure} />
          <Text style={[Typography.labelMd, { color: colors.textPure }]}>
            To Do List
          </Text>
        </Pressable>

        {/* 3. Tombol Obrolan Baru */}
        <Button
          label="Obrolan baru"
          variant="primary"
          leftIcon="pen-to-square"
          leftIconVariant="regular"
          iconSize={16}
          fullWidth
          onPress={handleNewChat}
        />

        {/* 4. Kolom Cari Obrolan (debounce 300ms) */}
        <View
          style={[
            styles.searchBox,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
              borderRadius: Radius.sm,
            },
          ]}
        >
          <Icon name="magnifying-glass" variant="solid" size={16} color={colors.textSecondary} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Cari obrolan"
            placeholderTextColor={colors.textTertiary}
            accessibilityLabel="Cari obrolan"
            style={[Typography.bodySm, styles.searchInput, { color: colors.textPrimary }]}
          />
          {query.length > 0 ? (
            <Pressable
              onPress={() => setQuery('')}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel="Hapus pencarian"
            >
              <Icon name="xmark" variant="solid" size={14} color={colors.textSecondary} />
            </Pressable>
          ) : null}
        </View>

        {/* 5. Daftar Obrolan Dikelompokkan */}
        <View style={[styles.historyGroups, { borderTopColor: colors.border }]}>
          {isSearchMode && isSearching ? (
            <Text style={[Typography.monoXs, { color: colors.textSecondary, paddingHorizontal: 8 }]}>
              Mencari...
            </Text>
          ) : isSearchMode && sourceList.length === 0 ? (
            <Text style={[Typography.bodySm, { color: colors.textTertiary, paddingHorizontal: 8 }]}>
              Tidak ada hasil
            </Text>
          ) : (
            GROUPS.map((group) => (
              <ChatHistoryGroup
                key={group}
                title={group}
                conversations={groupedConversations[group]}
                activeConversationId={activeConversationId}
                onSelect={handleSelectConversation}
                onOpenActions={setActionTarget}
              />
            ))
          )}
        </View>
      </ScrollView>

      {/* 6. Baris Profil Bawah */}
      <ProfileRow name={user.name} onPressProfile={handleOpenProfile} />

      {/* BottomSheet Aksi Item Obrolan */}
      <BottomSheet
        visible={Boolean(actionTarget)}
        onClose={() => setActionTarget(null)}
        title={actionTarget?.title?.trim() || 'Obrolan baru'}
      >
        <Pressable
          onPress={() => {
            if (!actionTarget) return;
            const target = actionTarget;
            setActionTarget(null);
            setRenameInput(target.title ?? '');
            setRenameError(undefined);
            setRenameTarget(target);
          }}
          style={({ pressed }) => [
            styles.sheetOption,
            { borderColor: colors.border, borderRadius: Radius.sm },
            pressed && { backgroundColor: colors.surfaceElevated },
          ]}
          accessibilityRole="button"
        >
          <Icon name="pen" variant="solid" size={16} color={colors.textPure} />
          <Text style={[Typography.bodySm, { color: colors.textPure }]}>Ganti nama</Text>
        </Pressable>

        <Pressable
          onPress={() => {
            if (!actionTarget) return;
            const target = actionTarget;
            setActionTarget(null);
            void togglePinConversation(target.id, !target.pinned);
          }}
          style={({ pressed }) => [
            styles.sheetOption,
            { borderColor: colors.border, borderRadius: Radius.sm },
            pressed && { backgroundColor: colors.surfaceElevated },
          ]}
          accessibilityRole="button"
        >
          <Icon name="thumbtack" variant="solid" size={16} color={colors.textPure} />
          <Text style={[Typography.bodySm, { color: colors.textPure }]}>
            {actionTarget?.pinned ? 'Lepas sematan' : 'Sematkan'}
          </Text>
        </Pressable>

        <Pressable
          onPress={() => {
            if (!actionTarget) return;
            const target = actionTarget;
            setActionTarget(null);
            setDeleteTarget(target);
          }}
          style={({ pressed }) => [
            styles.sheetOption,
            { borderColor: colors.border, borderRadius: Radius.sm },
            pressed && { backgroundColor: colors.surfaceElevated },
          ]}
          accessibilityRole="button"
        >
          <Icon name="trash-can" variant="regular" size={16} color={colors.textSecondary} />
          <Text style={[Typography.bodySm, { color: colors.textSecondary }]}>Hapus</Text>
        </Pressable>
      </BottomSheet>

      {/* BottomSheet Ganti Nama Manual */}
      <BottomSheet
        visible={Boolean(renameTarget)}
        onClose={() => setRenameTarget(null)}
        title="Ganti Nama Obrolan"
      >
        <TextField
          label="Judul obrolan"
          value={renameInput}
          onChangeText={(text) => {
            setRenameInput(text);
            if (renameError) setRenameError(undefined);
          }}
          placeholder="Tulis judul baru"
          maxLength={80}
          error={renameError}
        />
        <Button
          label="Simpan"
          variant="primary"
          fullWidth
          onPress={() => void handleSaveRename()}
        />
      </BottomSheet>

      {/* BottomSheet Konfirmasi Hapus */}
      <BottomSheet
        visible={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Hapus Obrolan"
      >
        <Text style={[Typography.bodySm, { color: colors.textPrimary }]}>
          Hapus obrolan &ldquo;{deleteTarget?.title?.trim() || 'Obrolan baru'}&rdquo; beserta seluruh pesannya?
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
              onPress={() => void handleConfirmDelete()}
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
    borderRightWidth: BorderWidth.hairline,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    padding: Spacing.pageMargin,
    gap: Spacing.gutterMd,
  },
  brandHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.gutterSm,
    paddingBottom: Spacing.gutterXs,
  },
  todoButton: {
    minHeight: Layout.minTouchTarget,
    borderWidth: BorderWidth.hairline,
    paddingHorizontal: Spacing.gutterMd,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.gutterMd,
  },
  searchBox: {
    minHeight: Layout.minTouchTarget,
    borderWidth: BorderWidth.hairline,
    paddingHorizontal: Spacing.gutterMd,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.gutterSm,
  },
  searchInput: {
    flex: 1,
    paddingVertical: Spacing.gutterSm,
  },
  historyGroups: {
    borderTopWidth: BorderWidth.hairline,
    paddingTop: Spacing.gutterMd,
    gap: Spacing.gutterLg,
    paddingBottom: Spacing.section,
  },
  sheetOption: {
    minHeight: Layout.minTouchTarget + 4,
    borderWidth: BorderWidth.hairline,
    paddingHorizontal: Spacing.gutterLg,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.gutterMd,
  },
  confirmRow: {
    flexDirection: 'row',
    gap: Spacing.gutterSm,
  },
  halfBtn: {
    flex: 1,
  },
});
