// Учёба по движку-конструктору (docs/ENGINE-TZ.md, docs/ENGINE-API.md). Сервер только хранит ответы учеников и вызывает
// движок (engine/kit): что показать, как проверить, какое состояние у навыка, решает движок. LMS и приложение показывают.
//   ученик: тренировка на сегодня, ответ на упражнение, мои навыки, карта курса, ачивки и рейтинг недели
//   учитель: план урока, состав тестирования и урок повторения под группу, отчёт по пакету курса
// Ответы учеников: тесты уроков и голосования (как раньше, skills.js) + упражнения тренировки (таблица kit_answers)
// + тестирования (таблица exam_attempts: вопрос и критерий задачи идут в навык, к которому привязаны).
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { getDb } from '../db.js';
import { HttpError, parseJson as parse } from '../http.js';
import * as kit from '../../engine/kit/index.js';
import { EXAM_BY_ID } from '../../engine/banks/index.js';
import * as groups from './groups.js';
import { program, passedLinks } from './program.js';
import qrcode from 'qrcode-generator';
import { events } from './skills.js';
import { groupProfile } from './profile.js';
import { studentOf } from './cabinet.js';
import * as points from './points.js';
import { lessonSource } from '../slides/index.js';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const TZ_HOURS = 6; // день ученика считается по времени Бишкека, как «дни подряд» в кабинете
const dayOf = (ms) => new Date(ms + TZ_HOURS * 3600e3).toISOString().slice(0, 10);

// Пакет курса: на сайте читается собранный файл (его делает сборка сайта); локально и в тестах собирается из исходников,
// чтобы правка урока была видна без пересборки
let PACK = null;
export async function pack() {
  if (PACK) return PACK;
  const file = path.join(ROOT, 'engine', 'kit', 'packs', 'fullstack.json');
  if (process.env.VERCEL && fs.existsSync(file)) PACK = JSON.parse(fs.readFileSync(file, 'utf8'));
  else PACK = (await (await import('../../engine/kit/cli.mjs')).build(path.join(ROOT, 'courses', 'fullstack'))).pack;
  if (!PACK) throw new HttpError(500, 'Пакет курса не собран: npm run kit -- check courses/fullstack');
  return PACK;
}
export function _setPack(p) { PACK = p; } // для тестов

// ───────── ответы учеников → лента для движка: { skill, at, ok, how, retry, item? }
export async function answersOf(studentIds) {
  const by = new Map(studentIds.map((id) => [id, []]));
  if (!studentIds.length) return by;
  // тест урока и голосование: выбор варианта; повторная попытка теста не подтверждает (те же вопросы: память на ответ)
  // если урок уже переписан на атомарные навыки, вопрос его старого теста относится к своему новому навыку (поле quiz урока)
  const P = await pack();
  for (const e of await events(studentIds)) by.get(e.studentId)?.push({ skill: P.lessons[e.lesson]?.quiz?.[e.qid] || e.skill, at: e.at, ok: e.correct, how: 'pick', retry: !e.strong });
  const db = await getDb();
  const rows = await db.all(`SELECT student_id, item_id, skill, ok, how, retry, at FROM kit_answers WHERE student_id IN (${studentIds.map(() => '?').join(', ')}) ORDER BY at`, studentIds);
  // навык ответа это навык его упражнения сейчас: урок расписали по навыкам заново, а прежние ответы учеников остались при своих упражнениях
  for (const r of rows) by.get(r.student_id)?.push({ skill: P.items[r.item_id]?.skill || r.skill, at: Number(r.at), ok: !!Number(r.ok), how: r.how, retry: !!Number(r.retry), item: r.item_id });
  // тестирование: его итог идёт в те же навыки, что уроки и тренировка
  const done = await db.all(`SELECT student_id, layout, result, finished_at FROM exam_attempts WHERE result IS NOT NULL AND student_id IN (${studentIds.map(() => '?').join(', ')})`, studentIds);
  for (const a of done) by.get(a.student_id)?.push(...examAnswers(P, a));
  for (const list of by.values()) list.sort((a, b) => a.at - b.at);
  return by;
}

// Попытка тестирования → ответы по навыкам. Вопрос идёт в навык, к которому он привязан (courses/<курс>/exam-skills.json),
// критерий задачи на код в свой навык. Вопрос без ответа не считается: «не успел» не значит «не знает».
// Тестирование курса (t1…) берёт вопросы из банков разделов под теми же именами, поэтому вопрос ищется по короткому имени
const POOLS = new WeakMap();
function examAnswers(P, a) {
  const res = parse(a.result, null), bank = parse(a.layout, {}).bank, at = Number(a.finished_at) || 0;
  if (!res?.items || !P.pool) return [];
  if (!POOLS.has(P)) { const m = new Map(); for (const e of P.pool) { const k = e.id.slice(e.bank.length + 1); m.set(k, [...(m.get(k) || []), e]); } POOLS.set(P, m); }
  const out = [];
  for (const [qid, r] of Object.entries(res.items)) {
    if (r.status === 'empty') continue;
    const list = POOLS.get(P).get(qid) || [], e = list.find((x) => x.bank === bank) || (list.length === 1 ? list[0] : null);
    if (!e) {
      // с 28.11 тестирование собирается из тестов уроков (SPEC.md §7.25): вопрос «урок:вопрос» — навык из теста урока,
      // упражнение урока нового образца («урок#имя») — его навык
      // задача только для тестирований (engine/banks/tasks.js): навык критерия записан в банке тестирования
      if (r.checks) { for (const c of r.checks) { const skill = EXAM_BY_ID[bank]?.skillOfCheck(qid, c.id); if (skill) out.push({ skill, at, ok: !!c.ok, how: 'write', exam: bank }); } continue; }
      const m = /^([a-z]+\/\d{2}):(.+)$/.exec(qid), skill = m ? P.lessons[m[1]]?.quiz?.[m[2]] : P.items[qid]?.skill;
      if (skill) out.push({ skill, at, ok: r.status === 'correct', how: 'pick', exam: bank, ...(P.items[qid] ? { item: qid } : {}) });
      continue;
    }
    if (e.checks) { for (const c of r.checks || []) if (e.checks[c.id]) out.push({ skill: e.checks[c.id], at, ok: !!c.ok, how: 'write', exam: bank }); }
    else for (const skill of e.skills || []) out.push({ skill, at, ok: r.status === 'correct', how: 'pick', exam: bank });
  }
  return out;
}

