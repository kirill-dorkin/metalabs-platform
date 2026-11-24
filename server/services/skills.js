// Навыки и освоение (SPEC.md, модули 1–2). Каталог — из тестов уроков: у каждого урока словарь skills (ключ → подпись),
// у каждого вопроса — skill. Идентификатор навыка — «урок:ключ» (js/18:create).
//
// Освоение считается при показе — из ответов (не из просмотра слайдов). Подтверждения:
//   тест урока — первая попытка (сильное), повторная попытка (слабое: не выше «знакомство»), вопрос разминки с устройства (сильное).
// Сессия — день (местное время). Уровни (схема последовательного переучивания, SPEC.md 7.1):
//   none — не проверялся; intro — знакомство (верно в 1 сессии); consolidating — закрепляется (верно в 2 сессиях с промежутком ≥ 2 дней);
//   mastered — освоен (верно в 3 сессиях, последняя ≥ 21 дня после первой, последний ответ верный); weak — не освоен (последний ответ неверный).
// «Пора повторить» (для разминки): weak — сразу; intro — через 7 дней после верного; consolidating — через 21 день.
import { getDb } from '../db.js';
import { loadBank, canon } from '../../engine/lessons.js';
import * as program from './program.js';

const DAY = 24 * 3600_000;
export const LEVELS = { none: 'не проверялся', weak: 'не освоен', intro: 'знакомство', consolidating: 'закрепляется', mastered: 'освоен' };
const TZ = () => process.env.APP_TZ || 'Asia/Bishkek';
const dayOf = (ms) => new Date(ms).toLocaleDateString('en-CA', { timeZone: TZ() });

// ───────── Каталог
let cat = null;
export function catalog() {
  if (cat) return cat;
  const list = [];
  for (const l of loadBank().lessons) {
    const by = {};
    for (const q of l.questions) (by[q.skill] = by[q.skill] || []).push(q.id);
    for (const [key, qs] of Object.entries(by)) list.push({ id: l.id + ':' + key, lesson: l.id, key, title: (l.skills || {})[key] || key, questions: qs });
  }
  cat = { list, byId: Object.fromEntries(list.map((s) => [s.id, s])) };
  return cat;
}
export const resetCatalog = () => { cat = null; };

// ───────── Ответы учеников группы по навыкам: [{ studentId, skill, at, correct, strong }]
export async function events(studentIds, since = 0) {
  if (!studentIds.length) return [];
  const db = await getDb();
  const q = studentIds.map(() => '?').join(', ');
  const rows = await db.all(`SELECT student_id, lesson_id, created_at, finished_at, result FROM quiz_attempts WHERE status = 'done' AND student_id IN (${q}) AND created_at >= ? AND lesson_id NOT LIKE 'review/%' ORDER BY created_at`, [...studentIds, since]);
  const bank = loadBank().byId;
  const seen = new Set();
  const out = [];
  for (const r of rows) {
    const lesson = canon(r.lesson_id), l = bank[lesson];
    if (!l) continue;
    const first = !seen.has(r.student_id + '|' + lesson); // первая попытка теста урока — сильное подтверждение
    seen.add(r.student_id + '|' + lesson);
    let items = [];
    try { items = JSON.parse(r.result).items || []; } catch { items = []; }
    const at = Number(r.finished_at || r.created_at);
    for (const it of items) {
      const qq = l.questions.find((x) => x.id === it.id);
      if (qq) out.push({ studentId: r.student_id, skill: lesson + ':' + qq.skill, at, correct: !!it.correct, strong: first, source: 'test', lesson, qid: qq.id });
    }
  }
  // вопросы разминки с устройств (модуль 3): первое голосование — сильное подтверждение
  try {
    const polls = await db.all(`SELECT student_id, skill, at, correct FROM poll_answers WHERE round = 1 AND skill IS NOT NULL AND student_id IN (${q}) AND at >= ?`, [...studentIds, since]);
    for (const p of polls) out.push({ studentId: p.student_id, skill: p.skill, at: Number(p.at), correct: !!Number(p.correct), strong: true, source: 'poll' });
  } catch { /* таблицы ещё нет — только тесты */ }
  return out.sort((a, b) => a.at - b.at);
}

