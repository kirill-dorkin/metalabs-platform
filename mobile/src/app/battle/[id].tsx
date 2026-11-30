// Игра в дуэли: вопрос за вопросом. Таймера на экране нет: время считает сервер и решает только при равенстве верных.
// После ответа — «Верно» или «Не совсем» с объяснением (батл это повторение), потом следующий вопрос; в конце итог.
import * as Haptics from 'expo-haptics';
import { Stack, router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { Code, Exercise } from '@/components/exercise';
import { api, errorText } from '@/lib/api';
import type { Item } from '@/lib/types';
import { Button, Card, S, T, usePalette } from '@/theme';

type Q = { n: number; of: number; item: Item & { skillTitle: string } };
type Duel = { opponent: { name: string }; me: { right: number } | null; them: { right?: number } | null; result: 'win' | 'loss' | 'draw' | null; questions: number };
type Step = { question?: Q; duel?: Duel };
type Res = Step & { ok: boolean; right?: unknown; explain?: string };

export default function BattlePlay() {
  const p = usePalette();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [step, setStep] = useState<Step | null>(null);
  const [answer, setAnswer] = useState<unknown>(null);
  const [complete, setComplete] = useState(false);
  const [res, setRes] = useState<Res | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  useEffect(() => { api<Step>('POST', `/me/battles/${id}/play`).then(setStep, (e) => setErr(errorText(e))); }, [id]);

  const send = async () => {
    if (!step?.question) return;
    setBusy(true); setErr('');
    try {
      const r = await api<Res>('POST', `/me/battles/${id}/answer`, { item: step.question.item.id, answer });
      setRes(r);
      Haptics.notificationAsync(r.ok ? Haptics.NotificationFeedbackType.Success : Haptics.NotificationFeedbackType.Error).catch(() => {});
    } catch (e) { setErr(errorText(e)); }
    finally { setBusy(false); }
  };
  const next = () => { if (res) setStep({ question: res.question, duel: res.duel }); setRes(null); setAnswer(null); setComplete(false); };

  const q = step?.question, duel = !q ? step?.duel : null;
  const insets = useSafeAreaInsets(); // панель прижата к низу поверх отступа SafeAreaView: системную полосу Android учитываем сами
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: p.bg }} edges={['bottom']}>
      <Stack.Screen options={{ headerShown: true, title: q ? `Вопрос ${q.n} из ${q.of}` : 'Батл', headerBackTitle: 'Батлы' }} />
      <ScrollView contentContainerStyle={{ padding: S.gutter, gap: 14, paddingBottom: 200 }}>
        {err ? <T tone="muted" color={p.bad}>{err}</T> : null}
        {q ? (
          <View key={q.item.id} style={{ gap: 14 }}>
            <T tone="small">{q.item.skillTitle}</T>
            {q.item.text ? <T tone="h2">{q.item.text}</T> : null}
            {q.item.code && q.item.type !== 'bug' && q.item.type !== 'gaps' ? <Code>{q.item.code}</Code> : null}
            <Exercise item={q.item} locked={!!res || busy} onChange={(a, c) => { setAnswer(a); setComplete(c); }} />
          </View>
        ) : null}
        {duel ? (
          <Card style={{ gap: 12 }}>
            <T tone="h2">{duel.result === 'win' ? 'Победа' : duel.result === 'draw' ? 'Ничья' : duel.result === 'loss' ? `${duel.opponent.name} в этот раз впереди` : 'Ваша игра сыграна'}</T>
            <T tone="num" color={p.brandText}>{duel.me?.right ?? 0} из {duel.questions}</T>
            <T tone="muted">{duel.them?.right !== undefined ? `У соперника ${duel.them.right} из ${duel.questions}.` : `Результат увидите, когда ${duel.opponent.name} сыграет.`} Каждый ответ засчитан в тренировку.</T>
            <Button title="К батлам" onPress={() => router.back()} />
          </Card>
        ) : null}
      </ScrollView>

      {q ? (
        <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, padding: S.gutter, paddingBottom: S.gutter + insets.bottom, gap: 10, minHeight: 150,
          backgroundColor: res ? (res.ok ? p.goodSoft : p.badSoft) : p.bg, borderTopWidth: 1, borderColor: p.line }}>
          {res ? (
            <>
              <T tone="h2" color={res.ok ? p.good : p.bad}>{res.ok ? 'Верно' : 'Не совсем'}</T>
              {res.explain ? <T>{res.explain}</T> : null}
              {!res.ok && res.right !== undefined ? <T tone="muted">Правильно: {Array.isArray(res.right) ? res.right.join(' ') : String(res.right)}</T> : null}
              <Button title={res.question ? 'Следующий вопрос' : 'Итог'} onPress={next} />
            </>
          ) : (
            <Button title="Ответить" busy={busy} disabled={!complete} onPress={send} />
          )}
        </View>
      ) : null}
    </SafeAreaView>
  );
}
