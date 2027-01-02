// Батлы учеников (30.11, Кирилл: «батлы… по тестам, кто больше ответит и ответит правильно, надо продумать механику»).
// Решения и источники: SPEC.md §7.28, docs/research/app-battles-2026-11.md. Батл — это повторение пройденного в игре, поэтому:
// - вопросы только из уроков, которые группа прошла (у учеников одной группы они общие), и только виды, которые проверяет сервер;
// - дуэль за сутки: каждый играет, когда удобно; результат соперника виден только после своей игры;
// - «спокойный» режим: побеждает больше верных, время решает только при равенстве (соревнование не помогает в играх на реакцию);
// - время считает сервер с показа вопроса; правильный ответ уходит на телефон только после ответа;
// - без оценок и призов; не больше 3 вызовов в день на ученика, одна пара не чаще раза в день, отказ без последствий;
// - первая неделя курса ознакомительная: дуэлей нет.
// Ответ в батле идёт в навыки как обычное упражнение тренировки (одна система: SPEC.md §7.26).
import crypto from 'node:crypto';
import { getDb } from '../db.js';
import { HttpError, parseJson as parse } from '../http.js';
import * as kit from '../../engine/kit/index.js';
import { ctx, answersOf } from './learn.js';
import { ratingOf } from './points.js';
import { studentOf } from './cabinet.js';
import { shortName as nameShort } from './groups.js';

export const QUESTIONS = 5;
export const DAY_MS = 24 * 3600e3;
export const MAX_RECEIVED = 3;  // вызовов в день на одного ученика
export const FIRST_LESSONS = 3; // первая неделя курса (3 урока): дуэлей нет
export const TYPES = new Set(['choice', 'multi', 'pairs', 'bug', 'order', 'gaps', 'output']); // ответ касаниями, проверяет сервер
const FAST_MS = 1000; // верный ответ на вопрос с кодом быстрее секунды — пометка для преподавателя, не наказание
const TZ_HOURS = 6;
const dayOf = (ms) => new Date(ms + TZ_HOURS * 3600e3).toISOString().slice(0, 10);
const newId = () => crypto.randomBytes(9).toString('base64url');
const shortName = (s) => nameShort(s.fullName);
const hash = (str) => { let x = 2166136261; for (const ch of str) x = Math.imul(x ^ ch.charCodeAt(0), 16777619); return x >>> 0; };

// Вопросы дуэли: из пройденных уроков, по одному на навык; больше из последних уроков (вспоминание того, что было 2–7 дней назад)
export function pickItems(P, taught, seed, n = QUESTIONS) {
  const recent = new Set(taught.slice(-6));
  const pool = Object.values(P.items).filter((it) => taught.includes(it.lesson) && TYPES.has(it.type) && !P.skills[it.skill]?.extra); // дополнительного навыка группе могли не объяснять (27.12)
  const order = pool.sort((a, b) => (recent.has(b.lesson) - recent.has(a.lesson)) || hash(seed + a.id) - hash(seed + b.id));
  const out = [], skills = new Set();
  for (const it of order) { if (skills.has(it.skill)) continue; skills.add(it.skill); out.push(it.id); if (out.length === n) break; }
  return out.sort((a, b) => hash(seed + 'o' + a) - hash(seed + 'o' + b)); // порядок вперемешку
}

// Итог дуэли в спокойном режиме
export function outcome(a, b) {
  if (!a?.finished || !b?.finished) return null;
  if (a.right !== b.right) return a.right > b.right ? 'a' : 'b';
  if (a.ms !== b.ms) return a.ms < b.ms ? 'a' : 'b';
  return 'draw';
}

async function duelRows(db, studentId, since) {
  return db.all('SELECT * FROM battle_duels WHERE (a_id = ? OR b_id = ?) AND created_at >= ? ORDER BY created_at DESC', [studentId, studentId, since]);
}
async function playsOf(db, ids) {
  if (!ids.length) return new Map();
  const rows = await db.all(`SELECT * FROM battle_plays WHERE duel_id IN (${ids.map(() => '?').join(',')})`, ids);
  const m = new Map();
  for (const r of rows) m.set(r.duel_id + '|' + r.student_id, { ...r, right: Number(r.right_n), ms: Number(r.ms_total), finished: r.finished_at != null, answers: parse(r.answers, []) });
  return m;
}
const statusOf = (d, now) => (d.status === 'open' && Number(d.expires_at) <= now ? 'expired' : d.status);

