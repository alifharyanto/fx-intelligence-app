import Constants from 'expo-constants';
import { fetch as expoFetch } from 'expo/fetch';
import { Platform } from 'react-native';
export type ApiTargetMode = 'auto' | 'local' | 'production';
export type ResolvedApiTarget = 'local' | 'production';
export const API_TARGET: ApiTargetMode =
  parseTargetMode(process.env.EXPO_PUBLIC_API_TARGET) ?? 'auto';
export const API_ENDPOINTS: Record<ResolvedApiTarget, string> = {
  local: 'http://localhost:3000',
  production: 'https://fxdev-fxintelligence.vercel.app',
};

const DEFAULT_LOCAL_URL = 'http://localhost:3000';
const API_PREFIX = '/api/v1';
const DEFAULT_HTTP_TIMEOUT_MS = 12_000;

function parseTargetMode(raw: string | undefined): ApiTargetMode | null {
  const value = raw?.trim().toLowerCase();
  if (value === 'auto' || value === 'local' || value === 'production') {
    return value;
  }
  return null;
}

/**
 * Menormalkan base URL agar tidak ada trailing slash atau dobel prefix /api/v1.
 */
export function normalizeBaseUrl(rawUrl: string): string {
  const trimmed = rawUrl.trim().replace(/\/+$/, '');
  if (trimmed.toLowerCase().endsWith(API_PREFIX)) {
    return trimmed.slice(0, -API_PREFIX.length);
  }
  return trimmed;
}

function isLocalHostname(url: string): boolean {
  const lower = url.toLowerCase();
  return (
    lower.includes('://localhost') ||
    lower.includes('://127.0.0.1') ||
    lower.includes('://10.0.2.2')
  );
}

/**
 * Menentukan target aktif saat ini ('local' atau 'production').
 */
export function getApiTarget(): ResolvedApiTarget {
  if (API_TARGET === 'local' || API_TARGET === 'production') {
    return API_TARGET;
  }
  return typeof __DEV__ !== 'undefined' && __DEV__ ? 'local' : 'production';
}

function isIpv4Address(host: string): boolean {
  return /^\d{1,3}(\.\d{1,3}){3}$/.test(host);
}

function resolveLocalUrlForPlatform(url: string): string {
  if (Platform.OS === 'web') return url;
  if (!/\/\/(localhost|127\.0\.0\.1)(:|\/|$)/i.test(url)) return url;

  const hostUri = Constants.expoConfig?.hostUri;
  const metroHost = hostUri ? hostUri.split(':')[0]?.trim() : '';

  if (
    metroHost &&
    metroHost !== 'localhost' &&
    metroHost !== '127.0.0.1' &&
    isIpv4Address(metroHost)
  ) {
    return url.replace(/\/\/(localhost|127\.0\.0\.1)/i, `//${metroHost}`);
  }

  if (Platform.OS === 'android') {
    return url.replace(/\/\/(localhost|127\.0\.0\.1)/i, '//10.0.2.2');
  }

  return url;
}

/**
 * Mengambil base URL backend aktif berdasarkan target ('local' vs 'production').
 */
export function getApiBaseUrl(): string {
  const target = getApiTarget();
  const manualLocal = normalizeBaseUrl(API_ENDPOINTS.local);
  const manualProd = normalizeBaseUrl(API_ENDPOINTS.production);

  const envLocal = normalizeBaseUrl(process.env.EXPO_PUBLIC_API_URL_LOCAL ?? '');
  const envProd = normalizeBaseUrl(process.env.EXPO_PUBLIC_API_URL_PROD ?? '');
  const envShared = normalizeBaseUrl(process.env.EXPO_PUBLIC_API_URL ?? '');

  if (target === 'production') {
    if (manualProd) return manualProd;
    if (envProd) return envProd;
    if (envShared && !isLocalHostname(envShared)) return envShared;
    if (envShared) return resolveLocalUrlForPlatform(envShared);
    if (manualLocal) return resolveLocalUrlForPlatform(manualLocal);
    return resolveLocalUrlForPlatform(DEFAULT_LOCAL_URL);
  }

  const localUrl = manualLocal || envLocal || envShared || DEFAULT_LOCAL_URL;
  return resolveLocalUrlForPlatform(localUrl);
}

/**
 * Mengambil X-Client-Key opsional untuk request mobile tanpa header Origin.
 */
