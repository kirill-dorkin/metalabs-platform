// ═══ Готовый файл, НЕ трогаем ═══
// Единая точка входа: компоненты импортируют только отсюда — import { api } from "../api".
// Без VITE_API_URL работает учебный сервер в браузере, с ним — ваш API (блок 4).
// Компонентам всё равно, какой сервер: функции и типы одинаковые.

import { fakeApi, setToken as setFakeToken } from "./fake";
import { httpApi, setToken as setHttpToken } from "./http";

export const isFake = !import.meta.env.VITE_API_URL;

export const api = isFake ? fakeApi : httpApi;

// Токен входа: после login() — setToken(session.token), при выходе — setToken(null)
export function setToken(token: string | null) {
  setFakeToken(token);
  setHttpToken(token);
}

export * from "./types";