function closedWhy(c) {
  if (c.taught.length < FIRST_LESSONS) return 'Батлы откроются после первой недели курса';
  return null;
}

// Уровень ученика для подбора соперника: доля подтверждённых навыков пройденного.
// shortcut: не рейтинг Эло по всем ответам (Pelánek 2016); при одной группе 10–15 человек разницы мало, перейти, если группы смешаем
async function levels(c, now) {
  const all = await answersOf(c.group.students.map((s) => s.id));
  const out = new Map();
  for (const s of c.group.students) {
    const states = kit.states(c.P, all.get(s.id) || [], now);
    const sum = kit.summary(c.P, { states, taught: c.taught, now, taken: c.taken });
    out.set(s.id, sum.total ? sum.confirmed / sum.total : 0);
  }
  return out;
}

// имена соперников по записи ученика, а не по списку группы: после перевода соперник становился «Одноклассником» (02.01)
async function namesOf(db, duels) {
  const ids = [...new Set(duels.flatMap((d) => [d.a_id, d.b_id]))];
  return new Map(ids.length ? (await db.all(`SELECT id, full_name FROM students WHERE id IN (${ids.map(() => '?').join(', ')})`, ids)).map((r) => [r.id, nameShort(r.full_name)]) : []);
}

function view(d, me, plays, names, now) {
  const mine = plays.get(d.id + '|' + me), theirs = plays.get(d.id + '|' + (d.a_id === me ? d.b_id : d.a_id));
  const other = d.a_id === me ? d.b_id : d.a_id;
  const st = mine?.finished && theirs?.finished ? 'done' : statusOf(d, now); // доиграли оба, хоть и после срока: итог есть (02.01)
  const res = outcome(d.a_id === me ? mine : theirs, d.a_id === me ? theirs : mine);
  return {
    id: d.id, mine: d.a_id === me ? 'sent' : 'received', opponent: { id: other, name: names.get(other) || 'Одноклассник' },
    status: st, createdAt: Number(d.created_at), expiresAt: Number(d.expires_at), questions: parse(d.items, []).length,
    me: mine ? { finished: mine.finished, right: mine.right, ms: mine.ms, at: mine.cur } : null,
    // результат соперника виден только после своей игры
    them: mine?.finished && theirs?.finished ? { right: theirs.right, ms: theirs.ms } : theirs?.finished ? { finished: true } : null,
    result: mine?.finished ? (res === 'draw' ? 'draw' : res === null ? null : (res === 'a') === (d.a_id === me) ? 'win' : 'loss') : null,
  };
}

// Экран «Батлы»: можно ли играть, с кем, вызовы мне, мои вызовы, итоги
// доступ закрыт из CRM: в кабинет не войти, на вызов не ответить (02.01). Ещё ни разу не входил — аккаунта нет, код CRM знает ученика сам
const blockedIn = async (db, groupId) => new Set((await db.all(`SELECT s.id FROM students s LEFT JOIN student_accounts a ON a.student_id = s.id
  JOIN crm_codes c ON c.code = a.crm_code OR (a.crm_code IS NULL AND c.student_id = s.id) WHERE s.group_id = ? AND c.blocked = 1`, [groupId])).map((r) => r.id));

