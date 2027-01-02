// Рейтинг группы (27.12, Кирилл: «Рейтинг группы ученику сделать, что бы он видел, на каком он месте, и что бы очки и за тесты можно было
// получать, и за решение доп задач, и за написание, что бы мотивировать учеников»). SPEC.md §7.39.
// Очки не хранятся: каждый раз считаются из того, что ученик сделал (тесты, сдачи, доп. задания, тренажёр, печать, батлы), поэтому
// «начислить себе» нечем, а правило можно поменять, и счёт пересчитается сам. Неделя с понедельника: каждую начинают с нуля.
// За одно и то же дважды очков нет: пересдал лучше — добавляется только разница. У того, что можно повторять без конца, есть предел на день.
// 02.01.2027 (Кирилл: «максимально справедливо что бы рассчитывалось всё»): практика вместе до 10 очков в день — раньше за месяц её набиралось
// больше, чем за уроки; домашнее считается по шагам, сданным в срок; накопленные старые уроки не обгоняют тех, кто занимается ровно (weekly).
import { getDb } from '../db.js';
import { canon } from '../../engine/lessons.js';
import { rating, weekStart } from '../../engine/kit/index.js';
import * as groups from './groups.js';
import { heldLessons, passedBefore, freeWeek } from './program.js';
import { outcome } from './battles.js';
import * as contest from './contest.js';

const TZ_HOURS = 6, DAY = 864e5, WEEK = 7 * DAY;
const dayOf = (ms) => Math.floor((ms + TZ_HOURS * 3600e3) / DAY);
export const MIN_PEOPLE = 3; // меньше трёх с очками — места ничего не значат

// За что очки: из этого же списка кабинет рисует «Как получить очки» (web/me/rating.js)
export const RULES = {
  test: { max: 15, first: 10, all: 5, day: 3 },  // тест урока: первая попытка до 10, все ответы верные ещё 5; не больше трёх тестов в день
  homework: { max: 30, work: 20, inTime: 10 },   // домашнее: 20 за сделанную часть и 10 за ту, что сдана до следующего урока
  joint: { max: 10 },                            // самостоятельное с урока
  solo: { max: 15 },                             // дополнительное задание
  train: { pick: 1, write: 3 },                  // тренажёр: верный ответ 1, код собрал или написал 3
  typing: { each: 2 },                           // печать кода: засчитанный кусок 2
  battle: { win: 3 },                            // победа в батле 3 (с одним соперником раз в день, battles.js)
  rhythm: { need: 5, steps: [[3, 5], [5, 10], [7, 15]] }, // ритм недели: день засчитан с 5 очков за любую учёбу; 3 таких дня +5, 5 дней ещё +10, 7 ещё +15
};
export const LIMITS = { practice: 10, oldDays: 7, old: 40 }; // тренажёр, печать и батлы вместе за день; уроки старше недели вместе за неделю
export const KINDS = Object.keys(RULES);
export const PRACTICE = new Set(['train', 'typing', 'battle']);