// Пройденные уроки группы в порядке карты курса. Урок, которого ещё нет в программе групп (карта групп переключается
// отдельным решением: docs/ENGINE-TZ.md, раздел 15), считается пройденным, когда пройден следующий за ним урок карты.
function taughtOf(P, p) {
  const done = new Set(p.tracks.flatMap((t) => t.lessons).filter((l) => l.done).map((l) => l.id));
  const known = new Set(p.tracks.flatMap((t) => t.lessons).map((l) => l.id));
  const line = P.roadmap.filter((x) => x.kind === 'lesson').map((x) => x.lesson);
  return line.filter((id, i) => (known.has(id) ? done.has(id) : done.has(line.slice(i + 1).find((x) => known.has(x)))));
}

// Ученик, его группа, что группа прошла и что у неё следующим
export async function ctx(token, now) { // и для батлов (server/services/battles.js)
  const st = await studentOf(token);
  const group = await groups.get(st.group_id);
  const p = await program(group.id, now);
  const P = await pack();
  const next = p.current.map((c) => c.id).find((id) => P.lessons[id]) || null;
  return { st, group, P, taught: taughtOf(P, p), next, taken: await takenOf(P, group.id) };
}

// Пакет курса и пройденные группой уроки (для батла группы на уроке: вопросы только из пройденного)
export async function groupTaught(groupId, now = Date.now()) {
  const P = await pack();
  return { P, taught: taughtOf(P, await program(groupId, now)) };
}

// Дополнительные навыки, которые учитель поставил группе (docs/STANDARD.md, 2.9). Быстрая группа их не проходит, поэтому тренажёр
// даёт ученику дополнительный навык только если он записан у его группы или ученик уже отвечал по нему
export async function groupExtras(groupId, lessonId) {
  const row = await (await getDb()).get('SELECT skills FROM kit_group_extras WHERE group_id = ? AND lesson_id = ?', [(await groups.get(groupId)).id, lessonId]);
  return { skills: parse(row?.skills, []) };
}
export async function setGroupExtras(groupId, lessonId, skills) {
  const P = await pack(), L = P.lessons[lessonId], group = await groups.get(groupId);
  if (!L) throw new HttpError(404, 'Урок не найден в пакете курса');
  const list = [...new Set(Array.isArray(skills) ? skills.map(String) : [])];
  const bad = list.filter((id) => !L.skills.includes(id) || !P.skills[id]?.extra);
  if (bad.length) throw new HttpError(400, 'Это не дополнительные навыки этого урока: ' + bad.join(', '), { field: 'skills' });
  await (await getDb()).run(`INSERT INTO kit_group_extras (group_id, lesson_id, skills, updated_at) VALUES (?, ?, ?, ?)
    ON CONFLICT (group_id, lesson_id) DO UPDATE SET skills = excluded.skills, updated_at = excluded.updated_at`, [group.id, lessonId, JSON.stringify(list), Date.now()]);
  return { skills: list };
}
// все дополнительные навыки группы; вместе с выбранным идут дополнительные, на которых он стоит (их движок ставит в занятие сам)
async function takenOf(P, groupId) {
  const rows = await (await getDb()).all('SELECT skills FROM kit_group_extras WHERE group_id = ?', [groupId]);
  const out = new Set();
  const add = (id) => { if (!P.skills[id]?.extra || out.has(id)) return; out.add(id); P.skills[id].needs.forEach(add); };
  for (const r of rows) parse(r.skills, []).forEach(add);
  return [...out];
}

// Что ученик уже сделал сегодня в тренировке: сколько минут, сколько раз каждый навык, когда видел упражнения
function dayStats(P, answers, now) {
  const today = dayOf(now), seen = {}, answered = {}, avoid = [];
  let spent = 0;
  for (const a of answers) {
    if (!a.item) continue;
    seen[a.item] = a.at;
    if (a.exam || dayOf(a.at) !== today) continue;
    answered[a.skill] = (answered[a.skill] || 0) + 1;
    avoid.push(a.item); // сегодня это упражнение уже было: пока у навыка есть другие, даём их
    spent += P.items[a.item]?.minutes || 0;
  }
  return { seen, answered, avoid, spent };
}

function queue(c, answers, now, extra) {
  const states = kit.states(c.P, answers, now);
  const d = dayStats(c.P, answers, now);
  const t = kit.today(c.P, { states, taught: c.taught, next: c.next, ...d, extra, seed: c.st.id + '|' + dayOf(now), taken: c.taken });
  return {
    states,
    today: { ...t, items: t.items.map((x) => ({ ...kit.view(c.P.items[x.item], c.st.id), why: x.why, skillTitle: c.P.skills[x.skill].title })) },
    summary: kit.summary(c.P, { states, taught: c.taught, now, taken: c.taken }),
  };
}

