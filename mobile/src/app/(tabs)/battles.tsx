// «Батлы»: дуэль за сутки с одноклассником (server/services/battles.js, SPEC.md §7.28). Батл это повторение в игре:
// без таймера на экране (решают верные ответы, время только при равенстве), без оценок; поражение — спокойными словами.
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, RefreshControl, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { api, errorText } from '@/lib/api';
import { plural } from '@/lib/ru';
import type { Learn, RatingRow } from '@/lib/types';
import { useData } from '@/lib/use-data';
import { Button, Card, Offline, R, S, T, usePalette } from '@/theme';

type Duel = {
  id: string; mine: 'sent' | 'received'; opponent: { id: string; name: string }; status: string; expiresAt: number; questions: number;
  me: { finished: boolean; right: number } | null; them: { right?: number; finished?: boolean } | null; result: 'win' | 'loss' | 'draw' | null;
};
type Home = { open: boolean; why: string | null; questions: number; opponents: { id: string; name: string; free: boolean; suggested: boolean }[]; toPlay: Duel[]; waiting: Duel[]; done: Duel[] };

const hoursLeft = (at: number) => Math.max(1, Math.round((at - Date.now()) / 3600e3));
const play = (id: string) => router.push({ pathname: '/battle/[id]', params: { id } });

