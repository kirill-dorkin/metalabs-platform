// Программа группы: у каждой группы своя линия прогресса по курсу (группы начинали в разное время).
// Список уроков — из движка (engine/course.json собирает scripts/export-course.mjs из данных курса courses/fullstack): своего у сервера нет.
//
// Урок группы ПРОВЕДЁН, если:
//   • по ссылке группы шла трансляция этого урока не меньше DONE_MIN минут (сумма занятий, паузы не в счёт) — само;
//   • или преподаватель отметил: стартовая точка группы («уже прошли JS #20»), правка вручную,
//     «провели без трансляции». Отметка «не пройден» перекрывает занятия, которые были ДО неё (поздние — считаются).
//
// Защита от случайных ошибок — на сервере, а не только в интерфейсе (кнопку не нажать даже по прямой ссылке):
//   • пока место группы в программе не задано — ссылки уроков группы и трансляции не создаются;
//   • вести трансляцию для группы можно только СЛЕДУЮЩИЙ урок её линии (или продолжить последний проведённый,
//     если он шёл трансляцией недавно — урок не уложился в одно занятие);
//   • ссылку урока можно создать заранее только на следующий урок и один после него;
//   • направление открывается, когда пройдены предыдущие (AFTER): JavaScript — после HTML&CSS и Git и т. д.;
//   • итоговый тест блока — только когда группа прошла все уроки блока, и не больше одного открытого на группу и блок.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { getDb } from '../db.js';
import { HttpError } from '../http.js';
import { canon } from '../../engine/lessons.js';
import { IDLE_MS } from './attendance.js';
import * as groups from './groups.js';
import * as live from './live.js';
import { examBank } from '../../engine/banks/index.js';

const FILE = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'engine', 'course.json');
export const COURSE = JSON.parse(fs.readFileSync(FILE, 'utf8'));
export const DONE_MIN = 25;               // минут трансляции урока для группы — урок проведён (если «Завершить» не нажали)
export const STOP_MIN = 15;               // «Завершить трансляцию» после стольких минут — урок проведён
const CONTINUE_MS = 7 * 24 * 3600_000;    // продолжить последний проведённый урок можно в течение недели
// какие направления должны быть пройдены целиком, чтобы начать это: из данных курса (tracks[].after). Все по очереди, у группы
// один следующий урок: «Старт» → HTML&CSS (у растянутой со вторым месяцем) → Git → JavaScript… (28.11: Git раньше шёл параллельно
// с HTML&CSS, и у новой группы было два «Следующих»; группы на деле проходили Git после HTML&CSS)
export const AFTER = Object.fromEntries(COURSE.tracks.map((t) => [t.id, t.after || []]));

const pad = (n) => String(n).padStart(2, '0');
const TRACKS = COURSE.tracks.map((t) => ({ ...t, lessons: t.lessons.map((l) => ({ ...l, id: t.id + '/' + pad(l.n), track: t.id })) }));
const BY_TRACK = Object.fromEntries(TRACKS.map((t) => [t.id, t]));
export const ORDER = TRACKS.flatMap((t) => t.lessons);           // весь курс по порядку
const INTRO = new Set(TRACKS.filter((t) => t.intro).map((t) => t.id)); // вводные занятия первой недели («Старт»)
export const isIntro = (id) => INTRO.has(String(id).split('/')[0]); // у вводного занятия нет теста урока и шпаргалки
// ознакомительная неделя (docs/STANDARD.md §2.10, 02.01): тест, самостоятельное и домашнее по желанию, ни срока, ни долга, ни двойки (grades.js)
export const freeWeek = (id) => (COURSE.introWeek || []).includes(canon(id));
const INDEX = Object.fromEntries(ORDER.map((l, i) => [l.id, i]));
export const isLesson = (id) => INDEX[canon(id)] !== undefined;

// ───────── Растяжка (27.11, docs/STANDARD.md §2.9): у растянутой группы после урока after уроки второго месяца. Список даёт
// движок (engine/course.json, second; scripts/export-course.mjs): htmlx/14 — урок HTML&CSS #14, свой урок со своей презентацией
export const SECOND = COURSE.second || {};
const STRETCH_AFTER = [...new Set(Object.values(SECOND).map((s) => s.after))];

// ───────── Уроки по выбору группы (02.01, SPEC.md §7.43): прошли всю программу, и учитель выбирает, что провести ещё, до PLUS_MAX уроков.
// Темы и уроки даёт движок (engine/course.json, electives), выбор группы лежит в study_groups.plus по порядку уроков
const ELECTIVES = COURSE.electives || { max: 0, topics: [] };
export const PLUS_MAX = ELECTIVES.max;
export const PLUS = Object.fromEntries(ELECTIVES.topics.flatMap((t) => t.lessons.map((l) => [l.id, { ...l, topic: t.id }])));
const plusOf = (row) => { try { return JSON.parse(row?.plus || '[]').filter((id) => PLUS[id]); } catch { return []; } };