// навык первой недели, на который ученик ещё не ответил верно, ему показан как «знакомо», а не «не получается» (знакомство без давления)
const skillView = (P, id, s, level = kit.gentle(P.skills[id], s) ? 'seen' : s.level) => ({ id, title: P.skills[id].title, level, label: kit.LEVELS[level], confirmed: s.confirmed, due: s.due, validUntil: s.validUntil });

// Рейтинг недели в группе: очки за тесты, работы, тренажёр, печать и батлы (27.12, server/services/points.js)
const ratingOf = (c, now) => (c.P.rating ? points.ratingOf(c, now) : { on: false });
// страница «Рейтинг» кабинета: место, соседи, мои очки по видам, итог прошлой недели
export async function groupRating(token, now = Date.now()) {
  const st = await studentOf(token), group = await groups.get(st.group_id);
  return (await pack()).rating ? points.ratingOf({ group, st }, now, { full: true }) : { on: false };
}

// Урок, в котором ученик уже отвечал в режиме урока, считается у него пройденным: его навыки сразу видны в «Навыках»
// и приходят в обычную тренировку, даже если группе урок ещё не отметили (иначе после практики кабинет был бы пуст)
function own(c, answers) {
  const mine = new Set(answers.map((a) => c.P.items[a.item]?.lesson).filter((l) => l && !c.taught.includes(l)));
  if (mine.size) c.taught = c.P.roadmap.filter((x) => x.kind === 'lesson' && (mine.has(x.lesson) || c.taught.includes(x.lesson))).map((x) => x.lesson);
  return answers;
}

// ───────── режим урока в тренажёре (docs/ENGINE-TZ.md, разделы 4.3 и 4.4): тест урока, после него практика урока
// Открыт урок, который группа прошла, и уроки карты до следующего урока группы включительно (он идёт сейчас).
// Только урок нового стандарта: у урока на старой презентации тест открывается по его ссылке.
function openLesson(c, lessonId) {
  const l = c.P.lessons[String(lessonId || '')];
  if (!l || l.legacy || l.deck) throw new HttpError(404, 'У этого урока нет теста и практики в тренажёре', { field: 'lesson' });
  const line = c.P.roadmap.filter((x) => x.kind === 'lesson').map((x) => x.lesson);
  const at = line.indexOf(l.id), upto = c.next ? line.indexOf(c.next) : line.length;
  if (!c.taught.includes(l.id) && !(at >= 0 && at <= upto)) throw new HttpError(403, 'Этот урок группа ещё не проходила');
  return l;
}
// Что показать ученику в режиме урока: пока не отвечены все упражнения теста урока, идёт тест; после него практика урока
function lessonView(c, lesson, answers, now) {
  const P = c.P, states = kit.states(P, answers, now);
  const test = kit.lessonTest(P, lesson, { minutes: P.lesson.test, seed: lesson.id }).items; // состав один на весь класс: ответы можно разобрать вместе
  const first = new Map(); // первая попытка каждого упражнения теста: она и идёт в навыки
  for (const a of answers) if (a.item && test.includes(a.item) && !first.has(a.item)) first.set(a.item, a.ok);
  const left = test.filter((id) => !first.has(id));
  const about = { id: lesson.id, name: lesson.name, title: lesson.title, stage: left.length ? 'test' : 'practice', test: { total: test.length, left: left.length, right: [...first.values()].filter(Boolean).length } };
  let t = { items: left.map((id) => ({ item: id, skill: P.items[id].skill, why: '' })), minutes: Math.round(left.reduce((a, id) => a + P.items[id].minutes, 0) * 10) / 10, more: 0, done: false };
  if (!left.length) {
    t = kit.lessonPractice(P, lesson.id, { states, answers, isToday: (at) => dayOf(at) === dayOf(now), seen: dayStats(P, answers, now).seen, seed: c.st.id + '|' + dayOf(now), taken: c.taken });
    about.practice = { total: t.total, solved: t.solved };
  }
  return { states, lesson: about, summary: kit.summary(P, { states, taught: [lesson.id], now, taken: c.taken }),
    today: { items: t.items.map((x) => ({ ...kit.view(P.items[x.item], c.st.id), why: x.why, skillTitle: P.skills[x.skill].title })), minutes: t.minutes, more: 0, done: t.done } };
}

