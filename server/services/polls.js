// Голосование с устройств на слайдах-вопросах (SPEC.md, модуль 3) — вместо поднятых пальцев.
// Одно голосование — занятие + слайд + круг (1 — первое, 2 — повторное после обсуждения). Ответ — последний до закрытия.
// Закрыть можно, когда: ответили все присутствующие; или истёк таймер и ответили ≥ 80% присутствующих; или «закрыть без 80%» (force).
// При закрытии первого круга присутствующие без ответа получают «нет ответа» (= неверно). Гости не голосуют.
// Присутствующие — ученики группы с открытой страницей урока (сигнал «я здесь» за последние 90 секунд).
import { getDb } from '../db.js';
import { HttpError } from '../http.js';
import * as groups from './groups.js';
import { meetingOf } from './attendance.js';

export const THRESHOLD = 0.8;
const PRESENT_MS = 90_000;
const MAX_EXTRA_MS = 120_000;

async function presentIds(db, meetingId, now) {
  const rows = await db.all('SELECT student_id FROM attendance WHERE meeting_id = ? AND guest_id IS NULL AND student_id IS NOT NULL AND last_seen >= ?', [meetingId, now - PRESENT_MS]);
  return [...new Set(rows.map((r) => r.student_id))];
}
async function current(db, meetingId, slide) {
  return db.get('SELECT * FROM polls WHERE meeting_id = ? AND slide = ? ORDER BY round DESC LIMIT 1', [meetingId, slide]);
}
const slideOf = (v) => { const n = Number(v); if (!Number.isInteger(n) || n < 0 || n > 500) throw new HttpError(400, 'Неверный слайд'); return n; };

// Преподаватель: «Начать голосование» (round 2 — повторное после обсуждения)
export async function start(code, { slide, correct, skill, seconds = 60, round = 1 }, now = Date.now()) {
  const { db, meeting: m } = await meetingOf(code, now);
  if (!m) throw new HttpError(409, 'Голосование — во время урока: «Вести урок» по ссылке группы');
  const s = slideOf(slide), r = round === 2 ? 2 : 1;
  const sec = Math.max(15, Math.min(300, Number(seconds) || 60));
  const had = await current(db, m.id, s);
  if (had && had.round === r && !had.closed_at) return view(db, m, had, now);
  if (r === 2 && (!had || !had.closed_at)) throw new HttpError(409, 'Повторное голосование — после первого');
  await db.run(`INSERT INTO polls (meeting_id, slide, round, started_at, ends_at, base_ends, closed_at, close_reason, correct, skill) VALUES (?, ?, ?, ?, ?, ?, NULL, NULL, ?, ?)
    ON CONFLICT (meeting_id, slide, round) DO UPDATE SET started_at = excluded.started_at, ends_at = excluded.ends_at, base_ends = excluded.base_ends, closed_at = NULL, close_reason = NULL`,
  [m.id, s, r, now, now + sec * 1000, now + sec * 1000, correct !== null && correct !== undefined && Number.isInteger(Number(correct)) ? Number(correct) : null, skill ? String(skill).slice(0, 80) : null]);
  return view(db, m, await current(db, m.id, s), now);
}

// Преподаватель: сколько ответили (распределение на общем экране — только после закрытия).
// peek — «второй экран» преподавателя (его не показывают в Meet): распределение и пока голосование идёт.
export async function status(code, slide, now = Date.now(), { peek = false } = {}) {
  const { db, meeting: m } = await meetingOf(code, now);
  if (!m) return { open: false };
  const p = await current(db, m.id, slideOf(slide));
  if (!p) return { open: false };
  const v = await view(db, m, p, now);
  if (peek) {
    const rows = await db.all('SELECT choice FROM poll_answers WHERE meeting_id = ? AND slide = ? AND round = ? AND choice >= 0', [m.id, p.slide, p.round]);
    v.liveDist = rows.reduce((d, r) => ((d[r.choice] = (d[r.choice] || 0) + 1), d), {});
    v.correct = p.correct === null || p.correct === undefined ? null : Number(p.correct);
    // кто ответил, кто нет — по именам (ученик без устройства: преподаватель отмечает его ответ сам)
    const room = (await meetingOf(code, now)).room;
    const g = await groups.find(room.group_id, { cached: true });
    const mine = new Map((await db.all('SELECT student_id, choice, device FROM poll_answers WHERE meeting_id = ? AND slide = ? AND round = ?', [m.id, p.slide, p.round])).map((r) => [r.student_id, r]));
    const present = new Set(await presentIds(db, m.id, now));
    v.students = (g ? g.students : []).map((s) => ({ id: s.id, name: [s.lastName, s.firstName].filter(Boolean).join(' '), present: present.has(s.id), choice: mine.has(s.id) ? Number(mine.get(s.id).choice) : null, byTeacher: mine.get(s.id)?.device === 'teacher' }));
  }
  return v;
}