export const lessonName = (id) => {
  if (PLUS[id]) return PLUS[id].name;
  const s = SECOND[id];
  if (s) return BY_TRACK[s.track].prefix + ' #' + s.n;
  const l = ORDER[INDEX[canon(id)]];
  return l ? BY_TRACK[l.track].prefix + ' #' + l.n : String(id);
};
export const lessonTitle = (id) => {
  if (PLUS[id]) return PLUS[id].name + '. ' + PLUS[id].title;
  const s = SECOND[id];
  if (s) return lessonName(id) + '. ' + s.title;
  const l = ORDER[INDEX[canon(id)]];
  return l ? lessonName(id) + '. ' + l.title : String(id);
};
const DATE = (ms) => new Date(ms).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', timeZone: process.env.APP_TZ || 'Asia/Bishkek' });

// ───────── Состояние программы группы
// Занятия группы → минуты по урокам; отметки → итог по каждому уроку
async function load(db, groupId, now) {
  const row = await db.get('SELECT program_at, stretch, plus FROM study_groups WHERE id = ?', [groupId]);
  const stretch = (() => { try { return JSON.parse(row?.stretch || '[]').filter((a) => STRETCH_AFTER.includes(a)); } catch { return []; } })();
  const seconds = Object.entries(SECOND).filter(([, s]) => stretch.includes(s.after)).map(([id]) => ({ id }));
  const plus = plusOf(row);
  const marks = new Map((await db.all('SELECT lesson_id, state, source, at FROM group_lessons WHERE group_id = ?', [groupId])).map((m) => [m.lesson_id, m]));
  const meetings = await db.all('SELECT lesson_id, started_at, ended_at, last_teacher_at, paused_ms, end_reason FROM class_meetings WHERE group_id = ? OR joint_group = ? ORDER BY started_at', [groupId, groupId]); // и совместные (25.12)
  const byLesson = new Map();
  for (const m of meetings) {
    const id = canon(m.lesson_id);
    const last = Number(m.last_teacher_at);
    const end = m.ended_at ? Number(m.ended_at) : now - last > IDLE_MS ? last : now;
    const active = Math.max(0, end - Number(m.started_at) - Number(m.paused_ms || 0));
    const x = byLesson.get(id) || { list: [] };
    x.list.push({ start: Number(m.started_at), end, active, stopped: m.end_reason === 'stop' });
    byLesson.set(id, x);
  }
  const lessons = new Map();
  for (const l of [...ORDER, ...seconds, ...plus.map((id) => ({ id }))]) {
    const mark = marks.get(l.id);
    // «не пройден» перекрывает занятия до отметки; занятия после неё считаются. Занятие, которое в этот момент шло, считается с минуты отметки
    // (27.12: место группы поправили в начале урока, и проведённый урок не засчитался)
    const from = mark?.state === 'undone' ? Number(mark.at) : 0;
    const ms = (byLesson.get(l.id)?.list || []).map((m) => (m.start <= from ? { ...m, start: from, active: Math.min(m.active, m.end - from) } : m)).filter((m) => m.active > 60_000 || m.start > from);
    const minutes = Math.round(ms.reduce((s, m) => s + m.active, 0) / 60_000);
    // урок проведён: преподаватель нажал «Завершить трансляцию» (и трансляция шла не меньше STOP_MIN — иначе это похоже на ошибку),
    // или трансляция шла DONE_MIN минут (забыли «Завершить»)
    const byMeeting = minutes >= DONE_MIN || (ms.some((m) => m.stopped) && minutes >= STOP_MIN);
    const done = (mark?.state === 'done') || byMeeting;
    const lastMeeting = ms.length ? ms[ms.length - 1].end : null;
    lessons.set(l.id, {
      done, minutes, lastMeeting,
      source: byMeeting ? 'meeting' : mark?.state === 'done' ? mark.source : null,
      date: byMeeting ? ms[0].start : mark?.state === 'done' ? Number(mark.at) : null,
    });
  }
  // вводные занятия (27.11): у группы, которая начала до них, отметок «Старт» нет. Ушла дальше — они засчитаны («до платформы»),
  // иначе её следующий урок сменился бы на «Старт #1»
  const further = ORDER.some((l) => !INTRO.has(l.track) && lessons.get(l.id).done);
  for (const l of ORDER) if (INTRO.has(l.track) && further && !marks.has(l.id) && !lessons.get(l.id).done) lessons.set(l.id, { ...lessons.get(l.id), done: true, source: 'start', date: null });
  return { set: !!(row && row.program_at), lessons, stretch, plus };
}

