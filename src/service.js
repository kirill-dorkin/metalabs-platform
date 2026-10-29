// Логика: ученик выбирает урок → вводит ФИО → проходит тест (можно сколько угодно раз).
// Каждая попытка сохраняется. Преподаватель видит всё: по урокам, по ученикам, каждую попытку.
import crypto from 'node:crypto';
import { getDb } from './db.js';
import { loadBank, gradeQuestion, correctSet, slideUrl } from './bank.js';

export class HttpError extends Error {
  constructor(status, message, extra = {}) {
    super(message);
    this.status = status;
    Object.assign(this, extra);
  }
}

const now = () => Date.now();
const uid = () => crypto.randomUUID();

// ───────── Имена: «иванова  айпери» → «Иванова Айпери»; ключ — первые два слова без регистра
export const cleanName = (s) => String(s ?? '').replace(/[^\p{L}\s-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 60);
export const capitalize = (s) => cleanName(s).toLowerCase().replace(/(^|[\s-])(\p{L})/gu, (m, sep, ch) => sep + ch.toUpperCase());
export const nameKey = (s) => cleanName(s).toLowerCase().replace(/ё/g, 'е').split(' ').slice(0, 2).join(' ');

function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = crypto.randomInt(i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

const lessonOf = (id) => {
  const l = loadBank().byId[id];
  if (!l) throw new HttpError(404, 'Нет теста для этого урока');
  return l;
};
const qById = (lesson) => Object.fromEntries(lesson.questions.map((q) => [q.id, q]));
const avg = (xs) => (xs.length ? Math.round(xs.reduce((s, x) => s + x, 0) / xs.length) : null);

// ───────── Уроки (из банка)
export function lessons() {
  return loadBank().lessons.map((l) => ({ id: l.id, track: l.track, n: l.n, title: l.title, count: l.questions.length }));
}

// ───────── Ученик
export async function start({ lessonId, fullName }) {
  const lesson = lessonOf(String(lessonId ?? ''));
  const name = capitalize(fullName);
  if (name.split(' ').length < 2 || name.length < 5) throw new HttpError(400, 'Введите фамилию и имя полностью', { field: 'fullName' });
  const key = nameKey(name);
  const db = await getDb();
  // Незаконченная попытка — продолжаем её (закрыл вкладку, сменил телефон)
  const open = await db.get("SELECT token FROM quiz_attempts WHERE lesson_id = ? AND name_key = ? AND status = 'active' ORDER BY created_at DESC", [lesson.id, key]);
  if (open) return { token: open.token, resumed: true };
  return newAttempt(lesson, name, key);
}

async function newAttempt(lesson, name, key) {
  const db = await getDb();
  // Порядок вопросов — как в уроке, варианты перемешаны в каждой попытке
  const layout = lesson.questions.map((q) => ({ id: q.id, perm: shuffle(q.options.map((_, i) => i)) }));
  const token = crypto.randomBytes(24).toString('base64url');
  await db.run('INSERT INTO quiz_attempts (id, lesson_id, token, full_name, name_key, status, created_at, layout, answers) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
    [uid(), lesson.id, token, name, key, 'active', now(), JSON.stringify(layout), '{}']);
  return { token, resumed: false };
}

// «Пройти ещё раз» — новая попытка с тем же уроком и ФИО
export async function retake(token) {
  const a = await attemptByToken(token);
  if (a.status === 'active') return { token: a.token, resumed: true };
  return newAttempt(lessonOf(a.lesson_id), a.full_name, a.name_key);
}

async function attemptByToken(token) {
  const db = await getDb();
  const a = token && (await db.get('SELECT * FROM quiz_attempts WHERE token = ?', [String(token)]));
  if (!a) throw new HttpError(401, 'Попытка не найдена. Начните тест заново.');
  return a;
}

async function finalize(a) {
  const db = await getDb();
  const lesson = lessonOf(a.lesson_id);
  const qs = qById(lesson);
  const answers = JSON.parse(a.answers);
  const items = JSON.parse(a.layout).map(({ id }) => {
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
  const rows = await db.all("SELECT percent FROM quiz_attempts WHERE lesson_id = ? AND name_key = ? AND status = 'done' ORDER BY created_at", [a.lesson_id, a.name_key]);
  return rows.map((r) => r.percent);
}

export async function studentState(token) {
  const a = await attemptByToken(token);
  const lesson = lessonOf(a.lesson_id);
  const base = { name: a.full_name, title: lesson.title, lessonId: lesson.id, lessonUrl: slideUrl(lesson.id) };
  if (a.status === 'done') return { ...base, status: 'done', review: buildReview(a, lesson), history: await history(a) };
  const qs = qById(lesson);
  const answers = JSON.parse(a.answers);
  const questions = JSON.parse(a.layout).map(({ id, perm }) => {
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

// Разбор: варианты в исходном порядке, что выбрал, что верно, объяснение, слайд
function buildReview(a, lesson) {
  const result = JSON.parse(a.result);
  const qs = qById(lesson);
  const skills = lesson.skills || {};
  const items = result.items.map((it) => {
    const q = qs[it.id];
    if (!q) return null;
    return {
      id: it.id, text: q.text, code: q.code || null, options: q.options,
      chosen: it.chosen, correct: correctSet(q), ok: it.correct,
      explain: q.explain || '', skill: skills[q.skill] || q.skill, slide: q.slide || null, slideUrl: slideUrl(lesson.id, q.slide),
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

// Главная: уроки, по которым есть попытки
export async function overview(since) {
  const db = await getDb();
  const rows = await db.all('SELECT lesson_id, name_key, status, percent, created_at FROM quiz_attempts WHERE created_at >= ?', [sinceOf(since)]);
  const by = new Map();
  for (const r of rows) {
    const l = by.get(r.lesson_id) || { attempts: 0, active: 0, students: new Map(), last: 0 };
    l.attempts++;
    if (r.status === 'active') l.active++;
    l.last = Math.max(l.last, r.created_at);
    const st = l.students.get(r.name_key) || { best: null };
    if (r.status === 'done') st.best = Math.max(st.best ?? 0, r.percent);
    l.students.set(r.name_key, st);
    by.set(r.lesson_id, l);
  }
  const titles = Object.fromEntries(lessons().map((l) => [l.id, l.title]));
  return [...by.entries()].map(([id, l]) => ({
    lessonId: id, title: titles[id] || id, attempts: l.attempts, active: l.active, students: l.students.size, last: l.last,
    avgBest: avg([...l.students.values()].map((s) => s.best).filter((b) => b !== null)),
  })).sort((a, b) => b.last - a.last);
}

// Урок: каждый ученик и все его попытки + какие вопросы трудные
export async function lessonResults(lessonId, since) {
  const lesson = lessonOf(lessonId);
  const skills = lesson.skills || {};
  const db = await getDb();
  const rows = await db.all('SELECT * FROM quiz_attempts WHERE lesson_id = ? AND created_at >= ? ORDER BY created_at', [lesson.id, sinceOf(since)]);
  const total = lesson.questions.length;

  const students = new Map();
  for (const a of rows) {
    const s = students.get(a.name_key) || { key: a.name_key, name: a.full_name, attempts: [] };
    s.name = a.full_name; // последнее написание
    const result = a.result ? JSON.parse(a.result) : null;
    s.attempts.push({
      id: a.id, status: a.status, percent: a.percent ?? null, createdAt: a.created_at, finishedAt: a.finished_at,
      answered: Object.keys(JSON.parse(a.answers)).length, total,
      wrong: result ? [...new Set(result.items.filter((i) => !i.correct).map((i) => skills[i.skill] || i.skill))] : [],
    });
    students.set(a.name_key, s);
  }
  const list = [...students.values()].map((s) => {
    const done = s.attempts.filter((x) => x.status === 'done');
    return {
      ...s,
      tries: done.length,
      first: done[0]?.percent ?? null,
      last: done.at(-1)?.percent ?? null,
      best: done.length ? Math.max(...done.map((x) => x.percent)) : null,
      active: s.attempts.find((x) => x.status === 'active') || null,
      lastAt: s.attempts.at(-1).createdAt,
      weak: done.at(-1)?.wrong || [],
    };
  }).sort((a, b) => a.name.localeCompare(b.name, 'ru'));

  // Вопросы — по ПЕРВОЙ попытке каждого ученика: так видно, что было непонятно после урока
  const firsts = new Map();
  for (const a of rows) if (a.status === 'done' && !firsts.has(a.name_key)) firsts.set(a.name_key, JSON.parse(a.result));
  const questions = lesson.questions.map((q) => {
    const its = [...firsts.values()].map((r) => r.items.find((i) => i.id === q.id)).filter(Boolean);
    const picks = q.options.map(() => 0);
    for (const it of its) for (const c of it.chosen) if (picks[c] !== undefined) picks[c]++;
    return { id: q.id, text: q.text, code: q.code || null, options: q.options, correct: correctSet(q), skill: skills[q.skill] || q.skill, slide: q.slide || null, n: its.length, right: its.filter((i) => i.correct).length, picks };
  });

  return {
    lesson: { id: lesson.id, title: lesson.title, url: slideUrl(lesson.id), count: total },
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
  const lesson = lessonOf(a.lesson_id);
  const base = { id: a.id, name: a.full_name, title: lesson.title, lessonId: lesson.id, status: a.status, createdAt: a.created_at, finishedAt: a.finished_at };
  if (a.status === 'done') return { ...base, review: buildReview(a, lesson) };
  return { ...base, answered: Object.keys(JSON.parse(a.answers)).length, total: lesson.questions.length };
}

export async function deleteAttempt(id) {
  const db = await getDb();
  await db.run('DELETE FROM quiz_attempts WHERE id = ?', [String(id)]);
  return { ok: true };
}

// Все ученики × уроки: лучший результат и число попыток
export async function studentsTable(since) {
  const db = await getDb();
  const rows = await db.all("SELECT lesson_id, name_key, full_name, percent FROM quiz_attempts WHERE status = 'done' AND created_at >= ? ORDER BY created_at", [sinceOf(since)]);
  const all = lessons();
  const order = Object.fromEntries(all.map((l, i) => [l.id, i]));
  const titles = Object.fromEntries(all.map((l) => [l.id, l.title]));
  const cols = [...new Set(rows.map((r) => r.lesson_id))].sort((a, b) => (order[a] ?? 999) - (order[b] ?? 999));
  const people = new Map();
  for (const r of rows) {
    const p = people.get(r.name_key) || { name: r.full_name, cells: {} };
    p.name = r.full_name;
    const c = p.cells[r.lesson_id] || { best: 0, tries: 0 };
    c.best = Math.max(c.best, r.percent);
    c.tries++;
    p.cells[r.lesson_id] = c;
    people.set(r.name_key, p);
  }
  const list = [...people.values()].map((p) => ({ ...p, avg: avg(Object.values(p.cells).map((c) => c.best)) })).sort((a, b) => a.name.localeCompare(b.name, 'ru'));
  return { columns: cols.map((id) => ({ id, title: titles[id] || id })), rows: list };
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

export function studentsCsv(t) {
  const lines = [csvRow(['Ученик', ...t.columns.map((c) => c.title), 'Среднее'])];
  for (const r of t.rows) lines.push(csvRow([r.name, ...t.columns.map((c) => { const x = r.cells[c.id]; return x ? x.best + '%' + (x.tries > 1 ? ' (' + x.tries + ' попыт.)' : '') : '—'; }), pc(r.avg)]));
  return BOM + lines.join('\r\n');
}

// Вопросы урока с ответами — посмотреть заранее
export function lessonBank(id) {
  const l = lessonOf(id);
  return { id: l.id, title: l.title, url: slideUrl(l.id), questions: l.questions.map((q) => ({ ...q, correct: correctSet(q), skill: l.skills?.[q.skill] || q.skill, slideUrl: slideUrl(l.id, q.slide) })) };
}
