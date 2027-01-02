// Группа месяца (02.01.2027, Кирилл: «рейтинг должен быть ученика в группе и группы среди групп. Самой лучшей группе в конце месяца будет
// пицца с колой»; SPEC.md §7.41, docs/SCENARIOS.md «Группа месяца»). Очки те же, что в рейтинге внутри группы (points.js),
// ученикам других групп видно только название.
// Счёт (02.01, Кирилл: «5 людям в группе легче скооперироваться… максимально справедливо»), три шага, их же ученик видит на странице «Рейтинг»:
//   1) результат ученика: сколько процентов возможного он набрал (не очки: у групп в месяце разное число уроков);
//   2) среднее по группе;
//   3) поправка на размер: к группе добавляются EXTRA условных учеников со средним результатом всех групп.
// Считать каждый раз дорого (работы всех учеников за месяц), поэтому итог лежит в group_months: пока месяц идёт, обновляется не чаще раза
// в полчаса; месяц кончился — считается последний раз и больше не меняется, что бы потом ни случилось с группами.
import { getDb } from '../db.js';
import * as scope from '../scope.js';
import { canon } from '../../engine/lessons.js';
import * as groups from './groups.js';
import * as deadlines from './deadlines.js';
import { pointsOf, rowsOf, MIN_PEOPLE, RULES, LIMITS, PRACTICE } from './points.js';
import { program, onPlatform, freeWeek } from './program.js';
import { partsOf, hasTest } from './work.js';

export const PRIZE = 'пицца с колой';
// Сколько условных учеников: при 5 группы от 5 до 20 человек с одинаково сильными учениками выигрывают поровну (14–18% месяцев из 6 групп),
// без поправки группа из 5 выигрывала бы вдвое чаще группы из 20 (24% и 11%). Проверка: tests/lesson/contest.test.js
export const EXTRA = 5;
const FIRST = '2027-01';          // первый месяц соревнования: за прошлые месяцы победителей нет
const TZ = 6 * 3600e3, STALE = 30 * 60e3, DAY = 864e5;

export const monthOf = (ms) => new Date(ms + TZ).toISOString().slice(0, 7); // месяц по Бишкеку: «2027-01»
const shift = (month, n) => { const [y, m] = month.split('-').map(Number); return new Date(Date.UTC(y, m - 1 + n, 1)).toISOString().slice(0, 7); };
export const startOf = (month) => Date.parse(month + '-01T00:00:00Z') - TZ;

// места: у равных одно место; группа без очков места не имеет
const round = (n) => Math.round(n * 10) / 10;
export function places(rows) {
  const list = rows.filter((r) => r.score > 0).sort((a, b) => b.score - a.score || a.title.localeCompare(b.title, 'ru', { numeric: true }));
  return list.map((r) => ({ ...r, place: 1 + list.filter((x) => x.score > r.score).length }));
}

// Уроки месяца: те, у которых срок домашнего пришёлся на этот месяц и уже прошёл: до срока ученик ничего не должен, и счёт после урока не падает.
// Ознакомительной недели здесь нет. Срока нет (группа без расписания, последний урок курса) — неделя после урока
async function lessonsOf(group, month, now) {
  const from = startOf(month), to = startOf(shift(month, 1)), p = await program(group.id, now), due = await deadlines.ofGroup(group, p, now), out = [];
  for (const l of p.tracks.flatMap((t) => t.lessons)) {
    if (!onPlatform(l) || l.date < deadlines.DEADLINE_SINCE || freeWeek(l.id)) continue;
    const id = canon(l.id), at = due.get(id) ?? l.date + 7 * DAY, parts = partsOf(id);
    const max = sum([hasTest(id) && RULES.test.max, parts.homework && RULES.homework.max, parts.joint && RULES.joint.max, parts.solo && RULES.solo.max].map(Number).filter(Boolean));
    if (max && at >= from && at < to && at <= now) out.push({ id, date: l.date, due: at, max });
  }
  return out;
}

const sum = (list) => list.reduce((s, x) => s + x, 0);
// Результат одного ученика за месяц, 0–100: сколько он набрал из того, что можно было. Уроки без него (пришёл позже, заморозка) не в счёт.
// Дополнительные задания и практика каждый прошедший день в числе возможного: группе важно и то, и другое. null: уроков у него ещё не было
export function personal(st, events, lessons, month, now = Date.now()) {
  const from = startOf(month), to = startOf(shift(month, 1));
  const own = lessons.filter((l) => groups.wasIn(st, l.date) && !groups.isAway(st, l.due)), ids = new Set(own.map((l) => l.id));
  if (!own.length) return null;
  const workMax = sum(own.map((l) => l.max)), till = Math.min(now, to);
  const practiceMax = LIMITS.practice * Math.max(1, Math.floor((till - from - groups.awayMs(st, from, till)) / DAY));
  const work = Math.min(workMax, sum(events.filter((e) => ids.has(e.lesson) && e.at < to).map((e) => e.n)));
  const practice = Math.min(practiceMax, sum(events.filter((e) => PRACTICE.has(e.kind) && e.at >= from && e.at < to).map((e) => e.n)));
  return { lessons: own.length, work, workMax, practice, practiceMax, result: round((work + practice) / (workMax + practiceMax) * 100) };
}
// мой результат для страницы «Рейтинг»: events — все очки ученика (points.js)
export async function mine(group, studentId, events, now = Date.now()) {
  const st = group.students.find((s) => s.id === studentId), month = monthOf(now);
  return st ? personal(st, events, await lessonsOf(group, month, now), month, now) : null;
}