function shape(st) {
  const tracks = TRACKS.map((t) => {
    // у растянутой группы после уроков раздела его вторые занятия (уроки 14–25 у HTML&CSS)
    const more = Object.entries(SECOND).filter(([, s]) => s.track === t.id && st.stretch.includes(s.after)).map(([id, s]) => ({ id, n: s.n, title: s.title, second: true }));
    const ls = [...t.lessons, ...more].map((l) => ({ id: l.id, n: l.n, title: l.title, ...(l.second ? { second: true } : {}), ...st.lessons.get(l.id) }));
    const done = ls.filter((l) => l.done).length;
    return { id: t.id, name: t.name, prefix: t.prefix, short: t.short, color: t.color, total: ls.length, done, lessons: ls };
  });
  if (st.plus.length) {
    const ls = st.plus.map((id) => ({ id, n: PLUS[id].n, title: PLUS[id].title, name: PLUS[id].name, ...st.lessons.get(id) }));
    tracks.push({ ...ELECTIVES.track, total: ls.length, done: ls.filter((l) => l.done).length, lessons: ls });
  }
  const byId = Object.fromEntries(tracks.map((t) => [t.id, t]));
  for (const t of tracks) {
    const complete = t.done === t.total;
    const open = (AFTER[t.id] || t.after).every((p) => byId[p].done === byId[p].total);
    t.status = complete ? 'done' : open ? 'open' : 'locked';
    const next = complete ? null : t.lessons.find((l) => !l.done);
    t.next = next ? { id: next.id, n: next.n, title: next.title, name: lessonName(next.id) } : null;
    t.after = t.next ? t.lessons.slice(t.lessons.indexOf(t.lessons.find((l) => l.id === next.id)) + 1).find((l) => !l.done) || null : null;
    const lastDone = [...t.lessons].reverse().find((l) => l.done) || null;
    t.last = lastDone ? { id: lastDone.id, name: lessonName(lastDone.id), source: lastDone.source, date: lastDone.date, lastMeeting: lastDone.lastMeeting } : null;
  }
  const main = tracks.filter((t) => t.id !== 'plus');
  const blocks = [...COURSE.blocks, ...(st.plus.length ? [{ n: COURSE.blocks.length + 1, title: 'Уроки по выбору', tracks: ['plus'] }] : [])].map((b) => {
    const ts = b.tracks.map((id) => byId[id]);
    const total = ts.reduce((s, t) => s + t.total, 0), done = ts.reduce((s, t) => s + t.done, 0);
    return { n: b.n, id: 'b' + b.n, title: b.title, tracks: b.tracks, total, done, complete: done === total };
  });
  const current = tracks.filter((t) => t.status === 'open' && t.next).map((t) => ({ ...t.next, track: t.id, color: t.color }));
  const doneAll = tracks.reduce((s, t) => s + t.done, 0);
  // stretch: растянута ли группа и на сколько занятий второй месяц (кнопка «Растянуть HTML&CSS» на странице группы)
  return { set: st.set, tracks, blocks, current, done: doneAll, total: tracks.reduce((s, t) => s + t.total, 0), stretch: { on: st.stretch.length > 0, add: Object.keys(SECOND).length },
    // open: вся программа пройдена, учитель может выбирать
    plus: { open: st.set && main.every((t) => t.done === t.total), on: st.plus, max: PLUS_MAX } };
}

// Уроки, которые группа уже проходила (22.12): проведён на платформе (было занятие, в том числе идёт сейчас), отмечен пройденным
// или это её текущий урок,
// и только с карты курса группы (второе занятие растянутой группы — если её растянули). Долги, оценки и «тестов сдано» — только по ним:
// тест урока впрок (кнопка «Тест урока» на итоговом слайде любой презентации) не делает урок долгом всей группе
export async function heldLessons(groupId, now = Date.now()) {
  const st = await load(await getDb(), groupId, now);
  // и текущий урок группы (следующий по программе): тест по ссылке группы дают на нём, ещё до отметки «пройден»
  // группа без места в программе (не задали): где она — неизвестно, в счёт всё с её карты курса, как до 22.12
  const at = (l) => l.date || l.lastMeeting || 0; // когда урок был: по нему считают, чей это урок (students.js)
  if (!st.set) return new Map([...st.lessons].map(([id, l]) => [id, at(l)]));
  const cur = shape(st).current.map((l) => l.id);
  return new Map([...cur.map((id) => [id, at(st.lessons.get(id) || {})]), ...[...st.lessons].filter(([, l]) => l.done || l.minutes > 0 || l.lastMeeting).map(([id, l]) => [id, at(l)])]);
}

