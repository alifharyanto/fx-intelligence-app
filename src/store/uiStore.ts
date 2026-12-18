import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Localization from 'expo-localization';
import { create } from 'zustand';
import { ColorPalette, getTheme } from '@/constants/theme';
import {
  apiDelete,
  apiGet,
  apiPatch,
  apiPost,
  clearAuthTokens,
  getStoredAccessToken,
  getStoredRefreshToken,
  saveAuthTokens,
  setAuthExpiredHandler,
} from '@/services/api';
import {
  cancelAllAppReminders,
  requestNotificationPermission,
  syncReminders,
} from '@/services/notifications';
import {
  AiPersonalization,
  ThemeMode,
  UserProfile,
} from '@/types';

const THEME_STORAGE_KEY = '@fx/theme-mode';
const REMINDER_TASKS_KEY = '@fx/reminder-tasks-enabled';
const REMINDER_DIGEST_KEY = '@fx/reminder-digest-enabled';
const ASKED_PERM_KEY = '@fx/asked-notification-permission';
const AI_PERSONALIZATION_KEY = '@fx/ai-personalization';

export const DEFAULT_AI_PERSONALIZATION: AiPersonalization = {
  aiName: 'FX Intelligence',
  languageStyle: 'seimbang',
  emojiLevel: 'tidak_ada',
  customPrompt: '',
  importedMemory: '',
};

interface BackendUserPayload {
  id: string;
  email: string;
  fullName: string;
  avatarUrl?: string | null;
  hasPassword?: boolean;
  hasGoogleLinked?: boolean;
  timezone: string;
}

function mapUser(u: BackendUserPayload): UserProfile {
  return {
    id: u.id,
    name: u.fullName,
    email: u.email,
    avatarUrl: u.avatarUrl ?? null,
    hasPassword: u.hasPassword,
    hasGoogleLinked: u.hasGoogleLinked,
    timezone: u.timezone || 'Asia/Jakarta',
  };
}

function getDeviceTimezone(): string | null {
  try {
    const cal = Localization.getCalendars()[0];
    return cal?.timeZone ?? null;
  } catch {
    return null;
  }
}

async function syncDeviceTimezoneIfNeeded(currentUserTz: string): Promise<string> {
  const deviceTz = getDeviceTimezone();
  if (!deviceTz || deviceTz === currentUserTz) {
    return currentUserTz;
  }
  try {
    const { data } = await apiPatch<{ user: BackendUserPayload }>('/users/me', {
      timezone: deviceTz,
    });
    return data.user.timezone;
  } catch {
    return currentUserTz;
  }
}

interface UiState {
  theme: ThemeMode;
  isHydrated: boolean;
  isAuthenticated: boolean;
  user: UserProfile;
  reminderTasksEnabled: boolean;
  reminderDigestEnabled: boolean;
  hasAskedNotificationPermission: boolean;
  highlightedTodoId: string | null;
  aiPersonalization: AiPersonalization;

  hydrateApp: () => Promise<void>;
  setTheme: (theme: ThemeMode) => void;
  toggleTheme: () => void;

  loginWithEmail: (email: string, password: string) => Promise<void>;
  registerWithEmail: (fullName: string, email: string, password: string) => Promise<void>;
  updateProfileName: (name: string) => Promise<void>;
  fetchPersonalization: () => Promise<void>;
  savePersonalization: (patch: Partial<AiPersonalization>) => Promise<AiPersonalization>;
  resetPersonalization: () => Promise<AiPersonalization>;
  logoutSession: () => Promise<void>;
  deleteAccount: (payload: { password?: string; confirm?: string }) => Promise<void>;

  setReminderTasksEnabled: (enabled: boolean) => void;
  setReminderDigestEnabled: (enabled: boolean) => void;
  markNotificationPermissionAsked: () => void;
  requestAndEnableReminders: () => Promise<boolean>;
  setHighlightedTodoId: (todoId: string | null) => void;
}

const EMPTY_USER: UserProfile = {
  id: '',
  name: 'Pengguna',
  email: '',
  timezone: 'Asia/Jakarta',
};

