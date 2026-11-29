// Вход ученика: личная ссылка (из QR-кода, перехода по ссылке или вставки) → ключ устройства в защищённом хранилище.
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';

import * as Device from 'expo-device';

import { api, appVersion, deviceId, session } from '@/lib/api';
import { clearCache } from '@/lib/use-data';

type State = { ready: boolean; signedIn: boolean; updateRequired: string | null };
type Ctx = State & { signIn: (link: string) => Promise<string>; signOut: () => Promise<void> };

const SessionCtx = createContext<Ctx | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
  const [s, set] = useState<State>({ ready: false, signedIn: false, updateRequired: null });

  useEffect(() => {
    session.onSignedOut(() => set((p) => ({ ...p, signedIn: false })));
    session.onUpdateRequired((v) => set((p) => ({ ...p, updateRequired: v ?? '' })));
    session.load().then((t) => set((p) => ({ ...p, ready: true, signedIn: !!t })));
  }, []);

  const signIn = useCallback(async (link: string) => {
    const label = [Device.modelName, Device.osName && Device.osName + ' ' + Device.osVersion, appVersion].filter(Boolean).join(' · ');
    const r = await api<{ token: string; student: { name: string } }>('POST', '/auth/student', { link: link.trim(), device: await deviceId(), label });
    await session.save(r.token);
    set((p) => ({ ...p, signedIn: true }));
    return r.student.name;
  }, []);

  const signOut = useCallback(async () => {
    await api('DELETE', '/auth/session').catch(() => { /* ключ всё равно удаляем на телефоне */ });
    await session.clear();
    await clearCache().catch(() => {});
    set((p) => ({ ...p, signedIn: false }));
  }, []);

  return <SessionCtx.Provider value={{ ...s, signIn, signOut }}>{children}</SessionCtx.Provider>;
}

export function useSession() {
  const c = useContext(SessionCtx);
  if (!c) throw new Error('useSession вне SessionProvider');
  return c;
}
