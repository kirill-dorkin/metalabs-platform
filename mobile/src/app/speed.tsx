// «Скорость кода»: набрать кусок кода из пройденного, соперник — свой рекорд (server/services/speed.js, SPEC.md §7.28).
// Время пошло с первой буквы; верно набранное загорается зелёным, ошибка — красным; отступы в начале строк не важны.
// Вставка (сразу много знаков) не засчитывается: это тренировка руки, а не буфера обмена.
import * as Haptics from 'expo-haptics';
import { Stack } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ScrollView, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { api, errorText } from '@/lib/api';
import { Button, Card, mono, R, S, T, usePalette } from '@/theme';
import { Colors } from '@/theme/colors'; // окно кода тёмное в обеих темах

type Next = { snippet: { id: string; lesson: string; code: string }; record: { phone: number | null }; accuracy: number };
type Res = { wpm: number; accuracy: number; counted: boolean; why: string | null; record: number | null; newRecord: boolean };
const norm = (s: string) => s.replace(/\r/g, '').split('\n').map((l) => l.replace(/^\s+/, '')).join('\n');

export default function Speed() {
  const p = usePalette();
  const [n, setN] = useState<Next | null>(null);
  const [typed, setTyped] = useState('');
  const [res, setRes] = useState<Res | null>(null);
  const [err, setErr] = useState('');
  const start = useRef(0), pasted = useRef(false);

  const fetchNext = () => api<Next>('GET', '/me/speed').then(setN, (e) => setErr(errorText(e)));
  const load = () => { setRes(null); setTyped(''); start.current = 0; pasted.current = false; fetchNext(); };
  useEffect(() => { fetchNext(); }, []); // первый кусок один раз при открытии

  const finish = async (text: string) => {
    if (!n || !start.current) return;
    try { const r = await api<Res>('POST', '/me/speed', { snippet: n.snippet.id, typed: text, ms: Date.now() - start.current, device: 'phone', pasted: pasted.current }); setRes(r); Haptics.notificationAsync(r.newRecord ? Haptics.NotificationFeedbackType.Success : Haptics.NotificationFeedbackType.Warning).catch(() => {}); }
    catch (e) { setErr(errorText(e)); }
  };
  const change = (t: string) => {
    if (res) return;
    if (!start.current && t) start.current = Date.now();
    if (t.length - typed.length > 8) pasted.current = true; // сразу много знаков — вставка
    setTyped(t);
    if (n && norm(t).length >= norm(n.snippet.code).length) finish(t);
  };

  const want = n ? norm(n.snippet.code) : '', got = norm(typed);
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: p.bg }} edges={['bottom']}>
      <Stack.Screen options={{ headerShown: true, title: 'Скорость кода', headerBackTitle: 'Батлы' }} />
      <ScrollView contentContainerStyle={{ padding: S.gutter, gap: 14 }} keyboardShouldPersistTaps="handled">
        {err ? <T tone="muted" color={p.bad}>{err}</T> : null}
        {n ? (
          <>
            <T tone="muted">Наберите код. Время пошло с первой буквы. Засчитывается от {Math.round(n.accuracy * 100)}% точности; соперник — ваш рекорд{n.record.phone ? `: ${n.record.phone} слов в минуту` : ''}.</T>
            <View style={{ backgroundColor: p.code, borderRadius: R.ctl, padding: 14 }}>
              <Text style={{ fontFamily: mono, fontSize: 16, lineHeight: 24 }}>
                {[...want].map((ch, i) => (
                  <Text key={i} style={{ color: i < got.length ? (got[i] === ch ? Colors.dark.good : Colors.dark.bad) : Colors.dark.soft, textDecorationLine: i === got.length ? 'underline' : 'none' }}>{ch}</Text>
                ))}
              </Text>
            </View>
            <TextInput value={typed} onChangeText={change} editable={!res} multiline autoFocus autoCapitalize="none" autoCorrect={false} spellCheck={false}
              accessibilityLabel="Набор кода" placeholder="Печатайте здесь" placeholderTextColor={p.muted}
              style={{ minHeight: 120, textAlignVertical: 'top', fontFamily: mono, fontSize: 16, color: p.ink, backgroundColor: p.surface, borderRadius: R.ctl, borderWidth: 1.5, borderColor: p.line2, padding: 12 }} />
            {!res ? <Button kind="plain" title="Готово" disabled={!typed} onPress={() => finish(typed)} /> : null}
          </>
        ) : null}
        {res ? (
          <Card>
            <T tone="h2">{res.newRecord ? 'Новый рекорд!' : res.counted ? 'Засчитано' : 'Не засчитано'}</T>
            <T tone="num" color={p.brandText}>{res.wpm} слов/мин</T>
            <T tone="muted">{res.why ?? `Точность ${Math.round(res.accuracy * 100)}%.${res.record && !res.newRecord ? ` Рекорд: ${res.record}.` : ''}`}</T>
            <Button title="Ещё код" onPress={load} />
          </Card>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}