// события ученика [{ kind, at, n, lesson, old }] из строк базы. rows — всё, что относится к этому ученику; held — Map урок, который группа
// проходила → когда он был. old: урок старше недели и это не домашнее, сданное в срок
export function pointsOf(rows, held) {
  const out = [], add = (kind, at, n, lesson, inTime) => {
    if (n > 0) out.push({ kind, at: Number(at), n, ...(lesson && { lesson, old: !inTime && Number(at) - (held.get(lesson) || 0) > LIMITS.oldDays * DAY }) });
  };
  // лучший итог по уроку: новая попытка добавляет только разницу
  const best = new Map();
  const upTo = (kind, id, at, n, part = '') => { const k = kind + part + '|' + id, was = best.get(k) || 0; if (n > was) { best.set(k, n); add(kind, at, n - was, id, part === 'inTime'); } };
  const byTime = (list, key = 'at') => [...(list || [])].sort((a, b) => Number(a[key]) - Number(b[key]));

  const tries = new Map(), perDay = new Map();
  for (const t of byTime(rows.tests)) {
    const id = canon(t.lesson_id), at = Number(t.at), p = Number(t.percent) || 0;
    if (!held.has(id)) continue; // урок впереди: тест не даёт очков (и не закрывает урок)
    if (!tries.has(id)) { // первая попытка; четвёртый за день новый тест очков уже не даёт: щёлкать все старые подряд незачем
      const n = (perDay.get(dayOf(at)) || 0) + 1; perDay.set(dayOf(at), n);
      tries.set(id, { counts: n <= RULES.test.day, all: false });
      if (n <= RULES.test.day) add('test', at, Math.round(p / 100 * RULES.test.first), id);
    }
    const x = tries.get(id);
    if (x.counts && !x.all && p >= 100) { x.all = true; add('test', at, RULES.test.all, id); }
  }
  for (const w of byTime(rows.works)) {
    const id = canon(w.lesson_id), m = /"done":(\d+),"total":(\d+)/.exec(w.auto || ''), a = m && { done: Number(m[1]), total: Number(m[2]) }; // из базы только начало разбора (rowsOf)
    // доля сделанного: по автопроверке; человек поправил оценку — по его оценке
    const share = w.graded_role && w.graded_role !== 'auto' && w.grade ? (Number(w.grade) - 1) / 4 : a?.total ? a.done / a.total : w.grade ? (Number(w.grade) - 1) / 4 : 0;
    if (w.part === 'homework') { // за срок отдельно: сдал половину вовремя, доделал потом — за вторую половину 20 из 30, а сданное в срок не пропадает
      upTo('homework', id, w.at, Math.round(share * RULES.homework.work), 'work');
      if (!Number(w.late)) upTo('homework', id, w.at, Math.round(share * RULES.homework.inTime), 'inTime');
    }
    else if (w.part === 'joint') upTo('joint', id, w.at, Math.round(share * RULES.joint.max));
  }
  for (const s of byTime(rows.solo)) if (Number(s.total)) upTo('solo', canon(s.lesson_id), s.at, Math.round(Number(s.done) / Number(s.total) * RULES.solo.max));

  // то, что можно делать сколько угодно: один предел на день на всё вместе, в порядке времени
  const seen = new Set(), today = new Map(), free = [];
  for (const a of byTime(rows.answers)) { const k = a.item_id + dayOf(Number(a.at)); if (!seen.has(k)) { seen.add(k); free.push(['train', Number(a.at), a.how === 'pick' ? RULES.train.pick : RULES.train.write]); } } // одно упражнение за день — один раз
  for (const t of rows.typing || []) free.push(['typing', Number(t.at), RULES.typing.each]);
  for (const b of rows.wins || []) free.push(['battle', Number(b.at), RULES.battle.win]);
  for (const [kind, at, n] of free.sort((a, b) => a[1] - b[1])) { const d = dayOf(at), was = today.get(d) || 0, give = Math.min(n, LIMITS.practice - was); if (give > 0) { today.set(d, was + give); add(kind, at, give); } }
  return out;
}

