// Тесты после уроков: ученик выбирает урок → вводит ФИО → проходит тест (можно сколько угодно раз).
// Каждая попытка сохраняется. Преподаватель видит всё: по урокам, по ученикам, каждую попытку.
import crypto from 'node:crypto';
import { getDb } from '../db.js';
import { HttpError } from '../http.js';
import { loadBank, gradeQuestion, correctSet, slideUrl, canon, idsOf } from '../../engine/lessons.js';
import * as groups from './groups.js';
import { groupOfCode } from './live.js';
import * as settings from './settings.js';
import { fixTwins } from '../../web/app/validate.js';
import { partsOf } from './work.js';

const now = () => Date.now();
const uid = () => crypto.randomUUID();

// ───────── Имена: «иванова  айпери» → «Иванова Айпери»; ключ — первые два слова без регистра
export const cleanName = (s) => String(s ?? '').replace(/[^\p{L}\s-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 60);
export const capitalize = (s) => cleanName(fixTwins(s)).toLowerCase().replace(/(^|[\s-])(\p{L})/gu, (m, sep, ch) => sep + ch.toUpperCase());
// Фамилия и имя, которые вписывает человек (гость урока, группа без списка, тест урока): что с ними не так — или null.
// 16.11, Кирилл: «ученики пишут всякую фигню — „типо“, „побыстрее“». Только буквы одного алфавита, 2–4 слова от 2 букв,
// в каждом слове гласная, без «ааа», без слов-заглушек, мата и наборов подряд по клавиатуре.
const JUNK = new Set(('тип типо тест тестовый тестовая test гость гостья guest ученик ученица студент студентка student user юзер админ admin '
  + 'аноним anon anonymous никто ктото кто неважно нет да ок ok хз имя фамилия отчество name surname привет hello hi побыстрее быстрее быстро '
  + 'просто так лол lol кек kek qwerty йцукен фыва asdf урок класс группа бля блять нах').split(' '));
const RUDE = /х[уy][йеёяию]|пизд|еба[лнт]|ёба|ебл[ао]|бляд|блят|мудак|залуп|пидор|fuck|shit/;
const MASH = /йцук|цуке|фыва|ывап|ячсм|qwer|asdf|zxcv|jkl/;
const VOWEL = /[аеёиоуыэюяөүәіұaeiouy]/;
export function nameProblem(raw) {
  const s = fixTwins(String(raw ?? '')).replace(/\s+/g, ' ').trim(); // «Acaнова» с латинской «A» — опечатка раскладки, не ошибка
  const real = 'Напишите настоящие фамилию и имя, например: Асанова Алина';
  if (!s) return 'Напишите фамилию и имя';
  if (!/^[\p{L}\s-]+$/u.test(s)) return 'Фамилия и имя — только буквами, без цифр и значков';
  const low = s.toLowerCase().replace(/ё/g, 'е');
  const w = low.split(' ');
  if (w.length < 2) return 'Нужны и фамилия, и имя — например: Асанова Алина';
  if (w.length > 4) return 'Только фамилия, имя и, если хотите, отчество';
  // только русские буквы (и кыргызские ө, ү, ң) — 16.11, Кирилл: «зачем кто-то на английском, кто-то на русском»
  if (/\p{Script=Latin}/u.test(s) || !/\p{Script=Cyrillic}/u.test(s)) return 'Пишите по-русски — русскими буквами, например: Асанова Алина';
  if (RUDE.test(low) || MASH.test(low)) return real;
  for (const [wi, x] of w.entries()) {
    const parts = x.split('-').filter(Boolean);
    // фамилия (первое слово) из одной гласной бывает настоящей (26.12: корейские «Ю», «О», «Э» в Бишкеке); инициал вместо имени — нет
    if (!parts.length || parts.some((p) => p.length < (wi === 0 && VOWEL.test(p) ? 1 : 2) || p.length > 25)) return 'В фамилии и имени — хотя бы по 2 буквы';
    if (parts.some((p) => JUNK.has(p) || !VOWEL.test(p) || /(\p{L})\1\1/u.test(p) || (p.length > 1 && new Set(p).size === 1))) return real;
  }
  if (w.every((x) => x.length < 2)) return real;
  if (new Set(w).size < w.length) return real;
  return null;
}
export const nameKey = (s) => cleanName(s).toLowerCase().replace(/ё/g, 'е').split(' ').slice(0, 2).join(' ');

// все слова имени в одном виде (nameKey берёт только два первых: «Нурбек уулу Эмир» и «Нурбек уулу Азамат» по нему одинаковы)
export const nameWords = (s) => cleanName(s).toLowerCase().replace(/ё/g, 'е').split(' ').filter(Boolean).sort();

function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = crypto.randomInt(i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// Тест по id: урок из банка или набор «возврата» (review/<id>) из базы
const reviewCache = new Map();
async function lessonOf(id) {
  const l = loadBank().byId[id];
  if (l) return l;
  if (String(id).startsWith('review/')) {
    const r = await reviewById(String(id).slice(7));
    if (r) return r;
  }
  throw new HttpError(404, 'Нет теста для этого урока');
}

// Набор «возврата» как обычный тест: вопросы из нескольких уроков, id вопроса = <урок>:<вопрос>
async function reviewById(rid) {
  if (reviewCache.has(rid)) return reviewCache.get(rid);
  const db = await getDb();
  const row = await db.get('SELECT * FROM quiz_reviews WHERE id = ?', [rid]);
  if (!row) return null;
  const bank = loadBank().byId;
  const anchor = bank[row.lesson_id];
  const skills = {};
  const questions = [];
  for (const { lessonId, qid } of JSON.parse(row.refs)) {
    const src = bank[lessonId];
    const q = src?.questions.find((x) => x.id === qid);
    if (!q) continue;
    skills[`${lessonId}:${q.skill}`] = src.skills?.[q.skill] || q.skill;
    questions.push({ ...q, id: `${lessonId}:${q.id}`, skill: `${lessonId}:${q.skill}`, from: lessonId, fromTitle: src.title });
  }
  const lesson = { id: 'review/' + rid, track: anchor?.track || '', n: anchor?.n || 0, title: row.title, review: true, anchor: row.lesson_id, createdAt: row.created_at, stats: JSON.parse(row.stats), skills, questions };
  reviewCache.set(rid, lesson);
  return lesson;
}
const qById = (lesson) => Object.fromEntries(lesson.questions.map((q) => [q.id, q]));
const avg = (xs) => (xs.length ? Math.round(xs.reduce((s, x) => s + x, 0) / xs.length) : null);

// ───────── Уроки (из банка)
export function lessons() {
  return loadBank().lessons.map((l) => ({ id: l.id, track: l.track, n: l.n, title: l.title, count: l.questions.length }));
}

// ───────── Ученик
// g — код ссылки урока группы (ученик пришёл к тесту из урока): попытка относится к этой группе,
// а если в группе есть ученики — ученик выбирает себя из списка (studentId): попытка привязана к его записи и ФИО
// В группе с учениками ученик подтверждает себя: устройство уже привязано — или код ученика (pin) при первом входе
// me — ключ кабинета ученика (22.12): тест открыт из кабинета, ученик уже известен — ни кода, ни фамилии не спрашиваем
// (тест урока обязателен и открывает домашнее задание: попытка должна встать за ним, server/services/work.js)
// доступ закрыт из CRM — как у всего кабинета
async function notBlocked(k) {
  const why = await (await import('./accounts.js')).blockedByStudentToken(k);
  if (why) throw new HttpError(403, `Доступ приостановлен: ${why}. Напишите менеджеру.`, { blocked: true });
}
export async function start({ lessonId, fullName, device, g, pin, me }, ip) {
  const lesson = await lessonOf(String(lessonId ?? ''));
  let group = g && !me ? await groupOfCode(g) : null;
  let name = capitalize(fullName), student = null, guest = null;
  if (me) {
    const r = /^[A-Za-z0-9_-]{16,64}$/.test(String(me)) && await (await getDb()).get('SELECT id, group_id, archived FROM students WHERE report_token = ?', [String(me)]);
    if (!r) throw new HttpError(404, 'Ссылка кабинета не найдена: войдите в кабинет заново');
    await notBlocked(String(me));
    group = await groups.get(r.group_id, { withArchived: true });
    student = [...group.students, ...(group.archivedStudents || [])].find((x) => x.id === r.id);
    name = student.fullName;
  } else if (groups.hasRoster(group)) {
    try {
      student = await groups.identify(group, { device, pin }, ip); name = student.fullName;
      if (student.groupId && student.groupId !== group.id) group = await groups.get(student.groupId); // ученик группы-партнёра (совместное занятие): попытка — его группе
    }
    catch (e) {
      // гость урока (24.12, Кирилл: гость делает «всё, что обычные ученики, но в статистику не попадал»): тест проходит,
      // попытка без группы и ученика, ключ «guest:…» — ни в результаты урока, ни в итоги группы не входит
      guest = !pin && device ? await (await import('./attendance.js')).guestByDevice(group.id, device) : null;
      if (guest) name = guest.name;
      else if (pin || !groups.namesAllowed(group)) throw e; // переходный режим: без кода — по фамилии и имени
    }
  }
  if (!student && !guest) { const problem = nameProblem(fullName); if (problem) throw new HttpError(400, problem, { field: 'fullName' }); } // 16.11: без «типо» и «побыстрее»
  const key = guest ? 'guest:' + guest.id : nameKey(name);
  const dev = String(device || '').slice(0, 80) || null;
  const db = await getDb();
  // Незаконченная попытка — продолжаем её (закрыл вкладку, сменил телефон). Без входа попытку ученика не отдаём: по одному имени любой мог её испортить (27.12)
  const open = student
    ? await db.get("SELECT token FROM quiz_attempts WHERE lesson_id = ? AND status = 'active' AND (student_id = ? OR (student_id IS NULL AND name_key = ?)) ORDER BY created_at DESC", [lesson.id, student.id, key])
    : await db.get("SELECT token FROM quiz_attempts WHERE lesson_id = ? AND name_key = ? AND student_id IS NULL AND status = 'active' ORDER BY created_at DESC", [lesson.id, key]);
  if (open && await alive(open.token, lesson)) return { token: open.token, resumed: true };
  return newAttempt(lesson, name, key, dev, guest ? null : group?.id ?? null, student?.id ?? null);
}

// вопросы попытки, которые есть в уроке сейчас: урок поправили, пока тест открыт, — убранный или переделанный вопрос выпадает (27.12: тест не открывался)
const inBank = (layout, qs) => layout.filter(({ id, perm }) => qs[id] && qs[id].options.length === perm.length);
const alive = async (token, lesson) => inBank(JSON.parse((await attemptByToken(token)).layout), qById(lesson)).length > 0;

async function newAttempt(lesson, name, key, device = null, groupId = null, studentId = null) {
  const db = await getDb();
  // Порядок вопросов — как в уроке, варианты перемешаны в каждой попытке
  const layout = lesson.questions.map((q) => ({ id: q.id, perm: shuffle(q.options.map((_, i) => i)) }));
  const token = crypto.randomBytes(24).toString('base64url');
  await db.run('INSERT INTO quiz_attempts (id, lesson_id, token, full_name, name_key, status, created_at, layout, answers, device, group_id, student_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
    [uid(), lesson.id, token, name, key, 'active', now(), JSON.stringify(layout), '{}', device, groupId, studentId]);
  return { token, resumed: false };
}

// «Пройти ещё раз» — новая попытка с тем же уроком и ФИО
export async function retake(token) {
  const a = await attemptByToken(token);
  if (a.status === 'active') return { token: a.token, resumed: true };
  const st = a.student_id && await (await getDb()).get('SELECT report_token FROM students WHERE id = ?', [a.student_id]);
  if (st?.report_token) await notBlocked(st.report_token); // страница теста осталась открытой, а доступ закрыли (02.01)
  // двойное нажатие: новая попытка уже начата — она же (27.12)
  const begun = await (await getDb()).get(`SELECT token FROM quiz_attempts WHERE lesson_id = ? AND name_key = ? AND ${a.student_id ? 'student_id = ?' : 'student_id IS NULL'} AND status = 'active' AND created_at >= ? ORDER BY created_at DESC`,
    [a.lesson_id, a.name_key, ...(a.student_id ? [a.student_id] : []), Number(a.finished_at || a.created_at)]);
  if (begun && await alive(begun.token, await lessonOf(a.lesson_id))) return { token: begun.token, resumed: true };
  return newAttempt(await lessonOf(a.lesson_id), a.full_name, a.name_key, a.device || null, a.group_id || null, a.student_id || null);
}

async function attemptByToken(token) {
  const db = await getDb();
  const a = token && (await db.get('SELECT * FROM quiz_attempts WHERE token = ?', [String(token)]));
  if (!a) throw new HttpError(401, 'Попытка не найдена. Начните тест заново.');
  return a;
}

async function finalize(a) {
  const db = await getDb();
  const lesson = await lessonOf(a.lesson_id);
  const qs = qById(lesson);
  const answers = JSON.parse(a.answers);
  const items = inBank(JSON.parse(a.layout), qs).map(({ id }) => {
    const q = qs[id];
    const chosen = answers[id]?.choice || [];
    return { id, skill: q?.skill || '', chosen, correct: q ? gradeQuestion(q, chosen) : false };
  });
  const right = items.filter((i) => i.correct).length;
  const percent = items.length ? Math.round((right / items.length) * 100) : 0;
  const result = { right, total: items.length, items };
  await db.run("UPDATE quiz_attempts SET status = 'done', finished_at = ?, result = ?, percent = ? WHERE id = ?", [now(), JSON.stringify(result), percent, a.id]);
}

// Все законченные попытки этого ученика по уроку — «было 57% → стало 86%»
async function history(a) {
  const db = await getDb();
  // ученик — свои и старые без входа; без входа — только такие же: чужих результатов по имени не показываем (27.12)
  const rows = await db.all(`SELECT percent FROM quiz_attempts WHERE lesson_id = ? AND name_key = ? AND (student_id IS NULL${a.student_id ? ' OR student_id = ?' : ''}) AND status = 'done' ORDER BY created_at`,
    [a.lesson_id, a.name_key, ...(a.student_id ? [a.student_id] : [])]);
  return rows.map((r) => r.percent);
}

// Уроки разбора → адрес презентации для этого ученика. Ученик известен: открываем, как «Открыть презентацию» в кабинете
async function studentPaths(a, lesson) {
  const s = a.student_id && await (await getDb()).get('SELECT report_token FROM students WHERE id = ?', [a.student_id]);
  if (!s?.report_token) return {};
  const { selfLink } = await import('./cabinet.js');
  const out = {};
  for (const id of new Set(lesson.review ? lesson.questions.map((q) => q.from) : [lesson.id])) out[id] = await selfLink(s.report_token, id).catch(() => undefined);
  return out;
}

export async function studentState(token) {
  const a = await attemptByToken(token);
  const lesson = await lessonOf(a.lesson_id);
  // homework: у урока есть домашнее задание — после разбора тест говорит, открыто ли оно (нужны все верные, SPEC.md §7.35)
  const paths = a.status === 'done' ? await studentPaths(a, lesson) : {};
  const base = { name: a.full_name, cabinet: !!a.student_id, title: lesson.title, lessonId: lesson.id, lessonUrl: lesson.review ? null : slideUrl(lesson.id, null, paths[lesson.id]), homework: !lesson.review && !!partsOf(lesson.id).homework };
  if (a.status === 'done') return { ...base, status: 'done', review: buildReview(a, lesson, paths), history: await history(a) };
  const qs = qById(lesson);
  const answers = JSON.parse(a.answers);
  const questions = inBank(JSON.parse(a.layout), qs).map(({ id, perm }) => {
    const q = qs[id];
    const ans = answers[id];
    return {
      id, type: q.type, text: q.text, code: q.code || null,
      options: perm.map((orig) => q.options[orig]),
      // ответ — в номерах вариантов на экране ученика
      choice: ans ? ans.choice.map((orig) => perm.indexOf(orig)) : [],
    };
  });
  return { ...base, status: 'active', questions };
}

export async function saveAnswer(token, { id, choice }) {
  const a = await attemptByToken(token);
  if (a.status === 'done') throw new HttpError(409, 'Тест уже завершён', { finished: true });
  const item = JSON.parse(a.layout).find((x) => x.id === id);
  if (!item) throw new HttpError(400, 'Нет такого вопроса');
  const picked = [...new Set([].concat(choice ?? []).map(Number))].filter((i) => Number.isInteger(i) && i >= 0 && i < item.perm.length);
  if (!picked.length) throw new HttpError(400, 'Выберите ответ');
  const answers = JSON.parse(a.answers);
  answers[id] = { choice: picked.map((i) => item.perm[i]) };
  const db = await getDb();
  await db.run('UPDATE quiz_attempts SET answers = ? WHERE id = ?', [JSON.stringify(answers), a.id]);
  return { ok: true, answered: Object.keys(answers).length };
}

export async function finish(token) {
  const a = await attemptByToken(token);
  if (a.status === 'active') await finalize(a);
  return studentState(token);
}

// Разбор: варианты в том порядке, в каком ученик их видел (02.01: в исходном верный почти всегда стоял первым), что выбрал, что верно, объяснение, слайд
function buildReview(a, lesson, paths = {}) {
  const result = JSON.parse(a.result);
  const qs = qById(lesson);
  const skills = lesson.skills || {};
  const perms = Object.fromEntries(JSON.parse(a.layout).map((x) => [x.id, x.perm]));
  const items = result.items.map((it) => {
    const q = qs[it.id];
    if (!q) return null;
    const perm = perms[it.id]?.length === q.options.length ? perms[it.id] : q.options.map((_, i) => i), at = (orig) => perm.indexOf(orig);
    return {
      id: it.id, text: q.text, code: q.code || null, options: perm.map((i) => q.options[i]),
      chosen: it.chosen.map(at).filter((i) => i >= 0), correct: correctSet(q).map(at), ok: it.correct,
      explain: q.explain || '', skill: skills[q.skill] || q.skill, slide: q.slide || null, slideUrl: slideUrl(q.from || lesson.id, q.slide, paths[q.from || lesson.id]), from: q.fromTitle || null,
    };
  }).filter(Boolean);
  // что повторить: темы с ошибками, по числу ошибок
  const weak = new Map();
  for (const it of items) {
    if (it.ok) continue;
    const w = weak.get(it.skill) || { skill: it.skill, slide: it.slide, slideUrl: it.slideUrl, wrong: 0 };
    w.wrong++;
    weak.set(it.skill, w);
  }
  return { right: result.right, total: result.total, percent: a.percent, repeat: [...weak.values()].sort((x, y) => y.wrong - x.wrong), items };
}

// ───────── Преподаватель
const sinceOf = (since) => (Number.isFinite(Number(since)) && Number(since) > 0 ? Number(since) : 0);

// Главная: уроки, по которым есть попытки. У каждого урока те же числа ещё и по группам (groups: { <id группы>: … }):
// 02.12 строка «Тест сегодня» стояла у первой по списку группы, у которой этот урок позади, а не у той, чьи ученики
// проходили тест (Кирилл: «Почему у 15 группы сегодня тест? Сегодня у 17 группы тест»). Попытка относится к группе так же,
// как в результатах урока (groups.matcher): по ученику, по группе попытки или по фамилии и имени из списка
export async function overview(since) {
  const db = await getDb();
  const rows = await db.all("SELECT lesson_id, name_key, status, percent, created_at, group_id, student_id FROM quiz_attempts WHERE created_at >= ? AND name_key NOT LIKE 'guest:%'", [sinceOf(since)]);
  const match = (await groups.list()).map((g) => [g.id, groups.matcher(g)]);
  const add = (l, r) => {
    l.attempts++;
    if (r.status === 'active') l.active++;
    l.last = Math.max(l.last, r.created_at);
    const st = l.students.get(r.name_key) || { best: null };
    if (r.status === 'done') st.best = Math.max(st.best ?? 0, r.percent);
    l.students.set(r.name_key, st);
  };
  const fresh = () => ({ attempts: 0, active: 0, students: new Map(), last: 0 });
  const sum = (l) => ({ attempts: l.attempts, active: l.active, students: l.students.size, last: l.last, avgBest: avg([...l.students.values()].map((s) => s.best).filter((b) => b !== null)) });
  const by = new Map();
  for (const r of rows) {
    r.lesson_id = canon(r.lesson_id);
    const l = by.get(r.lesson_id) || { ...fresh(), groups: new Map() };
    add(l, r);
    const gid = match.find(([, m]) => m(r.group_id, r.name_key, r.student_id))?.[0];
    if (gid) { const g = l.groups.get(gid) || fresh(); add(g, r); l.groups.set(gid, g); }
    by.set(r.lesson_id, l);
  }
  const titles = Object.fromEntries(lessons().map((l) => [l.id, l.title]));
  for (const r of await db.all('SELECT id, title FROM quiz_reviews')) titles['review/' + r.id] = r.title;
  return [...by.entries()].map(([id, l]) => ({
    lessonId: id, title: titles[id] || id, ...sum(l),
    groups: Object.fromEntries([...l.groups].map(([gid, g]) => [gid, sum(g)])),
  })).sort((a, b) => b.last - a.last);
}

// Урок: каждый ученик и все его попытки + какие вопросы трудные
// group — только ученики группы; те из списка, кто не проходил, тоже в таблице (missing: true)
export async function lessonResults(lessonId, since, groupId) {
  const lesson = await lessonOf(lessonId);
  const group = groupId ? await groups.get(groupId) : null;
  const inGroup = groups.matcher(group);
  const skills = lesson.skills || {};
  const db = await getDb();
  const ids = idsOf(lesson.id);
  const rows = (await db.all(`SELECT * FROM quiz_attempts WHERE lesson_id IN (${ids.map(() => '?').join(', ')}) AND created_at >= ? AND name_key NOT LIKE 'guest:%' ORDER BY created_at`, [...ids, sinceOf(since)]))
    .filter((a) => inGroup(a.group_id, a.name_key, a.student_id));
  const total = lesson.questions.length;
  // с группой — строка на ученика (запись с ФИО и форматом обучения); без группы — по фамилии и имени
  const who = (a) => {
    const st = group ? groups.studentFor(group, a.student_id, a.name_key) : null;
    return st ? { key: 's:' + st.id, name: st.fullName, studentId: st.id, mode: st.mode } : { key: a.name_key, name: a.full_name };
  };
  for (const a of rows) a.who = who(a);

  const students = new Map();
  for (const a of rows) {
    const s = students.get(a.who.key) || { ...a.who, attempts: [], deviceSet: new Set() };
    if (!a.who.studentId) s.name = a.full_name; // последнее написание
    if (a.device) s.deviceSet.add(a.device);
    const result = a.result ? JSON.parse(a.result) : null;
    s.attempts.push({
      id: a.id, status: a.status, percent: a.percent ?? null, createdAt: a.created_at, finishedAt: a.finished_at,
      answered: Object.keys(JSON.parse(a.answers)).length, total,
      wrong: result ? [...new Set(result.items.filter((i) => !i.correct).map((i) => skills[i.skill] || i.skill))] : [],
    });
    students.set(a.who.key, s);
  }
  const list = [...students.values()].map(({ deviceSet, ...s }) => {
    const done = s.attempts.filter((x) => x.status === 'done');
    return {
      ...s,
      devices: deviceSet.size, // > 1 — под этим именем проходили с разных устройств
      tries: done.length,
      first: done[0]?.percent ?? null,
      last: done.at(-1)?.percent ?? null,
      best: done.length ? Math.max(...done.map((x) => x.percent)) : null,
      active: s.attempts.find((x) => x.status === 'active') || null,
      lastAt: s.attempts.at(-1).createdAt,
      weak: done.at(-1)?.wrong || [],
    };
  });
  // из списка группы, но теста не открывали
  if (group) {
    const have = new Set(list.map((s) => s.key));
    for (const st of group.students) {
      if (have.has('s:' + st.id)) continue;
      list.push({ key: 's:' + st.id, name: st.fullName, studentId: st.id, mode: st.mode, attempts: [], devices: 0, tries: 0, first: null, last: null, best: null, active: null, lastAt: null, weak: [], missing: true });
    }
  }
  list.sort((a, b) => a.name.localeCompare(b.name, 'ru'));
  // «прошёл урок» — лучший результат не ниже порога (отдельно от «присутствовал на занятии»)
  const { passPercent } = await settings.attendance();
  for (const s of list) s.passed = s.best !== null && s.best >= passPercent;

  // Вопросы — по ПЕРВОЙ попытке каждого ученика: так видно, что было непонятно после урока
  const firsts = new Map();
  for (const a of rows) if (a.status === 'done' && !firsts.has(a.who.key)) firsts.set(a.who.key, JSON.parse(a.result));
  const questions = lesson.questions.map((q) => {
    const its = [...firsts.values()].map((r) => r.items.find((i) => i.id === q.id)).filter(Boolean);
    const picks = q.options.map(() => 0);
    for (const it of its) for (const c of it.chosen) if (picks[c] !== undefined) picks[c]++;
    return { id: q.id, text: q.text, code: q.code || null, options: q.options, correct: correctSet(q), skill: skills[q.skill] || q.skill, slide: q.slide || null, slideUrl: slideUrl(q.from || lesson.id, q.slide), from: q.fromTitle || null, n: its.length, right: its.filter((i) => i.correct).length, picks };
  });

  return {
    lesson: { id: lesson.id, title: lesson.title, url: lesson.review ? null : slideUrl(lesson.id), count: total, review: !!lesson.review },
    group: group ? { id: group.id, title: group.title, count: group.roster.length } : null,
    passPercent, passedCount: list.filter((s) => s.passed).length,
    students: list,
    attempts: rows.length,
    avgFirst: avg(list.map((s) => s.first).filter((v) => v !== null)),
    avgBest: avg(list.map((s) => s.best).filter((v) => v !== null)),
    questions,
  };
}

// Одна попытка целиком — что ученик ответил на каждый вопрос
export async function attemptDetail(id) {
  const db = await getDb();
  const a = await db.get('SELECT * FROM quiz_attempts WHERE id = ?', [String(id)]);
  if (!a) throw new HttpError(404, 'Попытка не найдена');
  const lesson = await lessonOf(a.lesson_id);
  const base = { id: a.id, name: a.full_name, title: lesson.title, lessonId: lesson.id, status: a.status, createdAt: a.created_at, finishedAt: a.finished_at };
  if (a.status === 'done') return { ...base, review: buildReview(a, lesson) };
  return { ...base, answered: Object.keys(JSON.parse(a.answers)).length, total: lesson.questions.length };
}

export async function deleteAttempt(id) {
  const db = await getDb();
  await db.run('DELETE FROM quiz_attempts WHERE id = ?', [String(id)]);
  return { ok: true };
}

const pc = (v) => (v === null || v === undefined ? '—' : v + '%');
const csvRow = (cells) => cells.map((v) => '"' + String(v ?? '').replace(/"/g, '""') + '"').join(';');
const BOM = '﻿';
const fmtDate = (ms) => (ms ? new Date(ms).toLocaleString('ru-RU', { timeZone: 'Asia/Bishkek' }) : '');

export function lessonCsv(r) {
  const lines = [csvRow(['Ученик', 'Попыток', 'Первая', 'Последняя', 'Лучшая', 'Что повторить', 'Когда'])];
  for (const s of r.students) lines.push(csvRow([s.name, s.tries, pc(s.first), pc(s.last), pc(s.best), s.weak.join(', '), fmtDate(s.lastAt)]));
  return BOM + lines.join('\r\n');
}

// Вопросы урока с ответами — посмотреть заранее
export async function lessonBank(id) {
  const l = await lessonOf(id);
  return { id: l.id, title: l.title, url: slideUrl(l.id), questions: l.questions.map((q) => ({ ...q, correct: correctSet(q), skill: l.skills?.[q.skill] || q.skill, slideUrl: slideUrl(l.id, q.slide) })) };
}

// ───────── «Возврат»: 5 вопросов из уроков 1–6 недель назад, где ученики ошибались чаще всего
// Окно — до 18 уроков до выбранного (3 в неделю ≈ 6 недель), без самого последнего: его повторяет разминка урока.
// Ошибки считаются по первой попытке каждого ученика за последние 120 дней. Из одного урока — не больше двух вопросов
// (темы чередуются). Не хватает данных — добираем случайными вопросами окна. Вопросы последних 14 дней не повторяем.
const REVIEW_SIZE = 5, WINDOW = 18, PER_LESSON = 2;

export async function createReview({ lessonId }) {
  const all = loadBank().lessons;
  const at = all.findIndex((l) => l.id === lessonId);
  if (at < 0) throw new HttpError(404, 'Нет такого урока');
  const anchor = all[at];
  const window = all.slice(Math.max(0, at - WINDOW), Math.max(0, at - 1));
  if (!window.length) throw new HttpError(400, 'Для возврата нужны пройденные уроки — до этого урока их ещё нет');

  const db = await getDb();
  const ids = window.flatMap((l) => idsOf(l.id));
  const rows = await db.all(
    `SELECT lesson_id, name_key, result FROM quiz_attempts WHERE status = 'done' AND created_at >= ? AND name_key NOT LIKE 'guest:%' AND lesson_id IN (${ids.map(() => '?').join(', ')}) ORDER BY created_at`,
    [Date.now() - 120 * 864e5, ...ids]);
  const stat = new Map(); // "<урок>:<вопрос>" → { n, wrong }
  const seen = new Set();
  for (const r of rows) {
    r.lesson_id = canon(r.lesson_id);
    const k = r.lesson_id + '|' + r.name_key;
    if (seen.has(k)) continue; // только первая попытка
    seen.add(k);
    for (const it of JSON.parse(r.result).items) {
      const s = stat.get(`${r.lesson_id}:${it.id}`) || { n: 0, wrong: 0 };
      s.n++;
      if (!it.correct) s.wrong++;
      stat.set(`${r.lesson_id}:${it.id}`, s);
    }
  }
  const recent = new Set();
  for (const r of await db.all('SELECT refs FROM quiz_reviews WHERE created_at >= ?', [Date.now() - 14 * 864e5])) {
    for (const ref of JSON.parse(r.refs)) recent.add(`${ref.lessonId}:${ref.qid}`);
  }

  const pool = window.flatMap((l) => l.questions.map((q) => {
    const s = stat.get(`${l.id}:${q.id}`);
    return { lessonId: l.id, qid: q.id, n: s?.n || 0, rate: s && s.n >= 3 ? s.wrong / s.n : null };
  })).filter((c) => !recent.has(`${c.lessonId}:${c.qid}`));
  const picked = [];
  const perLesson = new Map();
  const take = (c) => {
    if (picked.length >= REVIEW_SIZE || (perLesson.get(c.lessonId) || 0) >= PER_LESSON || picked.includes(c)) return;
    picked.push(c);
    perLesson.set(c.lessonId, (perLesson.get(c.lessonId) || 0) + 1);
  };
  // сначала — где ошибались (от худшего), потом — случайные из окна
  pool.filter((c) => c.rate !== null && c.rate > 0).sort((a, b) => b.rate - a.rate || b.n - a.n).forEach(take);
  for (const c of shuffle(pool.filter((c) => !picked.includes(c)))) take(c);
  if (!picked.length) throw new HttpError(400, 'В пройденных уроках нет вопросов для возврата');

  const id = crypto.randomBytes(6).toString('base64url');
  const title = `Возврат перед ${anchor.title.replace(/\..*$/, '')}`;
  const stats = Object.fromEntries(picked.map((c) => [`${c.lessonId}:${c.qid}`, { n: c.n, rate: c.rate === null ? null : Math.round(c.rate * 100) }]));
  await db.run('INSERT INTO quiz_reviews (id, lesson_id, title, refs, stats, created_at) VALUES (?, ?, ?, ?, ?, ?)',
    [id, anchor.id, title, JSON.stringify(picked.map((c) => ({ lessonId: c.lessonId, qid: c.qid }))), JSON.stringify(stats), now()]);
  return reviewView(id);
}

// Набор для учителя: вопросы с ответами, откуда вопрос и сколько учеников в нём ошиблись
export async function reviewView(rid) {
  const r = await reviewById(rid);
  if (!r) throw new HttpError(404, 'Набор не найден');
  return {
    id: r.id, rid, title: r.title, anchor: r.anchor, createdAt: r.createdAt,
    questions: r.questions.map((q) => ({ ...q, correct: correctSet(q), skill: r.skills[q.skill] || q.skill, slideUrl: slideUrl(q.from, q.slide), stat: r.stats[q.id] || null })),
  };
}

export async function reviewsList() {
  const db = await getDb();
  const rows = await db.all('SELECT id, lesson_id, title, created_at FROM quiz_reviews ORDER BY created_at DESC LIMIT 30');
  return rows.map((r) => ({ id: 'review/' + r.id, rid: r.id, anchor: r.lesson_id, title: r.title, createdAt: r.created_at }));
}

// Для страницы входа ученика: название теста по id (урок или набор возврата)
// g — код ссылки группы: название группы и список, чтобы ученик выбрал себя
// g — код ссылки группы: название группы, нужен ли код ученика и — если устройство уже привязано — кто это (без списка ФИО)
export async function testInfo(id, g, device) {
  const l = await lessonOf(String(id ?? ''));
  const group = g ? await groupOfCode(g) : null;
  let me = null;
  if (groups.hasRoster(group) && device) {
    try { me = { name: (await groups.identify(group, { device }, null)).fullName }; }
    catch { const gs = await (await import('./attendance.js')).guestByDevice(group.id, device); me = gs ? { name: gs.name, guest: true } : null; } // гость урока (24.12): тест без кода
  }
  return { id: l.id, track: l.track, n: l.n, title: l.title, count: l.questions.length, review: !!l.review, group: groups.publicInfo(group), me };
}
