import { DrawerActions } from '@react-navigation/native';
import * as Clipboard from 'expo-clipboard';
import { router, useNavigation } from 'expo-router';
import React, { ComponentRef, useEffect, useRef, useState } from 'react';
import {
  FlatList,
  KeyboardAvoidingView,
  NativeScrollEvent,
  NativeSyntheticEvent,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ChatInput } from '@/components/chat/ChatInput';
import { EmptyState } from '@/components/chat/EmptyState';
import { MessageAI } from '@/components/chat/MessageAI';
import { MessageUser } from '@/components/chat/MessageUser';
import { TypingIndicator } from '@/components/chat/TypingIndicator';
import { BottomSheet } from '@/components/ui/BottomSheet';
import { Button } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';
import { TextField } from '@/components/ui/TextField';
import { BorderWidth, Layout, Radius, Spacing, Typography } from '@/constants/theme';
import { useChatStore } from '@/store/chatStore';
import { useTodoStore } from '@/store/todoStore';
import { useThemeColors, useUiStore } from '@/store/uiStore';
import { ChatMessage } from '@/types';

/**
 * Layar utama Chat FX Intelligence:
 * - Header: hamburger kiri, judul obrolan (atau "FX Intelligence"), tombol obrolan baru kanan
 * - EmptyState dengan sapaan harian + 2 kelompok shortcut
 * - Thread pesan dengan Markdown renderer, indikator berpikir, kartu usulan tugas, smart auto-scroll
 */