// строки базы по ученикам, для очков начиная с since. У тестов и работ очки это разница с прежним итогом, поэтому прошлое нужно, но только
// по тем урокам, где с since что-то сдавали: за весь курс у группы это 7 МБ на каждое открытие кабинета (27.12)
export async function rowsOf(ids, since) {
  const by = new Map(ids.map((id) => [id, { tests: [], works: [], solo: [], answers: [], typing: [], wins: [] }]));
  if (!ids.length) return by;
  const db = await getDb(), q = ids.map(() => '?').join(', ');
  const touched = (table, at, where) => `(student_id, lesson_id) IN (SELECT student_id, lesson_id FROM ${table} WHERE ${where} AND ${at} >= ? AND student_id IN (${q}))`;
  const DONE = "status = 'done' AND lesson_id NOT LIKE 'review/%'", ENDED = 'COALESCE(finished_at, created_at)', SOLO = "part = 'solo'";
  const put = (rows, key) => { for (const r of rows) by.get(r.student_id)?.[key].push(r); };
  const [tests, works, solo, answers, speed, typing, plays] = await Promise.all([
    db.all(`SELECT student_id, lesson_id, percent, ${ENDED} AS at FROM quiz_attempts WHERE ${DONE} AND ${touched('quiz_attempts', ENDED, DONE)}`, [since, ...ids]),
    db.all(`SELECT student_id, lesson_id, part, substr(auto, 1, 60) AS auto, grade, graded_role, late, created_at AS at FROM work_submissions WHERE ${touched('work_submissions', 'created_at', '1 = 1')}`, [since, ...ids]),
    db.all(`SELECT student_id, lesson_id, done, total, at FROM practice_attempts WHERE ${SOLO} AND ${touched('practice_attempts', 'at', SOLO)}`, [since, ...ids]),
    db.all(`SELECT student_id, item_id, how, at FROM kit_answers WHERE ok = 1 AND retry = 0 AND at >= ? AND student_id IN (${q})`, [since, ...ids]),
    db.all(`SELECT student_id, at FROM speed_results WHERE counted = 1 AND at >= ? AND student_id IN (${q})`, [since, ...ids]),
    db.all(`SELECT student_id, at FROM typing_results WHERE done = 1 AND at >= ? AND student_id IN (${q})`, [since, ...ids]),
    db.all(`SELECT p.duel_id, p.student_id, p.right_n, p.ms_total, p.finished_at, d.a_id FROM battle_plays p JOIN battle_duels d ON d.id = p.duel_id
      WHERE p.finished_at IS NOT NULL AND p.duel_id IN (SELECT duel_id FROM battle_plays WHERE finished_at >= ? AND student_id IN (${q}))`, [since, ...ids]),
  ]);
  put(tests, 'tests'); put(works, 'works'); put(solo, 'solo'); put(answers, 'answers'); put(speed, 'typing'); put(typing, 'typing');
  for (const two of Map.groupBy(plays, (p) => p.duel_id).values()) {
    if (two.length !== 2) continue; // соперник ещё не сыграл
    const a = two.find((p) => p.student_id === p.a_id), b = two.find((p) => p !== a);
    const side = (p) => ({ finished: true, right: Number(p.right_n), ms: Number(p.ms_total) }), res = a && outcome(side(a), side(b));
    const win = res === 'a' ? a : res === 'b' ? b : null;
    if (win) by.get(win.student_id)?.wins.push({ at: Math.max(...two.map((p) => Number(p.finished_at))) });
  }
  return by;
}

// Ритм недели (02.01, Кирилл: «стимул… практиковаться каждый день… что бы программирование стало частью жизни»; SPEC.md §7.42).
// Дни не обязаны идти подряд: один пропуск привычке не вредит, а сгоревшая серия отбивает желание продолжать
const daysOf = (events) => { const d = new Map(); for (const e of events) d.set(dayOf(e.at), [...(d.get(dayOf(e.at)) || []), e]); return d; };
const counted = (list) => { let n = 0; for (const e of [...list].sort((a, b) => a.at - b.at)) if ((n += e.n) >= RULES.rhythm.need) return e.at; return null; }; // когда день засчитан
export function rhythm(events) {
  const weeks = new Map(), out = [];
  for (const [, list] of [...daysOf(events)].sort((a, b) => a[0] - b[0])) {
    const at = counted(list);
    if (at === null) continue;
    const w = weekStart(at, TZ_HOURS), n = (weeks.get(w) || 0) + 1, step = RULES.rhythm.steps.find(([d]) => d === n);
    weeks.set(w, n);
    if (step) out.push({ kind: 'rhythm', at, n: step[1] });
  }
  return out;
}
// Сегодня и неделя: сколько очков набрано за день, какие дни засчитаны и сколько дней до следующего бонуса
function dayView(events, monday, now) {
  const d = daysOf(events), first = dayOf(monday), days = Array.from({ length: 7 }, (_, i) => counted(d.get(first + i) || []) !== null), done = days.filter(Boolean).length;
  const today = d.get(dayOf(now)) || [], next = RULES.rhythm.steps.find(([n]) => n > done && n - done <= 7 - (dayOf(now) - first) - (days[dayOf(now) - first] ? 1 : 0));
  return { got: total(today), practice: total(today.filter((e) => PRACTICE.has(e.kind))), need: RULES.rhythm.need, max: LIMITS.practice, today: dayOf(now) - first, days, next: next ? { left: next[0] - done, bonus: next[1] } : null };
}

