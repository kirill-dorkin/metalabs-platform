// «Уведомления» в «Я»: время напоминания (или не напоминать), вызовы на батл (по умолчанию выключены: соревновательные
// уведомления только по желанию), пауза на неделю. Что и когда отправить, решает сервер по правилам SPEC.md §7.28.
import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, ScrollView, Switch, View } from 'react-native';

import { errorText } from '@/lib/api';
import { enablePush, getPrefs, setPrefs, type Prefs } from '@/lib/push';
import { Button, Card, R, T, usePalette } from '@/theme';

const TIMES = ['08:00', '12:00', '15:00', '17:00', '18:00', '19:00', '20:00'];

export function PushSettings() {
  const p = usePalette();
  const [prefs, set] = useState<Prefs | null>(null);
  const [err, setErr] = useState('');
  const [openedAt] = useState(() => Date.now()); // «пауза ещё идёт» — по времени открытия экрана, рендер без часов
  useFocusEffect(useCallback(() => { getPrefs().then(set, () => {}); }, []));

  const save = async (patch: Parameters<typeof setPrefs>[0]) => {
    setErr('');
    try {
      if (!prefs?.devices && (patch.remindAt || patch.battles) && !(await enablePush())) { setErr('Уведомления выключены в настройках телефона'); return; }
      set(await setPrefs(patch));
    } catch (e) { setErr(errorText(e)); }
  };
  if (!prefs) return null;
  const paused = !!prefs.pausedUntil && prefs.pausedUntil > openedAt;

  return (
    <Card>
      <T tone="h2">Уведомления</T>
      <T tone="muted">Не больше одного в день и только если задание дня не сделано. С 21:00 до 08:00 тихо.</T>
      <T tone="small">Напоминать</T>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
        {[null, ...TIMES].map((t) => {
          const on = prefs.remindAt === t;
          return (
            <Pressable key={t ?? 'off'} accessibilityRole="button" accessibilityState={{ selected: on }} onPress={() => save({ remindAt: t })}
              style={{ minHeight: 44, paddingHorizontal: 14, borderRadius: R.ctl, justifyContent: 'center', backgroundColor: on ? p.brand : p.surface2 }}>
              <T color={on ? p.onBrand : p.ink}>{t ?? 'Не напоминать'}</T>
            </Pressable>
          );
        })}
      </ScrollView>
      <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: 52 }}>
        <T style={{ flex: 1 }}>Когда вызывают на батл</T>
        <Switch value={prefs.battles} onValueChange={(v) => save({ battles: v })} trackColor={{ true: p.brand }} accessibilityLabel="Уведомлять о вызовах на батл" />
      </View>
      <Button kind="plain" title={paused ? 'Снять паузу' : 'Пауза на неделю'} onPress={() => save({ pause: !paused })} />
      {err ? <T tone="muted" color={p.bad}>{err}</T> : null}
    </Card>
  );
}
