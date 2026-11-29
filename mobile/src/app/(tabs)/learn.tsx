// Тренировка: задание дня по одному упражнению (один фокус). Ответ проверяет сервер; после ответа внизу закреплённая
// панель с пояснением и «Дальше» — содержимое над ней не сдвигается. В конце «вспомнили N из M», а не «прочитано».
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { RefreshControl, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Code, Exercise, SUPPORTED } from '@/components/exercise';
import { api, errorText } from '@/lib/api';
import { enablePush, nearTime, setPrefs } from '@/lib/push';
import type { Answer, Item, Learn } from '@/lib/types';
import { useData } from '@/lib/use-data';
import { Button, Card, Offline, S, T, usePalette } from '@/theme';

// порядок видов: читать и предсказывать → собирать → писать (Xie и др. 2019); сервер сам выбирает упражнения
const ORDER = ['output', 'bug', 'choice', 'multi', 'pairs', 'order', 'gaps', 'indent', 'write'];

export default function LearnScreen() {
  const p = usePalette();
  const { data, setData, error, offline, refreshing, refresh } = useData<Learn>('/me/learn');
  const [answer, setAnswer] = useState<unknown>(null);
  const [complete, setComplete] = useState(false);
  const [result, setResult] = useState<Answer | null>(null);
  const [busy, setBusy] = useState(false);
  const [sendError, setSendError] = useState('');
  const [tally, setTally] = useState({ ok: 0, all: 0 });
  const [offer, setOffer] = useState(false); // «напомнить завтра?» — один раз, после первого сделанного задания

  const items = useMemo(() => (data?.today.items ?? []).filter((i) => SUPPORTED.has(i.type))
    .sort((a, b) => ORDER.indexOf(a.type) - ORDER.indexOf(b.type)), [data]);
  const item: Item | undefined = items[0]; // пока открыт результат, очередь не обновлена: на экране то же упражнение

  const check = async () => {
    if (!item) return;
    setBusy(true); setSendError('');
    try {
      const r = await api<Answer>('POST', '/me/learn/answer', { item: item.id, answer });
      setResult(r); setTally((t) => ({ ok: t.ok + (r.ok ? 1 : 0), all: t.all + 1 }));
      Haptics.notificationAsync(r.ok ? Haptics.NotificationFeedbackType.Success : Haptics.NotificationFeedbackType.Error).catch(() => {});
    } catch (e) { setSendError(errorText(e)); }
    finally { setBusy(false); }
  };
  const next = () => {
    if (result && data) setData({ ...data, summary: result.summary, today: result.today });
    setResult(null); setAnswer(null); setComplete(false);
    if (tally.all >= 1) AsyncStorage.getItem('mlp.pushAsked').then((v) => { if (!v) setOffer(true); }).catch(() => {});
  };
  const answerOffer = async (yes: boolean) => {
    setOffer(false); AsyncStorage.setItem('mlp.pushAsked', '1').catch(() => {});
    if (yes && (await enablePush().catch(() => false))) await setPrefs({ remindAt: nearTime() }).catch(() => {});
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: p.bg }} edges={['top']}>
      <ScrollView contentContainerStyle={{ padding: S.gutter, gap: 14, paddingBottom: 200 }} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} />}>
        <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' }}>
          <T tone="title">Тренировка</T>
          {data ? <T tone="small">{data.summary.confirmed} из {data.summary.total} навыков</T> : null}
        </View>
        {error && !data ? <T tone="muted" color={p.bad}>{error}</T> : null}
        <Offline on={offline} />

        {offer ? (
          <Card style={{ backgroundColor: p.brandSoft, borderColor: 'transparent' }}>
            <T tone="h2" color={p.onSoft}>Напомнить завтра в это же время?</T>
            <T color={p.onSoft}>Одно напоминание, только если задание дня ещё не сделано. Ночью и в дни уроков не беспокоим.</T>
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <Button kind="plain" style={{ flex: 1 }} title="Не надо" onPress={() => answerOffer(false)} />
              <Button style={{ flex: 1 }} title="Напомнить" onPress={() => answerOffer(true)} />
            </View>
          </Card>
        ) : null}

        {data && !item ? (
          <Card>
            <T tone="h2">{tally.all ? `Вспомнили ${tally.ok} из ${tally.all}` : 'На сегодня всё'}</T>
            <T tone="muted">{data.today.more ? 'Остальное движок оставил на следующие дни: так лучше запоминается.' : 'Новые упражнения появятся после следующего урока.'}</T>
            {data.today.more ? <Button kind="plain" title="Ещё немного" onPress={async () => { try { setData(await api<Learn>('GET', '/me/learn?more=1')); setTally({ ok: 0, all: 0 }); } catch (e) { setSendError(errorText(e)); } }} /> : null}
          </Card>
        ) : null}

        {item ? (
          <View key={item.id} style={{ gap: 14 }}>
            <T tone="small">{item.skillTitle}{item.why ? ` · ${item.why}` : ''}</T>
            {item.text ? <T tone="h2">{item.text}</T> : null}
            {item.code && item.type !== 'bug' && item.type !== 'gaps' ? <Code>{item.code}</Code> : null}
            <Exercise item={item} locked={!!result || busy} onChange={(a, c) => { setAnswer(a); setComplete(c); }} />
          </View>
        ) : null}
      </ScrollView>

      {item ? (
        <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, padding: S.gutter, paddingBottom: S.gutter + 6, gap: 10,
          backgroundColor: result ? (result.ok ? p.goodSoft : p.badSoft) : p.bg, borderTopWidth: 1, borderColor: p.line, minHeight: 150 }}>
          {result ? (
            <>
              <T tone="h2" color={result.ok ? p.good : p.bad}>{result.ok ? 'Верно' : 'Не совсем'}</T>
              {result.explain ? <T>{result.explain}</T> : null}
              {!result.ok && result.right !== undefined ? <T tone="muted">Правильно: {Array.isArray(result.right) ? result.right.join(' ') : String(result.right)}</T> : null}
              <View style={{ flexDirection: 'row', gap: 10 }}>
                {!result.ok && result.where ? <Button kind="plain" style={{ flex: 1 }} title="Где объясняли" onPress={() => router.push({ pathname: '/web', params: { path: result.where!.path, title: result.where!.name } })} /> : null}
                <Button style={{ flex: 1 }} title="Дальше" onPress={next} />
              </View>
            </>
          ) : (
            <>
              <T tone="muted" color={p.bad} style={{ minHeight: 20 }}>{sendError}</T>
              <Button title="Проверить" busy={busy} disabled={!complete} onPress={check} />
            </>
          )}
        </View>
      ) : null}
    </SafeAreaView>
  );
}

