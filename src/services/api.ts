import { getApiBaseUrl, httpFetch, httpStreamFetch } from '@/lib/http';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

const ACCESS_TOKEN_KEY = 'fx_access_token';
const REFRESH_TOKEN_KEY = 'fx_refresh_token';

// Cache token di memori (dipakai juga di Web karena localStorage/sessionStorage dilarang)
let memoryAccessToken: string | null = null;
let memoryRefreshToken: string | null = null;
let refreshInFlight: Promise<string | null> | null = null;
let onAuthExpiredCallback: (() => void) | null = null;

export class ApiError extends Error {
  public readonly status: number;
  public readonly code: string;
  public readonly details?: Record<string, string[]>;

  constructor(
    status: number,
    code: string,
    message: string,
    details?: Record<string, string[]>,
  ) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export function setAuthExpiredHandler(cb: (() => void) | null): void {
  onAuthExpiredCallback = cb;
}

async function readStorageItem(key: string): Promise<string | null> {
  if (Platform.OS === 'web') {
    return key === ACCESS_TOKEN_KEY ? memoryAccessToken : memoryRefreshToken;
  }
  try {
    return await SecureStore.getItemAsync(key);
  } catch {
    return null;
  }
}

async function writeStorageItem(key: string, value: string): Promise<void> {
  if (key === ACCESS_TOKEN_KEY) memoryAccessToken = value;
  if (key === REFRESH_TOKEN_KEY) memoryRefreshToken = value;
  if (Platform.OS === 'web') return;
  try {
    await SecureStore.setItemAsync(key, value);
  } catch {
    // Abaikan error SecureStore jika tidak tersedia
  }
}

async function removeStorageItem(key: string): Promise<void> {
  if (key === ACCESS_TOKEN_KEY) memoryAccessToken = null;
  if (key === REFRESH_TOKEN_KEY) memoryRefreshToken = null;
  if (Platform.OS === 'web') return;
  try {
    await SecureStore.deleteItemAsync(key);
  } catch {
    // Abaikan
  }
}

export async function saveAuthTokens(
  accessToken: string,
  refreshToken: string,
): Promise<void> {
  await Promise.all([
    writeStorageItem(ACCESS_TOKEN_KEY, accessToken),
    writeStorageItem(REFRESH_TOKEN_KEY, refreshToken),
  ]);
}

export async function clearAuthTokens(): Promise<void> {
  await Promise.all([
    removeStorageItem(ACCESS_TOKEN_KEY),
    removeStorageItem(REFRESH_TOKEN_KEY),
  ]);
}

export async function getStoredAccessToken(): Promise<string | null> {
  if (memoryAccessToken) return memoryAccessToken;
  memoryAccessToken = await readStorageItem(ACCESS_TOKEN_KEY);
  return memoryAccessToken;
}

export async function getStoredRefreshToken(): Promise<string | null> {
  if (memoryRefreshToken) return memoryRefreshToken;
  memoryRefreshToken = await readStorageItem(REFRESH_TOKEN_KEY);
  return memoryRefreshToken;
}

function buildHeaders(
  accessToken: string | null,
  hasBody: boolean,
): Record<string, string> {
  const headers: Record<string, string> = {};
  if (hasBody) {
    headers['Content-Type'] = 'application/json';
  }
  if (accessToken) {
    headers.Authorization = `Bearer ${accessToken}`;
  }
  return headers;
}

interface ApiRawResponse<T> {
  success: boolean;
  data?: T;
  meta?: Record<string, unknown>;
  error?: {
    code?: string;
    message?: string;
    details?: Record<string, string[]>;
  };
}

/**
 * Single-flight refresh token: satu request refresh saja untuk banyak request paralel yang kena 401.
 */
async function refreshAccessTokenSingleFlight(): Promise<string | null> {
  if (refreshInFlight) {
    return refreshInFlight;
  }

  refreshInFlight = (async () => {
    try {
      const currentRefresh = await getStoredRefreshToken();
      if (!currentRefresh) {
        await clearAuthTokens();
        onAuthExpiredCallback?.();
        return null;
      }

      const res = await httpFetch('/auth/refresh', {
        method: 'POST',
        headers: buildHeaders(null, true),
        body: JSON.stringify({ refreshToken: currentRefresh }),
      });

      const json = (await res.json()) as ApiRawResponse<{
        accessToken: string;
        refreshToken: string;
      }>;

      if (!res.ok || !json.success || !json.data) {
        await clearAuthTokens();
        onAuthExpiredCallback?.();
        return null;
      }

      await saveAuthTokens(json.data.accessToken, json.data.refreshToken);
      return json.data.accessToken;
    } catch {
      return null;
    } finally {
      refreshInFlight = null;
    }
  })();

  return refreshInFlight;
}

async function requestJson<T>(
  method: 'GET' | 'POST' | 'PATCH' | 'DELETE',
  path: string,
  body?: unknown,
  options?: { auth?: boolean; retryOn401?: boolean },
): Promise<{ data: T; meta?: Record<string, unknown> }> {
  const useAuth = options?.auth !== false;
  const allowRetry = options?.retryOn401 !== false;
  const token = useAuth ? await getStoredAccessToken() : null;
  const hasBody = body !== undefined;

  let res: Response;
  try {
    res = await httpFetch(path, {
      method,
      headers: buildHeaders(token, hasBody),
      body: hasBody ? JSON.stringify(body) : undefined,
    });
  } catch (err) {
    const isTimeout = err instanceof Error && err.name === 'AbortError';
    const baseHint =
      typeof __DEV__ !== 'undefined' && __DEV__
        ? ` (${getApiBaseUrl()})`
        : '';
    throw new ApiError(
      0,
      isTimeout ? 'REQUEST_TIMEOUT' : 'NETWORK_ERROR',
      isTimeout
        ? `Koneksi ke server terlalu lama${baseHint}. Pastikan server aktif atau Firewall tidak memblokir port.`
        : `Tidak dapat terhubung ke server${baseHint}. Periksa koneksi internet atau URL API.`,
    );
  }

  if (res.status === 401 && useAuth && allowRetry) {
    const newAccessToken = await refreshAccessTokenSingleFlight();
    if (newAccessToken) {
      return requestJson<T>(method, path, body, {
        auth: true,
        retryOn401: false,
      });
    }
  }

  let parsed: ApiRawResponse<T> | null = null;
  try {
    parsed = (await res.json()) as ApiRawResponse<T>;
  } catch {
    throw new ApiError(
      res.status,
      'INVALID_RESPONSE',
      'Server mengembalikan respons yang tidak dapat dibaca.',
    );
  }

  if (!res.ok || !parsed.success) {
    throw new ApiError(
      res.status,
      parsed.error?.code ?? 'REQUEST_FAILED',
      parsed.error?.message ?? 'Permintaan gagal diproses.',
      parsed.error?.details,
    );
  }

  return {
    data: parsed.data as T,
    meta: parsed.meta,
  };
}

export async function apiGet<T>(
  path: string,
  options?: { auth?: boolean },
): Promise<{ data: T; meta?: Record<string, unknown> }> {
  return requestJson<T>('GET', path, undefined, options);
}

export async function apiPost<T>(
  path: string,
  body?: unknown,
  options?: { auth?: boolean },
): Promise<{ data: T; meta?: Record<string, unknown> }> {
  return requestJson<T>('POST', path, body, options);
}

export async function apiPatch<T>(
  path: string,
  body?: unknown,
  options?: { auth?: boolean },
): Promise<{ data: T; meta?: Record<string, unknown> }> {
  return requestJson<T>('PATCH', path, body, options);
}

export async function apiDelete<T>(
  path: string,
  body?: unknown,
  options?: { auth?: boolean },
): Promise<{ data: T; meta?: Record<string, unknown> }> {
  return requestJson<T>('DELETE', path, body, options);
}

export interface SseEventHandlers {
  onEvent: (event: string, data: Record<string, unknown>) => void;
  signal?: AbortSignal;
}

/**
 * Parser SSE manual menggunakan expo/fetch (mendukung stream di Expo SDK 58).
 */
export async function streamPost(
  path: string,
  body: unknown,
  handlers: SseEventHandlers,
  retryOn401 = true,
): Promise<void> {
  const token = await getStoredAccessToken();
  const headers: Record<string, string> = {
    ...buildHeaders(token, true),
    Accept: 'text/event-stream',
  };

  let res: Awaited<ReturnType<typeof httpStreamFetch>>;
  try {
    res = await httpStreamFetch(path, {
      method: 'POST',
      headers,
      body: JSON.stringify(body),
      signal: handlers.signal,
    });
  } catch (err) {
    if (handlers.signal?.aborted) return;
    throw new ApiError(
      0,
      'NETWORK_ERROR',
      err instanceof Error ? err.message : 'Gagal terhubung ke server AI.',
    );
  }

  if (res.status === 401 && retryOn401) {
    const freshToken = await refreshAccessTokenSingleFlight();
    if (freshToken) {
      return streamPost(path, body, handlers, false);
    }
  }

  if (!res.ok) {
    let errBody: ApiRawResponse<unknown> | null = null;
    try {
      errBody = (await res.json()) as ApiRawResponse<unknown>;
    } catch {
      errBody = null;
    }
    throw new ApiError(
      res.status,
      errBody?.error?.code ?? 'STREAM_FAILED',
      errBody?.error?.message ?? 'Gagal memulai streaming respons AI.',
      errBody?.error?.details,
    );
  }

  const processEventBlock = (block: string) => {
    const lines = block.split(/\r?\n/);
    let eventName = 'message';
    const dataParts: string[] = [];

    for (const line of lines) {
      if (line.startsWith('event:')) {
        eventName = line.slice('event:'.length).trim();
      } else if (line.startsWith('data:')) {
        dataParts.push(line.slice('data:'.length).trim());
      }
    }

    if (dataParts.length === 0) return;
    const rawData = dataParts.join('\n');
    try {
      const parsed = JSON.parse(rawData) as Record<string, unknown>;
      handlers.onEvent(eventName, parsed);
    } catch {
      handlers.onEvent(eventName, { text: rawData });
    }
  };

  if (!res.body) {
    const fullText = await res.text();
    const blocks = fullText.split(/\r?\n\r?\n/);
    for (const block of blocks) {
      if (block.trim()) processEventBlock(block);
    }
    return;
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';

  try {
    while (true) {
      if (handlers.signal?.aborted) {
        await reader.cancel().catch(() => {});
        break;
      }

      const { value, done } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const parts = buffer.split(/\r?\n\r?\n/);
      buffer = parts.pop() ?? '';

      for (const block of parts) {
        if (block.trim()) {
          processEventBlock(block);
        }
      }
    }

    if (buffer.trim()) {
      processEventBlock(buffer);
    }
  } catch (err) {
    if (handlers.signal?.aborted) return;
    throw err;
  }
}
