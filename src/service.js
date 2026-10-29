// Логика: группы, тесты по коду, попытки учеников, проверка и аналитика.
import crypto from 'node:crypto';
import { getDb } from './db.js';
import { loadBank, gradeQuestion, correctSet, slideUrl, verdict } from './bank.js';

export class HttpError extends Error {
  constructor(status, message, extra = {}) {
    super(message);
    this.status = status;
    Object.assign(this, extra);
  }
}

const now = () => Date.now();
const uid = () => crypto.randomUUID();
const GRACE_MS = 15_000; // ответы, отправленные перед самым концом, ещё принимаются
const CONF = ['sure', 'doubt', 'guess'];

// ───────── Имена: «Фамилия Имя» → ключ для сравнения со списком группы
export const cleanName = (s) => String(s ?? '').replace(/[^\p{L}\s-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 40);
// «иванова-петрова» → «Иванова-Петрова»
export const capitalize = (s) => cleanName(s).toLowerCase().replace(/(^|[\s-])(\p{L})/gu, (m, sep, ch) => sep + ch.toUpperCase());
export const nameKey = (s) => cleanName(s).toLowerCase().replace(/ё/g, 'е').split(' ').slice(0, 2).join(' ');

export function parseRoster(text) {
  const seen = new Set();
  const out = [];
  for (const line of String(text ?? '').split(/\r?\n/)) {
    const name = cleanName(line);
    if (name.split(' ').length < 2) continue;
    const key = nameKey(name);
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({ name, key });
  }
  return out;
}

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
  if (!l) throw new HttpError(404, 'Нет теста для урока ' + id);
  return l;
};

// ───────── Уроки (из банка)
export function lessons() {
  return loadBank().lessons.map((l) => ({ id: l.id, track: l.track, n: l.n, title: l.title, count: l.questions.length }));
}

// ───────── Группы
export async function listGroups() {
  const db = await getDb();
  const rows = await db.all('SELECT * FROM groups ORDER BY created_at');
  return rows.map((g) => ({ id: g.id, name: g.name, roster: g.roster, size: parseRoster(g.roster).length }));
}

async function getGroup(id) {
  const db = await getDb();
  const g = await db.get('SELECT * FROM groups WHERE id = ?', [id]);
  if (!g) throw new HttpError(404, 'Группа не найдена');
  return g;
}

export async function saveGroup({ id, name, roster }) {
  name = String(name ?? '').trim().slice(0, 60);
  if (!name) throw new HttpError(400, 'Нужно название группы', { field: 'name' });
  roster = parseRoster(roster).map((r) => r.name).join('\n');
  const db = await getDb();
  if (id) {
    await getGroup(id);
    await db.run('UPDATE groups SET name = ?, roster = ? WHERE id = ?', [name, roster, id]);
  } else {
    id = uid();
    await db.run('INSERT INTO groups (id, name, roster, created_at) VALUES (?, ?, ?, ?)', [id, name, roster, now()]);
  }
  return { id, name, roster, size: parseRoster(roster).length };
}

export async function deleteGroup(id) {
  const db = await getDb();
  const sessions = await db.all('SELECT id FROM sessions WHERE group_id = ?', [id]);
  for (const s of sessions) await db.run('DELETE FROM attempts WHERE session_id = ?', [s.id]);
  await db.run('DELETE FROM sessions WHERE group_id = ?', [id]);
  await db.run('DELETE FROM groups WHERE id = ?', [id]);
  return { ok: true };
}

// ───────── Тесты (сессии)
async function uniqueCode(db) {
  for (let i = 0; i < 50; i++) {
    const code = String(crypto.randomInt(100000, 1000000));
    if (!(await db.get("SELECT id FROM sessions WHERE code = ? AND status != 'finished'", [code]))) return code;
  }
  throw new HttpError(500, 'Не удалось выдать код');
}

