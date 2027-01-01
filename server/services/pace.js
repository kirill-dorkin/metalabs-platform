// Время по слайдам (SPEC.md, модуль 5): каждое переключение слайда или шага на пульте во время занятия группы
// записывается само; отчёт «Как прошёл урок» сравнивает план автора (minutes слайдов) с фактом.
// Норму в уроках не меняем: это отчёт для автора (меняет он, по нескольким наблюдениям).
import fs from 'node:fs';
import vm from 'node:vm';
import { getDb } from '../db.js';
import { lessonFile } from '../slides/index.js';
import { canon, idsOf } from '../../engine/lessons.js';
import { IDLE_MS } from './attendance.js';

// Записать состояние пульта: только если сменился слайд или шаг (повторные отправки того же — пропускаем)
export async function log(meetingId, state, now = Date.now()) {
  if (!meetingId || !state || typeof state !== 'object') return;
  const slide = Number(state.slide), step = Number(state.st?.step || 0);
  if (!Number.isInteger(slide) || slide < 0 || slide > 500 || !Number.isInteger(step) || step < 0 || step > 200) return;
  const db = await getDb();
  const last = await db.get('SELECT slide, step FROM slide_log WHERE meeting_id = ? ORDER BY at DESC LIMIT 1', [meetingId]);
  if (last && Number(last.slide) === slide && Number(last.step) === step) return;
  await db.run('INSERT INTO slide_log (meeting_id, at, slide, step) VALUES (?, ?, ?, ?)', [meetingId, now, slide, step]);
  await practiceReached(meetingId, slide, now);
}
// Пульт открыт (раз в минуту): практику открыли раньше 15-й минуты и остались на ней — слайд больше не меняется, log молчит (27.12)
export async function tick(meetingId, now = Date.now()) {
  const last = meetingId && await (await getDb()).get('SELECT slide FROM slide_log WHERE meeting_id = ? ORDER BY at DESC LIMIT 1', [meetingId]);
  if (last) await practiceReached(meetingId, Number(last.slide), now);
}
async function practiceReached(meetingId, slide, now) {
  const db = await getDb();
  // дошли до практики урока: обязательная часть занятия закончилась (онлайн может отключиться). С 27.11 практику урока каждый
  // делает сам по шагам, а дополнительное задание только для тех, кто успел (SPEC.md §7.23): конец объяснения отмечает практика урока
  const m = await db.get('SELECT lesson_id, practice_at, started_at, paused_ms FROM class_meetings WHERE id = ?', [meetingId]);
  // первые 15 минут не считаем: учитель показал практику и вернулся к объяснению, или урок продолжили с практики (27.12: весь онлайн становился «частично»)
  if (m && !m.practice_at && now - Number(m.started_at) - Number(m.paused_ms || 0) >= 15 * 60_000) {
    const s = (await planFor(m.lesson_id, meetingId)).slides[slide];
    if (s && (s.part === 'Практика урока' || s.part === 'Дополнительное задание' || s.part === 'Проект урока' || s.part === 'Печатаем код')) await db.run('UPDATE class_meetings SET practice_at = ? WHERE id = ? AND practice_at IS NULL', [now, meetingId]);
  }
}