// Преподаватель (второй экран): ответ за ученика без устройства — он показал пальцами
export async function answerFor(code, { studentId, slide, choice }, now = Date.now()) {
  const { db, meeting: m, room } = await meetingOf(code, now);
  if (!m) throw new HttpError(409, 'Урок не идёт');
  const g = await groups.find(room.group_id, { cached: true });
  const st = g && g.students.find((s) => s.id === String(studentId || ''));
  if (!st) throw new HttpError(404, 'Ученик не найден в группе');
  const p = await current(db, m.id, slideOf(slide));
  if (!p || p.closed_at) throw new HttpError(409, 'Голосование уже закрыто', { reason: 'closed' });
  const c = Number(choice);
  if (!Number.isInteger(c) || c < 0 || c > 9) throw new HttpError(400, 'Неверный вариант');
  const correct = p.correct === null || p.correct === undefined ? null : c === Number(p.correct) ? 1 : 0;
  await db.run(`INSERT INTO poll_answers (meeting_id, slide, round, student_id, choice, correct, skill, device, at) VALUES (?, ?, ?, ?, ?, ?, ?, 'teacher', ?)
    ON CONFLICT (meeting_id, slide, round, student_id) DO UPDATE SET choice = excluded.choice, correct = excluded.correct, device = excluded.device, at = excluded.at`,
  [m.id, p.slide, p.round, st.id, c, correct, p.skill, now]);
  return { ok: true };
}

async function view(db, m, p, now) {
  const answers = await db.all('SELECT student_id, choice FROM poll_answers WHERE meeting_id = ? AND slide = ? AND round = ? AND choice >= 0', [m.id, p.slide, p.round]);
  const present = await presentIds(db, m.id, now);
  const answeredIds = new Set(answers.map((a) => a.student_id));
  const expected = new Set([...present, ...answeredIds]).size; // ответил и закрыл страницу — всё равно в счёт
  const closed = !!p.closed_at;
  const out = {
    open: !closed, closed, round: p.round, slide: p.slide, startedAt: Number(p.started_at), endsAt: Number(p.ends_at), now,
    answered: answeredIds.size, expected, share: expected ? answeredIds.size / expected : 0,
    canClose: closed || answeredIds.size >= expected || (now >= Number(p.ends_at) && expected && answeredIds.size / expected >= THRESHOLD),
    canExtend: !closed && Number(p.ends_at) + 15_000 <= Number(p.base_ends || p.ends_at) + MAX_EXTRA_MS,
  };
  if (closed) {
    const all = await db.all('SELECT choice, correct FROM poll_answers WHERE meeting_id = ? AND slide = ? AND round = ?', [m.id, p.slide, p.round]);
    const dist = {};
    for (const a of all) if (Number(a.choice) >= 0) dist[a.choice] = (dist[a.choice] || 0) + 1;
    const right = all.filter((a) => Number(a.correct) === 1).length;
    const total = all.length;
    const rate = total ? right / total : 0;
    Object.assign(out, {
      dist, right, total, noAnswer: all.filter((a) => Number(a.choice) < 0).length, rate: Math.round(rate * 100), closeReason: p.close_reason,
      // метод «голосование → обсуждение → повторное голосование»: 30–70% — обсудить в парах и переголосовать
      advice: p.round === 2 ? 'done' : rate > 0.7 ? 'next' : rate >= 0.3 ? 'discuss' : 'reteach',
    });
  }
  return out;
}

// Преподаватель: +15 секунд (сам — когда истёк таймер и ответов меньше 80%; не больше 2 минут сверх таймера)
export async function extend(code, slide, now = Date.now()) {
  const { db, meeting: m } = await meetingOf(code, now);
  if (!m) throw new HttpError(409, 'Урок не идёт');
  const p = await current(db, m.id, slideOf(slide));
  if (!p || p.closed_at) throw new HttpError(409, 'Голосование не идёт');
  const next = Math.max(Number(p.ends_at), now) + 15_000;
  if (next > Number(p.base_ends || p.ends_at) + MAX_EXTRA_MS) throw new HttpError(409, 'Таймер продлевается не больше чем на 2 минуты — закройте голосование', { reason: 'max' });
  await db.run('UPDATE polls SET ends_at = ? WHERE meeting_id = ? AND slide = ? AND round = ?', [next, m.id, p.slide, p.round]);
  return view(db, m, { ...p, ends_at: next }, now);
}