export async function program(groupId, now = Date.now()) {
  const db = await getDb();
  return shape(await load(db, groupId, now));
}

// Урок проведён на платформе: трансляцией или отмечен учителем на занятии; «группа на js/14» при заведении группы не урок
export const onPlatform = (l) => !!(l.done && l.date && ['meeting', 'nobroadcast', 'joined'].includes(l.source));
const DAY = 864e5;
// Новичок в идущей группе (22.12): уроки, пройденные группой до его прихода, «до вас», не его счёт. Новичок пришёл позже суток от создания
// группы (кто в списке с начала, проходил и уроки до платформы). Урок без даты (до платформы) «до вас», только если группа уже вела уроки
// на платформе до его прихода: иначе у всех, кого поставили в группу после её создания, «0 уроков пройдено» (24.12)
export function beforeJoin(p, createdAt, joined) {
  const active = p.tracks.some((t) => t.lessons.some((l) => onPlatform(l) && l.date + DAY < joined));
  return (l) => !!(l.done && joined > createdAt + DAY && (onPlatform(l) ? l.date + DAY < joined : active));
}
// Уроки, которые ученик прошёл в прежних группах (перевод, объединение групп): Map урок → { ...урок той группы, groupId }.
// «Записан не в ту группу» и «связали не ту пару» (swap): её уроки до платформы не его, считаются только занятия, на которых он в ней числился (02.01)
export async function passedBefore(studentId, now = Date.now()) {
  const rows = await (await getDb()).all(`SELECT m.from_group, m.from_since, m.at, g.created_at, e.reason FROM student_moves m JOIN study_groups g ON g.id = m.from_group
    LEFT JOIN study_events e ON e.student_id = m.student_id AND e.at = m.at AND e.kind = 'move' WHERE m.student_id = ? ORDER BY m.at`, [studentId]);
  const out = new Map();
  for (const m of rows) {
    const p = await program(m.from_group, now), before = beforeJoin(p, Number(m.created_at), Number(m.from_since));
    for (const l of p.tracks.flatMap((t) => t.lessons)) {
      if (l.done && !before(l) && (!l.date || l.date < Number(m.at)) && (onPlatform(l) || !['mistake', 'swap'].includes(m.reason)) && !out.has(l.id)) out.set(l.id, { ...l, groupId: m.from_group });
    }
  }
  return out;
}

// ───────── Что можно с уроком для группы
// state: unset | next | continue | soon (следующий после следующего) | done | later | locked
export function lessonStatus(p, group, lessonId, now = Date.now()) {
  const id = canon(lessonId);
  // урок ищем в программе этой группы: второе занятие (htmlx/02) есть только у растянутой
  const t = p.tracks.find((x) => x.lessons.some((y) => y.id === id));
  if (!t) return { state: 'none', canLink: false, canTeach: false, message: PLUS[id] ? `${group.title}: урок «${lessonName(id)}» по выбору группы. Его ставят на странице группы, когда пройдена вся программа.` : SECOND[id] ? `${group.title}: второй месяц ${BY_TRACK[SECOND[id].track].name} только у растянутой группы. Растянуть можно на странице группы.` : 'Такого урока нет в программе курса' };
  const me = t.lessons.find((x) => x.id === id);
  const where = p.current.length ? p.current.map((c) => c.name).join(' и ') : 'все уроки курса пройдены';
  if (!p.set) return { state: 'unset', canLink: false, canTeach: false, message: `${group.title}: место в программе ещё не задано. Укажите его на странице группы — без этого платформа не знает, какой урок у группы следующий.` };
  if (t.status === 'locked') {
    const need = (AFTER[t.id] || t.after).map((x) => p.tracks.find((y) => y.id === x)).filter((y) => y.status !== 'done');
    return { state: 'locked', canLink: false, canTeach: false, message: `${group.title}: до этого направления группа ещё не дошла — сначала ${need.map((y) => `${y.name} (пройдено ${y.done} из ${y.total})`).join(', ')}. Сейчас у группы: ${where}.` };
  }
  if (t.next && t.next.id === id) return { state: 'next', canLink: true, canTeach: true, message: `${group.title}: следующий урок группы.` };
  if (me.done) {
    const recent = t.last && t.last.id === id && me.source === 'meeting' && me.lastMeeting && now - me.lastMeeting <= CONTINUE_MS;
    if (recent) return { state: 'continue', canLink: true, canTeach: true, message: `${group.title}: урок проведён ${DATE(me.date)}. Можно продолжить его, если не успели. Следующий урок группы — ${where}.` };
    return { state: 'done', canLink: true, canTeach: false, message: `${group.title}: этот урок уже пройден${me.date ? ' ' + DATE(me.date) : ''}. Трансляцию для группы повторно не ведём — следующий урок группы: ${where}. Ссылка на пройденный урок открывает его ученикам «сам», для повторения; все такие ссылки — на странице группы: «Ссылки на пройденные уроки».` };
  }
  if (t.after && t.after.id === id) return { state: 'soon', canLink: true, canTeach: false, message: `${group.title}: ссылку можно подготовить заранее, но вести урок — после ${t.next.name}: он у группы следующий.` };
  const gap = t.lessons.slice(0, t.lessons.indexOf(me)).filter((x) => !x.done).length;
  return { state: 'later', canLink: false, canTeach: false, message: `${group.title}: рано — сейчас у группы ${where}, до этого урока ещё ${gap} ${plural(gap, 'урок', 'урока', 'уроков')}.` };
}
const plural = (n, one, few, many) => (n % 10 === 1 && n % 100 !== 11 ? one : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20) ? few : many);

