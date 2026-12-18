import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Device from 'expo-device';
import {
  AndroidImportance,
  cancelScheduledNotificationAsync,
  getAllScheduledNotificationsAsync,
  getPermissionsAsync,
  requestPermissionsAsync,
  scheduleNotificationAsync,
  SchedulableTriggerInputTypes,
  setNotificationChannelAsync,
  setNotificationHandler,
} from 'expo-notifications';
import { Platform } from 'react-native';
import { apiGet } from '@/services/api';
import { ReminderPlanItem } from '@/types';

const REMINDER_PREFIX = 'rem:';
const LAST_SYNC_KEY = '@fx/reminders-last-sync';
const MIN_FOREGROUND_SYNC_MS = 30 * 60 * 1000;
const MAX_SCHEDULED_NOTIFICATIONS = 50;

export const REMINDER_CHANNEL_ID = 'reminders';

// Handler notifikasi saat aplikasi sedang di foreground
setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

let debounceTimer: ReturnType<typeof setTimeout> | null = null;

export async function ensureReminderChannel(): Promise<void> {
  if (Platform.OS !== 'android') return;
  await setNotificationChannelAsync(REMINDER_CHANNEL_ID, {
    name: 'Pengingat Tugas',
    importance: AndroidImportance.HIGH,
    vibrationPattern: [0, 250, 150, 250],
    enableVibrate: true,
  });
}

export async function getNotificationPermissionStatus(): Promise<'granted' | 'denied' | 'undetermined'> {
  if (Platform.OS === 'web') return 'denied';
  const settings = await getPermissionsAsync();
  if (settings.granted) return 'granted';
  if (settings.canAskAgain === false) return 'denied';
  return 'undetermined';
}

export async function requestNotificationPermission(): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  if (!Device.isDevice && Platform.OS === 'ios') {
    // Simulator iOS tetap mengizinkan API lokal di sebagian besar versi
  }
  await ensureReminderChannel();
  const current = await getPermissionsAsync();
  if (current.granted) return true;
  const requested = await requestPermissionsAsync();
  return requested.granted;
}

/**
 * Membatalkan seluruh notifikasi terjadwal milik aplikasi (awalan identifier "rem:").
 */
export async function cancelAllAppReminders(): Promise<void> {
  if (Platform.OS === 'web') return;
  try {
    const scheduled = await getAllScheduledNotificationsAsync();
    const targets = scheduled.filter((item) =>
      item.identifier.startsWith(REMINDER_PREFIX),
    );
    await Promise.all(
      targets.map((item) =>
        cancelScheduledNotificationAsync(item.identifier).catch(() => {}),
      ),
    );
  } catch {
    // Abaikan jika gagal di web/lingkungan tertentu
  }
}

/**
 * Membatalkan notifikasi milik todo tertentu segera saat todo ditandai selesai atau dihapus.
 */
export async function cancelTodoReminders(todoId: string): Promise<void> {
  if (Platform.OS === 'web') return;
  try {
    const scheduled = await getAllScheduledNotificationsAsync();
    const targets = scheduled.filter(
      (item) =>
        item.identifier.startsWith(REMINDER_PREFIX) &&
        (item.identifier.includes(todoId) ||
          (item.content.data as { todoId?: string } | undefined)?.todoId === todoId),
    );
    await Promise.all(
      targets.map((item) =>
        cancelScheduledNotificationAsync(item.identifier).catch(() => {}),
      ),
    );
  } catch {
    // Abaikan
  }
}

export interface SyncRemindersOptions {
  force?: boolean;
  reminderTasksEnabled?: boolean;
  reminderDigestEnabled?: boolean;
}

/**
 * Menyelaraskan jadwal notifikasi lokal dari GET /reminders/plan (maks 50 item terdekat).
 */
export async function syncReminders(options: SyncRemindersOptions = {}): Promise<void> {
  if (Platform.OS === 'web') return;

  const perm = await getNotificationPermissionStatus();
  if (perm !== 'granted') return;

  if (!options.force) {
    try {
      const lastRaw = await AsyncStorage.getItem(LAST_SYNC_KEY);
      if (lastRaw) {
        const elapsed = Date.now() - Number(lastRaw);
        if (!Number.isNaN(elapsed) && elapsed < MIN_FOREGROUND_SYNC_MS) {
          return;
        }
      }
    } catch {
      // Lanjut sync
    }
  }

  const tasksEnabled = options.reminderTasksEnabled ?? true;
  const digestEnabled = options.reminderDigestEnabled ?? true;

  try {
    await ensureReminderChannel();
    const { data } = await apiGet<{ items: ReminderPlanItem[] }>('/reminders/plan?days=7');
    const nowMs = Date.now();

    const filtered = (data.items ?? [])
      .filter((item) => {
        const isDigest =
          item.kind === 'digest_morning' || item.kind === 'digest_evening';
        if (isDigest && !digestEnabled) return false;
        if (!isDigest && !tasksEnabled) return false;
        const fireMs = new Date(item.fireAt).getTime();
        return !Number.isNaN(fireMs) && fireMs > nowMs + 5000;
      })
      .slice(0, MAX_SCHEDULED_NOTIFICATIONS);

    await cancelAllAppReminders();

    for (const item of filtered) {
      const fireDate = new Date(item.fireAt);
      await scheduleNotificationAsync({
        identifier: `${REMINDER_PREFIX}${item.id}`,
        content: {
          title: item.title,
          body: item.body,
          sound: true,
          data: {
            todoId: item.todoId,
            kind: item.kind,
          },
        },
        trigger: {
          type: SchedulableTriggerInputTypes.DATE,
          date: fireDate,
          channelId: Platform.OS === 'android' ? REMINDER_CHANNEL_ID : undefined,
        },
      });
    }

    await AsyncStorage.setItem(LAST_SYNC_KEY, String(Date.now())).catch(() => {});
  } catch {
    // Jangan ganggu alur UI jika sinkronisasi notifikasi gagal sementara
  }
}

/**
 * Debounce 2 detik setelah tambah/ubah/hapus/selesai todo sebelum syncReminders(force: true).
 */
export function scheduleRemindersSyncDebounced(
  getFlags: () => { reminderTasksEnabled: boolean; reminderDigestEnabled: boolean },
): void {
  if (debounceTimer) {
    clearTimeout(debounceTimer);
  }
  debounceTimer = setTimeout(() => {
    debounceTimer = null;
    const flags = getFlags();
    void syncReminders({
      force: true,
      reminderTasksEnabled: flags.reminderTasksEnabled,
      reminderDigestEnabled: flags.reminderDigestEnabled,
    });
  }, 2000);
}