export async function home(token, now = Date.now()) {
  const c = await ctx(token, now), db = await getDb(), me = c.st.id;
  const rows = await duelRows(db, me, now - 7 * DAY_MS), names = await namesOf(db, rows);
  const plays = await playsOf(db, rows.map((r) => r.id));
  const duels = rows.map((d) => view(d, me, plays, names, now));
  const why = closedWhy(c);
  let opponents = [];
  if (!why) {
    const lv = await levels(c, now), mine = lv.get(me) ?? 0;
    const today = dayOf(now);
    const busy = new Set(rows.filter((d) => dayOf(Number(d.created_at)) === today || statusOf(d, now) === 'open').map((d) => (d.a_id === me ? d.b_id : d.a_id)));
    const shut = await blockedIn(db, c.group.id);
    const got = (await db.all('SELECT b_id, created_at FROM battle_duels WHERE group_id = ? AND created_at >= ?', [c.group.id, now - DAY_MS])).filter((d) => dayOf(Number(d.created_at)) === today);
    const full = (id) => got.filter((d) => d.b_id === id).length >= MAX_RECEIVED;
    opponents = c.group.students.filter((s) => s.id !== me && !shut.has(s.id))
      .map((s) => ({ id: s.id, name: shortName(s), near: Math.abs((lv.get(s.id) ?? 0) - mine), free: !busy.has(s.id) && !full(s.id) }))
      .sort((a, b) => Number(b.free) - Number(a.free) || a.near - b.near)
      .map((o, i) => ({ id: o.id, name: o.name, free: o.free, suggested: o.free && i < 3 }));
  }
  return {
    open: !why, why, questions: QUESTIONS, hours: DAY_MS / 3600e3,
    opponents,
    toPlay: duels.filter((d) => d.status === 'open' && !d.me?.finished),
    waiting: duels.filter((d) => d.status === 'open' && d.me?.finished),
    done: duels.filter((d) => d.status === 'done' || d.status === 'expired' || (d.status === 'declined' && d.mine === 'sent')).slice(0, 10),
    // соревнование видно на одном экране (02.12): свой счёт за 7 дней и рейтинг недели группы (тот же, что в тренажёре:
    // первые трое и соседи, по желанию; ответы в батлах идут в его баллы как подтверждённые навыки)
    week: { played: duels.filter((d) => d.me?.finished).length, wins: duels.filter((d) => d.result === 'win').length },
    rating: c.P.rating ? await ratingOf(c, now) : { on: false },
  };
}

// Лёгкое «вызовы мне» для колокольчика кабинета: без уровней группы, одним запросом
export async function incoming(token, now = Date.now()) {
  const st = await studentOf(token), db = await getDb();
  const rows = await db.all(`SELECT d.id, d.a_id, d.expires_at, s.full_name FROM battle_duels d JOIN students s ON s.id = d.a_id
    WHERE d.b_id = ? AND d.status = 'open' AND d.expires_at > ? AND NOT EXISTS (SELECT 1 FROM battle_plays p WHERE p.duel_id = d.id AND p.student_id = d.b_id) ORDER BY d.created_at`, [st.id, now]);
  return rows.map((r) => ({ id: r.id, opponent: { name: nameShort(r.full_name) }, expiresAt: Number(r.expires_at) }));
}

export async function challenge(token, opponentId, now = Date.now()) {
  const c = await ctx(token, now), db = await getDb(), me = c.st.id;
  const why = closedWhy(c);
  if (why) throw new HttpError(409, why);
  const them = c.group.students.find((s) => s.id === String(opponentId || ''));
  if (!them || them.id === me) throw new HttpError(400, 'Соперник из вашей группы', { field: 'opponent' });
  if ((await blockedIn(db, c.group.id)).has(them.id)) throw new HttpError(409, `${them.firstName} сейчас не может ответить на вызов: выберите другого соперника`);
  const today = dayOf(now);
  const recent = await duelRows(db, them.id, now - DAY_MS * 2);
  if (recent.some((d) => (d.a_id === me || d.b_id === me) && (dayOf(Number(d.created_at)) === today || statusOf(d, now) === 'open'))) throw new HttpError(409, 'С этим одноклассником сегодня уже есть батл');
  if (recent.filter((d) => d.b_id === them.id && dayOf(Number(d.created_at)) === today).length >= MAX_RECEIVED) throw new HttpError(409, `Этого соперника сегодня уже вызвали ${MAX_RECEIVED} раза: попробуйте завтра`);
  const id = newId();
  const items = pickItems(c.P, c.taught, id);
  if (items.length < QUESTIONS) throw new HttpError(409, 'Пока мало пройденных тем для батла');
  await db.run('INSERT INTO battle_duels (id, group_id, a_id, b_id, items, status, created_at, expires_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
    [id, c.group.id, me, them.id, JSON.stringify(items), 'open', now, now + DAY_MS]);
  return { id, opponent: { id: them.id, name: shortName(them) }, expiresAt: now + DAY_MS };
}