async function statusFor(groupId, lessonId) {
  const group = await groups.get(groupId);
  const p = await program(group.id);
  return { group, p, s: lessonStatus(p, group, lessonId) };
}
// Пройден ли урок группой (для ссылок: пройденный — открыт «сам», без трансляции). Кэш на минуту: ученики до урока
// опрашивают ссылку раз в секунду, а программа — несколько запросов к базе
const passedCache = new Map();
export async function isPassed(groupId, lessonId, now = Date.now()) {
  const k = groupId + ':' + canon(lessonId), hit = passedCache.get(k);
  if (hit && now - hit.at < 60_000) return hit.v;
  let v = false;
  try { const group = await groups.get(groupId); const p = await program(group.id, now); v = lessonStatus(p, group, lessonId, now).state === 'done'; } catch { v = false; }
  passedCache.set(k, { at: now, v });
  return v;
}
live.setPassedCheck((g, l) => isPassed(g, l));
const forgetPassed = (groupId) => { for (const k of passedCache.keys()) if (k.startsWith(groupId + ':')) passedCache.delete(k); };

// Ссылки на все пройденные уроки группы — по порядку курса (страница группы: «скопировать для учеников»)
export async function passedLinks(groupId, now = Date.now()) {
  const group = await groups.get(groupId);
  const p = await program(group.id, now);
  const done = p.tracks.flatMap((t) => t.lessons).filter((l) => lessonStatus(p, group, l.id, now).state === 'done');
  const rooms = await live.passedRooms(group.id, done.map((l) => l.id));
  return done.map((l) => {
    const r = rooms.get(l.id);
    return { lesson: l.id, name: lessonName(l.id), title: l.title, code: r.code, path: `/${l.id}/?live=${r.code}` };
  });
}

// совместное занятие (26.12): ссылка одна на двоих и записана на одну из групп; урок можно вести, если он следующий хотя бы у одной
async function mateCan(groupId, lessonId, can) {
  const mate = (await groups.get(groupId)).jointWith;
  return mate ? !!(await statusFor(mate, lessonId)).s[can] : false;
}
// ссылка урока для группы — следующий урок и один после него; пройденные — для теста
export async function assertLink(groupId, lessonId) {
  const { s } = await statusFor(groupId, lessonId);
  if (!s.canLink && !await mateCan(groupId, lessonId, 'canLink')) throw new HttpError(409, s.message, { reason: 'program', state: s.state });
}
// трансляция урока для группы (занятие, посещаемость) — только следующий урок или продолжение
export async function assertTeach(groupId, lessonId) {
  const { s } = await statusFor(groupId, lessonId);
  if (!s.canTeach && !await mateCan(groupId, lessonId, 'canTeach')) throw new HttpError(409, s.message, { reason: 'program', state: s.state });
}
// итоговый тест для группы: пройдены все уроки его разделов (bank.tracks: HTML&CSS, Git, JS+TS…), открытого тестирования этого теста у группы нет
export async function assertExam(groupId, examId) {
  const group = await groups.get(groupId);
  const p = await program(group.id);
  if (!p.set) throw new HttpError(409, `${group.title}: место в программе ещё не задано — укажите его на странице группы.`, { reason: 'program', field: 'group' });
  const bank = examBank(examId);
  if (!bank) throw new HttpError(400, 'Нет такого итогового теста', { field: 'block' });
  if (bank.legacy) throw new HttpError(400, `Тест «${bank.title}» заменён отдельными тестами — выберите другой`, { field: 'block' }); // как createSession: сначала — что тест устарел
  // тестирование курса (bank.needs) открывается после своих уроков: «JavaScript, уроки 1–12» после 12 уроков, а не после всего раздела
  const left = bank.needs
    ? Object.entries(bank.needs).map(([id, n]) => ({ ...p.tracks.find((t) => t.id === id), total: n })).filter((t) => t.id && t.done < t.total)
    : bank.tracks.map((id) => p.tracks.find((t) => t.id === id)).filter((t) => t.done < t.total);
  if (left.length) throw new HttpError(409, `${group.title}: «${bank.title}» ещё не пройден — ${left.map((t) => `${t.name} ${t.done} из ${t.total}`).join(', ')}. Итоговый тест — после всех уроков.`, { reason: 'program', field: 'block' });
  const db = await getDb();
  const open = await db.get("SELECT title FROM exam_sessions WHERE group_id = ? AND block = ? AND status = 'open'", [group.id, examId]);
  if (open) throw new HttpError(409, `${group.title}: итоговое тестирование «${bank.title}» уже открыто — «${open.title}». Продолжайте в нём или закройте его.`, { reason: 'program', field: 'block' });
}