// ───────── План урока: слайды автора с минутами и частью урока
const plans = new Map();
const tagless = (s) => String(s || '').replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim();
export function lessonPlan(lessonId) {
  const id = canon(lessonId);
  if (plans.has(id)) return plans.get(id);
  const file = lessonFile(id);
  let L = null;
  try {
    const ctx = { window: {} };
    vm.runInNewContext(fs.readFileSync(file, 'utf8'), ctx, { timeout: 1000 });
    L = ctx.window.LESSON;
  } catch { L = null; }
  const slides = (L?.slides || []).map((s, i) => ({ i, type: s.type, title: tagless(s.title) || TITLE[s.type] || s.type, minutes: Number(s.minutes) || 0, part: partOf(s) }));
  const plan = { id, slides };
  plans.set(id, plan);
  return plan;
}
// Слайды-вопросы занятия с текстом, вариантами и ответом (для разбора голосований; наружу — только преподавателю
// и ученику после закрытия голосования). Номера — как в презентации занятия (с разминкой под группу)
const raws = new Map();
function rawSlides(id) {
  if (raws.has(id)) return raws.get(id);
  let L = null;
  try { const ctx = { window: {} }; vm.runInNewContext(fs.readFileSync(lessonFile(id), 'utf8'), ctx, { timeout: 1000 }); L = ctx.window.LESSON; } catch { L = null; }
  const out = (L?.slides || []).map((s) => (s.type === 'quiz' ? { question: tagless(s.question || s.title), title: tagless(s.title), choices: (s.choices || []).map((c) => tagless(String(c))), correct: Number.isInteger(s.correct) ? s.correct : null, explain: tagless(s.explain || ''), skill: s.skill || null, code: s.code || '' } : null));
  raws.set(id, out);
  return out;
}
export async function quizSlides(lessonId, meetingId) {
  const id = canon(lessonId);
  let list = rawSlides(id).slice();
  if (meetingId) {
    const w = await import('./warmup.js');
    let cur = null;
    try { cur = await w.current(null, id, meetingId); } catch { cur = null; }
    if (cur && cur.locked && cur.picks.length) {
      const add = w.slidesOf(cur.picks, { withAnswers: true }).map((s) => ({ question: tagless(s.question), title: tagless(s.title), choices: (s.choices || []).map((c) => tagless(String(c))), correct: Number.isInteger(s.correct) ? s.correct : null, explain: tagless(s.explain || ''), skill: s.skill || null, code: s.code || '', warmup: true }));
      const at = w.insertAt(lessonPlan(id).slides);
      list = [...list.slice(0, at), ...add, ...list.slice(at)];
    }
  }
  return list;
}
const TITLE = { cover: 'Обложка', end: 'Проверьте себя и тест', summary: 'Шпаргалка', glossary: 'Словарь' };
// Часть урока: разминка / новая тема (по разделу автора) / практика урока / дополнительное задание / итог
function partOf(s) {
  if (s.type === 'cover') return 'Начало';
  if (s.section === 'Разминка') return 'Разминка';
  if (s.type === 'type') return s.project ? 'Проект урока' : 'Печатаем код'; // 29.11: первые минуты практики (с него и время практики, practice_at)
  if (s.type === 'practice') return s.practice === 'solo' ? 'Дополнительное задание' : s.practice === 'joint' ? 'Практика урока' : 'Практика';
  if (s.type === 'end' || s.type === 'summary' || s.type === 'glossary') return 'Итог и тест';
  return 'Тема: ' + (s.section || 'без раздела');
}

// План занятия: урок автора + вопросы разминки под группу, закреплённые за этим занятием (номера слайдов сдвигаются)
export async function planFor(lessonId, meetingId) {
  const plan = lessonPlan(lessonId);
  if (!meetingId) return plan;
  const { current, insertAt } = await import('./warmup.js');
  let w = null;
  try { w = await current(null, lessonId, meetingId); } catch { w = null; }
  const n = w && w.locked ? w.picks.length : 0;
  if (!n) return plan;
  const at = insertAt(plan.slides);
  const add = w.picks.map((x) => ({ type: 'quiz', title: 'Разминка: ' + x.lessonName, minutes: 2, part: 'Разминка', warmup: true }));
  const slides = [...plan.slides.slice(0, at), ...add, ...plan.slides.slice(at)].map((s, i) => ({ ...s, i }));
  return { ...plan, slides };
}

// ───────── Факт: секунды по слайдам из записей одного занятия
function spans(meeting, rows, now) {
  const last = Number(meeting.last_teacher_at);
  const end = meeting.ended_at ? Number(meeting.ended_at) : now - last > IDLE_MS ? last : now;
  const out = new Map(); // слайд → мс
  for (let k = 0; k < rows.length; k++) {
    const r = rows[k];
    if (Number(r.slide) < 0) continue; // пауза
    const to = k + 1 < rows.length ? Number(rows[k + 1].at) : end;
    const ms = Math.max(0, Math.min(to, end) - Number(r.at));
    out.set(Number(r.slide), (out.get(Number(r.slide)) || 0) + ms);
  }
  return out;
}

