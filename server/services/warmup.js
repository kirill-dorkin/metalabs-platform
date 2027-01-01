// Разминка под группу (SPEC.md, модуль 3): после авторского вопроса — вопросы по ошибкам ЭТОЙ группы и по навыкам,
// которые ей пора повторить. Вопросы — из тестов уроков, которые группа уже прошла (программа группы), кроме сегодняшнего.
//   приоритет: «не освоен» у части группы (×3) + «пора повторить» (×1); не больше одного вопроса на навык и на урок;
//   не тот вопрос, что был в разминке этой группы за 14 дней; вопросы с одним верным ответом (голосование — один вариант).
// Набор закрепляется за занятием при «Вести урок» (номера слайдов у преподавателя и учеников совпадают); до этого —
// черновик на группу и урок, его можно поправить на странице урока («другой вопрос», «убрать»).
import crypto from 'node:crypto';
import { getDb } from '../db.js';
import { HttpError } from '../http.js';
import { loadBank, canon } from '../../engine/lessons.js';
import * as groups from './groups.js';
import * as program from './program.js';
import { groupSkills } from './skills.js';
import { groupProfile } from './profile.js';

export const DEFAULT_COUNT = 2;
const DAY = 864e5;
const single = (q) => !Array.isArray(q.correct) || q.correct.length === 1;
const correctOf = (q) => (Array.isArray(q.correct) ? q.correct[0] : q.correct);


// Кандидаты: навыки пройденных уроков, по которым у группы есть «не освоен» или «пора повторить»
async function candidates(group, lessonId, now) {
  const p = await program.program(group.id, now);
  const done = new Set(p.tracks.flatMap((t) => t.lessons).filter((l) => l.done).map((l) => l.id));
  done.delete(canon(lessonId));
  const { skills } = await groupSkills(group, now);
  return skills.filter((s) => done.has(s.lesson) && (s.counts.weak > 0 || s.due > 0))
    .map((s) => ({ ...s, score: s.counts.weak * 3 + s.due }))
    .sort((a, b) => b.score - a.score);
}

async function recentQuestions(db, groupId, now) {
  // и группы, влитые в эту (объединение групп): их ученики эти вопросы недавно уже видели
  let ids = [groupId];
  try { ids = ids.concat((await db.all('SELECT from_group FROM group_merges WHERE into_group = ? AND undone_at IS NULL', [groupId])).map((r) => r.from_group)); } catch { /* объединений нет */ }
  const rows = await db.all(`SELECT picks FROM warmup_picks WHERE group_id IN (${ids.map(() => '?').join(', ')}) AND created_at >= ? AND meeting_id IS NOT NULL`, [...ids, now - 14 * DAY]);
  return new Set(rows.flatMap((r) => { try { return JSON.parse(r.picks).map((x) => x.lesson + ':' + x.qid); } catch { return []; } }));
}

function reasonOf(s) {
  const parts = [];
  if (s.counts.weak) parts.push(`не освоили ${s.counts.weak} из ${s.tested}`);
  if (s.due) parts.push(`пора повторить: ${s.due}`);
  return parts.join(' · ');
}

// Подобрать count вопросов (exclude — вопросы, которые не брать: «другой вопрос»)
export async function pick(group, lessonId, { count = DEFAULT_COUNT, exclude = [], keep = [] } = {}, now = Date.now()) {
  const db = await getDb();
  const bank = loadBank().byId;
  const recent = await recentQuestions(db, group.id, now);
  const skip = new Set(exclude);
  const out = [...keep];
  const usedLessons = new Set(out.map((x) => x.lesson)), usedSkills = new Set(out.map((x) => x.skill));
  for (const s of await candidates(group, lessonId, now)) {
    if (out.length >= count) break;
    if (usedSkills.has(s.id) || usedLessons.has(s.lesson)) continue;
    const l = bank[s.lesson];
    if (!l) continue;
    const key = s.id.split(':')[1];
    const qs = l.questions.filter((q) => q.skill === key && single(q) && !skip.has(s.lesson + ':' + q.id));
    const q = qs.find((x) => !recent.has(s.lesson + ':' + x.id)) || null; // не тот, что был в разминке недавно
    if (!q) continue;
    out.push({ lesson: s.lesson, qid: q.id, skill: s.id, skillTitle: s.title, lessonName: program.lessonName(s.lesson), reason: reasonOf(s),
      order: q.options.map((_, i) => [crypto.randomInt(1e9), i]).sort((a, b) => a[0] - b[0]).map((x) => x[1]) }); // 02.01: верный вариант в банке почти всегда первый
    usedLessons.add(s.lesson); usedSkills.add(s.id);
  }
  return out;
}

// Сколько вопросов: по профилю группы (модуль 13) — «нужна опора» → 3, иначе 2
async function countFor(groupId, now) {
  try { return (await groupProfile(groupId, now)).warmupCount || DEFAULT_COUNT; } catch { return DEFAULT_COUNT; }
}

// Черновик или закреплённый набор для группы и урока
export async function current(groupId, lessonId, meetingId = null) {
  const db = await getDb();
  const id = canon(lessonId);
  if (meetingId) {
    const r = await db.get('SELECT * FROM warmup_picks WHERE meeting_id = ? ORDER BY created_at DESC LIMIT 1', [meetingId]);
    if (r) return { picks: JSON.parse(r.picks), locked: true, createdAt: Number(r.created_at) };
  }
  const r = await db.get('SELECT * FROM warmup_picks WHERE group_id = ? AND lesson_id = ? AND meeting_id IS NULL ORDER BY created_at DESC LIMIT 1', [groupId, id]);
  return r ? { picks: JSON.parse(r.picks), locked: false, createdAt: Number(r.created_at) } : null;
}