// ───────── Правка программы (только осознанно: в кабинете — с подтверждением)
// rows: [[lessonId, state], …] — одним запросом (на Neon каждый запрос — поход по сети)
async function upsertMany(db, groupId, rows, source, at) {
  if (!rows.length) return;
  await db.run(`INSERT INTO group_lessons (group_id, lesson_id, state, source, at) VALUES ${rows.map(() => '(?, ?, ?, ?, ?)').join(', ')}
    ON CONFLICT (group_id, lesson_id) DO UPDATE SET state = excluded.state, source = excluded.source, at = excluded.at`, rows.flatMap(([id, state]) => [groupId, id, state, source, at]));
}
const upsert = (db, groupId, lessonId, state, source, at) => upsertMany(db, groupId, [[lessonId, state]], source, at);
const markSet = (db, groupId, at) => db.run('UPDATE study_groups SET program_at = ? WHERE id = ?', [at, groupId]);

// правка места не трогает уже пройденные: иначе урок без трансляции получал сегодняшнюю дату, и с ним пропадали оценки и долги (27.12)
async function changed(groupId, rows, now) {
  const done = new Set((await program(groupId, now)).tracks.flatMap((t) => t.lessons).filter((l) => l.done).map((l) => l.id));
  return rows.filter(([id, state]) => state !== 'done' || !done.has(id));
}

// «Группа сейчас на уроке X»: всё, что раньше X по курсу, — пройдено; X и дальше — нет
// 24.12: у группы нет места в программе (ни отметок уроков, ни занятий): так приходят новые группы из CRM, у их учеников «0 уроков пройдено»
export async function unplaced(groupId) {
  const db = await getDb();
  return !(await db.get('SELECT 1 AS x FROM group_lessons WHERE group_id = ? LIMIT 1', [groupId])) && !(await db.get('SELECT 1 AS x FROM class_meetings WHERE group_id = ? OR joint_group = ? LIMIT 1', [groupId, groupId]));
}
export async function setPosition(groupId, lessonId, now = Date.now()) {
  const group = await groups.get(groupId);
  const id = canon(String(lessonId || ''));
  if (INDEX[id] === undefined) throw new HttpError(400, 'Выберите урок, с которого группа продолжает', { field: 'position' });
  const db = await getDb();
  const pos = INDEX[id];
  // и вторые занятия растянутой группы (htmlx): пройдены, если урок, после которого они идут, позади — растяжку можно включить до или после
  const seconds = Object.entries(SECOND).map(([sid, s]) => [sid, INDEX[canon(s.after)] < pos ? 'done' : 'undone']);
  await upsertMany(db, group.id, await changed(group.id, [...ORDER.map((l) => [l.id, INDEX[l.id] < pos ? 'done' : 'undone']), ...seconds], now), 'start', now);
  await markSet(db, group.id, now);
  forgetPassed(group.id);
  return program(group.id, now);
}