export function getClientKey(): string {
  return (process.env.EXPO_PUBLIC_CLIENT_KEY ?? '').trim();
}

/**
 * Menyusun URL endpoint lengkap ke /api/v1/...
 */
export function buildApiUrl(path: string): string {
  if (/^https?:\/\//i.test(path)) {
    return path;
  }
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  return `${getApiBaseUrl()}${API_PREFIX}${normalizedPath}`;
}

function mergeDefaultHeaders(
  headers?: HeadersInit,
): Record<string, string> {
  const merged: Record<string, string> = {};

  if (headers instanceof Headers) {
    headers.forEach((value, key) => {
      merged[key] = value;
    });
  } else if (Array.isArray(headers)) {
    for (const [key, value] of headers) {
      merged[key] = value;
    }
  } else if (headers) {
    Object.assign(merged, headers);
  }

  const clientKey = getClientKey();
  if (clientKey && !merged['X-Client-Key']) {
    merged['X-Client-Key'] = clientKey;
  }

  return merged;
}

/**
 * Wrapper HTTP standar untuk request JSON biasa dengan batas waktu (default 12 detik).
 */
export async function httpFetch(
  path: string,
  init: RequestInit & { timeoutMs?: number } = {},
): Promise<Response> {
  const { timeoutMs = DEFAULT_HTTP_TIMEOUT_MS, signal, ...restInit } = init;
  const controller = new AbortController();
  const onCallerAbort = () => controller.abort();

  if (signal) {
    if (signal.aborted) {
      controller.abort();
    } else {
      signal.addEventListener('abort', onCallerAbort, { once: true });
    }
  }

  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(buildApiUrl(path), {
      ...restInit,
      headers: mergeDefaultHeaders(restInit.headers),
      signal: controller.signal,
    });
  } finally {
    clearTimeout(timer);
    if (signal) {
      signal.removeEventListener('abort', onCallerAbort);
    }
  }
}

type ExpoFetchInit = Parameters<typeof expoFetch>[1];
type ExpoFetchResponse = Awaited<ReturnType<typeof expoFetch>>;

/**
 * Wrapper HTTP streaming SSE menggunakan expo/fetch.
 */
export async function httpStreamFetch(
  path: string,
  init: Omit<NonNullable<ExpoFetchInit>, 'headers'> & {
    headers?: Record<string, string>;
  } = {},
): Promise<ExpoFetchResponse> {
  return expoFetch(buildApiUrl(path), {
    ...init,
    headers: mergeDefaultHeaders(init.headers),
  });
}

export type HttpMethod = 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';

function jsonMethodRequest(
  method: HttpMethod,
  path: string,
  body?: unknown,
  headers?: Record<string, string>,
): Promise<Response> {
  const hasBody = body !== undefined;
  return httpFetch(path, {
    method,
    headers: {
      ...(hasBody ? { 'Content-Type': 'application/json' } : {}),
      ...headers,
    },
    body: hasBody ? JSON.stringify(body) : undefined,
  });
}

/**
 * Handler request siap pakai berdasarkan method HTTP (menggunakan base URL lokal/production aktif).
 */
export const http = {
  get: (path: string, headers?: Record<string, string>) =>
    jsonMethodRequest('GET', path, undefined, headers),
  post: (path: string, body?: unknown, headers?: Record<string, string>) =>
    jsonMethodRequest('POST', path, body, headers),
  patch: (path: string, body?: unknown, headers?: Record<string, string>) =>
    jsonMethodRequest('PATCH', path, body, headers),
  put: (path: string, body?: unknown, headers?: Record<string, string>) =>
    jsonMethodRequest('PUT', path, body, headers),
  delete: (path: string, body?: unknown, headers?: Record<string, string>) =>
    jsonMethodRequest('DELETE', path, body, headers),
  stream: (
    path: string,
    body?: unknown,
    options?: { headers?: Record<string, string>; signal?: AbortSignal },
  ) =>
    httpStreamFetch(path, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'text/event-stream',
        ...options?.headers,
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal: options?.signal,
    }),
};

/**
 * Informasi ringkas konfigurasi endpoint aktif (berguna untuk layar debug / /dev).
 */
export function getHttpConfigSummary(): {
  mode: ApiTargetMode;
  activeTarget: ResolvedApiTarget;
  baseUrl: string;
} {
  return {
    mode: API_TARGET,
    activeTarget: getApiTarget(),
    baseUrl: getApiBaseUrl(),
  };
}
