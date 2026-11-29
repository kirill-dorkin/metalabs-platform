// Данные экрана с сервера: загрузка, «потяните вниз, чтобы обновить», обновление при возврате на экран.
// Без сети экран показывает последнее, что пришло (сохранено на телефоне), и пишет об этом — а не пустоту.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';

import { api, ApiError, errorText } from '@/lib/api';

const key = (path: string) => 'mlp.cache:' + path;

export function useData<T>(path: string) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState('');
  const [offline, setOffline] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const busy = useRef(false);

  const load = useCallback(async (pull = false) => {
    if (busy.current) return;
    busy.current = true; if (pull) setRefreshing(true);
    try {
      const d = await api<T>('GET', path);
      setData(d); setError(''); setOffline(false);
      AsyncStorage.setItem(key(path), JSON.stringify(d)).catch(() => {});
    } catch (e) {
      const saved = e instanceof ApiError && e.code === 'offline' ? await AsyncStorage.getItem(key(path)).catch(() => null) : null;
      if (saved) { setData((cur) => cur ?? JSON.parse(saved)); setOffline(true); setError(''); }
      else setError(errorText(e));
    } finally { busy.current = false; setRefreshing(false); }
  }, [path]);

  useFocusEffect(useCallback(() => { load(); }, [load]));
  return { data, setData, error, offline, refreshing, refresh: () => load(true) };
}

// выход из аккаунта: сохранённые данные прошлого ученика с телефона убираются
export async function clearCache() {
  const keys = (await AsyncStorage.getAllKeys()).filter((k) => k.startsWith('mlp.cache:'));
  if (keys.length) await AsyncStorage.multiRemove(keys);
}
