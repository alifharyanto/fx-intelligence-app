import { create } from 'zustand';
import { ApiError, apiDelete, apiGet, apiPatch, apiPost } from '@/services/api';
import {
  cancelTodoReminders,
  scheduleRemindersSyncDebounced,
} from '@/services/notifications';
import { useUiStore } from '@/store/uiStore';
import { TodoCategoryItem, TodoFilterTab, TodoItem, TodoStatus } from '@/types';

export interface SaveTodoInput {
  title: string;
  description?: string | null;
  deadline: string | null;
  deadlineHasTime: boolean;
  category: string;
}

interface TodoState {
  todos: TodoItem[];
  categories: TodoCategoryItem[];
  activeTab: TodoFilterTab;
  categoryFilter: string;
  isLoading: boolean;
  isCategoriesLoading: boolean;
  error: string | null;

  setActiveTab: (tab: TodoFilterTab) => void;
  setCategoryFilter: (category: string) => void;
  fetchTodos: () => Promise<void>;
  fetchCategories: () => Promise<void>;
  createTodo: (input: SaveTodoInput) => Promise<TodoItem>;
  updateTodo: (id: string, input: Partial<SaveTodoInput> & { status?: TodoStatus }) => Promise<TodoItem>;
  toggleTodo: (id: string) => Promise<void>;
  deleteTodo: (id: string) => Promise<void>;
  createCategory: (name: string) => Promise<{ created: boolean; category: TodoCategoryItem }>;
  deleteCategory: (id: string) => Promise<void>;
  resetTodos: () => void;
}

function triggerReminderDebounce() {
  scheduleRemindersSyncDebounced(() => {
    const state = useUiStore.getState();
    return {
      reminderTasksEnabled: state.reminderTasksEnabled,
      reminderDigestEnabled: state.reminderDigestEnabled,
    };
  });
}

export const useTodoStore = create<TodoState>((set, get) => ({
  todos: [],
  categories: [],
  activeTab: 'semua',
  categoryFilter: 'Semua',
  isLoading: false,
  isCategoriesLoading: false,
  error: null,

  setActiveTab: (activeTab) => {
    set({ activeTab });
    void get().fetchTodos();
  },

  setCategoryFilter: (categoryFilter) => {
    set({ categoryFilter });
  },

  fetchTodos: async () => {
    set({ isLoading: true, error: null });
    try {
      const tab = get().activeTab;
      const { data } = await apiGet<TodoItem[]>(`/todos?tab=${tab}&limit=100`);
      set({ todos: data, isLoading: false });
    } catch (err) {
      const message =
        err instanceof ApiError
          ? err.message
          : 'Gagal memuat daftar tugas.';
      set({ isLoading: false, error: message });
    }
  },

  fetchCategories: async () => {
    set({ isCategoriesLoading: true });
    try {
      const { data } = await apiGet<TodoCategoryItem[]>('/todo-categories');
      set({ categories: data, isCategoriesLoading: false });
    } catch {
      set({ isCategoriesLoading: false });
    }
  },

  createTodo: async (input) => {
    const { data } = await apiPost<TodoItem>('/todos', {
      title: input.title.trim(),
      description: input.description ?? null,
      deadline: input.deadline,
      deadlineHasTime: input.deadline ? input.deadlineHasTime : false,
      category: input.category || 'Pribadi',
    });

    set((state) => ({
      todos: [data, ...state.todos],
    }));

    triggerReminderDebounce();
    return data;
  },

  updateTodo: async (id, input) => {
    const { data } = await apiPatch<TodoItem>(`/todos/${id}`, input);
    set((state) => ({
      todos: state.todos.map((item) => (item.id === id ? data : item)),
    }));
    if (data.status === 'selesai') {
      void cancelTodoReminders(id);
    }
    triggerReminderDebounce();
    return data;
  },

  toggleTodo: async (id) => {
    const previous = get().todos;
    // Optimistic update
    set({
      todos: previous.map((item) =>
        item.id === id
          ? {
              ...item,
              status: item.status === 'selesai' ? 'belum' : 'selesai',
              completedAt:
                item.status === 'selesai' ? null : new Date().toISOString(),
            }
          : item,
      ),
    });

    try {
      const { data } = await apiPatch<TodoItem>(`/todos/${id}/toggle`);
      set((state) => ({
        todos: state.todos.map((item) => (item.id === id ? data : item)),
      }));
      if (data.status === 'selesai') {
        void cancelTodoReminders(id);
      }
      triggerReminderDebounce();
    } catch (err) {
      set({ todos: previous });
      throw err;
    }
  },

  deleteTodo: async (id) => {
    const previous = get().todos;
    set({
      todos: previous.filter((item) => item.id !== id),
    });

    try {
      await apiDelete(`/todos/${id}`);
      void cancelTodoReminders(id);
      triggerReminderDebounce();
    } catch (err) {
      set({ todos: previous });
      throw err;
    }
  },

  createCategory: async (name) => {
    try {
      const { data } = await apiPost<TodoCategoryItem>('/todo-categories', {
        name: name.trim(),
      });
      set((state) => ({
        categories: [...state.categories, data],
      }));
      return { created: true, category: data };
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        await get().fetchCategories();
        const found = get().categories.find(
          (c) => c.name.toLowerCase() === name.trim().toLowerCase(),
        );
        if (found) {
          return { created: false, category: found };
        }
      }
      throw err;
    }
  },

  deleteCategory: async (id) => {
    const previous = get().categories;
    const removed = previous.find((c) => c.id === id);
    set({
      categories: previous.filter((c) => c.id !== id),
      categoryFilter:
        removed && get().categoryFilter === removed.name
          ? 'Semua'
          : get().categoryFilter,
    });
    try {
      await apiDelete(`/todo-categories/${id}`);
    } catch (err) {
      set({ categories: previous });
      throw err;
    }
  },

  resetTodos: () =>
    set({
      todos: [],
      categories: [],
      activeTab: 'semua',
      categoryFilter: 'Semua',
      error: null,
    }),
}));