export const useUiStore = create<UiState>((set, get) => ({
  theme: 'dark',
  isHydrated: false,
  isAuthenticated: false,
  user: EMPTY_USER,
  reminderTasksEnabled: true,
  reminderDigestEnabled: true,
  hasAskedNotificationPermission: false,
  highlightedTodoId: null,
  aiPersonalization: DEFAULT_AI_PERSONALIZATION,

  hydrateApp: async () => {
    setAuthExpiredHandler(() => {
      set({
        isAuthenticated: false,
        user: EMPTY_USER,
        aiPersonalization: DEFAULT_AI_PERSONALIZATION,
      });
      void cancelAllAppReminders();
    });

    try {
      const [savedTheme, tasksPref, digestPref, askedPerm, savedPersonalization] =
        await Promise.all([
          AsyncStorage.getItem(THEME_STORAGE_KEY),
          AsyncStorage.getItem(REMINDER_TASKS_KEY),
          AsyncStorage.getItem(REMINDER_DIGEST_KEY),
          AsyncStorage.getItem(ASKED_PERM_KEY),
          AsyncStorage.getItem(AI_PERSONALIZATION_KEY),
        ]);

      if (savedTheme === 'dark' || savedTheme === 'light') {
        set({ theme: savedTheme });
      }
      if (tasksPref === 'false') set({ reminderTasksEnabled: false });
      if (digestPref === 'false') set({ reminderDigestEnabled: false });
      if (askedPerm === 'true') set({ hasAskedNotificationPermission: true });
      if (savedPersonalization) {
        const parsed = JSON.parse(savedPersonalization) as Partial<AiPersonalization>;
        set({
          aiPersonalization: {
            ...DEFAULT_AI_PERSONALIZATION,
            ...parsed,
          },
        });
      }
    } catch {
      // Abaikan error storage
    }

    try {
      const [accessToken, refreshToken] = await Promise.all([
        getStoredAccessToken(),
        getStoredRefreshToken(),
      ]);

      if (accessToken || refreshToken) {
        const { data } = await apiGet<{ user: BackendUserPayload }>('/users/me');
        const user = mapUser(data.user);
        const syncedTz = await syncDeviceTimezoneIfNeeded(user.timezone);
        set({
          isAuthenticated: true,
          user: { ...user, timezone: syncedTz },
        });
        void get().fetchPersonalization();
        void syncReminders({
          force: false,
          reminderTasksEnabled: get().reminderTasksEnabled,
          reminderDigestEnabled: get().reminderDigestEnabled,
        });
      }
    } catch {
      await clearAuthTokens();
      set({
        isAuthenticated: false,
        user: EMPTY_USER,
        aiPersonalization: DEFAULT_AI_PERSONALIZATION,
      });
    } finally {
      set({ isHydrated: true });
    }
  },

  setTheme: (theme) => {
    set({ theme });
    void AsyncStorage.setItem(THEME_STORAGE_KEY, theme).catch(() => {});
  },

  toggleTheme: () => {
    const next: ThemeMode = get().theme === 'dark' ? 'light' : 'dark';
    set({ theme: next });
    void AsyncStorage.setItem(THEME_STORAGE_KEY, next).catch(() => {});
  },

  loginWithEmail: async (email, password) => {
    const { data } = await apiPost<{
      user: BackendUserPayload;
      accessToken: string;
      refreshToken: string;
    }>('/auth/login', { email, password }, { auth: false });

    await saveAuthTokens(data.accessToken, data.refreshToken);
    const mapped = mapUser(data.user);
    const syncedTz = await syncDeviceTimezoneIfNeeded(mapped.timezone);

    set({
      isAuthenticated: true,
      user: { ...mapped, timezone: syncedTz },
    });

    void get().fetchPersonalization();
    void syncReminders({
      force: true,
      reminderTasksEnabled: get().reminderTasksEnabled,
      reminderDigestEnabled: get().reminderDigestEnabled,
    });
  },

  registerWithEmail: async (fullName, email, password) => {
    const { data } = await apiPost<{
      user: BackendUserPayload;
      accessToken: string;
      refreshToken: string;
    }>('/auth/register', { fullName, email, password }, { auth: false });

    await saveAuthTokens(data.accessToken, data.refreshToken);
    const mapped = mapUser(data.user);
    const syncedTz = await syncDeviceTimezoneIfNeeded(mapped.timezone);

    set({
      isAuthenticated: true,
      user: { ...mapped, timezone: syncedTz },
    });
    void get().fetchPersonalization();
  },

  updateProfileName: async (name) => {
    const trimmed = name.trim();
    if (!trimmed) return;
    const { data } = await apiPatch<{ user: BackendUserPayload }>('/users/me', {
      fullName: trimmed,
    });
    set({ user: mapUser(data.user) });
  },

  fetchPersonalization: async () => {
    try {
      const { data } = await apiGet<AiPersonalization>('/users/me/personalization');
      set({ aiPersonalization: data });
      void AsyncStorage.setItem(AI_PERSONALIZATION_KEY, JSON.stringify(data)).catch(
        () => {},
      );
    } catch {
      // Gunakan cache lokal jika offline
    }
  },

  savePersonalization: async (patch) => {
    const nextPayload: AiPersonalization = {
      ...get().aiPersonalization,
      ...patch,
      aiName:
        (patch.aiName ?? get().aiPersonalization.aiName).trim() ||
        DEFAULT_AI_PERSONALIZATION.aiName,
    };
    const { data } = await apiPatch<AiPersonalization>(
      '/users/me/personalization',
      nextPayload,
    );
    set({ aiPersonalization: data });
    void AsyncStorage.setItem(AI_PERSONALIZATION_KEY, JSON.stringify(data)).catch(
      () => {},
    );
    return data;
  },

  resetPersonalization: async () => {
    const { data } = await apiPatch<AiPersonalization>(
      '/users/me/personalization',
      DEFAULT_AI_PERSONALIZATION,
    );
    set({ aiPersonalization: data });
    void AsyncStorage.setItem(AI_PERSONALIZATION_KEY, JSON.stringify(data)).catch(
      () => {},
    );
    return data;
  },

  logoutSession: async () => {
    try {
      const refreshToken = await getStoredRefreshToken();
      if (refreshToken) {
        await apiPost('/auth/logout', { refreshToken }, { auth: false });
      }
    } catch {
      // Tetap lanjut bersihkan sesi lokal walau request gagal
    }
    await clearAuthTokens();
    await cancelAllAppReminders();
    void AsyncStorage.removeItem(AI_PERSONALIZATION_KEY).catch(() => {});
    set({
      isAuthenticated: false,
      user: EMPTY_USER,
      aiPersonalization: DEFAULT_AI_PERSONALIZATION,
    });
  },

  deleteAccount: async (payload) => {
    await apiDelete('/users/me', payload);
    await clearAuthTokens();
    await cancelAllAppReminders();
    void AsyncStorage.removeItem(AI_PERSONALIZATION_KEY).catch(() => {});
    set({
      isAuthenticated: false,
      user: EMPTY_USER,
      aiPersonalization: DEFAULT_AI_PERSONALIZATION,
    });
  },

  setReminderTasksEnabled: (enabled) => {
    set({ reminderTasksEnabled: enabled });
    void AsyncStorage.setItem(REMINDER_TASKS_KEY, String(enabled)).catch(() => {});
    void syncReminders({
      force: true,
      reminderTasksEnabled: enabled,
      reminderDigestEnabled: get().reminderDigestEnabled,
    });
  },

  setReminderDigestEnabled: (enabled) => {
    set({ reminderDigestEnabled: enabled });
    void AsyncStorage.setItem(REMINDER_DIGEST_KEY, String(enabled)).catch(() => {});
    void syncReminders({
      force: true,
      reminderTasksEnabled: get().reminderTasksEnabled,
      reminderDigestEnabled: enabled,
    });
  },

  markNotificationPermissionAsked: () => {
    set({ hasAskedNotificationPermission: true });
    void AsyncStorage.setItem(ASKED_PERM_KEY, 'true').catch(() => {});
  },

  requestAndEnableReminders: async () => {
    get().markNotificationPermissionAsked();
    const granted = await requestNotificationPermission();
    if (granted) {
      await syncReminders({
        force: true,
        reminderTasksEnabled: get().reminderTasksEnabled,
        reminderDigestEnabled: get().reminderDigestEnabled,
      });
    }
    return granted;
  },

  setHighlightedTodoId: (todoId) => set({ highlightedTodoId: todoId }),
}));

/**
 * Hook pembantu agar komponen langsung mendapatkan palet warna aktif sesuai tema.
 */
export function useThemeColors(): ColorPalette {
  const theme = useUiStore((state) => state.theme);
  return getTheme(theme);
}