// Уровень навыка по ответам одного ученика (отсортированы по времени)
export function levelOf(list, now = Date.now()) {
  if (!list.length) return { level: 'none', due: false };
  const last = list[list.length - 1];
  const strongDays = [...new Set(list.filter((e) => e.correct && e.strong).map((e) => dayOf(e.at)))].sort();
  const anyCorrect = list.some((e) => e.correct);
  const firstOk = list.find((e) => e.correct && e.strong);
  const lastOk = [...list].reverse().find((e) => e.correct);
  let level;
  if (!last.correct) level = 'weak';
  else if (strongDays.length >= 3 && firstOk && lastOk.at - firstOk.at >= 21 * DAY) level = 'mastered';
  else if (strongDays.length >= 2 && (Date.parse(strongDays[strongDays.length - 1]) - Date.parse(strongDays[0])) >= 2 * DAY) level = 'consolidating';
  else level = anyCorrect ? 'intro' : 'weak';
  const since = lastOk ? now - lastOk.at : Infinity;
  const due = level === 'weak' || (level === 'intro' && since >= 7 * DAY) || (level === 'consolidating' && since >= 21 * DAY);
  return { level, due, answers: list.length, lastAt: last.at };
}

// ───────── Навыки группы: по каждому навыку — сколько учеников на каком уровне; самые слабые первыми
export async function groupSkills(group, now = Date.now()) {
  const ids = group.students.map((s) => s.id);
  const ev = await events(ids);
  const { byId } = catalog();
  const per = new Map(); // навык → ученик → ответы
  for (const e of ev) {
    if (!byId[e.skill]) continue;
    if (!per.has(e.skill)) per.set(e.skill, new Map());
    const m = per.get(e.skill);
    (m.get(e.studentId) || m.set(e.studentId, []).get(e.studentId)).push(e);
  }
  const skills = [];
  for (const [id, m] of per) {
    const counts = { weak: 0, intro: 0, consolidating: 0, mastered: 0, none: 0 };
    let due = 0;
    const students = {};
    for (const sid of ids) {
      const l = levelOf(m.get(sid) || [], now);
      counts[l.level]++; if (l.due) due++;
      students[sid] = l.level;
    }
    const s = byId[id], tested = ids.length - counts.none;
    skills.push({ id, lesson: s.lesson, lessonName: program.lessonName(s.lesson), title: s.title, counts, due, tested, students,
      weakShare: tested ? counts.weak / tested : 0 });
  }
  skills.sort((a, b) => b.weakShare - a.weakShare || b.due - a.due);
  return { skills, levels: LEVELS, warmup: await warmupEffect(ids, per, byId, now) };
}

// Разминка (модуль 4): ответы на вопросы ПРОШЛЫХ уроков (голосование, первый круг) — доля верных
// и какие навыки после повтора поднялись на уровень выше (уровень до ответа → уровень сейчас).
const RANK = { none: 0, weak: 1, intro: 2, consolidating: 3, mastered: 4 };
async function warmupEffect(ids, per, byId, now) {
  if (!ids.length) return null;
  const db = await getDb();
  let rows = [];
  try {
    rows = await db.all(`SELECT p.student_id, p.skill, p.correct, p.at, m.lesson_id FROM poll_answers p JOIN class_meetings m ON m.id = p.meeting_id
      WHERE p.round = 1 AND p.skill IS NOT NULL AND p.student_id IN (${ids.map(() => '?').join(', ')})`, ids);
  } catch { return null; }
  const recall = rows.filter((r) => !String(r.skill).startsWith(canon(r.lesson_id) + ':') && byId[r.skill]);
  if (!recall.length) return { answered: 0 };
  const right = recall.filter((r) => Number(r.correct) === 1).length;
  const up = new Map(); // навык → ученики, у кого уровень вырос
  for (const r of recall) {
    const list = per.get(r.skill)?.get(r.student_id) || [];
    const before = levelOf(list.filter((e) => e.at < Number(r.at)), now).level, after = levelOf(list, now).level;
    if (RANK[after] > RANK[before]) (up.get(r.skill) || up.set(r.skill, new Set()).get(r.skill)).add(r.student_id);
  }
  return {
    answered: recall.length, right, rate: Math.round((right / recall.length) * 100),
    improved: [...up.entries()].map(([id, set]) => ({ id, title: byId[id].title, lessonName: program.lessonName(byId[id].lesson), students: set.size })).sort((a, b) => b.students - a.students).slice(0, 6),
  };
}

// Навыки ученика: уровень по каждому навыку, который он проходил
export async function studentSkills(studentId, now = Date.now()) {
  const ev = await events([studentId]);
  const { byId } = catalog();
  const by = new Map();
  for (const e of ev) if (byId[e.skill]) (by.get(e.skill) || by.set(e.skill, []).get(e.skill)).push(e);
  return [...by.entries()].map(([id, list]) => ({ id, lesson: byId[id].lesson, lessonName: program.lessonName(byId[id].lesson), title: byId[id].title, ...levelOf(list, now) }))
    .sort((a, b) => (a.level === 'weak' ? -1 : 0) - (b.level === 'weak' ? -1 : 0) || a.lesson.localeCompare(b.lesson));
}
