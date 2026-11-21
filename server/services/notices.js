// Уведомления преподавателя (21.11, Кирилл: «как почта»; docs/UX.md §5и) — то, что пришло само, а не дело (дела — на «Сегодня»).
// Сейчас — автоматические: «опоздание на урок 2 раза подряд» и «обновление платформы». Мероприятия и премии — когда появятся
// отдельные входы руководителя и менторов. Создаются при запросе списка — каждое один раз (id — ключ события).
import { getDb } from '../db.js';
import { scheduledStart, hhmm, TZ, LESSON_MIN } from './attendance.js';

export const LATE_MIN = 20; // Кирилл 21.11: опоздание — трансляция урока началась позже начала пары больше чем на 20 минут
const DAY = 86_400_000;
const date = (ms) => new Date(ms).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', timeZone: TZ() });

// обновления платформы: при выкладке заметного изменения — строка сюда, новое сверху
export const UPDATES = [
  { id: '2026-11-21', at: Date.UTC(2026, 10, 21, 0), title: 'Обновление кабинета',
    text: 'Уведомления — колокольчик сверху. Дата — в верхней панели. Без заголовков разделов: раздел видно в меню. Вкладки «Расписание» больше нет — пары дня на «Сегодня». Один шрифт для всего текста.' },
];

// уроки [{ startedAt, slot (начало пары по расписанию или null) }] → опоздания 2 раза подряд: [{ cur, prev }].
// Серия опозданий — одно уведомление, на втором; урок вовремя серию обрывает; урок вне расписания (slot = null) не считается
export function lateTwice(lessons, min = LATE_MIN) {
  const late = (x) => x.startedAt - x.slot > min * 60_000;
  const t = lessons.filter((x) => x.slot !== null && x.slot !== undefined).sort((a, b) => a.startedAt - b.startedAt);
  const out = [];
  for (let i = 1; i < t.length; i++) if (late(t[i]) && late(t[i - 1]) && !(i >= 2 && late(t[i - 2]))) out.push({ cur: t[i], prev: t[i - 1] });
  return out;
}

const sched = (v) => { try { const a = JSON.parse(v || '[]'); return Array.isArray(a) ? a : []; } catch { return []; } };
const line = (x) => `${x.group}, ${date(x.startedAt)}: начало в ${hhmm(x.startedAt)} вместо ${hhmm(x.slot)}`;

async function sync(db, now) {
  // уроки за 2 недели: старше — уже не новость
  const rows = await db.all(`SELECT m.id, m.group_id, m.lesson_id, m.started_at, m.ended_at, m.last_teacher_at, g.title, g.schedule
    FROM class_meetings m JOIN study_groups g ON g.id = m.group_id WHERE m.started_at >= ?`, [now - 14 * DAY]);
  const lessons = rows
    .filter((r) => (Number(r.ended_at || r.last_teacher_at) - Number(r.started_at)) >= LESSON_MIN * 60_000) // проверочная трансляция — не урок
    .map((r) => ({ id: r.id, group: r.title, groupId: r.group_id, lesson: r.lesson_id, startedAt: Number(r.started_at), slot: scheduledStart(sched(r.schedule), Number(r.started_at)) }));
  const add = (id, kind, title, text, href, at) => db.run('INSERT INTO notices (id, kind, title, text, href, at) VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT (id) DO NOTHING', [id, kind, title, text, href, at]);
  for (const { cur, prev } of lateTwice(lessons)) {
    await add('late:' + cur.id, 'late', 'Опоздание на урок 2 раза подряд', line(cur) + '. До этого — ' + line(prev) + '.', `/teacher/#/l/${cur.lesson}?g=${cur.groupId}`, cur.startedAt);
  }
  for (const u of UPDATES) if (u.at <= now) await add('update:' + u.id, 'update', u.title, u.text, null, u.at);
}

export async function list(now = Date.now()) {
  const db = await getDb();
  await sync(db, now);
  const items = await db.all('SELECT id, kind, title, text, href, at, read_at FROM notices ORDER BY at DESC LIMIT 30');
  const unread = Number((await db.get('SELECT COUNT(*) AS n FROM notices WHERE read_at IS NULL')).n);
  return { unread, items: items.map((r) => ({ id: r.id, kind: r.kind, title: r.title, text: r.text, href: r.href || null, at: Number(r.at), read: r.read_at !== null && r.read_at !== undefined })) };
}

// открыл колокольчик — все прочитаны (как «прочитать всё» в почте)
export async function readAll(now = Date.now()) {
  const db = await getDb();
  await db.run('UPDATE notices SET read_at = ? WHERE read_at IS NULL', [now]);
  return { ok: true };
}