// Догнать группу-партнёра (25.12, совместные занятия): что прошла она, отмечается пройденным и здесь, и следующий урок у обеих один.
// Только вперёд: своё пройденное, даты и занятия не меняются. Группа сама ушла дальше партнёра — ничего не делаем ('ahead'): решает человек
export async function catchUp(groupId, partnerId, now = Date.now()) {
  if (await unplaced(partnerId)) return 'no';
  const [a, b] = [await program(groupId, now), await program(partnerId, now)];
  const doneOf = (p) => new Set(p.tracks.flatMap((t) => t.lessons.filter((l) => l.done).map((l) => l.id)));
  const mine = doneOf(a), theirs = doneOf(b), empty = await unplaced(groupId);
  if (!empty && ORDER.some((l) => mine.has(l.id) && !theirs.has(l.id))) return 'ahead';
  const add = ORDER.filter((l) => theirs.has(l.id) && !mine.has(l.id)).map((l) => l.id);
  if (!empty && !add.length) return 'same';
  const reached = Math.max(-1, ...ORDER.filter((l) => theirs.has(l.id)).map((l) => INDEX[l.id]));
  const seconds = Object.entries(SECOND).filter(([id, s]) => !mine.has(id) && INDEX[canon(s.after)] < reached).map(([id]) => id);
  const db = await getDb();
  await upsertMany(db, groupId, [...add, ...seconds].map((id) => [id, 'done']), 'start', now);
  if (empty) await upsertMany(db, groupId, ORDER.filter((l) => !theirs.has(l.id)).map((l) => [l.id, 'undone']), 'start', now); // место в программе задано, даже если партнёр на первом уроке
  await markSet(db, groupId, now);
  forgetPassed(groupId);
  return 'done';
}

// Одно направление: «пройдено N уроков» (уроки 1…N — пройдены, остальные — нет)
export async function setTrack(groupId, trackId, count, now = Date.now()) {
  const group = await groups.get(groupId);
  const t = BY_TRACK[trackId];
  const n = Number(count);
  if (!t) throw new HttpError(400, 'Неизвестное направление', { field: 'track' });
  if (!Number.isInteger(n) || n < 0 || n > t.lessons.length) throw new HttpError(400, `Число уроков — от 0 до ${t.lessons.length}`, { field: 'count' });
  const db = await getDb();
  await upsertMany(db, group.id, await changed(group.id, t.lessons.map((l) => [l.id, l.n <= n ? 'done' : 'undone']), now), 'manual', now);
  await markSet(db, group.id, now);
  forgetPassed(group.id);
  return program(group.id, now);
}

// «Не закончили, продолжим на следующем» (22.11, docs/TZ.md 3.2 п. 4): урок прошёл трансляцией, но не уложился в занятие —
// отметка «не пройден» с этого момента: прошлые занятия урока не в счёт, следующее занятие группы получает тот же урок.
// Только сразу после урока (последнее занятие урока — не старше 2 дней): позже это уже правка программы, а не продолжение
export const CONTINUE_DAYS = 2;
export async function markContinue(groupId, lessonId, now = Date.now()) {
  const { group, s } = await statusFor(groupId, lessonId);
  const db = await getDb();
  const id = canon(lessonId);
  const last = await db.get('SELECT MAX(started_at) AS at FROM class_meetings WHERE (group_id = ? OR joint_group = ?) AND lesson_id = ?', [group.id, group.id, id]);
  if (!(s.state === 'done' || s.state === 'continue') || !last?.at) throw new HttpError(409, 'Продолжить можно только урок, который группа уже начала на занятии');
  if (now - Number(last.at) > CONTINUE_DAYS * 86_400_000) throw new HttpError(409, `«Продолжим на следующем» — только в течение ${CONTINUE_DAYS} дней после занятия. Позже поменяйте место группы в программе`);
  await upsert(db, group.id, id, 'undone', 'continue', now);
  forgetPassed(group.id);
  return program(group.id, now);
}