// ───────── режим подготовки к тестированию (28.11 днём, Кирилл: «Сделай что бы тест с тренажером и вопросами с урока были
// единой системой. Продолжи продумывать»; SPEC.md §7.26). Вопросы — те же, из которых собирается тестирование
// (server/services/kit-exams.js, poolItems): тесты и упражнения с выбором ответа по урокам тестирования, которые группа прошла.
// Порция — по одному вопросу на тему, темы вперемешку (перемешанная практика учит различать темы: Rohrer, Taylor 2007);
// сначала темы, где ученик ошибался, потом новые, потом те, где последний ответ верный; внутри темы — давно не виденный.
const PREP = 10; // вопросов в порции: 20 минут по правилу тестирования (2 минуты на вопрос)
const hash = (str) => { let x = 2166136261; for (const ch of str) x = Math.imul(x ^ ch.charCodeAt(0), 16777619); return x >>> 0; };
async function prepPool(c, n) {
  const { poolItems } = await import('./kit-exams.js');
  const passed = new Set(c.taught);
  return poolItems(c.P, n.id).filter((it) => passed.has(it.lesson));
}
// Темы, где последний ответ ученика верный (повтор того же вопроса в тот же день не в счёт). Вопросы подготовки только с выбором ответа, а большинство навыков подтверждается
// кодом: счёт по подтверждённым стоял на месте и после десяти верных ответов из десяти (02.01)
const lately = (answers) => new Set([...new Map(answers.filter((a) => !a.retry).map((a) => [a.skill, a.ok]))].filter(([, ok]) => ok).map(([skill]) => skill));
// more: следующая порция («Ещё вопросы»); иначе порция идёт до конца: ответил — осталось на один меньше
async function testingView(c, answers, now, more = false) {
  const n = await nextTesting(c), got = lately(answers);
  if (!n) throw new HttpError(404, 'Ближайшего тестирования нет: готовиться не к чему', { field: 'testing' });
  const P = c.P, states = kit.states(P, answers, now), pool = await prepPool(c, n), today = dayOf(now), seed = c.st.id + '|' + today;
  const { seen } = dayStats(P, answers, now);
  const rightToday = new Set(answers.filter((a) => a.item && a.ok && dayOf(a.at) === today).map((a) => a.item));
  const bySkill = new Map();
  for (const it of pool) if (!rightToday.has(it.id)) bySkill.set(it.skill, [...(bySkill.get(it.skill) || []), it]);
  for (const list of bySkill.values()) list.sort((a, b) => (seen[a.id] ?? -1) - (seen[b.id] ?? -1) || hash(seed + a.id) - hash(seed + b.id));
  const ids = new Set(pool.map((it) => it.id)), asked = answers.filter((a) => a.item && !a.exam && ids.has(a.item) && dayOf(a.at) === today), done = asked.length;
  // тема уже была в этой порции: в конец. Ошибка возвращала её сразу же, и вся порция уходила на две темы (02.01); первой она станет в следующей
  const now10 = new Set(done % PREP ? asked.slice(-(done % PREP)).map((a) => a.skill) : []);
  const rank = (sid) => { const x = states[sid]; return now10.has(sid) ? 3 : !x?.tries ? 1 : got.has(sid) ? 2 : 0; };
  const order = [...bySkill.keys()].sort((a, b) => rank(a) - rank(b) || (states[a]?.due ?? 0) - (states[b]?.due ?? 0) || hash(seed + a) - hash(seed + b));
  const size = more ? PREP : done && done % PREP === 0 ? 0 : PREP - (done % PREP);
  const items = order.slice(0, size).map((sid) => bySkill.get(sid)[0]);
  const skills = new Set(pool.map((it) => it.skill));
  const prep = { id: n.id, title: n.e.title, left: n.left, skills: skills.size, ready: [...skills].filter((sid) => got.has(sid)).length, questions: pool.length };
  return { states, prep, pool, summary: kit.summary(P, { states, taught: c.taught, now, taken: c.taken }),
    today: { items: items.map((it) => ({ ...kit.view(it, c.st.id), why: '', skillTitle: P.skills[it.skill].title })), minutes: items.length * 2, more: order.length > size ? order.length - size : 0, done: !items.length } };
}

// ───────── ученик
// Тренировка: что сделать сегодня, сколько навыков подтверждено, дни подряд, ачивки, рейтинг недели
// lesson: режим урока (адрес /me/train/start/01): тест этого урока, после него практика этого урока
// testing: режим подготовки к ближайшему тестированию (адрес /me/train/testing)
export async function home(token, { extra = false, lesson = '', testing = false } = {}, now = Date.now()) {
  const c = await ctx(token, now);
  const answers = own(c, (await answersOf([c.st.id])).get(c.st.id));
  const q = lesson ? lessonView(c, openLesson(c, lesson), answers, now) : testing ? await testingView(c, answers, now, extra) : queue(c, answers, now, extra);
  return {
    course: { id: c.P.id, title: c.P.title, dailyMinutes: c.P.daily.minutes },
    summary: q.summary, today: q.today, ...(q.lesson ? { lesson: q.lesson } : q.prep ? { prep: q.prep } : { testing: await testingOf(c, answers).catch(() => null) }),
    game: await gameOf(c, answers, now),
  };
}
// дни подряд, ачивки и рейтинг недели. Дни уроков, на которых ученик был, тоже дни занятий (цель недели «4 из 7»: три урока и один день дома)
async function gameOf(c, answers, now) {
  const days = (await (await getDb()).all('SELECT first_seen FROM attendance WHERE student_id = ?', [c.st.id])).map((r) => dayOf(Number(r.first_seen)));
  const game = kit.achievements(c.P, { answers, days, now, tz: TZ_HOURS });
  return { streak: game.streak, week: game.week, earned: game.earned, catalog: game.catalog, rating: await ratingOf(c, now) };
}

// Подготовка к тестированию (28.11, Кирилл: «Тогда они будут знать, как готовиться и у них будет тренажер»; SPEC.md §7.25).
// Тестирование группы, которое она ещё не писала, когда до него 3 урока или меньше: что в нём будет и тесты пройденных уроков
// для повторения — вопросы тестирования берутся из них. Сначала уроки, где у ученика меньше всего верных; тест не пройден — первым.
// Тест урока старого образца — страница /quiz/ по ссылке группы, нового — режим урока в тренажёре. Рано или всё написано: null
async function nextTesting(c) {
  const P = c.P, passed = new Set(c.taught);
  const written = new Set((await (await getDb()).all(`SELECT block FROM exam_sessions s WHERE (group_id IN (?, ?) AND (status = 'closed' OR open_until < ?))
    OR EXISTS (SELECT 1 FROM exam_attempts a WHERE a.session_id = s.id AND a.student_id = ? AND a.status = 'submitted')`, [c.group.id, c.group.jointWith || c.group.id, Date.now(), c.st.id])).map((r) => r.block));
  // ближайшее тестирование: первое, у которого пройдены не все уроки; 3 урока или меньше до него — оно. Только что законченное
  // (все уроки пройдены), пока группа не начала уроки следующего, — тоже оно, если его ещё не писали
  const list = Object.entries(P.exams || {}), k = list.findIndex(([, x]) => x.lessons.some((l) => !passed.has(l)));
  const leftOf = (x) => x.lessons.filter((l) => !passed.has(l)).length;
  const up = k >= 0 ? list[k] : null, prev = k > 0 ? list[k - 1] : k < 0 ? list.at(-1) : null;
  const [id, e] = up && leftOf(up[1]) <= 3 && !written.has(up[0]) ? up
    : prev && !written.has(prev[0]) && (!up || leftOf(up[1]) === up[1].lessons.length) ? prev : [];
  return e ? { id, e, left: leftOf(e) } : null;
}
async function testingOf(c, answers) {
  const n = await nextTesting(c);
  if (!n) return null;
  const rule = { questions: 30, questionMin: 2, tasks: 2, taskMin: 10, ...(c.P.testing || {}) }; // как в server/services/kit-exams.js
  const skills = new Set((await prepPool(c, n)).map((it) => it.skill)), got = lately(answers);
  return { id: n.id, title: n.e.title, left: n.left, minutes: rule.questions * rule.questionMin + rule.tasks * rule.taskMin, questions: rule.questions, tasks: rule.tasks,
    skills: skills.size, ready: [...skills].filter((sid) => got.has(sid)).length };
}