export async function createSession({ groupId, lessonId, durationMin = 10 }) {
  const group = await getGroup(groupId);
  const lesson = lessonOf(lessonId);
  durationMin = Math.min(60, Math.max(3, Math.round(Number(durationMin) || 10)));
  const db = await getDb();
  // старые тесты этой группы с тем же кодом не мешают: код уникален среди незавершённых
  const s = { id: uid(), group_id: group.id, lesson_id: lesson.id, title: lesson.title, code: await uniqueCode(db), status: 'open', duration_min: durationMin, created_at: now() };
  await db.run('INSERT INTO sessions (id, group_id, lesson_id, title, code, status, duration_min, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
    [s.id, s.group_id, s.lesson_id, s.title, s.code, s.status, s.duration_min, s.created_at]);
  return sessionView(s, group);
}

function sessionView(s, group) {
  return { id: s.id, groupId: s.group_id, group: group?.name, lessonId: s.lesson_id, title: s.title, code: s.code, status: s.status, durationMin: s.duration_min, createdAt: s.created_at };
}

async function getSession(id) {
  const db = await getDb();
  const s = await db.get('SELECT * FROM sessions WHERE id = ?', [id]);
  if (!s) throw new HttpError(404, 'Тест не найден');
  return s;
}

export async function listSessions(groupId) {
  const db = await getDb();
  const rows = groupId
    ? await db.all('SELECT * FROM sessions WHERE group_id = ? ORDER BY created_at DESC', [groupId])
    : await db.all('SELECT * FROM sessions ORDER BY created_at DESC LIMIT 100');
  const groups = Object.fromEntries((await listGroups()).map((g) => [g.id, g]));
  const out = [];
  for (const s of rows) {
    const atts = await db.all('SELECT status, percent FROM attempts WHERE session_id = ?', [s.id]);
    const done = atts.filter((a) => a.status === 'done');
    out.push({
      ...sessionView(s, groups[s.group_id]),
      joined: atts.length,
      finished: done.length,
      avg: done.length ? Math.round(done.reduce((sum, a) => sum + a.percent, 0) / done.length) : null,
    });
  }
  return out;
}

export async function setSessionStatus(id, status) {
  if (!['open', 'closed', 'finished'].includes(status)) throw new HttpError(400, 'Неизвестный статус');
  const s = await getSession(id);
  const db = await getDb();
  if (status === 'finished') {
    const active = await db.all("SELECT * FROM attempts WHERE session_id = ? AND status = 'active'", [s.id]);
    for (const a of active) await finalize(a);
  }
  await db.run('UPDATE sessions SET status = ?, closed_at = ? WHERE id = ?', [status, status === 'open' ? null : now(), s.id]);
  return { ok: true };
}

export async function deleteSession(id) {
  const db = await getDb();
  await db.run('DELETE FROM attempts WHERE session_id = ?', [id]);
  await db.run('DELETE FROM sessions WHERE id = ?', [id]);
  return { ok: true };
}

// ───────── Ученик
export async function checkCode(code) {
  const db = await getDb();
  const s = await db.get("SELECT * FROM sessions WHERE code = ? AND status != 'finished'", [String(code ?? '').trim()]);
  if (!s) throw new HttpError(404, 'Нет теста с таким кодом. Проверьте цифры на экране.');
  return { title: s.title, open: s.status === 'open', minutes: s.duration_min, count: lessonOf(s.lesson_id).questions.length };
}

export async function join({ code, lastName, firstName }) {
  const db = await getDb();
  const s = await db.get("SELECT * FROM sessions WHERE code = ? AND status != 'finished'", [String(code ?? '').trim()]);
  if (!s) throw new HttpError(404, 'Нет теста с таким кодом.');
  const last = capitalize(lastName), first = capitalize(firstName);
  if (last.length < 2) throw new HttpError(400, 'Введите фамилию', { field: 'lastName' });
  if (first.length < 2) throw new HttpError(400, 'Введите имя', { field: 'firstName' });
  const fullName = last + ' ' + first;
  const key = nameKey(fullName);

  // Уже проходит или прошёл — возвращаем ту же попытку (закрылась вкладка, сменил телефон)
  const existing = await db.get('SELECT * FROM attempts WHERE session_id = ? AND name_key = ?', [s.id, key]);
  if (existing) return { token: existing.token, resumed: true };
  if (s.status !== 'open') throw new HttpError(403, 'Вход в этот тест закрыт преподавателем.');

  const lesson = lessonOf(s.lesson_id);
  // Порядок вопросов — как в уроке (от простого к сложному), варианты перемешаны у каждого
  const layout = lesson.questions.map((q) => ({ id: q.id, perm: shuffle(q.options.map((_, i) => i)) }));
  const a = { id: uid(), token: crypto.randomBytes(24).toString('base64url') };
  await db.run('INSERT INTO attempts (id, session_id, token, full_name, name_key, status, created_at, deadline_at, layout, answers) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
    [a.id, s.id, a.token, fullName, key, 'active', now(), now() + s.duration_min * 60_000, JSON.stringify(layout), '{}']);
  return { token: a.token, resumed: false };
}

