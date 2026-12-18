import { create } from 'zustand';
import {
  ApiError,
  apiDelete,
  apiGet,
  apiPatch,
  apiPost,
  streamPost,
} from '@/services/api';
import { syncReminders } from '@/services/notifications';
import { useTodoStore } from '@/store/todoStore';
import { useUiStore } from '@/store/uiStore';
import {
  ChatConversation,
  ChatMessage,
  ChatMessageActionMeta,
  PriorityItem,
  PriorityLevel,
  ProposedTodoItem,
  TodoOperationItem,
  WebSourceItem,
} from '@/types';

export type ThinkingPhase =
  | null
  | 'thinking'
  | 'searching_web'
  | 'analyzing'
  | 'preparing_todos';

interface AnalyzeApiResult {
  ordered: {
    todoId: string;
    rank: number;
    priority: 'tinggi' | 'sedang' | 'rendah';
    reason: string;
    suggestedSlot: { start: string; end: string } | null;
  }[];
  overdue: string[];
  encouragement: string;
}

interface ChatState {
  conversations: ChatConversation[];
  searchResults: ChatConversation[];
  searchQuery: string;
  isSearching: boolean;
  activeConversationId: string | null;
  messages: ChatMessage[];
  isLoadingConversations: boolean;
  isLoadingMessages: boolean;
  thinkingPhase: ThinkingPhase;
  thinkingSteps: string[];
  isStreaming: boolean;
  streamingMessageId: string | null;
  errorMessage: string | null;

  fetchConversations: () => Promise<void>;
  searchConversations: (query: string) => Promise<void>;
  selectConversation: (conversationId: string) => Promise<void>;
  startNewChat: () => void;
  sendMessage: (text: string) => Promise<void>;
  stopGenerating: () => void;
  regenerateLast: () => Promise<void>;
  toggleLikeLocal: (messageId: string) => void;
  deleteMessage: (messageId: string) => Promise<void>;
  renameConversation: (conversationId: string, title: string) => Promise<void>;
  togglePinConversation: (conversationId: string, pinned: boolean) => Promise<void>;
  deleteConversation: (conversationId: string) => Promise<void>;
  confirmProposedTodos: (
    messageId: string,
    selectedIndices: number[],
  ) => Promise<{ savedCount: number; shouldPromptNotification: boolean }>;
  dismissProposedTodos: (messageId: string) => Promise<void>;
  triggerPriorityAnalysis: () => Promise<void>;
  resetChat: () => void;
}

let activeAbortController: AbortController | null = null;
let pendingDeltaBuffer = '';
let deltaFlushTimer: ReturnType<typeof setTimeout> | null = null;

function clearStreamThrottle() {
  if (deltaFlushTimer) {
    clearTimeout(deltaFlushTimer);
    deltaFlushTimer = null;
  }
  pendingDeltaBuffer = '';
}

function mapPriorityLevel(p: 'tinggi' | 'sedang' | 'rendah'): PriorityLevel {
  if (p === 'tinggi') return 'TINGGI';
  if (p === 'sedang') return 'SEDANG';
  return 'RENDAH';
}

