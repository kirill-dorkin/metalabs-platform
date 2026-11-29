// «Я»: цель и «дом», прогресс по курсу, посещаемость; выход; просьба удалить данные (магазины этого ждут, аккаунт заводит школа).
import { Alert, RefreshControl, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { PushSettings } from '@/components/push-settings';
import { api, errorText } from '@/lib/api';
import { useSession } from '@/lib/session';
import type { Cabinet } from '@/lib/types';
import { useData } from '@/lib/use-data';
import { Button, Card, Offline, R, S, T, usePalette } from '@/theme';

function Bar({ value, of }: { value: number; of: number }) {
  const p = usePalette();
  const w = of > 0 ? Math.min(1, value / of) : 0;
  return (
    <View style={{ height: 10, borderRadius: 5, backgroundColor: p.surface2, overflow: 'hidden' }} accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: of, now: value }}>
      <View style={{ width: `${w * 100}%`, height: '100%', backgroundColor: p.brand, borderRadius: 5 }} />
    </View>
  );
}

export default function Me() {
  const p = usePalette();
  const { signOut } = useSession();
  const { data: c, error, offline, refreshing, refresh } = useData<Cabinet>('/me/cabinet');

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: p.bg }} edges={['top']}>
      <ScrollView contentContainerStyle={{ padding: S.gutter, gap: 14 }} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} />}>
        <T tone="title">{c?.student.name ?? 'Я'}</T>
        {c ? <T tone="muted">{c.student.group} · {c.student.mode === 'online' ? 'онлайн' : 'в классе'}</T> : null}
        {error && !c ? <T tone="muted" color={p.bad}>{error}</T> : null}
        <Offline on={offline} />

        {c ? (
          <>
            <Card>
              <T tone="small">Моя цель</T>
              <T tone="h2">{c.student.goal || 'Цель пока не записана'}</T>
              <Bar value={c.house.stage} of={c.house.of} />
              <T tone="muted">Пройдено уроков: {c.house.lessonsDone} из {c.house.lessonsTotal}</T>
            </Card>
            <Card style={{ flexDirection: 'row', gap: 10 }}>
              <View style={{ flex: 1, gap: 4 }}>
                <T tone="num">{c.progress.attendance === null ? 'нет' : c.progress.attendance + '%'}</T>
                <T tone="muted">посещаемость</T>
              </View>
              <View style={{ flex: 1, gap: 4 }}>
                <T tone="num">{c.progress.passed}</T>
                <T tone="muted">тестов сдано из {c.progress.lessons}</T>
              </View>
            </Card>
          </>
        ) : null}

        {c ? <PushSettings /> : null}

        <View style={{ gap: 10, marginTop: 8 }}>
          <Button kind="plain" title="Выйти на этом телефоне" onPress={() => Alert.alert('Выйти?', 'Чтобы войти снова, понадобится личная ссылка.', [{ text: 'Отмена', style: 'cancel' }, { text: 'Выйти', style: 'destructive', onPress: signOut }])} />
          <Button kind="plain" title="Попросить удалить мои данные" onPress={() => Alert.alert('Попросить удалить данные?', 'Просьба придёт в школу, вам ответят. Пока её не выполнили, всё работает как обычно.', [
            { text: 'Отмена', style: 'cancel' },
            { text: 'Попросить', onPress: () => api('POST', '/me/data-request').then(() => Alert.alert('Просьба отправлена', 'Школа получила её и свяжется с вами.'), (e) => Alert.alert('Не отправилось', errorText(e))) },
          ])} />
        </View>
        <View style={{ height: R.card }} />
      </ScrollView>
    </SafeAreaView>
  );
}