async function save(db, groupId, lessonId, picks, now, meetingId = null) {
  await db.run('INSERT INTO warmup_picks (group_id, lesson_id, meeting_id, picks, created_at, locked_at) VALUES (?, ?, ?, ?, ?, ?)',
    [groupId, canon(lessonId), meetingId, JSON.stringify(picks), now, meetingId ? now : null]);
}

// Набор для показа: закреплённый за занятием → черновик (сегодняшний) → подобрать заново и сохранить черновиком
export async function forLesson(groupId, lessonId, { meetingId = null } = {}, now = Date.now()) {
  const had = await current(groupId, lessonId, meetingId);
  if (had && (had.locked || now - had.createdAt < 12 * 3600_000)) return had;
  const group = await groups.get(groupId);
  const db = await getDb();
  const picks = await pick(group, lessonId, { count: await countFor(groupId, now) }, now);
  await save(db, groupId, lessonId, picks, now);
  return { picks, locked: false, createdAt: now };
}

// Номер набора: у презентации учителя и у слайдов учеников он должен совпадать (пустой — вопросов нет)
const keyOf = (picks) => (slidesOf(picks, { withAnswers: false }).length ? crypto.createHash('sha1').update(JSON.stringify(picks.map((x) => x.lesson + ':' + x.qid + (x.order ? ':' + x.order : '')))).digest('hex').slice(0, 10) : '');

// «Вести урок»: закрепить набор за занятием. Ответ — номер закреплённого набора: презентация учителя сверяет со своим
export async function lock(groupId, lessonId, meetingId, now = Date.now()) {
  const db = await getDb();
  const had = await current(groupId, lessonId, meetingId);
  if (had?.locked) return keyOf(had.picks);
  const d = await forLesson(groupId, lessonId, {}, now);
  await save(db, groupId, lessonId, d.picks, now, meetingId);
  return keyOf(d.picks);
}

// Страница урока: «другой вопрос» / «убрать» / «подобрать заново» (только до начала урока)
export async function edit(groupId, lessonId, { action, qid }, now = Date.now()) {
  const d = await forLesson(groupId, lessonId, {}, now);
  if (d.locked) throw new HttpError(409, 'Урок уже идёт — разминка закреплена');
  const group = await groups.get(groupId);
  const db = await getDb();
  let picks = d.picks;
  if (action === 'remove') picks = picks.filter((x) => x.lesson + ':' + x.qid !== qid);
  else if (action === 'replace') {
    const keep = picks.filter((x) => x.lesson + ':' + x.qid !== qid);
    picks = await pick(group, lessonId, { exclude: [qid, ...keep.map((x) => x.lesson + ':' + x.qid)], keep, count: picks.length }, now);
    if (picks.length < d.picks.length) throw new HttpError(409, 'Другого вопроса сейчас нет: этот можно оставить или убрать');
  } else if (action === 'refresh') picks = await pick(group, lessonId, { count: await countFor(groupId, now) }, now);
  else throw new HttpError(400, 'Неизвестное действие');
  await save(db, groupId, lessonId, picks, now);
  return { picks, locked: false, createdAt: now };
}

// ───────── Слайды разминки: вопрос теста → слайд-вопрос (голосование). Ученику до разбора — без ответа и пояснения
export function slidesOf(picks, { withAnswers }) {
  const bank = loadBank().byId;
  return picks.map((x) => {
    const l = bank[x.lesson], q = l && l.questions.find((y) => y.id === x.qid);
    if (!q) return null;
    const track = x.lesson.split('/')[0];
    const lang = track === 'html' ? (/^\s*</.test(q.code || '') ? 'html' : 'css') : 'js';
    const order = x.order || q.options.map((_, i) => i); // набор, закреплённый до 02.01, остаётся в порядке банка: на него записаны голоса
    const slide = {
      type: 'quiz', vote: true, section: 'Разминка', tag: 'разминка · по ошибкам группы', warmup: true,
      title: 'Вспомним <em>' + x.lessonName + '</em>', lead: x.skillTitle, minutes: 2, question: q.text, choices: order.map((i) => q.options[i]),
      ...(q.code ? { code: q.code, lang, file: lang === 'js' ? 'script.js' : lang === 'html' ? 'index.html' : 'style.css' } : {}),
      self: 'Повторяем «' + x.skillTitle + '» из урока ' + x.lessonName + '. Ответьте и проверьте себя.',
    };
    if (withAnswers) Object.assign(slide, { correct: order.indexOf(correctOf(q)), explain: q.explain || '', skill: x.skill, notes: 'Почему этот вопрос: ' + x.reason + '. Навык: «' + x.skillTitle + '» (' + x.lessonName + (q.slide ? ', слайд ' + q.slide : '') + ').' });
    else Object.assign(slide, { correct: -1, explain: '' });
    return slide;
  }).filter(Boolean);
}

// Код, который вставляет слайды разминки после авторской разминки (ключ — чтобы ученик перезагрузил урок, если набор поменялся)
export function injection(picks, { withAnswers }) {
  const add = slidesOf(picks, { withAnswers });
  return `\n;(function(){var L=window.LESSON;if(!L||!L.slides)return;var add=${JSON.stringify(add)};var at=1;L.slides.forEach(function(s,i){if(s.section==='Разминка')at=i+1;});`
    + `L.slides.splice.apply(L.slides,[at,0].concat(add));L.warmupKey=${JSON.stringify(keyOf(picks))};L.warmupAt=at;L.warmupCount=add.length;})();\n`;
}
// Где разминка встала в уроке (как в injection): после последнего авторского слайда «Разминка», иначе после обложки
export function insertAt(planSlides) {
  let at = 1;
  planSlides.forEach((s, i) => { if (s.part === 'Разминка') at = i + 1; });
  return at;
}