export const useChatStore = create<ChatState>((set, get) => ({
  conversations: [],
  searchResults: [],
  searchQuery: '',
  isSearching: false,
  activeConversationId: null,
  messages: [],
  isLoadingConversations: false,
  isLoadingMessages: false,
  thinkingPhase: null,
  thinkingSteps: [],
  isStreaming: false,
  streamingMessageId: null,
  errorMessage: null,

  fetchConversations: async () => {
    set({ isLoadingConversations: true });
    try {
      const { data } = await apiGet<ChatConversation[]>(
        '/chat/conversations?limit=50',
      );
      set({ conversations: data, isLoadingConversations: false });
    } catch {
      set({ isLoadingConversations: false });
    }
  },

  searchConversations: async (query) => {
    const trimmed = query.trim();
    set({ searchQuery: query });
    if (trimmed.length < 2) {
      set({ searchResults: [], isSearching: false });
      return;
    }

    set({ isSearching: true });
    try {
      const { data } = await apiGet<ChatConversation[]>(
        `/chat/conversations?q=${encodeURIComponent(trimmed)}`,
      );
      set({ searchResults: data, isSearching: false });
    } catch {
      set({ isSearching: false });
    }
  },

  selectConversation: async (conversationId) => {
    get().stopGenerating();
    set({
      activeConversationId: conversationId,
      isLoadingMessages: true,
      errorMessage: null,
      messages: [],
    });

    try {
      const { data } = await apiGet<ChatMessage[]>(
        `/chat/conversations/${conversationId}/messages?limit=100`,
      );
      set({ messages: data, isLoadingMessages: false });
    } catch (err) {
      const msg =
        err instanceof ApiError ? err.message : 'Gagal memuat riwayat pesan.';
      set({ isLoadingMessages: false, errorMessage: msg });
    }
  },

  startNewChat: () => {
    get().stopGenerating();
    set({
      activeConversationId: null,
      messages: [],
      errorMessage: null,
      thinkingPhase: null,
      isStreaming: false,
      streamingMessageId: null,
    });
  },

  sendMessage: async (text) => {
    const trimmed = text.trim();
    if (!trimmed) return;

    get().stopGenerating();
    set({ errorMessage: null });

    let convId = get().activeConversationId;
    if (!convId) {
      try {
        const { data: conv } = await apiPost<ChatConversation>(
          '/chat/conversations',
          {},
        );
        convId = conv.id;
        set((state) => ({
          activeConversationId: conv.id,
          conversations: [conv, ...state.conversations],
        }));
      } catch (err) {
        set({
          errorMessage:
            err instanceof ApiError
              ? err.message
              : 'Gagal memulai percakapan baru.',
        });
        return;
      }
    }

    const tempUserId = `temp-u-${Date.now()}`;
    const tempAiId = `temp-a-${Date.now()}`;
    const nowIso = new Date().toISOString();

    const optimisticUser: ChatMessage = {
      id: tempUserId,
      conversationId: convId,
      role: 'user',
      content: trimmed,
      createdAt: nowIso,
    };

    const optimisticAi: ChatMessage = {
      id: tempAiId,
      conversationId: convId,
      role: 'assistant',
      content: '',
      createdAt: nowIso,
    };

    const abortController = new AbortController();
    activeAbortController = abortController;

    set((state) => ({
      messages: [...state.messages, optimisticUser, optimisticAi],
      thinkingPhase: 'thinking',
      thinkingSteps: ['Memahami pertanyaan & konteks tugasmu...'],
      isStreaming: true,
      streamingMessageId: tempAiId,
    }));

    const flushPendingDeltas = () => {
      if (!pendingDeltaBuffer) return;
      const chunk = pendingDeltaBuffer;
      pendingDeltaBuffer = '';
      set((state) => ({
        messages: state.messages.map((m) =>
          m.id === tempAiId || m.id === state.streamingMessageId
            ? { ...m, content: m.content + chunk }
            : m,
        ),
      }));
    };

    try {
      let currentAiId = tempAiId;

      await streamPost(
        `/chat/conversations/${convId}/messages`,
        { content: trimmed, stream: true },
        {
          signal: abortController.signal,
          onEvent: (eventName, payload) => {
            if (eventName === 'meta') {
              const userMessageId = String(payload.userMessageId ?? tempUserId);
              set((state) => ({
                messages: state.messages.map((m) =>
                  m.id === tempUserId ? { ...m, id: userMessageId } : m,
                ),
              }));
            } else if (eventName === 'status') {
              const phase = payload.phase;
              const detail =
                typeof payload.detail === 'string' ? payload.detail.trim() : '';
              if (
                phase === 'thinking' ||
                phase === 'searching_web' ||
                phase === 'analyzing' ||
                phase === 'preparing_todos'
              ) {
                set((state) => ({
                  thinkingPhase: phase,
                  thinkingSteps:
                    detail && !state.thinkingSteps.includes(detail)
                      ? [...state.thinkingSteps, detail]
                      : state.thinkingSteps,
                }));
              }
            } else if (eventName === 'delta') {
              const deltaText = String(payload.text ?? '');
              if (!deltaText) return;

              const currentPhase = get().thinkingPhase;
              if (
                currentPhase === 'thinking' ||
                currentPhase === 'searching_web' ||
                currentPhase === 'analyzing'
              ) {
                set({ thinkingPhase: null, thinkingSteps: [] });
              }

              pendingDeltaBuffer += deltaText;
              if (!deltaFlushTimer) {
                deltaFlushTimer = setTimeout(() => {
                  deltaFlushTimer = null;
                  flushPendingDeltas();
                }, 50);
              }
            } else if (eventName === 'action') {
              if (deltaFlushTimer) {
                clearTimeout(deltaFlushTimer);
                deltaFlushTimer = null;
              }
              flushPendingDeltas();

              const realId = String(payload.messageId ?? currentAiId);
              const actionType = payload.type;
              const nextAction: ChatMessageActionMeta =
                actionType === 'manage_todos'
                  ? {
                      type: 'manage_todos',
                      status: 'pending',
                      operations: (payload.operations ?? []) as TodoOperationItem[],
                    }
                  : {
                      type: 'propose_todos',
                      status: 'pending',
                      todos: (payload.todos ?? []) as ProposedTodoItem[],
                    };
              currentAiId = realId;

              set((state) => ({
                thinkingPhase: null,
                thinkingSteps: [],
                streamingMessageId: realId,
                messages: state.messages.map((m) =>
                  m.id === tempAiId || m.id === realId
                    ? {
                        ...m,
                        id: realId,
                        meta: {
                          ...m.meta,
                          action: nextAction,
                        },
                      }
                    : m,
                ),
              }));
            } else if (eventName === 'sources') {
              const realId = String(payload.messageId ?? currentAiId);
              const sources = (payload.sources ?? []) as WebSourceItem[];
              currentAiId = realId;
              if (sources.length > 0) {
                set((state) => ({
                  messages: state.messages.map((m) =>
                    m.id === tempAiId || m.id === realId
                      ? {
                          ...m,
                          id: realId,
                          meta: {
                            ...m.meta,
                            sources,
                          },
                        }
                      : m,
                  ),
                }));
              }
            } else if (eventName === 'done') {
              if (deltaFlushTimer) {
                clearTimeout(deltaFlushTimer);
                deltaFlushTimer = null;
              }
              flushPendingDeltas();

              const realId = String(payload.assistantMessageId ?? currentAiId);
              currentAiId = realId;
              set((state) => ({
                thinkingPhase: null,
                thinkingSteps: [],
                isStreaming: false,
                streamingMessageId: null,
                messages: state.messages.map((m) =>
                  m.id === tempAiId || m.id === realId ? { ...m, id: realId } : m,
                ),
                conversations: state.conversations.map((c) =>
                  c.id === convId
                    ? { ...c, lastMessageAt: new Date().toISOString() }
                    : c,
                ),
              }));
            } else if (eventName === 'title') {
              const newTitle = String(payload.title ?? '').trim();
              const targetConvId = String(payload.conversationId ?? convId);
              if (newTitle) {
                set((state) => ({
                  conversations: state.conversations.map((c) =>
                    c.id === targetConvId ? { ...c, title: newTitle } : c,
                  ),
                }));
              }
            } else if (eventName === 'error') {
              clearStreamThrottle();
              set({
                thinkingPhase: null,
                isStreaming: false,
                streamingMessageId: null,
                errorMessage: String(
                  payload.message ?? 'Terjadi gangguan saat memproses jawaban AI.',
                ),
              });
            }
          },
        },
      );
    } catch (err) {
      if (!abortController.signal.aborted) {
        set({
          errorMessage:
            err instanceof ApiError
              ? err.message
              : 'Gagal mengirim pesan ke server.',
        });
      }
    } finally {
      if (deltaFlushTimer) {
        clearTimeout(deltaFlushTimer);
        deltaFlushTimer = null;
      }
      flushPendingDeltas();
      activeAbortController = null;
      set((state) => ({
        thinkingPhase: null,
        isStreaming: false,
        streamingMessageId: null,
        // Hapus placeholder assistant kosong bila gagal total sebelum delta pertama
        messages: state.messages.filter(
          (m) => !(m.id === tempAiId && m.content.length === 0 && !m.meta?.action),
        ),
      }));
    }
  },

  stopGenerating: () => {
    if (activeAbortController) {
      activeAbortController.abort();
      activeAbortController = null;
    }
    clearStreamThrottle();
    set({
      thinkingPhase: null,
      isStreaming: false,
      streamingMessageId: null,
    });
  },

  regenerateLast: async () => {
    const convId = get().activeConversationId;
    if (!convId || get().isStreaming) return;

    get().stopGenerating();
    set({ errorMessage: null });

    const msgs = get().messages;
    const withoutLastAi =
      msgs.length > 0 && msgs[msgs.length - 1].role === 'assistant'
        ? msgs.slice(0, -1)
        : msgs;

    const tempAiId = `temp-regen-${Date.now()}`;
    const placeholder: ChatMessage = {
      id: tempAiId,
      conversationId: convId,
      role: 'assistant',
      content: '',
      createdAt: new Date().toISOString(),
    };

    const abortController = new AbortController();
    activeAbortController = abortController;

    set({
      messages: [...withoutLastAi, placeholder],
      thinkingPhase: 'thinking',
      thinkingSteps: ['Memahami ulang pertanyaan...'],
      isStreaming: true,
      streamingMessageId: tempAiId,
    });

    const flushPendingDeltas = () => {
      if (!pendingDeltaBuffer) return;
      const chunk = pendingDeltaBuffer;
      pendingDeltaBuffer = '';
      set((state) => ({
        messages: state.messages.map((m) =>
          m.id === tempAiId || m.id === state.streamingMessageId
            ? { ...m, content: m.content + chunk }
            : m,
        ),
      }));
    };

    try {
      let currentAiId = tempAiId;
      await streamPost(
        `/chat/conversations/${convId}/regenerate`,
        { stream: true },
        {
          signal: abortController.signal,
          onEvent: (eventName, payload) => {
            if (eventName === 'status') {
              const phase = payload.phase;
              const detail =
                typeof payload.detail === 'string' ? payload.detail.trim() : '';
              if (
                phase === 'thinking' ||
                phase === 'searching_web' ||
                phase === 'analyzing' ||
                phase === 'preparing_todos'
              ) {
                set((state) => ({
                  thinkingPhase: phase,
                  thinkingSteps:
                    detail && !state.thinkingSteps.includes(detail)
                      ? [...state.thinkingSteps, detail]
                      : state.thinkingSteps,
                }));
              }
            } else if (eventName === 'delta') {
              const deltaText = String(payload.text ?? '');
              if (!deltaText) return;
              const currentPhase = get().thinkingPhase;
              if (
                currentPhase === 'thinking' ||
                currentPhase === 'searching_web' ||
                currentPhase === 'analyzing'
              ) {
                set({ thinkingPhase: null, thinkingSteps: [] });
              }
              pendingDeltaBuffer += deltaText;
              if (!deltaFlushTimer) {
                deltaFlushTimer = setTimeout(() => {
                  deltaFlushTimer = null;
                  flushPendingDeltas();
                }, 50);
              }
            } else if (eventName === 'action') {
              if (deltaFlushTimer) {
                clearTimeout(deltaFlushTimer);
                deltaFlushTimer = null;
              }
              flushPendingDeltas();
              const realId = String(payload.messageId ?? currentAiId);
              const nextAction: ChatMessageActionMeta =
                payload.type === 'manage_todos'
                  ? {
                      type: 'manage_todos',
                      status: 'pending',
                      operations: (payload.operations ?? []) as TodoOperationItem[],
                    }
                  : {
                      type: 'propose_todos',
                      status: 'pending',
                      todos: (payload.todos ?? []) as ProposedTodoItem[],
                    };
              currentAiId = realId;
              set((state) => ({
                thinkingPhase: null,
                thinkingSteps: [],
                streamingMessageId: realId,
                messages: state.messages.map((m) =>
                  m.id === tempAiId || m.id === realId
                    ? {
                        ...m,
                        id: realId,
                        meta: {
                          ...m.meta,
                          action: nextAction,
                        },
                      }
                    : m,
                ),
              }));
            } else if (eventName === 'sources') {
              const realId = String(payload.messageId ?? currentAiId);
              const sources = (payload.sources ?? []) as WebSourceItem[];
              currentAiId = realId;
              if (sources.length > 0) {
                set((state) => ({
                  messages: state.messages.map((m) =>
                    m.id === tempAiId || m.id === realId
                      ? {
                          ...m,
                          id: realId,
                          meta: {
                            ...m.meta,
                            sources,
                          },
                        }
                      : m,
                  ),
                }));
              }
            } else if (eventName === 'done') {
              if (deltaFlushTimer) {
                clearTimeout(deltaFlushTimer);
                deltaFlushTimer = null;
              }
              flushPendingDeltas();
              const realId = String(payload.assistantMessageId ?? currentAiId);
              set((state) => ({
                thinkingPhase: null,
                isStreaming: false,
                streamingMessageId: null,
                messages: state.messages.map((m) =>
                  m.id === tempAiId || m.id === realId ? { ...m, id: realId } : m,
                ),
              }));
            } else if (eventName === 'error') {
              clearStreamThrottle();
              set({
                thinkingPhase: null,
                isStreaming: false,
                streamingMessageId: null,
                errorMessage: String(
                  payload.message ?? 'Gagal mengulang jawaban AI.',
                ),
              });
            }
          },
        },
      );
    } catch (err) {
      if (!abortController.signal.aborted) {
        set({
          errorMessage:
            err instanceof ApiError ? err.message : 'Gagal mengulang jawaban.',
        });
      }
    } finally {
      if (deltaFlushTimer) {
        clearTimeout(deltaFlushTimer);
        deltaFlushTimer = null;
      }
      flushPendingDeltas();
      activeAbortController = null;
      set({
        thinkingPhase: null,
        isStreaming: false,
        streamingMessageId: null,
      });
    }
  },

  toggleLikeLocal: (messageId) => {
    set((state) => ({
      messages: state.messages.map((m) =>
        m.id === messageId ? { ...m, liked: !m.liked } : m,
      ),
    }));
  },

  deleteMessage: async (messageId) => {
    const previous = get().messages;
    set({ messages: previous.filter((m) => m.id !== messageId) });
    if (messageId.startsWith('temp-')) return;
    try {
      await apiDelete(`/chat/messages/${messageId}`);
    } catch {
      set({ messages: previous });
    }
  },

  renameConversation: async (conversationId, title) => {
    const trimmed = title.trim();
    if (!trimmed) return;
    const { data } = await apiPatch<ChatConversation>(
      `/chat/conversations/${conversationId}`,
      { title: trimmed },
    );
    set((state) => ({
      conversations: state.conversations.map((c) =>
        c.id === conversationId ? data : c,
      ),
      searchResults: state.searchResults.map((c) =>
        c.id === conversationId ? { ...c, title: data.title } : c,
      ),
    }));
  },

  togglePinConversation: async (conversationId, pinned) => {
    const { data } = await apiPatch<ChatConversation>(
      `/chat/conversations/${conversationId}`,
      { pinned },
    );
    set((state) => {
      const updated = state.conversations.map((c) =>
        c.id === conversationId ? data : c,
      );
      updated.sort((a, b) => {
        if (a.pinned && !b.pinned) return -1;
        if (!a.pinned && b.pinned) return 1;
        if (a.pinnedAt && b.pinnedAt) {
          return b.pinnedAt.localeCompare(a.pinnedAt);
        }
        return b.lastMessageAt.localeCompare(a.lastMessageAt);
      });
      return {
        conversations: updated,
        searchResults: state.searchResults.map((c) =>
          c.id === conversationId ? { ...c, pinned: data.pinned, pinnedAt: data.pinnedAt } : c,
        ),
      };
    });
  },

  deleteConversation: async (conversationId) => {
    const previous = get().conversations;
    const isActive = get().activeConversationId === conversationId;
    set((state) => ({
      conversations: previous.filter((c) => c.id !== conversationId),
      searchResults: state.searchResults.filter((c) => c.id !== conversationId),
      ...(isActive ? { activeConversationId: null, messages: [] } : {}),
    }));
    try {
      await apiDelete(`/chat/conversations/${conversationId}`);
    } catch (err) {
      set({ conversations: previous });
      throw err;
    }
  },

  confirmProposedTodos: async (messageId, selectedIndices) => {
    const prevTodosCount = useTodoStore.getState().todos.length;
    const { data } = await apiPost<{
      alreadySaved: boolean;
      status: 'saved';
      savedTodoIds: string[];
    }>(`/chat/messages/${messageId}/action/confirm`, {
      selected: selectedIndices,
    });

    set((state) => ({
      messages: state.messages.map((m) =>
        m.id === messageId && m.meta?.action
          ? {
              ...m,
              meta: {
                ...m.meta,
                action: {
                  ...m.meta.action,
                  status: 'saved',
                  savedTodoIds: data.savedTodoIds,
                },
              },
            }
          : m,
      ),
    }));

    await useTodoStore.getState().fetchTodos();
    const uiState = useUiStore.getState();
    void syncReminders({
      force: true,
      reminderTasksEnabled: uiState.reminderTasksEnabled,
      reminderDigestEnabled: uiState.reminderDigestEnabled,
    });

    const shouldPromptNotification =
      prevTodosCount === 0 && !uiState.hasAskedNotificationPermission;

    return {
      savedCount: data.savedTodoIds.length,
      shouldPromptNotification,
    };
  },

  dismissProposedTodos: async (messageId) => {
    await apiPost(`/chat/messages/${messageId}/action/dismiss`);
    set((state) => ({
      messages: state.messages.map((m) =>
        m.id === messageId && m.meta?.action
          ? {
              ...m,
              meta: {
                ...m.meta,
                action: {
                  ...m.meta.action,
                  status: 'dismissed',
                },
              },
            }
          : m,
      ),
    }));
  },

  triggerPriorityAnalysis: async () => {
    get().stopGenerating();
    set({
      activeConversationId: 'local-analysis',
      thinkingPhase: 'thinking',
      isStreaming: true,
      errorMessage: null,
      messages: [
        {
          id: `ana-u-${Date.now()}`,
          conversationId: 'local-analysis',
          role: 'user',
          content: 'Analisis prioritas tugasku hari ini dan buatkan jadwal waktunya.',
          createdAt: new Date().toISOString(),
        },
      ],
    });

    try {
      const { data } = await apiPost<AnalyzeApiResult>('/todos/analyze', {
        apply: true,
      });

      const todosById = new Map(
        useTodoStore.getState().todos.map((t) => [t.id, t]),
      );

      const priorities: PriorityItem[] = data.ordered.map((item) => ({
        todoId: item.todoId,
        rank: item.rank,
        level: mapPriorityLevel(item.priority),
        title: todosById.get(item.todoId)?.title ?? 'Tugas',
        reason: item.reason,
        suggestedSlot: item.suggestedSlot,
      }));

      set((state) => ({
        thinkingPhase: null,
        isStreaming: false,
        messages: [
          ...state.messages,
          {
            id: `ana-a-${Date.now()}`,
            conversationId: 'local-analysis',
            role: 'assistant',
            content: '',
            createdAt: new Date().toISOString(),
            priorities,
            prioritySummary: data.encouragement,
          },
        ],
      }));

      void useTodoStore.getState().fetchTodos();
    } catch (err) {
      set({
        thinkingPhase: null,
        isStreaming: false,
        errorMessage:
          err instanceof ApiError
            ? err.message
            : 'Gagal menganalisis prioritas tugas.',
      });
    }
  },

  resetChat: () => {
    get().stopGenerating();
    set({
      conversations: [],
      searchResults: [],
      searchQuery: '',
      activeConversationId: null,
      messages: [],
      errorMessage: null,
    });
  },
}));
