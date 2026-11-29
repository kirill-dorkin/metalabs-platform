// Данные экрана с сервера: загрузка, «потяните вниз, чтобы обновить», обновление при возврате на экран.
import { useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';

import { api, errorText } from '@/lib/api';

export function useData<T>(path: string) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const busy = useRef(false);

  const load = useCallback(async (pull = false) => {
    if (busy.current) return;
    busy.current = true; if (pull) setRefreshing(true);
    try { setData(await api<T>('GET', path)); setError(''); }
    catch (e) { setError(errorText(e)); }
    finally { busy.current = false; setRefreshing(false); }
  }, [path]);

  useFocusEffect(useCallback(() => { load(); }, [load]));
  return { data, setData, error, refreshing, refresh: () => load(true) };
}