// «Как прошёл урок» для группы: все её занятия по этому уроку (урок мог занять несколько занятий)
export async function lessonReport(lessonId, groupId, now = Date.now()) {
  const id = canon(lessonId);
  const db = await getDb();
  const ids = idsOf(id);
  const meetings = await db.all(`SELECT * FROM class_meetings WHERE (group_id = ? OR joint_group = ?) AND lesson_id IN (${ids.map(() => '?').join(', ')}) ORDER BY started_at`, [groupId, groupId, ...ids]);
  let plan = lessonPlan(id);
  const fact = new Map();
  const list = [];
  if (meetings.length) plan = await planFor(id, meetings[meetings.length - 1].id); // разминка под группу — в плане занятия
  for (const m of meetings) {
    const rows = await db.all('SELECT at, slide, step FROM slide_log WHERE meeting_id = ? ORDER BY at', [m.id]);
    const sp = spans(m, rows, now);
    let total = 0;
    for (const [i, ms] of sp) { fact.set(i, (fact.get(i) || 0) + ms); total += ms; }
    list.push({ id: m.id, startedAt: Number(m.started_at), live: !m.ended_at && now - Number(m.last_teacher_at) <= IDLE_MS, minutes: Math.round(total / 60_000), logged: rows.length > 0 });
  }
  const min = (ms) => Math.round((ms / 60_000) * 10) / 10;
  const slides = plan.slides.map((s) => ({ ...s, fact: min(fact.get(s.i) || 0), seen: fact.has(s.i) }));
  // части урока по порядку
  const parts = [];
  for (const s of slides) {
    let p = parts.find((x) => x.title === s.part);
    if (!p) { p = { title: s.part, plan: 0, fact: 0, slides: 0, seen: 0 }; parts.push(p); }
    p.plan += s.minutes; p.fact += s.fact; p.slides++; if (s.seen) p.seen++;
  }
  parts.forEach((p) => { p.fact = Math.round(p.fact * 10) / 10; });
  const planTotal = slides.reduce((a, s) => a + s.minutes, 0), factTotal = Math.round(slides.reduce((a, s) => a + s.fact, 0));
  // заметные расхождения: слайд дольше плана втрое и хотя бы на 5 минут; часть урока, которую пропустили или сжали
  const notes = [];
  for (const s of slides) if (s.fact >= 5 && s.fact >= s.minutes * 3) notes.push({ kind: 'long', slide: s.i, text: `Слайд ${s.i + 1} «${s.title}» — ${Math.round(s.fact)} мин при плане ${s.minutes}` });
  for (const p of parts) {
    if (factTotal <= 0 || p.plan < 10 || p.fact >= p.plan * 0.5) continue;
    notes.push({ kind: p.fact < 0.5 ? 'missed' : 'short', text: p.fact < 0.5 ? `${p.title} — не дошли (по плану ${p.plan} мин)` : `${p.title} — ${Math.round(p.fact)} мин из ${p.plan} по плану` });
  }
  return { lesson: id, meetings: list, planTotal, factTotal, parts, slides, notes, recorded: list.some((x) => x.logged) };
}

// ───────── Проверка урока по правилам презентации (SPEC.md, модуль 6): отчёт сборки сайта
let rules = null;
export function lessonRules(lessonId) {
  if (!rules) {
    try { rules = Object.fromEntries(JSON.parse(fs.readFileSync(new URL('../../engine/lesson-rules.json', import.meta.url), 'utf8')).map((r) => [r.id, r])); }
    catch { rules = {}; }
  }
  return rules[canon(lessonId)] || null;
}

// ───────── Что прошло без ученика, пока у него был перерыв (29.11, Кирилл: «после занятия ему автоматически, что он пропустил, давалось
// на изучение»). Перерывы от минуты; слайды — какие показывал преподаватель за это время (slide_log), с названиями по плану занятия.
// Перерыв без «Я здесь» (урок закончился) считается до конца занятия, но не дольше 20 минут
const AWAY_MIN = 60_000, AWAY_MAX = 20 * 60_000;
export async function missedWhileAway(db, studentId) {
  const rows = await db.all(`SELECT a.meeting_id, a.started_at, a.ended_at, m.lesson_id, m.room_code, m.ended_at AS m_end, m.last_teacher_at
    FROM away_log a JOIN class_meetings m ON m.id = a.meeting_id WHERE a.student_id = ? ORDER BY a.started_at`, [String(studentId || '')]);
  const by = new Map();
  for (const r of rows) {
    const from = Number(r.started_at);
    const to = r.ended_at ? Number(r.ended_at) : Math.min(from + AWAY_MAX, Number(r.m_end || r.last_teacher_at) || from + AWAY_MAX);
    if (to - from < AWAY_MIN) continue;
    if (!by.has(r.meeting_id)) by.set(r.meeting_id, { meetingId: r.meeting_id, lessonId: canon(r.lesson_id), room: r.room_code, ms: 0, spans: [] });
    const x = by.get(r.meeting_id); x.ms += to - from; x.spans.push([from, to]);
  }
  const out = [];
  for (const x of by.values()) {
    const log = await db.all('SELECT at, slide FROM slide_log WHERE meeting_id = ? ORDER BY at', [x.meetingId]);
    const seen = new Set();
    for (const [from, to] of x.spans) {
      const before = log.filter((r) => Number(r.at) <= from).pop();
      for (const r of [before, ...log.filter((q) => Number(q.at) > from && Number(q.at) <= to)]) if (r && Number(r.slide) >= 0) seen.add(Number(r.slide));
    }
    if (!seen.size) continue;
    const plan = await planFor(x.lessonId, x.meetingId);
    const slides = [...seen].sort((a, b) => a - b).map((i) => ({ i, title: plan.slides[i]?.title || '' }));
    out.push({ meetingId: x.meetingId, lessonId: x.lessonId, minutes: Math.max(1, Math.round(x.ms / 60_000)), slides, path: `/${x.lessonId}/?live=${x.room}#${slides[0].i + 1}` });
  }
  return out;
}