async function attemptByToken(token) {
  const db = await getDb();
  const a = token && (await db.get('SELECT * FROM attempts WHERE token = ?', [String(token)]));
  if (!a) throw new HttpError(401, 'Вход не найден. Введите код ещё раз.');
  return a;
}

const qById = (lesson) => Object.fromEntries(lesson.questions.map((q) => [q.id, q]));

async function finalize(a) {
  const db = await getDb();
  const s = await getSession(a.session_id);
  const lesson = lessonOf(s.lesson_id);
  const qs = qById(lesson);
  const answers = JSON.parse(a.answers);
  const items = JSON.parse(a.layout).map(({ id }) => {
    const q = qs[id];
    const ans = answers[id] || {};
    const correct = q ? gradeQuestion(q, ans.choice) : false;
    return { id, skill: q?.skill || '', chosen: ans.choice || [], conf: ans.conf || null, correct, kind: verdict(correct, ans.conf) };
  });
  const right = items.filter((i) => i.correct).length;
  const percent = items.length ? Math.round((right / items.length) * 100) : 0;
  const result = { right, total: items.length, items };
  await db.run("UPDATE attempts SET status = 'done', finished_at = ?, result = ?, percent = ? WHERE id = ?", [now(), JSON.stringify(result), percent, a.id]);
  return { ...a, status: 'done', result: JSON.stringify(result), percent };
}

// Истёк таймер — завершаем при первом же обращении
async function freshAttempt(token) {
  let a = await attemptByToken(token);
  if (a.status === 'active' && now() > a.deadline_at + GRACE_MS) a = await finalize(a);
  return a;
}

export async function studentState(token) {
  const a = await freshAttempt(token);
  const s = await getSession(a.session_id);
  const lesson = lessonOf(s.lesson_id);
  const base = { name: a.full_name, title: s.title, lessonUrl: slideUrl(lesson.id) };
  if (a.status === 'done') return { ...base, status: 'done', review: buildReview(a, lesson) };
  const qs = qById(lesson);
  const answers = JSON.parse(a.answers);
  const questions = JSON.parse(a.layout).map(({ id, perm }) => {
    const q = qs[id];
    const ans = answers[id];
    return {
      id, type: q.type, text: q.text, code: q.code || null,
      options: perm.map((orig) => q.options[orig]),
      // ответ ученика — в номерах вариантов на ЕГО экране
      choice: ans ? ans.choice.map((orig) => perm.indexOf(orig)) : [],
      conf: ans?.conf || null,
    };
  });
  return { ...base, status: 'active', leftMs: Math.max(0, a.deadline_at - now()), questions };
}

export async function saveAnswer(token, { id, choice, conf }) {
  const a = await freshAttempt(token);
  if (a.status === 'done') throw new HttpError(409, 'Тест уже завершён', { finished: true });
  const item = JSON.parse(a.layout).find((x) => x.id === id);
  if (!item) throw new HttpError(400, 'Нет такого вопроса');
  if (!CONF.includes(conf)) throw new HttpError(400, 'Отметьте, насколько вы уверены');
  const picked = [...new Set([].concat(choice ?? []).map(Number))].filter((i) => Number.isInteger(i) && i >= 0 && i < item.perm.length);
  if (!picked.length) throw new HttpError(400, 'Выберите ответ');
  const answers = JSON.parse(a.answers);
  answers[id] = { choice: picked.map((i) => item.perm[i]), conf };
  const db = await getDb();
  await db.run('UPDATE attempts SET answers = ? WHERE id = ?', [JSON.stringify(answers), a.id]);
  return { ok: true, answered: Object.keys(answers).length };
}

