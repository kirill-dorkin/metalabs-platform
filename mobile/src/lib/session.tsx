// Вход приложения. Ученик входит в кабинет на странице сайта (код ученика или личная ссылка, web/me/enter.js); кабинет сообщает
// приложению свой ключ, и приложение один раз меняет его на ключ устройства (POST /auth/student, docs/APP-API.md). Ключ устройства
// нужен только для уведомлений и напоминаний: сам кабинет работает и без него.
import * as Device from 'expo-device';
import * as SecureStore from 'expo-secure-store';
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';

import { api, appVersion, deviceId, session } from '@/lib/api';

const KEY_LINK = 'mlp.link'; // по какому ключу кабинета выдан ключ устройства: сменился ученик или ссылка — входим заново

type State = { ready: boolean; signedIn: boolean; updateRequired: string | null };
type Ctx = State & { link: (k: string) => Promise<void>; signOut: () => Promise<void> };

const SessionCtx = createContext<Ctx | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
  const [s, set] = useState<State>({ ready: false, signedIn: false, updateRequired: null });

  useEffect(() => {
    session.onSignedOut(() => set((p) => ({ ...p, signedIn: false })));
    session.onUpdateRequired((v) => set((p) => ({ ...p, updateRequired: v ?? '' })));
    session.load().then((t) => set((p) => ({ ...p, ready: true, signedIn: !!t })));
  }, []);

  const link = useCallback(async (k: string) => {
    if ((await session.load()) && (await SecureStore.getItemAsync(KEY_LINK)) === k) return;
    const label = [Device.modelName, Device.osName && Device.osName + ' ' + Device.osVersion, appVersion].filter(Boolean).join(' · ');
    const r = await api<{ token: string }>('POST', '/auth/student', { link: k, device: await deviceId(), label });
    await session.save(r.token);
    await SecureStore.setItemAsync(KEY_LINK, k);
    set((p) => ({ ...p, signedIn: true }));
  }, []);

  const signOut = useCallback(async () => {
    await api('DELETE', '/auth/session').catch(() => { /* ключ всё равно удаляем на телефоне */ });
    await session.clear();
    await SecureStore.deleteItemAsync(KEY_LINK);
    set((p) => ({ ...p, signedIn: false }));
  }, []);

  return <SessionCtx.Provider value={{ ...s, link, signOut }}>{children}</SessionCtx.Provider>;
}

export function useSession() {
  const c = useContext(SessionCtx);
  if (!c) throw new Error('useSession вне SessionProvider');
  return c;
}