// Счёт групп: [{ people, avg }] → общее среднее всех учеников и счёт каждой. Среднее округляем до счёта: сумма на странице должна сходиться
export function scores(rows) {
  const all = sum(rows.map((r) => r.people)), mean = all ? round(sum(rows.map((r) => r.people * r.avg)) / all) : 0;
  return { mean, rows: rows.map((r) => ({ ...r, score: r.avg ? round((r.people * r.avg + EXTRA * mean) / (r.people + EXTRA)) : 0 })) }; // группа, где никто ничего не сделал, места не получает
}

// счёт всех групп за месяц. В счёте ученики, которые были в группе до начала месяца: новичок не отвечает за чужой месяц.
// Кто скрыл себя в рейтинге, тоже в среднем: по среднему его не узнать. Права учителя (scope) здесь ни при чём: соревнуются все группы
async function count(db, month, now) {
  const from = startOf(month), to = startOf(shift(month, 1)), out = [];
  const list = await db.all('SELECT id FROM study_groups WHERE archived = 0 AND COALESCE(is_test, 0) = 0 AND COALESCE(started_at, 0) < ?', [to]);
  for (const { id } of list) { // по одной: счёт идёт раз в полчаса, базу разом не нагружаем
    const group = await groups.get(id), people = group.students.filter((s) => (s.joinedAt || s.createdAt) < from);
    if (people.length < MIN_PEOPLE) continue;
    const lessons = await lessonsOf(group, month, now), held = new Map(lessons.map((l) => [l.id, l.date]));
    const rows = await rowsOf(people.map((s) => s.id), Math.min(from, ...lessons.map((l) => l.date)));
    const res = people.map((s) => personal(s, pointsOf(rows.get(s.id), held), lessons, month, now)).filter(Boolean);
    out.push({ group: id, title: group.title, people: res.length || people.length, avg: res.length ? round(sum(res.map((x) => x.result)) / res.length) : 0, none: !res.length });
  }
  const s = scores(out.filter((x) => !x.none)); // у группы ещё не прошёл ни один срок: в общее среднее не входит
  return { mean: s.mean, rows: [...s.rows, ...out.filter((x) => x.none).map((x) => ({ ...x, score: 0 }))] };
}

// строка с пустым group_id — отметка «когда считали» и «итог окончательный»: считает тот, кто успел её сдвинуть, остальные берут готовое
async function refresh(month, now) {
  const db = await getDb(), over = now >= startOf(shift(month, 1));
  const mark = await db.get("SELECT at, final FROM group_months WHERE month = ? AND group_id = ''", [month]);
  if (mark && (Number(mark.final) || Number(mark.at) > now - STALE)) return;
  if (!mark) await db.run("INSERT INTO group_months (month, group_id, title, score, people, at, final) VALUES (?, '', '', 0, 0, 0, 0) ON CONFLICT (month, group_id) DO NOTHING", [month]);
  const mine = await db.run("UPDATE group_months SET at = ? WHERE month = ? AND group_id = '' AND final = 0 AND at <= ?", [now, month, now - STALE]);
  if (!mine.changes) return;
  const { mean, rows } = await scope.run({ groupIds: null }, () => count(db, month, now));
  for (const r of rows) await db.run('INSERT INTO group_months (month, group_id, title, score, avg, people, at, final) VALUES (?, ?, ?, ?, ?, ?, ?, 0) ON CONFLICT (month, group_id) DO UPDATE SET title = excluded.title, score = excluded.score, avg = excluded.avg, people = excluded.people, at = excluded.at',
    [month, r.group, r.title, r.score, r.avg, r.people, now]);
  await db.run("UPDATE group_months SET avg = ? WHERE month = ? AND group_id = ''", [mean, month]); // в строке-отметке общее среднее всех групп
  await db.run("UPDATE group_months SET score = 0, people = 0 WHERE month = ? AND group_id <> '' AND at < ?", [month, now]); // группа ушла в архив: в счёте её больше нет
  if (over) await db.run("UPDATE group_months SET final = 1 WHERE month = ? AND group_id = ''", [month]);
}
async function table(month) {
  const rows = await (await getDb()).all('SELECT group_id, title, score, avg, people, final FROM group_months WHERE month = ?', [month]);
  const list = rows.filter((r) => r.group_id && Number(r.people) >= MIN_PEOPLE).map((r) => ({ group: r.group_id, title: r.title, score: Number(r.score), avg: Number(r.avg) || 0, people: Number(r.people) }));
  return { mean: Number(rows.find((r) => !r.group_id)?.avg) || 0, final: rows.some((r) => !r.group_id && Number(r.final)), all: list.length, groups: list, list: list.length > 1 ? places(list) : [] }; // одной группе соревноваться не с кем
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
  const row = (x) => ({ place: x.place, title: x.title, score: x.score, people: x.people, avg: x.avg, me: x.group === groupId });
  const own = was?.list.find((x) => x.group === groupId);
  return {
    month, until: next, days: Math.ceil((next - now) / DAY), prize: PRIZE, on: t.all > 1, counted: t.groups.some((x) => x.group === groupId), total: t.all,
    place: me?.place || null, score: me?.score || 0, gap: up ? round(up.score - me.score) : 0,
    how: { extra: EXTRA, mean: t.mean, people: me?.people || 0, avg: me?.avg || 0 }, // числа для формулы на странице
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