// «Растянуть HTML&CSS на второй месяц» (конец первого месяца, когда группу совмещают с той, что начала позже). Убрать растяжку
// можно, пока второй месяц не начали: проведённые вторые занятия иначе пропали бы из программы
export async function setStretch(groupId, on, now = Date.now()) {
  const group = await groups.get(groupId);
  if (!STRETCH_AFTER.length) throw new HttpError(400, 'В курсе нет второго месяца');
  if (!on) {
    const p = await program(group.id, now);
    if (p.tracks.some((t) => t.lessons.some((l) => l.second && ((l.done && l.source !== 'start') || l.minutes > 0)))) throw new HttpError(409, `${group.title}: второй месяц уже идёт, растяжку не убрать. Если нужно, поменяйте место группы в программе`);
  }
  const db = await getDb();
  await db.run('UPDATE study_groups SET stretch = ? WHERE id = ?', [on ? JSON.stringify(STRETCH_AFTER) : null, group.id]);
  // 25.12: растянули задним числом (группа уже прошла уроки после второго месяца, как Fullstack-14 у менеджера) — второй месяц позади:
  // его занятия без отметок засчитать, иначе следующим уроком стал бы HTML&CSS #14
  if (on) {
    const p = await program(group.id, now);
    const done = new Set(p.tracks.flatMap((t) => t.lessons.filter((l) => l.done && !l.second).map((l) => l.id)));
    const marked = new Set((await db.all('SELECT lesson_id FROM group_lessons WHERE group_id = ?', [group.id])).map((r) => r.lesson_id));
    const past = Object.entries(SECOND).filter(([sid, x]) => !marked.has(sid) && ORDER.some((l) => INDEX[l.id] > INDEX[canon(x.after)] && done.has(l.id))).map(([sid]) => [sid, 'done']);
    await upsertMany(db, group.id, past, 'start', now);
  }
  forgetPassed(group.id);
  return program(group.id, now);
}

// Уроки по выбору группы: list, номера уроков по порядку. Только когда программа пройдена; уроки темы идут подряд с первого (второй
// стоит на первом), проведённый урок из списка не убрать. Группы, которые занимаются вместе, получают один список
export async function setPlus(groupId, list, now = Date.now()) {
  const group = await groups.get(groupId), db = await getDb();
  const ids = Array.isArray(list) ? [...new Set(list.map(String))] : null;
  if (!ids || ids.some((id) => !PLUS[id])) throw new HttpError(400, 'Такого урока по выбору нет', { field: 'plus' });
  if (ids.length > PLUS_MAX) throw new HttpError(400, `По выбору не больше ${PLUS_MAX} уроков, отмечено ${ids.length}`, { field: 'plus' });
  for (const t of ELECTIVES.topics) {
    const mine = ids.filter((id) => PLUS[id].topic === t.id);
    if (mine.some((id, i) => id !== t.lessons[i].id)) throw new HttpError(400, `«${t.title}»: уроки темы идут по порядку, начиная с первого`, { field: 'plus' });
  }
  const p = await program(group.id, now);
  if (!p.plus.open) throw new HttpError(409, `${group.title}: уроки по выбору открываются, когда пройдена вся программа`, { reason: 'program' });
  const held = (p.tracks.find((t) => t.id === 'plus')?.lessons || []).filter((l) => l.done || l.minutes > 0);
  const lost = held.find((l) => !ids.includes(l.id));
  if (lost) throw new HttpError(409, `${group.title}: урок «${lessonName(lost.id)}» уже провели, убрать его нельзя`, { reason: 'program' });
  const mate = group.jointWith && (await program(group.jointWith, now)).plus.open ? [group.jointWith] : [];
  for (const id of [group.id, ...mate]) { await db.run('UPDATE study_groups SET plus = ? WHERE id = ?', [ids.length ? JSON.stringify(ids) : null, id]); forgetPassed(id); }
  return program(group.id, now);
}

// «Провели без трансляции» (source nobroadcast) или «Прошли вместе с прошлым уроком» (joined; 14.12, Кирилл: «объединять темы,
// если учитель считает уместным»): только следующий урок группы. joined — дата того занятия, на котором прошёл прошлый урок
// этого направления; прошлый урок должен пройти на платформе (трансляцией или тоже «вместе»)
export async function markDone(groupId, lessonId, now = Date.now(), source = 'nobroadcast') {
  const { group, p, s } = await statusFor(groupId, lessonId);
  if (s.state !== 'next') throw new HttpError(409, s.state === 'done' || s.state === 'continue' ? 'Урок уже отмечен пройденным' : 'Отметить проведённым можно только следующий урок группы: ' + (p.current.map((c) => c.name).join(' и ') || '—'), { reason: 'program' });
  let at = now;
  if (source === 'joined') {
    const t = p.tracks.find((x) => x.next?.id === canon(lessonId)), prev = t.lessons[t.lessons.findIndex((l) => l.id === t.next.id) - 1];
    if (!prev || !(prev.source === 'meeting' || prev.source === 'joined')) throw new HttpError(409, `${group.title}: «вместе с прошлым уроком» — когда прошлый урок${prev ? ' (' + lessonName(prev.id) + ')' : ''} шёл трансляцией на платформе. Иначе отметьте «Провели без платформы».`, { reason: 'program' });
    at = prev.source === 'meeting' ? prev.lastMeeting : prev.date;
  }
  const db = await getDb();
  await upsert(db, group.id, canon(lessonId), 'done', source, at);
  forgetPassed(group.id);
  return program(group.id, now);
}