export default function Battles() {
  const p = usePalette();
  const { data: h, error, offline, refreshing, refresh } = useData<Home>('/me/battles');
  const learn = useData<Learn>('/me/learn');
  const rating = learn.data?.game.rating;
  const [all, setAll] = useState(false);
  const [busy, setBusy] = useState('');
  const [err, setErr] = useState('');

  const challenge = async (opponent: string) => {
    setBusy(opponent); setErr('');
    try { const r = await api<{ id: string }>('POST', '/me/battles', { opponent }); play(r.id); }
    catch (e) { setErr(errorText(e)); }
    finally { setBusy(''); }
  };
  const decline = async (id: string) => { try { await api('POST', `/me/battles/${id}/decline`); refresh(); } catch (e) { setErr(errorText(e)); } };

  // ближайшие по уровню; если таких нет — сразу вся группа, а не пустая карточка
  const near = h ? h.opponents.filter((o) => o.suggested) : [];
  const people = h ? (all || !near.length ? h.opponents : near) : [];

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: p.bg }} edges={['top']}>
      <ScrollView contentContainerStyle={{ padding: S.gutter, gap: 14 }} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} />}>
        <T tone="title">Батлы</T>
        {error && !h ? <T tone="muted" color={p.bad}>{error}</T> : null}
        <Offline on={offline} />
        {h && !h.open ? <Card><T tone="h2">Скоро</T><T tone="muted">{h.why}</T></Card> : null}

        {h?.toPlay.map((d) => (
          <Card key={d.id} style={{ backgroundColor: p.brandSoft, borderColor: 'transparent' }}>
            <T tone="small" color={p.onSoft}>{d.mine === 'received' ? 'Вас вызвали' : 'Ваш вызов'} · осталось {hoursLeft(d.expiresAt)} {plural(hoursLeft(d.expiresAt), 'час', 'часа', 'часов')}</T>
            <T tone="h2" color={p.onSoft}>{d.opponent.name}</T>
            <T color={p.onSoft}>{d.questions} {plural(d.questions, 'вопрос', 'вопроса', 'вопросов')} по пройденным темам. Побеждает больше верных ответов.</T>
            <View style={{ flexDirection: 'row', gap: 10 }}>
              {d.mine === 'received' && !d.me ? <Button kind="plain" style={{ flex: 1 }} title="Не сейчас" onPress={() => decline(d.id)} /> : null}
              <Button style={{ flex: 1 }} title={d.me ? 'Продолжить' : 'Играть'} onPress={() => play(d.id)} />
            </View>
          </Card>
        ))}

        <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <View style={{ flex: 1, gap: 4 }}>
            <T tone="h2">Скорость кода</T>
            <T tone="muted">Набрать код из пройденного. Соперник — ваш рекорд.</T>
          </View>
          <Button kind="plain" title="Начать" onPress={() => router.push('/speed')} />
        </Card>

        {h?.open ? (
          <Card>
            <T tone="h2">Вызвать одноклассника</T>
            <T tone="muted">{h.questions} вопросов, у каждого свои сутки на игру. Сначала те, кто сейчас примерно на вашем уровне.</T>
            <View style={{ gap: 8 }}>
              {people.map((o) => (
                <View key={o.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 52 }}>
                  <T style={{ flex: 1 }} color={o.free ? p.ink : p.muted}>{o.name}</T>
                  <Button kind="plain" title={o.free ? 'Вызвать' : 'Уже сегодня'} disabled={!o.free} busy={busy === o.id} onPress={() => challenge(o.id)} />
                </View>
              ))}
            </View>
            {near.length > 0 && near.length < h.opponents.length ? (
              <Pressable accessibilityRole="button" onPress={() => setAll(!all)} style={{ minHeight: 44, justifyContent: 'center' }}>
                <T tone="small" color={p.brandText}>{all ? 'Только ближайшие по уровню' : 'Вся группа'}</T>
              </Pressable>
            ) : null}
          </Card>
        ) : null}
        {err ? <T tone="muted" color={p.bad}>{err}</T> : null}

        {rating ? (
          <Card>
            <T tone="h2">Лига недели</T>
            {rating.on ? (
              <>
                <T tone="muted">Очки за старание: новые подтверждённые навыки и шаги практики за неделю. С понедельника все с нуля.</T>
                {[...(rating.top ?? []), ...(rating.near ?? [])].map((r: RatingRow) => (
                  <View key={r.place} style={{ flexDirection: 'row', gap: 10, minHeight: 36, alignItems: 'center' }}>
                    <T tone="small" style={{ width: 28 }}>{r.place}</T>
                    <T style={{ flex: 1, fontWeight: r.me ? '700' : '400' }}>{r.me ? 'Вы' : r.name}</T>
                    <T tone="small" color={r.me ? p.brandText : p.muted}>{r.score}</T>
                  </View>
                ))}
              </>
            ) : (
              <T tone="muted">{rating.few ? 'Лига начнётся, когда в ней будут хотя бы четверо из группы.' : 'Вы не участвуете в лиге.'}</T>
            )}
            <Pressable accessibilityRole="button" style={{ minHeight: 44, justifyContent: 'center' }}
              onPress={async () => { try { await api('POST', '/me/learn/rating', { on: !(rating.on || rating.few) }); learn.refresh(); } catch (e) { setErr(errorText(e)); } }}>
              <T tone="small" color={p.brandText}>{rating.on || rating.few ? 'Не участвовать в лиге' : 'Участвовать в лиге'}</T>
            </Pressable>
          </Card>
        ) : null}

        {h?.waiting.length ? (
          <View style={{ gap: 8 }}>
            <T tone="small">Ждём соперника</T>
            {h.waiting.map((d) => (
              <Row key={d.id} left={d.opponent.name} right={`у вас ${d.me?.right ?? 0} из ${d.questions}`} />
            ))}
          </View>
        ) : null}

        {h?.done.length ? (
          <View style={{ gap: 8 }}>
            <T tone="small">Итоги за неделю</T>
            {h.done.map((d) => (
              <Row key={d.id} left={d.opponent.name}
                right={d.status === 'expired' ? 'не успели сыграть' : d.result === 'win' ? `победа ${d.me?.right}:${d.them?.right}` : d.result === 'draw' ? `ничья ${d.me?.right}:${d.them?.right}` : `в этот раз ${d.them?.right}:${d.me?.right} у соперника`}
                strong={d.result === 'win'} />
            ))}
          </View>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

function Row({ left, right, strong }: { left: string; right: string; strong?: boolean }) {
  const p = usePalette();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, padding: 14, borderRadius: R.ctl, backgroundColor: p.surface }}>
      <T style={{ flex: 1 }}>{left}</T>
      <T tone="small" color={strong ? p.good : p.muted}>{right}</T>
    </View>
  );
}