export async function decline(token, duelId, now = Date.now()) {
  const c = await ctx(token, now), db = await getDb();
  const d = await db.get('SELECT * FROM battle_duels WHERE id = ? AND b_id = ?', [String(duelId), c.st.id]);
  if (!d) throw new HttpError(404, 'Батл не найден');
  if (statusOf(d, now) === 'open') await db.run("UPDATE battle_duels SET status = 'declined' WHERE id = ?", [d.id]);
  return { ok: true };
}

async function duelFor(c, db, duelId) {
  const d = await db.get('SELECT * FROM battle_duels WHERE id = ? AND (a_id = ? OR b_id = ?)', [String(duelId), c.st.id, c.st.id]);
  if (!d) throw new HttpError(404, 'Батл не найден');
  return d;
}

// Показать текущий вопрос: время пошло с этой минуты (по часам сервера). После ответа вопрос приходит заранее (ahead), а на экране
// пока объяснение: время пойдёт, когда нажмут «Дальше» (play); до этого shown_at со знаком минус (02.01)
async function question(c, db, d, play, now) {
  const items = parse(d.items, []).filter((x) => c.P.items[x]); // вопрос убрали из курса, пока батл открыт
  if (play.cur >= items.length) return null;
  if (!(Number(play.shown_at) > 0)) await db.run('UPDATE battle_plays SET shown_at = ? WHERE duel_id = ? AND student_id = ?', [play.ahead ? -now : now, d.id, c.st.id]);
  const it = c.P.items[items[play.cur]];
  return { n: play.cur + 1, of: items.length, item: { ...kit.view(it, d.id), skillTitle: c.P.skills[it.skill]?.title || '' } };
}

async function finished(c, db, d, now) {
  const plays = await playsOf(db, [d.id]);
  const names = await namesOf(db, [d]);
  const a = plays.get(d.id + '|' + d.a_id), b = plays.get(d.id + '|' + d.b_id);
  if (d.status === 'open' && a?.finished && b?.finished) { await db.run("UPDATE battle_duels SET status = 'done' WHERE id = ?", [d.id]); d.status = 'done'; }
  return view(d, c.st.id, plays, names, now);
}

// Начать или продолжить свою игру
export async function play(token, duelId, now = Date.now()) {
  const c = await ctx(token, now), db = await getDb();
  const d = await duelFor(c, db, duelId);
  let p = await db.get('SELECT * FROM battle_plays WHERE duel_id = ? AND student_id = ?', [d.id, c.st.id]);
  if (!p) {
    if (d.status === 'declined') throw new HttpError(410, 'Вызов отклонён: этого батла не будет');
    if (statusOf(d, now) !== 'open') throw new HttpError(410, 'Время на этот батл вышло');
    await db.run('INSERT INTO battle_plays (duel_id, student_id, cur, shown_at, answers, right_n, ms_total, started_at, finished_at) VALUES (?, ?, 0, NULL, ?, 0, 0, ?, NULL)', [d.id, c.st.id, '[]', now]);
    p = { cur: 0, shown_at: null };
  }
  const q = await question(c, db, d, { cur: Number(p.cur), shown_at: p.shown_at }, now);
  return q ? { question: q, opponent: { name: (await namesOf(db, [d])).get(d.a_id === c.st.id ? d.b_id : d.a_id) || 'Одноклассник' } } : { duel: await finished(c, db, d, now) };
}

