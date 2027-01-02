// Группа месяца (02.01.2027, Кирилл: «рейтинг должен быть ученика в группе и группы среди групп. Самой лучшей группе в конце месяца будет
// пицца с колой»; SPEC.md §7.41, docs/SCENARIOS.md «Группа месяца»). Счёт группы: сколько очков в среднем набрал её ученик за месяц,
// поэтому большая группа не сильнее маленькой. Очки те же, что в рейтинге внутри группы (points.js), ученикам других групп видно только название.
// Считать каждый раз дорого (работы всех учеников за месяц), поэтому итог лежит в group_months: пока месяц идёт, обновляется не чаще раза
// в полчаса; месяц кончился — считается последний раз и больше не меняется, что бы потом ни случилось с группами.
import { getDb } from '../db.js';
import * as scope from '../scope.js';
import { pointsOf, rowsOf, MIN_PEOPLE } from './points.js';
import { heldLessons } from './program.js';

export const PRIZE = 'пицца с колой';
const FIRST = '2027-01';          // первый месяц соревнования: за прошлые месяцы победителей нет
const TZ = 6 * 3600e3, STALE = 30 * 60e3, DAY = 864e5;

export const monthOf = (ms) => new Date(ms + TZ).toISOString().slice(0, 7); // месяц по Бишкеку: «2027-01»
const shift = (month, n) => { const [y, m] = month.split('-').map(Number); return new Date(Date.UTC(y, m - 1 + n, 1)).toISOString().slice(0, 7); };
export const startOf = (month) => Date.parse(month + '-01T00:00:00Z') - TZ;

// места: у равных одно место; группа без очков места не имеет
export function places(rows) {
  const list = rows.filter((r) => r.score > 0).sort((a, b) => b.score - a.score || a.title.localeCompare(b.title, 'ru', { numeric: true }));
  return list.map((r) => ({ ...r, place: 1 + list.filter((x) => x.score > r.score).length }));
}

// счёт всех групп за месяц. В счёте ученики, которые были в группе до начала месяца: новичок с нулём не тянет группу вниз.
// Кто скрыл себя в рейтинге, тоже в среднем: по среднему его не узнать. Группы берём прямо из базы: права учителя (scope) здесь ни при чём
async function count(db, month, now) {
  const from = startOf(month), to = startOf(shift(month, 1));
  const groups = await db.all('SELECT id, title FROM study_groups WHERE archived = 0 AND COALESCE(is_test, 0) = 0 AND COALESCE(started_at, 0) < ?', [to]);
  const people = await db.all('SELECT id, group_id FROM students WHERE archived = 0 AND COALESCE(joined_at, created_at) < ?', [from]);
  const of = Map.groupBy(people, (s) => s.group_id), out = [];
  for (const g of groups) { // по одной: счёт идёт раз в полчаса, базу разом не нагружаем
    const ids = (of.get(g.id) || []).map((s) => s.id);
    if (ids.length < MIN_PEOPLE) continue;
    const [rows, held] = await Promise.all([rowsOf(ids, from), heldLessons(g.id, now)]);
    const sum = ids.reduce((s, id) => s + pointsOf(rows.get(id), held).filter((e) => e.at >= from && e.at < to).reduce((a, e) => a + e.n, 0), 0);
    out.push({ group: g.id, title: g.title, people: ids.length, score: Math.round(sum / ids.length * 10) / 10 });
  }
  return out;
}

