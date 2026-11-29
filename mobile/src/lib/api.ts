// Связь с сервером платформы по договору docs/APP-API.md: ключ устройства в заголовке, сборка в X-App-*,
// отказ разбираем по полю code, а не по русскому тексту.
import * as Application from 'expo-application';
import * as Crypto from 'expo-crypto';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

// сервер: сайт школы; для просмотра с ноутбука до выкладки — EXPO_PUBLIC_SITE=http://<адрес ноутбука>:3300 npx expo start
export const SITE = (process.env.EXPO_PUBLIC_SITE || 'https://metalabs-platform.vercel.app').replace(/\/$/, '');
// свой ли адрес: сравнение источника целиком (схема, домен, порт), а не начала строки — «…vercel.app.evil.com» не наш
export const ORIGIN = new URL(SITE).origin;
export const isOurs = (u: string) => { try { return new URL(u).origin === ORIGIN; } catch { return false; } };
const KEY_TOKEN = 'mlp.token';
const KEY_DEVICE = 'mlp.device';

export const appVersion = Application.nativeApplicationVersion ?? '1.0.0';
export const platform = Platform.OS === 'ios' ? 'ios' : 'android';

export class ApiError extends Error {
  constructor(public status: number, public code: string, message: string, public field?: string, public extra: Record<string, unknown> = {}) {
    super(message);
  }
}

let token: string | null = null;
let onSignedOut: (() => void) | null = null;
let onUpdateRequired: ((minVersion?: string) => void) | null = null;

export const session = {
  async load() { token = await SecureStore.getItemAsync(KEY_TOKEN); return token; },
  async save(t: string) { token = t; await SecureStore.setItemAsync(KEY_TOKEN, t); },
  async clear() { token = null; await SecureStore.deleteItemAsync(KEY_TOKEN); },
  onSignedOut(fn: () => void) { onSignedOut = fn; },
  onUpdateRequired(fn: (minVersion?: string) => void) { onUpdateRequired = fn; },
};

// номер устройства придумывается один раз и хранится: тот же номер уходит на урок, поэтому ученика узнают без кода
export async function deviceId() {
  let id = await SecureStore.getItemAsync(KEY_DEVICE);
  if (!id) { id = Crypto.randomUUID(); await SecureStore.setItemAsync(KEY_DEVICE, id); }
  return id;
}

export async function api<T>(method: string, path: string, body?: unknown): Promise<T> {
  let r: Response;
  try {
    r = await fetch(SITE + '/api/app/v1' + path, {
      method,
      headers: {
        Accept: 'application/json',
        'X-App-Platform': platform,
        'X-App-Version': appVersion,
        ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: 'Bearer ' + token } : {}),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError(0, 'offline', 'Нет связи с интернетом');
  }
  const data = await r.json().catch(() => ({}));
  if (r.ok) return data as T;
  const code = String(data.code || (r.status === 401 ? 'unauthorized' : r.status >= 500 ? 'server_error' : 'bad_request'));
  if (code === 'unauthorized' && token) { await session.clear(); onSignedOut?.(); }
  if (code === 'app_update_required') onUpdateRequired?.(data.minVersion);
  throw new ApiError(r.status, code, data.error || 'Сервер не ответил', data.field, data);
}

export function errorText(e: unknown) {
  return e instanceof ApiError ? e.message : 'Что-то пошло не так. Попробуйте ещё раз';
}