// Для главной кабинета ученика: одно дело «Тестирование … · Подготовиться» (ведёт в «Тренажёр»), без списка уроков
export async function testingSoon(token, now = Date.now()) {
  const n = await nextTesting(await ctx(token, now));
  return n ? { title: n.e.title, left: n.left } : null;
}

// Ответ на упражнение: проверка, объяснение, новое состояние навыка и что дальше
export async function answer(token, { item, answer: given, lesson: mode = '', testing = false, more = false } = {}, now = Date.now()) {
  const c = await ctx(token, now);
  const it = c.P.items[String(item || '')];
  if (!it) throw new HttpError(404, 'Упражнение не найдено', { field: 'item' });
  const before = own(c, (await answersOf([c.st.id])).get(c.st.id));
  // режим урока: упражнения урока, который идёт сейчас, принимаются до того, как группе отметят урок пройденным
  const inLesson = mode ? openLesson(c, mode) : null;
  if (inLesson ? it.lesson !== inLesson.id : !c.taught.includes(it.lesson)) throw new HttpError(403, 'Этот урок группа ещё не проходила');
  if (testing && !inLesson) { const n = await nextTesting(c); if (!n || !(await prepPool(c, n)).some((x) => x.id === it.id)) throw new HttpError(403, 'Этого вопроса нет в подготовке к тестированию'); }
  const retry = before.some((a) => a.item === it.id && dayOf(a.at) === dayOf(now));
  const g = kit.grade(it, given);
  await (await getDb()).run('INSERT INTO kit_answers (id, student_id, item_id, skill, ok, how, retry, at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
    [crypto.randomBytes(9).toString('base64url'), c.st.id, it.id, it.skill, g.ok ? 1 : 0, it.how, retry ? 1 : 0, now]);
  const answers = [...before, { skill: it.skill, at: now, ok: g.ok, how: it.how, retry, item: it.id }];
  const q = inLesson ? lessonView(c, inLesson, answers, now) : testing ? await testingView(c, answers, now) : queue(c, answers, now, !!more); // more: ученик нажал «Потренироваться ещё», очередь не обрывается после ответа (27.12)
  // где это объясняли: экран урока (ссылка урока в режиме «сам»)
  // (у вопроса старого теста слайд указан; у нового упражнения берётся первый слайд, объясняющий его навык)
  let where = null;
  const lesson = c.P.lessons[it.lesson];
  const slide = it.scene || lesson.scenes.find((s) => s.must && s.at !== undefined && kit.EXPLAINS.has(s.role) && s.skills.includes(it.skill))?.id;
  if (!g.ok && slide) {
    const link = (await passedLinks(c.group.id, now)).find((x) => x.lesson === (lesson.deck || it.lesson));
    if (link) where = { lesson: link.lesson, name: link.name, path: `${link.path}#${encodeURIComponent(slide)}` };
  }
  const state = q.states[it.skill] || kit.NEW, skill = skillView(c.P, it.skill, state);
  if (g.ok && state.weak) skill.label = 'уже лучше'; // ответ верный, но не того вида, что подтверждает навык: «не получается» рядом с «Верно» спорило бы с ним
  // порция кончилась: итог дня показывает очки и ачивки вместе с этим ответом, а не те, что были при входе
  const game = q.today.items.length || q.lesson || q.prep ? {} : { game: await gameOf(c, answers, now) };
  return { ok: g.ok, right: g.right, explain: g.explain, retry, where, skill, ...game, summary: q.summary, today: q.today, ...(q.lesson ? { lesson: q.lesson } : q.prep ? { prep: q.prep } : {}) };
}

// Мои навыки: по пройденным урокам (последние первыми), у каждого навыка уровень и срок годности
export async function skills(token, now = Date.now()) {
  const c = await ctx(token, now);
  const { states, summary, today } = queue(c, own(c, (await answersOf([c.st.id])).get(c.st.id)), now, false);
  return {
    summary, open: today.items.length > 0, more: today.more > 0, // open: есть упражнения на сегодня; more: порция готова, но можно «Потренироваться ещё» (02.01)
    levels: kit.LEVELS,
    lessons: [...c.taught].reverse().map((id) => {
      const l = c.P.lessons[id];
      // дополнительный навык ученик видит, только если уже встречал его (группа брала второе занятие): быстрой группе его не объясняли
      const met = l.skills.filter((sid) => !c.P.skills[sid].extra || (states[sid]?.tries || 0) > 0 || c.taken.includes(sid));
      return { id, name: l.name, title: l.title, skills: met.map((sid) => skillView(c.P, sid, states[sid] || kit.NEW)) };
    }),
  };
}