export default function ChatScreen() {
  const colors = useThemeColors();
  const navigation = useNavigation();

  const isAuthenticated = useUiStore((state) => state.isAuthenticated);
  const requestAndEnableReminders = useUiStore((state) => state.requestAndEnableReminders);
  const markNotificationPermissionAsked = useUiStore(
    (state) => state.markNotificationPermissionAsked,
  );

  const conversations = useChatStore((state) => state.conversations);
  const activeConversationId = useChatStore((state) => state.activeConversationId);
  const messages = useChatStore((state) => state.messages);
  const isLoadingMessages = useChatStore((state) => state.isLoadingMessages);
  const thinkingPhase = useChatStore((state) => state.thinkingPhase);
  const thinkingSteps = useChatStore((state) => state.thinkingSteps);
  const isStreaming = useChatStore((state) => state.isStreaming);
  const streamingMessageId = useChatStore((state) => state.streamingMessageId);
  const errorMessage = useChatStore((state) => state.errorMessage);
  const fetchConversations = useChatStore((state) => state.fetchConversations);
  const startNewChat = useChatStore((state) => state.startNewChat);
  const sendMessage = useChatStore((state) => state.sendMessage);
  const stopGenerating = useChatStore((state) => state.stopGenerating);
  const regenerateLast = useChatStore((state) => state.regenerateLast);
  const toggleLikeLocal = useChatStore((state) => state.toggleLikeLocal);
  const deleteMessage = useChatStore((state) => state.deleteMessage);
  const renameConversation = useChatStore((state) => state.renameConversation);
  const togglePinConversation = useChatStore((state) => state.togglePinConversation);
  const deleteConversation = useChatStore((state) => state.deleteConversation);
  const confirmProposedTodos = useChatStore((state) => state.confirmProposedTodos);
  const dismissProposedTodos = useChatStore((state) => state.dismissProposedTodos);

  const todos = useTodoStore((state) => state.todos);
  const fetchTodos = useTodoStore((state) => state.fetchTodos);
  const fetchCategories = useTodoStore((state) => state.fetchCategories);

  const [inputText, setInputText] = useState('');
  const [selectedMessage, setSelectedMessage] = useState<ChatMessage | null>(null);
  const [attachSheetVisible, setAttachSheetVisible] = useState(false);

  // Sheet aksi judul percakapan dari header
  const [headerActionsVisible, setHeaderActionsVisible] = useState(false);
  const [renameVisible, setRenameVisible] = useState(false);
  const [renameInput, setRenameInput] = useState('');
  const [renameError, setRenameError] = useState<string | undefined>();
  const [deleteConfirmVisible, setDeleteConfirmVisible] = useState(false);

  // Sheet penjelasan izin notifikasi setelah tugas pertama disimpan
  const [notifExplainVisible, setNotifExplainVisible] = useState(false);

  // Smart auto-scroll
  const [isNearBottom, setIsNearBottom] = useState(true);
  const listRef = useRef<FlatList<ChatMessage>>(null);
  const inputRef = useRef<ComponentRef<typeof TextInput>>(null);

  useEffect(() => {
    if (!isAuthenticated) return;
    void fetchConversations();
    void fetchTodos();
    void fetchCategories();
  }, [isAuthenticated, fetchConversations, fetchTodos, fetchCategories]);

  const activeConversation =
    conversations.find((c) => c.id === activeConversationId) ?? null;

  const isGenerating = isStreaming || thinkingPhase !== null;
  const headerTitle = activeConversation
    ? activeConversation.title?.trim() || 'Obrolan baru'
    : 'FX Intelligence';

  useEffect(() => {
    if (!isNearBottom || messages.length === 0) return;
    const timer = setTimeout(() => {
      listRef.current?.scrollToEnd({ animated: true });
    }, 60);
    return () => clearTimeout(timer);
  }, [messages, thinkingPhase, isNearBottom]);

  const handleScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const { contentOffset, layoutMeasurement, contentSize } = e.nativeEvent;
    const distanceFromBottom =
      contentSize.height - (contentOffset.y + layoutMeasurement.height);
    setIsNearBottom(distanceFromBottom <= 90);
  };

  const scrollToBottom = () => {
    setIsNearBottom(true);
    listRef.current?.scrollToEnd({ animated: true });
  };

  const handleSend = () => {
    if (!inputText.trim() || isGenerating) return;
    const payload = inputText;
    setInputText('');
    setIsNearBottom(true);
    void sendMessage(payload);
  };

  const handleFillPrompt = (prefix: string) => {
    setInputText(prefix);
    setTimeout(() => inputRef.current?.focus(), 60);
  };

  const handleSendShortcut = (prompt: string) => {
    setIsNearBottom(true);
    void sendMessage(prompt);
  };

  const handleConfirmTodos = async (
    messageId: string,
    selectedIndices: number[],
  ) => {
    const res = await confirmProposedTodos(messageId, selectedIndices);
    if (res.shouldPromptNotification) {
      setNotifExplainVisible(true);
    }
  };

  const handleDismissTodos = async (messageId: string) => {
    await dismissProposedTodos(messageId);
  };

  const handleCopySelectedMessage = async () => {
    if (!selectedMessage) return;
    await Clipboard.setStringAsync(selectedMessage.content);
    setSelectedMessage(null);
  };

  const handleDeleteSelected = async () => {
    if (!selectedMessage) return;
    const id = selectedMessage.id;
    setSelectedMessage(null);
    await deleteMessage(id);
  };

  const handleSaveRename = async () => {
    if (!activeConversation) return;
    const trimmed = renameInput.trim();
    if (!trimmed || trimmed.length > 80) {
      setRenameError('Judul harus 1–80 karakter.');
      return;
    }
    try {
      await renameConversation(activeConversation.id, trimmed);
      setRenameVisible(false);
      setRenameError(undefined);
    } catch {
      setRenameError('Gagal memperbarui judul.');
    }
  };

  const lastAssistantId = [...messages]
    .reverse()
    .find((m) => m.role === 'assistant')?.id;

  return (
    <SafeAreaView
      edges={['top']}
      style={[styles.safeArea, { backgroundColor: colors.background }]}
    >
      {/* Top Header */}
      <View style={[styles.header, { borderBottomColor: colors.border }]}>
        <Pressable
          onPress={() => navigation.dispatch(DrawerActions.openDrawer())}
          style={({ pressed }) => [
            styles.headerIconBtn,
            { borderRadius: Radius.sm },
            pressed && { backgroundColor: colors.surfaceElevated },
          ]}
          accessibilityRole="button"
          accessibilityLabel="Buka menu riwayat obrolan"
        >
          <Icon name="bars" variant="solid" size={20} color={colors.textPrimary} />
        </Pressable>

        <Pressable
          onPress={() => {
            if (activeConversation) {
              setHeaderActionsVisible(true);
            }
          }}
          disabled={!activeConversation}
          style={styles.headerTitleBtn}
          accessibilityRole={activeConversation ? 'button' : 'header'}
          accessibilityLabel={headerTitle}
        >
          <Animated.Text
            key={headerTitle}
            entering={FadeIn.duration(220)}
            numberOfLines={1}
            ellipsizeMode="tail"
            style={[Typography.titleSm, { color: colors.textPure }]}
          >
            {headerTitle}
          </Animated.Text>
        </Pressable>

        <Pressable
          onPress={() => {
            startNewChat();
            setInputText('');
          }}
          style={({ pressed }) => [
            styles.headerIconBtn,
            { borderRadius: Radius.sm },
            pressed && { backgroundColor: colors.surfaceElevated },
          ]}
          accessibilityRole="button"
          accessibilityLabel="Obrolan baru"
        >
          <Icon name="pen-to-square" variant="regular" size={20} color={colors.textPrimary} />
        </Pressable>
      </View>

      {/* Body + Pill Input */}
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={0}
      >
        <View style={styles.flex}>
          {messages.length === 0 && !isLoadingMessages && thinkingPhase === null ? (
            <EmptyState
              hasTodos={todos.length > 0}
              onFillPrompt={handleFillPrompt}
              onSendPrompt={handleSendShortcut}
              onOpenFirstTodo={() => router.navigate('/(app)/todo')}
            />
          ) : (
            <FlatList
              ref={listRef}
              data={messages}
              keyExtractor={(item) => item.id}
              onScroll={handleScroll}
              scrollEventThrottle={100}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={styles.threadContent}
              ListEmptyComponent={
                isLoadingMessages ? (
                  <Text style={[Typography.monoXs, { color: colors.textSecondary }]}>
                    Memuat percakapan...
                  </Text>
                ) : undefined
              }
              renderItem={({ item }) =>
                item.role === 'user' ? (
                  <MessageUser message={item} onLongPress={setSelectedMessage} />
                ) : (
                  <MessageAI
                    message={item}
                    isStreamingThis={isStreaming && item.id === streamingMessageId}
                    isLastAssistant={item.id === lastAssistantId}
                    onToggleLike={toggleLikeLocal}
                    onRegenerate={() => void regenerateLast()}
                    onConfirmTodos={handleConfirmTodos}
                    onDismissTodos={handleDismissTodos}
                    onOpenTodos={() => router.navigate('/(app)/todo')}
                    onLongPress={setSelectedMessage}
                  />
                )
              }
              ListFooterComponent={
                <View style={styles.footerStatus}>
                  {thinkingPhase ? (
                    <TypingIndicator phase={thinkingPhase} steps={thinkingSteps} />
                  ) : null}
                  {errorMessage ? (
                    <View
                      style={[
                        styles.errorCard,
                        {
                          backgroundColor: colors.surface,
                          borderColor: colors.borderStrong,
                          borderRadius: Radius.sm,
                        },
                      ]}
                    >
                      <Icon
                        name="circle-info"
                        variant="solid"
                        size={16}
                        color={colors.textPure}
                      />
                      <Text style={[Typography.bodySm, { color: colors.textPrimary, flex: 1 }]}>
                        {errorMessage}
                      </Text>
                    </View>
                  ) : null}
                </View>
              }
              showsVerticalScrollIndicator={false}
            />
          )}

          {/* Tombol "Ke bawah" saat pengguna scroll ke atas */}
          {!isNearBottom && messages.length > 0 ? (
            <View pointerEvents="box-none" style={styles.scrollBottomWrap}>
              <Pressable
                onPress={scrollToBottom}
                style={({ pressed }) => [
                  styles.scrollBottomBtn,
                  {
                    backgroundColor: pressed ? colors.surfaceElevated : colors.surface,
                    borderColor: colors.borderStrong,
                    borderRadius: Radius.full,
                  },
                ]}
                accessibilityRole="button"
                accessibilityLabel="Gulir ke pesan terbaru"
              >
                <Icon name="arrow-down" variant="solid" size={14} color={colors.textPure} />
                <Text style={[Typography.monoXs, { color: colors.textPure }]}>
                  Ke bawah
                </Text>
              </Pressable>
            </View>
          ) : null}
        </View>

        <ChatInput
          value={inputText}
          onChangeText={setInputText}
          onSend={handleSend}
          onStop={stopGenerating}
          onPressPlus={() => setAttachSheetVisible(true)}
          isGenerating={isGenerating}
          inputRef={inputRef}
        />
      </KeyboardAvoidingView>

      {/* BottomSheet Opsi Pesan */}
      <BottomSheet
        visible={Boolean(selectedMessage)}
        onClose={() => setSelectedMessage(null)}
        title="Opsi Pesan"
      >
        <Pressable
          onPress={() => void handleCopySelectedMessage()}
          style={({ pressed }) => [
            styles.sheetOption,
            { borderColor: colors.border, borderRadius: Radius.sm },
            pressed && { backgroundColor: colors.surfaceElevated },
          ]}
          accessibilityRole="button"
        >
          <Icon name="copy" variant="regular" size={16} color={colors.textPure} />
          <Text style={[Typography.bodySm, { color: colors.textPure }]}>Salin teks</Text>
        </Pressable>

        {selectedMessage?.id === lastAssistantId && !isGenerating ? (
          <Pressable
            onPress={() => {
              setSelectedMessage(null);
              void regenerateLast();
            }}
            style={({ pressed }) => [
              styles.sheetOption,
              { borderColor: colors.border, borderRadius: Radius.sm },
              pressed && { backgroundColor: colors.surfaceElevated },
            ]}
            accessibilityRole="button"
          >
            <Icon name="rotate" variant="solid" size={16} color={colors.textPure} />
            <Text style={[Typography.bodySm, { color: colors.textPure }]}>
              Buat ulang jawaban
            </Text>
          </Pressable>
        ) : null}

        <Pressable
          onPress={() => void handleDeleteSelected()}
          style={({ pressed }) => [
            styles.sheetOption,
            { borderColor: colors.border, borderRadius: Radius.sm },
            pressed && { backgroundColor: colors.surfaceElevated },
          ]}
          accessibilityRole="button"
        >
          <Icon name="trash-can" variant="regular" size={16} color={colors.textSecondary} />
          <Text style={[Typography.bodySm, { color: colors.textSecondary }]}>
            Hapus pesan
          </Text>
        </Pressable>
      </BottomSheet>

      {/* BottomSheet Pintasan Tombol + */}
      <BottomSheet
        visible={attachSheetVisible}
        onClose={() => setAttachSheetVisible(false)}
        title="Pintasan Cepat"
      >
        <Pressable
          onPress={() => {
            setAttachSheetVisible(false);
            router.navigate('/(app)/todo');
          }}
          style={({ pressed }) => [
            styles.sheetOption,
            { borderColor: colors.border, borderRadius: Radius.sm },
            pressed && { backgroundColor: colors.surfaceElevated },
          ]}
          accessibilityRole="button"
        >
          <Icon name="list-check" variant="solid" size={16} color={colors.textPure} />
          <Text style={[Typography.bodySm, { color: colors.textPure }]}>
            Buka daftar To Do List
          </Text>
        </Pressable>

        <Pressable
          onPress={() => {
            setAttachSheetVisible(false);
            handleFillPrompt('Tambahkan tugas: ');
          }}
          style={({ pressed }) => [
            styles.sheetOption,
            { borderColor: colors.border, borderRadius: Radius.sm },
            pressed && { backgroundColor: colors.surfaceElevated },
          ]}
          accessibilityRole="button"
        >
          <Icon name="square-plus" variant="regular" size={16} color={colors.textPure} />
          <Text style={[Typography.bodySm, { color: colors.textPure }]}>
            Siapkan tugas lewat AI
          </Text>
        </Pressable>
      </BottomSheet>

      {/* BottomSheet Aksi Judul di Header */}
      <BottomSheet
        visible={headerActionsVisible}
        onClose={() => setHeaderActionsVisible(false)}
        title={headerTitle}
      >
        <Pressable
          onPress={() => {
            if (!activeConversation) return;
            setHeaderActionsVisible(false);
            setRenameInput(activeConversation.title ?? '');
            setRenameError(undefined);
            setRenameVisible(true);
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
            if (!activeConversation) return;
            setHeaderActionsVisible(false);
            void togglePinConversation(
              activeConversation.id,
              !activeConversation.pinned,
            );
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
            {activeConversation?.pinned ? 'Lepas sematan' : 'Sematkan'}
          </Text>
        </Pressable>

        <Pressable
          onPress={() => {
            setHeaderActionsVisible(false);
            setDeleteConfirmVisible(true);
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

      {/* BottomSheet Ganti Nama dari Header */}
      <BottomSheet
        visible={renameVisible}
        onClose={() => setRenameVisible(false)}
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

      {/* BottomSheet Konfirmasi Hapus Obrolan */}
      <BottomSheet
        visible={deleteConfirmVisible}
        onClose={() => setDeleteConfirmVisible(false)}
        title="Hapus Obrolan"
      >
        <Text style={[Typography.bodySm, { color: colors.textPrimary }]}>
          Hapus obrolan &ldquo;{headerTitle}&rdquo; beserta seluruh pesannya?
        </Text>
        <View style={styles.confirmRow}>
          <View style={styles.halfBtn}>
            <Button
              label="Batal"
              variant="secondary"
              fullWidth
              onPress={() => setDeleteConfirmVisible(false)}
            />
          </View>
          <View style={styles.halfBtn}>
            <Button
              label="Hapus"
              variant="primary"
              fullWidth
              onPress={() => {
                if (!activeConversation) return;
                setDeleteConfirmVisible(false);
                void deleteConversation(activeConversation.id);
              }}
            />
          </View>
        </View>
      </BottomSheet>

      {/* BottomSheet Penjelasan Izin Notifikasi */}
      <BottomSheet
        visible={notifExplainVisible}
        onClose={() => {
          markNotificationPermissionAsked();
          setNotifExplainVisible(false);
        }}
        title="Aktifkan Pengingat Tugas"
      >
        <Text style={[Typography.bodySm, { color: colors.textPrimary }]}>
          FX Intelligence dapat mengirim pengingat otomatis sebelum tenggat tugasmu tiba
          (tenang di jam istirahat 22.00–06.30). Kamu bisa mengubahnya kapan saja di Profil.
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
  flex: {
    flex: 1,
  },
  header: {
    height: Layout.headerHeight,
    borderBottomWidth: BorderWidth.hairline,
    paddingHorizontal: Spacing.pageMargin,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.gutterSm,
  },
  headerIconBtn: {
    width: Layout.minTouchTarget,
    height: Layout.minTouchTarget,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitleBtn: {
    flex: 1,
    minHeight: Layout.minTouchTarget,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.gutterSm,
  },
  threadContent: {
    paddingHorizontal: Spacing.pageMargin,
    paddingTop: Spacing.section,
    paddingBottom: Spacing.gutterLg,
    gap: Spacing.section,
  },
  footerStatus: {
    gap: Spacing.gutterMd,
  },
  errorCard: {
    borderWidth: BorderWidth.hairline,
    padding: Spacing.gutterMd,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.gutterSm,
  },
  scrollBottomWrap: {
    position: 'absolute',
    bottom: Spacing.gutterSm,
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  scrollBottomBtn: {
    minHeight: 34,
    borderWidth: BorderWidth.hairline,
    paddingHorizontal: Spacing.gutterMd,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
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