// Преподаватель: закрыть. Без force — только если ответили все или (истёк таймер и ≥ 80%)
export async function close(code, { slide, force = false }, now = Date.now()) {
  const { db, meeting: m } = await meetingOf(code, now);
  if (!m) throw new HttpError(409, 'Урок не идёт');
  const p = await current(db, m.id, slideOf(slide));
  if (!p) throw new HttpError(409, 'Голосование не начато');
  if (p.closed_at) return view(db, m, p, now);
  const v = await view(db, m, p, now);
  if (!force && !v.canClose) throw new HttpError(409, `Ответили ${v.answered} из ${v.expected} — нужно не меньше 80% или «Закрыть без 80%»`, { reason: 'threshold' });
  const reason = v.answered >= v.expected ? 'all' : force && !v.canClose ? 'force' : 'time';
  // первый круг: присутствующие без ответа — «нет ответа» (= неверно)
  if (p.round === 1) {
    const present = await presentIds(db, m.id, now);
    const have = new Set((await db.all('SELECT student_id FROM poll_answers WHERE meeting_id = ? AND slide = ? AND round = 1', [m.id, p.slide])).map((x) => x.student_id));
    for (const sid of present) if (!have.has(sid)) {
      await db.run('INSERT INTO poll_answers (meeting_id, slide, round, student_id, choice, correct, skill, device, at) VALUES (?, ?, 1, ?, -1, 0, ?, NULL, ?) ON CONFLICT DO NOTHING', [m.id, p.slide, sid, p.skill, now]);
    }
  }
  await db.run('UPDATE polls SET closed_at = ?, close_reason = ? WHERE meeting_id = ? AND slide = ? AND round = ?', [now, reason, m.id, p.slide, p.round]);
  return view(db, m, { ...p, closed_at: now, close_reason: reason }, now);
}

// Ученик: ответ (последний до закрытия). Ученик — по устройству (код ученика введён раньше); гость не голосует
export async function answer(code, { device, slide, choice }, now = Date.now()) {
  const { db, meeting: m, room } = await meetingOf(code, now);
  if (!m) throw new HttpError(409, 'Урок не идёт');
  const g = await groups.find(room.group_id, { cached: true });
  let st = null;
  try { st = await groups.identify(g, { device }, null); } catch { st = null; }
  if (!st) throw new HttpError(403, 'Голосуют ученики группы — гости смотрят', { reason: 'guest' });
  const p = await current(db, m.id, slideOf(slide));
  if (!p || p.closed_at) throw new HttpError(409, 'Голосование уже закрыто', { reason: 'closed' });
  const c = Number(choice);
  if (!Number.isInteger(c) || c < 0 || c > 9) throw new HttpError(400, 'Неверный вариант');
  const correct = p.correct === null || p.correct === undefined ? null : c === Number(p.correct) ? 1 : 0;
  await db.run(`INSERT INTO poll_answers (meeting_id, slide, round, student_id, choice, correct, skill, device, at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT (meeting_id, slide, round, student_id) DO UPDATE SET choice = excluded.choice, correct = excluded.correct, device = excluded.device, at = excluded.at`,
  [m.id, p.slide, p.round, st.id, c, correct, p.skill, String(device || '').slice(0, 80), now]);
  return { ok: true, choice: c, round: p.round, endsAt: Number(p.ends_at) };
}

// Ученик: мой ответ на этом слайде (после перезагрузки страницы)
export async function mine(code, { device, slide }, now = Date.now()) {
  const { db, meeting: m, room } = await meetingOf(code, now);
  if (!m) return {};
  const g = await groups.find(room.group_id, { cached: true });
  let st = null;
  try { st = await groups.identify(g, { device }, null); } catch { return {}; }
  const rows = await db.all('SELECT round, choice, correct FROM poll_answers WHERE meeting_id = ? AND slide = ? AND student_id = ? ORDER BY round', [m.id, slideOf(slide), st.id]);
  return Object.fromEntries(rows.map((r) => [r.round, { choice: Number(r.choice), correct: r.correct === null ? null : !!Number(r.correct) }]));
}