// Карта курса для ученика: все пункты по порядку и где сейчас его группа
export async function roadmap(token, now = Date.now()) {
  const c = await ctx(token, now);
  const done = new Set(c.taught);
  const map = kit.roadmap(c.P);
  const at = map.findIndex((p) => p.kind === 'lesson' && !done.has(p.lesson));
  const here = at < 0 ? map.length : at;
  return { title: c.P.title, total: map.length, here: here + 1, points: map.map((p, i) => ({ n: p.n, kind: p.kind, title: p.title, week: p.week, ...(p.lesson ? { lesson: p.lesson } : {}), ...(p.exam ? { exam: p.exam } : {}), state: i < here ? 'done' : i === here ? 'next' : 'ahead' })) };
}

// Участвовать в рейтинге недели или нет
export async function setRating(token, on) {
  const st = await studentOf(token);
  await (await getDb()).run('UPDATE students SET rating_out = ? WHERE id = ?', [on ? 0 : 1, st.id]);
  return { on: !!on };
}

// ───────── учитель
const paceOf = async (groupId, now) => kit.groupPace(((await groupProfile(groupId, now)).lessons || []).map((r) => r.pace).filter((x) => x > 0));

async function groupStates(P, group, now) {
  const all = await answersOf(group.students.map((s) => s.id));
  return { all, list: group.students.map((s) => ({ id: s.id, states: kit.states(P, all.get(s.id) || [], now) })) };
}

// План урока под группу: расклад 90 минут, презентация по её темпу, что поставлено в начало и почему
export async function lessonPlan(groupId, lessonId, { budget } = {}, now = Date.now()) {
  const P = await pack(), group = await groups.get(groupId);
  if (!P.lessons[lessonId]) throw new HttpError(404, 'Урок не найден в пакете курса');
  const taught = taughtOf(P, await program(group.id, now));
  const pace = await paceOf(group.id, now);
  const { list } = await groupStates(P, group, now);
  const b = kit.bridges(P, lessonId, { students: list.map((x) => x.states), taught, pace });
  const plan = kit.lessonPlan(P, lessonId, { budget: Number(budget) > 0 ? Number(budget) : undefined, pace, before: b.before, seed: group.id + '|' + lessonId });
  return { ...plan, why: [...b.why, ...plan.why], notReady: b.notReady, start: Object.fromEntries(list.map((x) => [x.id, kit.startStep(P, lessonId, x.states)])) };
}

// Итоги группы на прошлых тестированиях по темам: { 'html:t01': доля верных } (чтобы из старого брать только неосвоенное)
async function topicResults(groupId) {
  const db = await getDb();
  const rows = await db.all(`SELECT s.block, a.result FROM exam_attempts a JOIN exam_sessions s ON s.id = a.session_id WHERE s.group_id = ? AND a.result IS NOT NULL`, [groupId]);
  const sum = {};
  for (const r of rows) {
    let res; try { res = JSON.parse(r.result); } catch { continue; }
    for (const [topic, v] of Object.entries(res.byTopic || {})) { const k = `${r.block}:${topic}`; (sum[k] ||= { earned: 0, max: 0 }); sum[k].earned += v.earned || 0; sum[k].max += v.max || 0; }
  }
  return Object.fromEntries(Object.entries(sum).filter(([, v]) => v.max > 0).map(([k, v]) => [k, v.earned / v.max]));
}

export async function examPlan(groupId, examId) {
  const P = await pack(), group = await groups.get(groupId);
  const results = await topicResults(group.id);
  const plan = kit.examPlan(P, examId, { results: Object.keys(results).length ? results : null, seed: group.id + '|' + examId });
  if (!plan) throw new HttpError(404, 'Тестирование не найдено в пакете курса');
  return plan;
}

// Урок повторения: слабые навыки группы в уроках тестирования. Проценты считаются по итогам самого тестирования
// (или полного теста того же раздела); пока группа его не писала, по ответам на уроках и в тренажёре. source говорит, откуда
export async function reviewPlan(groupId, examId, part = 1, now = Date.now()) {
  const P = await pack(), group = await groups.get(groupId);
  const exam = P.exams[examId];
  if (!exam) throw new HttpError(404, 'Тестирование не найдено в пакете курса');
  const scope = new Set([...exam.lessons, ...exam.again].flatMap((l) => P.lessons[l]?.skills || []));
  const { all, list } = await groupStates(P, group, now);
  const results = {}, items = {};
  const banks = new Set([examId, ...(P.pool || []).filter((e) => e.lessons.some((l) => exam.lessons.includes(l))).map((e) => e.bank)]);
  const mine = (a) => scope.has(a.skill) && !a.retry, ofExam = (a) => mine(a) && banks.has(a.exam);
  const wrote = [...all.values()].filter((list) => list.some(ofExam)).length;
  for (const answers of all.values()) for (const a of answers) {
    if (!(wrote ? ofExam(a) : mine(a))) continue;
    (results[a.skill] ||= { n: 0, ok: 0 }); results[a.skill].n++; if (a.ok) results[a.skill].ok++;
    if (a.item) { (items[a.item] ||= { n: 0, ok: 0 }); items[a.item].n++; if (a.ok) items[a.item].ok++; }
  }
  const students = Object.fromEntries(list.map((x) => [x.id, [...scope].filter((id) => x.states[id]?.due)]));
  const plan = kit.reviewPlan(P, examId, { results, items, students, pace: await paceOf(group.id, now), part: Number(part) === 2 ? 2 : 1 });
  // для страницы учителя: у навыка название урока, где его проходили
  const named = (b) => ({ ...b, lessonName: P.lessons[P.skills[b.skill]?.lesson]?.name || '' });
  return { ...plan, group: group.title, source: wrote ? 'exam' : 'answers', wrote, students: group.students.length, presentation: { ...plan.presentation, blocks: plan.presentation.blocks.map(named) }, later: plan.later.map(named) };
}