export async function finish(token) {
  let a = await freshAttempt(token);
  if (a.status === 'active') a = await finalize(a);
  return studentState(token);
}

// Разбор для ученика: варианты в исходном порядке, что выбрал, что верно, объяснение, ссылка на слайд
function buildReview(a, lesson) {
  const result = JSON.parse(a.result);
  const qs = qById(lesson);
  const skills = lesson.skills || {};
  const items = result.items.map((it) => {
    const q = qs[it.id];
    if (!q) return null;
    return {
      id: it.id, text: q.text, code: q.code || null, options: q.options,
      chosen: it.chosen, correct: correctSet(q), conf: it.conf, kind: it.kind,
      explain: q.explain || '', skill: skills[q.skill] || q.skill, slide: q.slide || null, slideUrl: slideUrl(lesson.id, q.slide),
    };
  }).filter(Boolean);
  // что повторить: навыки с ошибками, сначала «уверенно ошибся»
  const weak = new Map();
  for (const it of items) {
    if (it.kind === 'know') continue;
    const w = weak.get(it.skill) || { skill: it.skill, slide: it.slide, slideUrl: it.slideUrl, score: 0 };
    w.score += it.kind === 'miscon' ? 3 : it.kind === 'gap' ? 2 : 1;
    weak.set(it.skill, w);
  }
  return {
    right: result.right, total: result.total, percent: a.percent,
    counts: countKinds(result.items),
    repeat: [...weak.values()].sort((x, y) => y.score - x.score),
    items,
  };
}

const countKinds = (items) => items.reduce((acc, it) => ((acc[it.kind] = (acc[it.kind] || 0) + 1), acc), { know: 0, unsure: 0, miscon: 0, gap: 0 });

// ───────── Преподаватель: один тест — кто как прошёл и что проседает
export async function sessionDetail(id) {
  const s = await getSession(id);
  const db = await getDb();
  const group = await getGroup(s.group_id).catch(() => null);
  const lesson = lessonOf(s.lesson_id);
  const skills = lesson.skills || {};
  const atts = await db.all('SELECT * FROM attempts WHERE session_id = ? ORDER BY created_at', [s.id]);
  for (const a of atts) if (a.status === 'active' && now() > a.deadline_at + GRACE_MS) Object.assign(a, await finalize(a));

  const roster = parseRoster(group?.roster);
  const byKey = new Map(atts.map((a) => [a.name_key, a]));
  const students = atts.map((a) => {
    const result = a.result ? JSON.parse(a.result) : null;
    const answered = Object.keys(JSON.parse(a.answers)).length;
    return {
      id: a.id, name: a.full_name, inRoster: roster.some((r) => r.key === a.name_key), status: a.status,
      answered, total: lesson.questions.length, percent: a.percent ?? null,
      leftMs: a.status === 'active' ? Math.max(0, a.deadline_at - now()) : 0,
      counts: result ? countKinds(result.items) : null,
      weak: result ? [...new Set(result.items.filter((i) => !i.correct).map((i) => skills[i.skill] || i.skill))] : [],
    };
  });
  const missing = roster.filter((r) => !byKey.has(r.key)).map((r) => r.name);

  // Вопросы: процент верных, «уверенно ошиблись», какие варианты выбирали
  const done = atts.filter((a) => a.status === 'done').map((a) => JSON.parse(a.result));
  const questions = lesson.questions.map((q) => {
    const its = done.map((r) => r.items.find((i) => i.id === q.id)).filter(Boolean);
    const picks = q.options.map(() => 0);
    for (const it of its) for (const c of it.chosen) if (picks[c] !== undefined) picks[c]++;
    return {
      id: q.id, text: q.text, code: q.code || null, options: q.options, correct: correctSet(q), skill: skills[q.skill] || q.skill, slide: q.slide || null,
      n: its.length, right: its.filter((i) => i.correct).length, miscon: its.filter((i) => i.kind === 'miscon').length, picks,
    };
  });
  // Навыки: средний процент по вопросам навыка
  const bySkill = new Map();
  for (const q of questions) {
    const k = q.skill;
    const v = bySkill.get(k) || { skill: k, right: 0, n: 0, miscon: 0, slide: q.slide };
    v.right += q.right; v.n += q.n; v.miscon += q.miscon;
    bySkill.set(k, v);
  }
  const skillStats = [...bySkill.values()].map((v) => ({ ...v, percent: v.n ? Math.round((v.right / v.n) * 100) : null })).sort((a, b) => (a.percent ?? 101) - (b.percent ?? 101));

  return {
    session: sessionView(s, group),
    lessonUrl: slideUrl(lesson.id),
    students, missing, questions, skills: skillStats,
    avg: done.length ? Math.round(atts.filter((a) => a.status === 'done').reduce((sum, a) => sum + a.percent, 0) / done.length) : null,
  };
}