// строка с пустым group_id — отметка «когда считали» и «итог окончательный»: считает тот, кто успел её сдвинуть, остальные берут готовое
async function refresh(month, now) {
  const db = await getDb(), over = now >= startOf(shift(month, 1));
  const mark = await db.get("SELECT at, final FROM group_months WHERE month = ? AND group_id = ''", [month]);
  if (mark && (Number(mark.final) || Number(mark.at) > now - STALE)) return;
  if (!mark) await db.run("INSERT INTO group_months (month, group_id, title, score, people, at, final) VALUES (?, '', '', 0, 0, 0, 0) ON CONFLICT (month, group_id) DO NOTHING", [month]);
  const mine = await db.run("UPDATE group_months SET at = ? WHERE month = ? AND group_id = '' AND final = 0 AND at <= ?", [now, month, now - STALE]);
  if (!mine.changes) return;
  const rows = await count(db, month, now);
  for (const r of rows) await db.run('INSERT INTO group_months (month, group_id, title, score, people, at, final) VALUES (?, ?, ?, ?, ?, ?, 0) ON CONFLICT (month, group_id) DO UPDATE SET title = excluded.title, score = excluded.score, people = excluded.people, at = excluded.at',
    [month, r.group, r.title, r.score, r.people, now]);
  await db.run("UPDATE group_months SET score = 0, people = 0 WHERE month = ? AND group_id <> '' AND at < ?", [month, now]); // группа ушла в архив: в счёте её больше нет
  if (over) await db.run("UPDATE group_months SET final = 1 WHERE month = ? AND group_id = ''", [month]);
}
async function table(month) {
  const rows = await (await getDb()).all('SELECT group_id, title, score, people, final FROM group_months WHERE month = ?', [month]);
  const list = rows.filter((r) => r.group_id && Number(r.people) >= MIN_PEOPLE).map((r) => ({ group: r.group_id, title: r.title, score: Number(r.score) }));
  return { final: rows.some((r) => !r.group_id && Number(r.final)), all: list.length, groups: list, list: list.length > 1 ? places(list) : [] }; // одной группе соревноваться не с кем
}

// итог прошлого месяца, когда он окончательный: { month, winners: [{ group, title, score }], list }
export async function last(now = Date.now()) {
  const month = shift(monthOf(now), -1);
  if (month < FIRST) return null;
  await refresh(month, now);
  const t = await table(month);
  return t.final && t.list.length ? { month, winners: t.list.filter((x) => x.place === 1), list: t.list } : null;
}

// Для ученика: место группы сейчас, первые три и соседи, сколько не хватает до места выше, итог прошлого месяца
export async function of(groupId, now = Date.now()) {
  const month = monthOf(now), next = startOf(shift(month, 1));
  await refresh(month, now);
  const [t, was] = await Promise.all([table(month), last(now)]);
  const i = t.list.findIndex((x) => x.group === groupId), me = t.list[i], up = me && t.list.filter((x) => x.place < me.place).at(-1);
  const row = (x) => ({ place: x.place, title: x.title, score: x.score, me: x.group === groupId });
  const own = was?.list.find((x) => x.group === groupId);
  return {
    month, until: next, days: Math.ceil((next - now) / DAY), prize: PRIZE, on: t.all > 1, counted: t.groups.some((x) => x.group === groupId), total: t.all,
    place: me?.place || null, score: me?.score || 0, gap: up ? Math.round((up.score - me.score) * 10) / 10 : 0,
    top: t.list.slice(0, 3).map(row), near: i > 2 ? t.list.slice(Math.max(3, i - 1), i + 2).map(row) : [],
    last: was && { month: was.month, winners: was.winners.map((x) => x.title), place: own?.place || null, won: own?.place === 1 },
  };
}

// «Дела» учителя и менеджера: первую неделю месяца напоминаем, кому приз. Учитель видит только свою группу
const MONTHS = ['январь', 'февраль', 'март', 'апрель', 'май', 'июнь', 'июль', 'август', 'сентябрь', 'октябрь', 'ноябрь', 'декабрь'];
export async function prizes(now = Date.now()) {
  if (now - startOf(monthOf(now)) > 7 * DAY) return [];
  const was = await last(now);
  return (was?.winners || []).filter((x) => scope.allowed(x.group)).map((x) => ({ group: x.group, title: x.title, score: x.score, month: MONTHS[Number(was.month.slice(5)) - 1], prize: PRIZE }));
}