export async function answer(token, duelId, { item, answer: given } = {}, now = Date.now()) {
  const c = await ctx(token, now), db = await getDb();
  const d = await duelFor(c, db, duelId);
  const p = await db.get('SELECT * FROM battle_plays WHERE duel_id = ? AND student_id = ?', [d.id, c.st.id]);
  if (!p || p.shown_at == null) throw new HttpError(409, 'Сначала откройте вопрос');
  const items = parse(d.items, []).filter((x) => c.P.items[x]), cur = Number(p.cur);
  if (cur >= items.length) throw new HttpError(409, 'Батл уже сыгран');
  // ответ принят, а телефон об этом не узнал (пропала связь): тот же итог и текущий вопрос, время вопроса с этой минуты (27.12)
  const was = parse(p.answers, []).at(-1);
  if (cur > 0 && String(item || '') === items[cur - 1] && was?.item === items[cur - 1]) {
    const x = kit.grade(c.P.items[was.item], given);
    return { ok: was.ok, right: x.right, explain: x.explain, ms: was.ms, question: await question(c, db, d, { cur, ahead: true }, now) };
  }
  if (String(item || '') !== items[cur]) throw new HttpError(409, 'Это не текущий вопрос');
  const it = c.P.items[items[cur]];
  const g = kit.grade(it, given);
  const ms = Math.max(0, now - Math.abs(Number(p.shown_at)));
  const answers = [...parse(p.answers, []), { item: it.id, ok: g.ok, ms, fast: g.ok && ms < FAST_MS && !!it.code }];
  const done = cur + 1 >= items.length;
  const ch = await db.run(`UPDATE battle_plays SET cur = ?, shown_at = NULL, answers = ?, right_n = right_n + ?, ms_total = ms_total + ?, finished_at = ? WHERE duel_id = ? AND student_id = ? AND cur = ?`,
    [cur + 1, JSON.stringify(answers), g.ok ? 1 : 0, ms, done ? now : null, d.id, c.st.id, cur]);
  if (!ch.changes) throw new HttpError(409, 'Это не текущий вопрос'); // вторая вкладка успела раньше
  // в навыки — как упражнение тренировки (повтор того же упражнения в тот же день навык не подтверждает)
  const before = (await answersOf([c.st.id])).get(c.st.id) || [];
  const retry = before.some((a) => a.item === it.id && dayOf(a.at) === dayOf(now));
  await db.run('INSERT INTO kit_answers (id, student_id, item_id, skill, ok, how, retry, at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
    [newId(), c.st.id, it.id, it.skill, g.ok ? 1 : 0, it.how, retry ? 1 : 0, now]);
  const nextQ = done ? null : await question(c, db, d, { cur: cur + 1, ahead: true }, now);
  return { ok: g.ok, right: g.right, explain: g.explain, ms, ...(nextQ ? { question: nextQ } : { duel: await finished(c, db, d, now) }) };
}

// Преподавателю в карточку ученика (30.11, «чтобы всё фиксировалось»): батлы за 30 дней, рекорд «Скорости кода»,
// подозрительно быстрые ответы (верный ответ на вопрос с кодом быстрее секунды, вставка при наборе) — повод спросить, не наказание
export async function ofStudent(db, studentId, now = Date.now()) {
  const since = now - 30 * DAY_MS;
  const plays = await db.all('SELECT p.answers, p.finished_at, d.a_id, d.b_id, d.id FROM battle_plays p JOIN battle_duels d ON d.id = p.duel_id WHERE p.student_id = ? AND p.started_at >= ?', [studentId, since]);
  const answers = plays.flatMap((p) => parse(p.answers, []));
  const speed = await db.all('SELECT device, MAX(wpm) AS wpm FROM speed_results WHERE student_id = ? AND counted = 1 GROUP BY device', [studentId]);
  const pasted = Number((await db.get('SELECT COUNT(*) AS n FROM speed_results WHERE student_id = ? AND flagged = 1 AND at >= ?', [studentId, since])).n);
  return {
    duels: plays.filter((p) => p.finished_at != null).length,
    right: answers.length ? Math.round((answers.filter((a) => a.ok).length / answers.length) * 100) : null,
    speed: Object.fromEntries(speed.map((r) => [r.device, Number(r.wpm)])),
    suspicious: answers.filter((a) => a.fast).length + pasted,
  };
}