// Презентация урока повторения (страница /kit/?review=t1&g=группа&part=2): слабые навыки группы с процентами; по каждому
// навыку вопрос, слайды темы из самого урока и его действие класса (engine/kit/review.js, reviewDeck). Слайды уроков лежат в их
// файлах презентаций: файлы подключаются здесь же, каждый в свою переменную, данные их видов (guess, scene, belt…) получают
// имя «урок:вид», чтобы два урока не путались. Свой вид урока (views) берётся, только если имя вида не занято другим уроком.
// Нечего повторять: null. base: адрес сайта, с ним у слайда практики код для камеры телефона
export async function reviewDeckScript(groupId, examId, part, base = '') {
  const P = await pack(), plan = await reviewPlan(groupId, examId, part);
  return plan.presentation.blocks.length ? reviewScriptOf(P, plan, base) : null;
}
// Текст презентации повторения по готовому плану (отдельно от базы: его же проверяет тест в браузере)
export function reviewScriptOf(P, plan, base = '') {
  const examId = plan.exam.id, d = kit.reviewDeck(P, plan);
  if (base) for (const x of d.slides) if (x.slide?.go && /^\/me\//.test(x.slide.go[1])) { const q = qrcode(0, 'M'); q.addData(base + x.slide.go[1]); q.make(); x.slide.qr = q.createSvgTag({ cellSize: 8, margin: 2, scalable: true }); }
  const decks = [...new Set(d.slides.filter((x) => x.ref).map((x) => x.ref.deck))].filter((id) => lessonSource(id, 'full') != null);
  const sources = decks.map((id) => `;(() => { const keep = window.LESSON; window.LESSON = undefined;\n${lessonSource(id, 'full')}\n;(window.ML_REVIEW_SRC = window.ML_REVIEW_SRC || {})[${JSON.stringify(id)}] = window.LESSON; window.LESSON = keep; })();`).join('\n');
  return `${sources}
;(() => { // урок повторения после ${examId}, собран движком-конструктором
  const D = ${JSON.stringify(d)};
  const SRC = window.ML_REVIEW_SRC || {};
  const L = window.LESSON = { views: {}, actions: {}, practice: {}, glossary: [], summary: [] };
  const STORES = ['guess', 'scene', 'compile', 'run', 'memory', 'tree', 'dom', 'page', 'play', 'belt', 'lab'];
  const gist = {};
  const take = (r, minutes) => {
    const S = SRC[r.deck], s = S && S.slides && S.slides[r.at];
    if (!s) return null;
    const out = Object.assign({}, s, { minutes }, r.tag ? { tag: r.tag } : null);
    if (S.views && S.views[s.type]) {
      if (L.views[s.type] && L.views[s.type] !== S.views[s.type]) return null;
      L.views[s.type] = S.views[s.type]; Object.assign(L.actions, S.actions || {});
    } else if (s.demo || STORES.includes(s.type)) {
      const demo = s.demo || 'main', key = r.deck + ':' + demo;
      let moved = false;
      for (const k of STORES) if (S[k] && S[k][demo]) { (L[k] = L[k] || {})[key] = S[k][demo]; moved = true; }
      if (moved) out.demo = key;
    }
    const goal = s.id && S.cover && (S.cover.goals || []).find((g) => Array.isArray(g) && g[1] === s.id && g[2]);
    if (goal && !gist[r.skill]) gist[r.skill] = goal[2];
    return out;
  };
  L.slides = D.slides.map((x) => (x.cover ? { type: 'cover' } : x.end ? { type: 'end' } : x.ref ? take(x.ref, x.minutes) : x.slide)).filter(Boolean);
  Object.assign(L, D.meta, { kit: true });
  L.end = Object.assign({}, L.end, { items: L.end.items.map((it, i) => [it[0], gist[D.skills[i]] || it[1]]) });
})();`;
}

// Презентация урока, собранная движком (docs/ENGINE-TZ.md, раздел 4; страница /kit/?l=урок): текст для движка презентаций.
// Берётся файл старой презентации урока (в нём слайды и их свои виды), после него идёт сборка: какие слайды оставить,
// в каком порядке, какие новые добавить. Только преподавателю: в файле ответы.
// group: презентация под группу. Движок смотрит ответы её учеников: навык из прошлых уроков, без которого сегодняшние не понять
// и который группа не знает, он ставит в начало (объяснение заново или вопрос с обсуждением), а время сцен считает по темпу группы.
// base: адрес сайта. С ним у слайда с кнопкой перехода (тест урока, тренажёр) появляется код для камеры телефона
//   from: занятие продолжает тему с этого навыка (на прошлом занятии до него не дошли)
//   part: 'all' весь урок вместе с дополнительными навыками; без него обязательные навыки урока (второго занятия нет, 27.11)
//   extras: дополнительные навыки, которые учитель поставил в это занятие (через запятую)
// В пакете курса верный вариант почти всегда первый, и ученик узнавал его по файлу урока (02.01): меняем его местами с другим.
// Место зависит только от вопроса: у учителя, у ученика и при повторном открытии оно одно, номер в голосовании совпадает
export function mixed(s) {
  if (!Number.isInteger(s.correct) || !s.choices?.[s.correct]) return s;
  const to = Math.floor(kit.rng('quiz|' + s.question)() * s.choices.length), choices = [...s.choices];
  [choices[s.correct], choices[to]] = [choices[to], choices[s.correct]];
  return { ...s, choices, correct: to };
}

// Собранная движком презентация урока (данные): её показывает учитель на /kit/ и её же хранит трансляция, чтобы у учителя
// и учеников был один и тот же набор слайдов (26.11, Кирилл: «нужно, чтобы и трансляцию я мог по этой презентации вести»)
export async function deckData(lessonId, { budget, group, from, part, extras = '', base: site = '' } = {}, now = Date.now()) {
  const P = await pack();
  let opts = { extras: String(extras || '').split(',').filter((id) => P.skills[id]?.extra), budget: Number(budget) > 0 ? Number(budget) : undefined, ...(P.lessons[lessonId]?.skills.includes(from) ? { from } : {}), ...(part === 'extra' || part === 'all' ? { part } : {}) };
  if (group && P.lessons[lessonId]) {
    const g = await groups.get(group);
    const [taught, pace, { list }] = [taughtOf(P, await program(g.id, now)), await paceOf(g.id, now), await groupStates(P, g, now)];
    const b = kit.bridges(P, lessonId, { students: list.map((x) => x.states), taught, pace, part: opts.part });
    opts = { ...opts, pace, before: b.before, why: b.why, notReady: b.notReady, group: g.title, seed: g.id + '|' + lessonId };
  }
  else if (P.lessons[lessonId]) { const b = kit.bridges(P, lessonId, { part: opts.part }); opts = { ...opts, before: b.before, why: b.why }; } // без группы: только повторение, которое ставится всегда (2.10)
  const d = kit.deck(P, lessonId, opts);
  if (!d) return null;
  d.slides = d.slides.map((x) => (x.slide?.type === 'quiz' ? { ...x, slide: mixed(x.slide) } : x));
  if (site) for (const x of d.slides) {
    if (!x.slide?.go || !/^\/(me|quiz)\//.test(x.slide.go[1])) continue;
    const q = qrcode(0, 'M');
    q.addData(site + x.slide.go[1]);
    q.make();
    x.slide.qr = q.createSvgTag({ cellSize: 8, margin: 2, scalable: true });
  }
  return d;
}
// Ученику во время объяснения — без ответов, как у обычной презентации (server/slides/strip-answers.js): у вопроса нет верного
// варианта и разбора, у «Заполните пропуски» нет решения, разбора и «Почему так», заметок учителя нет. Ответ приходит с нажатием учителя (снимок трансляции)
const forStudent = (x) => { if (!x.slide) return x; const s = { ...x.slide }; delete s.notes; delete s.self;
  if (s.type === 'quiz') { s.correct = -1; s.explain = ''; }
  if (s.type === 'try') { s.answer = ''; delete s.answerNotes; delete s.lines; delete s.pageOpen; if (Array.isArray(s.say)) s.say = [s.say[0], '']; }
  return { ...x, slide: s }; };
// Текст презентации для страницы: учителю целиком (variant 'full'), ученику во время объяснения без ответов ('live')
export function deckScriptOf(d, lessonId, variant = 'full') {
  const base = d.from ? lessonSource(d.from, variant) : '';
  if (base == null) return null;
  const slides = variant === 'live' ? d.slides.map(forStudent) : d.slides;
  return `${base}
;(() => { // сборка движка-конструктора: урок ${lessonId}
  const D = ${JSON.stringify({ meta: d.meta, slides })};
  const L = window.LESSON || (window.LESSON = {});
  const old = L.slides || [];
  for (const k of ['views', 'practice']) L[k] = L[k] || {};
  for (const k of ['glossary', 'summary']) L[k] = L[k] || [];
  const find = (f) => old.find(f);
  const pick = (x) => (x.cover ? find((s) => s.type === 'cover') || { type: 'cover' } : x.end ? find((s) => s.type === 'end') || { type: 'end' }
    : x.slide ? x.slide : (x.practice ? find((s) => s.type === 'practice' && s.practice === x.practice) : old[x.at]));
  // минуты: по плану движка для этой группы; atom: название навыка, из карточки которого собран слайд
  const timed = (x) => { const s = pick(x); return s && (x.minutes || x.atom) ? Object.assign({}, s, x.minutes ? { minutes: x.minutes } : null, x.atom ? { atom: x.atom } : null) : s; };
  L.slides = D.slides.map(timed).filter(Boolean);
  Object.assign(L, D.meta, { kit: true });
})();
`;
}
export async function deckScript(lessonId, opts = {}, now = Date.now()) {
  const d = await deckData(lessonId, opts, now);
  return d ? deckScriptOf(d, lessonId, 'full') : null;
}

// Отчёт методиста: что мешает каждому уроку соответствовать стандарту
// Дерево навыков курса для кабинета преподавателя (docs/STANDARD.md, 2.8): раздел → урок → навык и связи
export async function tree() { return kit.tree(await pack()); }
// «Программа курса» у преподавателя: блоки с уроками, тестированиями и уроками повторения
export async function courseProgram() { return kit.program(await pack()); }

// Навыки урока для страницы урока у преподавателя: обязательные, дополнительные и порог входа для новичка
export async function lessonSkills(lessonId, extras = []) {
  const v = kit.lessonSkills(await pack(), lessonId, { extras });
  if (!v) throw new HttpError(404, 'Урок не найден в пакете курса');
  return v;
}

export async function report() {
  const file = path.join(ROOT, 'engine', 'kit', 'packs', 'fullstack.report.json');
  if (process.env.VERCEL && fs.existsSync(file)) return JSON.parse(fs.readFileSync(file, 'utf8')); // на сайте исходников нет: отчёт делает сборка
  const { build, report: rows } = await import('../../engine/kit/cli.mjs');
  const { src, issues } = await build(path.join(ROOT, 'courses', 'fullstack'));
  return { lessons: rows(src), issues, max: kit.frame(src.course.lesson).presentationMax };
}