// ───────── Журнал группы: ученики × уроки
export async function journal(groupId) {
  const group = await getGroup(groupId);
  const db = await getDb();
  const sessions = await db.all('SELECT * FROM sessions WHERE group_id = ? ORDER BY created_at', [groupId]);
  // один столбец на урок: если тест урока проводили дважды — берём последний
  const byLesson = new Map();
  for (const s of sessions) byLesson.set(s.lesson_id, s);
  const columns = [...byLesson.values()].sort((a, b) => a.created_at - b.created_at);

  const roster = parseRoster(group.roster);
  const rows = new Map(roster.map((r) => [r.key, { name: r.name, inRoster: true, cells: {} }]));
  for (const s of columns) {
    const atts = await db.all("SELECT name_key, full_name, percent, result FROM attempts WHERE session_id = ? AND status = 'done'", [s.id]);
    for (const a of atts) {
      if (!rows.has(a.name_key)) rows.set(a.name_key, { name: a.full_name, inRoster: false, cells: {} });
      const counts = countKinds(JSON.parse(a.result).items);
      rows.get(a.name_key).cells[s.id] = { percent: a.percent, miscon: counts.miscon };
    }
  }
  const list = [...rows.values()].map((r) => {
    const vals = Object.values(r.cells).map((c) => c.percent);
    return { ...r, avg: vals.length ? Math.round(vals.reduce((x, y) => x + y, 0) / vals.length) : null, missed: columns.length - vals.length };
  });
  const colAvg = (sid) => {
    const vals = list.map((r) => r.cells[sid]?.percent).filter((v) => v !== undefined);
    return vals.length ? Math.round(vals.reduce((x, y) => x + y, 0) / vals.length) : null;
  };
  return {
    group: { id: group.id, name: group.name },
    columns: columns.map((s) => ({ id: s.id, lessonId: s.lesson_id, title: s.title, date: s.created_at, avg: colAvg(s.id) })),
    rows: list,
  };
}

export function journalCsv(j) {
  const q = (v) => '"' + String(v ?? '').replace(/"/g, '""') + '"';
  const head = ['Ученик', ...j.columns.map((c) => c.title), 'Среднее', 'Пропущено'];
  const lines = [head.map(q).join(';')];
  for (const r of j.rows) lines.push([r.name, ...j.columns.map((c) => (r.cells[c.id] ? r.cells[c.id].percent + '%' : '—')), r.avg === null ? '—' : r.avg + '%', r.missed].map(q).join(';'));
  return '﻿' + lines.join('\r\n');
}

// Вопросы урока с ответами — посмотреть заранее
export function lessonBank(id) {
  const l = lessonOf(id);
  return { id: l.id, title: l.title, url: slideUrl(l.id), questions: l.questions.map((q) => ({ ...q, correct: correctSet(q), skill: l.skills?.[q.skill] || q.skill, slideUrl: slideUrl(l.id, q.slide) })) };
}