// очки для места за неделю: уроки старше недели вместе дают не больше LIMITS.old, иначе накопивший долги за месяц обгонял бы всех за один вечер
export function weekly(events) {
  const used = new Map();
  return [...rhythm(events), ...events].sort((a, b) => a.at - b.at).flatMap((e) => {
    if (!e.old) return [e];
    const w = weekStart(e.at, TZ_HOURS), was = used.get(w) || 0, n = Math.min(e.n, LIMITS.old - was);
    if (n <= 0) return [];
    used.set(w, was + n);
    return [{ ...e, n }];
  });
}

const total = (list) => list.reduce((s, x) => s + x.n, 0);
const between = (list, from, to = Infinity) => list.filter((x) => x.at >= from && x.at < to);

// Рейтинг для ученика: место на этой неделе, первые трое и соседи (весь список не показываем), мои очки по видам, итог прошлой недели.
// full: false — коротко, для экранов «Тренажёр» и «Батлы»
export async function ratingOf({ group, st }, now = Date.now(), { full = false } = {}) {
  const db = await getDb(), list = group.students, monday = weekStart(now, TZ_HOURS);
  const out = new Set((await db.all('SELECT id FROM students WHERE rating_out = 1 AND group_id = ?', [group.id])).map((r) => r.id));
  const [data, held] = await Promise.all([rowsOf([...new Set([...list.map((s) => s.id), st.id])], full ? monday - WEEK : monday), heldLessons(group.id, now)]);
  // свои очки видны и на заморозке, когда в списке группы ученика нет (02.01: было «0 за неделю»)
  const raw = new Map([...data].map(([id, rows]) => [id, pointsOf(rows, held)])), events = new Map([...raw].map(([id, list]) => [id, weekly(list)]));
  const table = (from, to) => rating(list.map((s) => { const e = between(events.get(s.id), from, to); return { id: s.id, name: groups.shortName(s.fullName), out: out.has(s.id), score: total(e), at: e.length ? Math.max(...e.map((x) => x.at)) : null }; }), st.id, { min: MIN_PEOPLE });
  const mine = between(events.get(st.id) || [], monday), week = { ...table(monday), score: total(mine),
    day: [...held.keys()].some((id) => !freeWeek(id)) ? dayView(raw.get(st.id) || [], monday, now) : null }; // в ознакомительную неделю заниматься каждый день не зовём
  if (!full) return week;
  const last = table(monday - WEEK, monday);
  const race = await contest.of(group.id, now).catch((e) => { console.error('group_months', e); return null; }); // соревнование групп не посчиталось: свой рейтинг ученик всё равно видит
  const before = [...(await passedBefore(st.id, now))].map(([id, l]) => [id, l.date || 0]); // и за уроки прежней группы (02.01)
  const all = pointsOf((await rowsOf([st.id], 0)).get(st.id), new Map([...before, ...held]));
  return {
    ...week, gone: !list.some((s) => s.id === st.id), monday, until: monday + WEEK, people: list.length, rules: RULES, limits: LIMITS,
    mine: { score: total(mine), total: total(all) + total(rhythm(all)), by: Object.fromEntries(KINDS.map((k) => [k, total(mine.filter((x) => x.kind === k))])) },
    race: race && { ...race, mine: race.counted ? await contest.mine(group, st.id, all, now).catch((e) => { console.error('group_months', e); return null; }) : null },
    last: last.on ? { total: last.total, place: last.place, top: last.top } : null,
  };
}
