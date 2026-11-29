// «Сегодня»: одно главное дело (урок идёт → домашка не доделана → задание дня → всё сделано), под ним серия и следующий урок.
// Одно дело, а не список: что делать сейчас, ученик видит сразу (docs/UX.md, «одна сцена»).
import { router } from 'expo-router';
import { RefreshControl, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { plural } from '@/lib/ru';
import type { Cabinet, Learn, Lesson } from '@/lib/types';
import { useData } from '@/lib/use-data';
import { Button, Card, Offline, S, T, usePalette } from '@/theme';

const WEEK = ['пн', 'вт', 'ср', 'чт', 'пт', 'сб', 'вс'];
const DAYS = ['', 'понедельник', 'вторник', 'среду', 'четверг', 'пятницу', 'субботу', 'воскресенье'];
const when = (at: number) => {
  const d = new Date(at), now = new Date();
  const day = (x: Date) => Math.floor((x.getTime() - x.getTimezoneOffset() * 60000) / 86400000);
  const diff = day(d) - day(now);
  const hm = d.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
  return diff === 0 ? `сегодня в ${hm}` : diff === 1 ? `завтра в ${hm}` : `в ${DAYS[d.getDay() || 7]} в ${hm}`;
};
const open = (path: string, title: string) => router.push({ pathname: '/web', params: { path, title } });

type Main = { title: string; text: string; action: string; go: () => void } | null;

type Duels = { toPlay: { id: string; mine: string; me: unknown; opponent: { name: string } }[] };

function mainTask(c: Cabinet, l: Learn | null, b: Duels | null): Main {
  if (c.next?.live) return { title: 'Урок идёт', text: `${c.next.name}: ${c.next.title}`, action: 'Войти на урок', go: () => open(c.next!.path, c.next!.name) };
  const hw = c.lessons.find((x: Lesson) => x.homework && x.homework.done < x.homework.total);
  if (hw?.homework) return { title: 'Домашнее задание', text: `${hw.name}: готово ${hw.homework.done} из ${hw.homework.total} шагов`, action: 'Продолжить', go: () => open(hw.homework!.task, hw.name) };
  if (l && !l.today.done && l.today.items.length) return { title: 'Задание дня', text: `${l.today.items.length} упражнений, около ${Math.max(1, Math.round(l.today.minutes))} минут: вспомнить прошлые темы`, action: 'Начать', go: () => router.navigate('/learn') };
  // вызов на батл — после учёбы: сначала задание дня, потом игра
  const duel = b?.toPlay.find((d) => d.mine === 'received' && !d.me);
  if (duel) return { title: 'Вас вызвали на батл', text: `${duel.opponent.name}: 5 вопросов по пройденному`, action: 'Играть', go: () => router.push({ pathname: '/battle/[id]', params: { id: duel.id } }) };
  return null;
}

export default function Today() {
  const p = usePalette();
  const cab = useData<Cabinet>('/me/cabinet');
  const learn = useData<Learn>('/me/learn');
  const duels = useData<Duels>('/me/battles');
  const c = cab.data;
  const main = c ? mainTask(c, learn.data, duels.data) : null;
  const week = learn.data?.game.week;
  const today = (new Date().getDay() + 6) % 7; // понедельник первый

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: p.bg }} edges={['top']}>
      <ScrollView contentContainerStyle={{ padding: S.gutter, gap: 14 }}
        refreshControl={<RefreshControl refreshing={cab.refreshing} onRefresh={() => { cab.refresh(); learn.refresh(); duels.refresh(); }} />}>
        <T tone="title">{c ? `Привет, ${c.student.firstName}` : 'Сегодня'}</T>
        {cab.error && !c ? <T tone="muted" color={p.bad}>{cab.error}</T> : null}
        <Offline on={cab.offline} />

        {c ? (
          main ? (
            <Card style={{ backgroundColor: p.brandSoft, borderColor: 'transparent', gap: 12 }}>
              <T tone="small" color={p.onSoft}>Сейчас</T>
              <T tone="h2" color={p.onSoft}>{main.title}</T>
              <T color={p.onSoft}>{main.text}</T>
              <Button title={main.action} onPress={main.go} />
            </Card>
          ) : (
            <Card>
              <T tone="h2">На сегодня всё сделано</T>
              <T tone="muted">Задание дня выполнено, домашка сдана. Отдыхайте.</T>
            </Card>
          )
        ) : null}

        {week ? (
          <Card>
            <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' }}>
              <T tone="h2">Неделя: {Math.min(week.done, week.goal)} из {week.goal} дней</T>
              {week.weeks ? <T tone="small">{week.weeks} {plural(week.weeks, 'неделя', 'недели', 'недель')} подряд</T> : null}
            </View>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }} accessibilityLabel={`На этой неделе занимались ${week.done} ${plural(week.done, 'день', 'дня', 'дней')}`}>
              {week.days.map((on, i) => (
                <View key={i} style={{ alignItems: 'center', gap: 6 }}>
                  <View style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: on ? p.brand : p.surface2, borderWidth: i === today ? 2 : 0, borderColor: p.brand }} />
                  <T tone="small">{WEEK[i]}</T>
                </View>
              ))}
            </View>
            <T tone="muted">{week.done >= week.goal ? 'Цель недели есть. Дальше в своё удовольствие.' : 'Урок или задание дня засчитывают день. Пропустить можно, неделя не сгорает.'}</T>
          </Card>
        ) : null}

        {c?.next && !c.next.live ? (
          <Card>
            <T tone="small">Следующий урок</T>
            <T tone="h2">{c.next.name}: {c.next.title}</T>
            <T tone="muted">{when(c.next.at)}</T>
          </Card>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}
