// Голосование с устройств на слайдах-вопросах (SPEC.md, модуль 3) — вместо поднятых пальцев.
// Одно голосование — занятие + слайд + круг (1 — первое, 2 — повторное после обсуждения). Ответ — последний до закрытия.
// Закрыть можно, когда: ответили все присутствующие; или истёк таймер и ответили ≥ 80% присутствующих; или «закрыть без 80%» (force).
// При закрытии первого круга присутствующие без ответа получают «нет ответа» (= неверно). Гость голосует, но его ответ не записывается (24.12).
// Присутствующие — ученики группы с открытой страницей урока (сигнал «я здесь» за последние 90 секунд).
import { getDb } from '../db.js';
import { HttpError } from '../http.js';
import * as groups from './groups.js';
import { meetingOf, guestHere } from './attendance.js';

export const THRESHOLD = 0.8;
const PRESENT_MS = 90_000;
const MAX_EXTRA_MS = 120_000;

// Голосующий: ученик из списка группы — по записи ученика; группа без списка (15.11: так у всех групп, пока списки не внесены) —
// по фамилии и имени, которые он написал сам на этом занятии («n:фамилия имя»). Раньше такой ученик считался гостем: ответ не принимался
const voterKey = (r) => r.student_id || 'n:' + r.name_key;
export async function presentIds(db, meetingId, now) { // и для батла группы (classbattle.js)
  const rows = await db.all('SELECT student_id, name_key FROM attendance WHERE meeting_id = ? AND guest_id IS NULL AND last_seen >= ?', [meetingId, now - PRESENT_MS]);
  return [...new Set(rows.map(voterKey))];
}
export async function voterOf(db, m, g, device) { // и для батла группы
  if (groups.hasRoster(g)) { try { const st = await groups.identify(g, { device }, null); return { id: st.id, name: st.fullName }; } catch { if (!groups.namesAllowed(g)) return null; } }
  const dev = String(device || '').slice(0, 80);
  if (!dev) return null;
  const r = await db.get('SELECT name_key, full_name FROM attendance WHERE meeting_id = ? AND device = ? AND student_id IS NULL AND guest_id IS NULL ORDER BY last_seen DESC LIMIT 1', [m.id, dev]);
  return r ? { id: 'n:' + r.name_key, name: r.full_name } : null;
}
async function current(db, meetingId, slide) {
  return db.get('SELECT * FROM polls WHERE meeting_id = ? AND slide = ? ORDER BY round DESC LIMIT 1', [meetingId, slide]);
}
const slideOf = (v) => { const n = Number(v); if (!Number.isInteger(n) || n < 0 || n > 500) throw new HttpError(400, 'Неверный слайд'); return n; };

// Преподаватель: «Начать голосование» (round 2 — повторное после обсуждения)
export async function start(code, { slide, correct, skill, seconds = 60, round = 1 }, now = Date.now()) {
  const { db, meeting: m } = await meetingOf(code, now);
  if (!m) throw new HttpError(409, 'Голосование — во время урока: начните трансляцию для группы');
  const s = slideOf(slide), r = round === 2 ? 2 : 1;
  const sec = Math.max(15, Math.min(300, Number(seconds) || 60));
  const had = await current(db, m.id, s);
  if (had && had.round === r && !had.closed_at) return view(db, m, had, now);
  // закрытое не открываем заново (вернулись на слайд, перезагрузили пульт): показываем итог; ещё раз — «повторное голосование» (круг 2)
  if (had && had.closed_at && r <= had.round) return view(db, m, had, now);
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
    // кто ответил, кто нет — по именам (второй экран)
    const room = (await meetingOf(code, now)).room;
    const g = await groups.withMate(await groups.find(room.group_id, { cached: true })); // совместные группы (25.12): ученики обеих
    const mine = new Map((await db.all('SELECT student_id, choice, device FROM poll_answers WHERE meeting_id = ? AND slide = ? AND round = ?', [m.id, p.slide, p.round])).map((r) => [r.student_id, r]));
    const present = new Set(await presentIds(db, m.id, now));
    const named = groups.namesAllowed(g) ? (await db.all('SELECT name_key, full_name FROM attendance WHERE meeting_id = ? AND student_id IS NULL AND guest_id IS NULL', [m.id])).map((r) => ({ id: 'n:' + r.name_key, name: r.full_name })) : [];
    const people = [...(g ? g.students.map((s) => ({ id: s.id, name: [s.lastName, s.firstName].filter(Boolean).join(' ') })) : []), ...named]; // переходный режим — и те, и другие
    v.students = people.map((s) => ({ id: s.id, name: s.name, present: present.has(s.id), choice: mine.has(s.id) ? Number(mine.get(s.id).choice) : null, byTeacher: mine.get(s.id)?.device === 'teacher' }));
  }
  return v;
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

// Ученик: ответ (последний до закрытия). Ученик — по устройству (код ученика введён раньше).
// Гость на занятии (24.12, Кирилл: «гость мог голосовать… но в статистику не попадал»): ответ принят, но нигде не записан —
// ни в распределение класса, ни в «ответили N из M», ни в навыки
export async function answer(code, { device, slide, choice }, now = Date.now()) {
  const { db, meeting: m, room } = await meetingOf(code, now);
  if (!m) throw new HttpError(409, 'Урок не идёт');
  const g = await groups.find(room.group_id, { cached: true });
  const st = await voterOf(db, m, g, device);
  const guest = !st && await guestHere(db, m.id, device);
  if (!st && !guest) throw new HttpError(403, 'Голосуют ученики группы и гости на занятии', { reason: 'guest' });
  const p = await current(db, m.id, slideOf(slide));
  if (!p || p.closed_at) throw new HttpError(409, 'Голосование уже закрыто', { reason: 'closed' });
  const c = Number(choice);
  if (!Number.isInteger(c) || c < 0 || c > 9) throw new HttpError(400, 'Неверный вариант');
  if (guest) return { ok: true, choice: c, round: p.round, endsAt: Number(p.ends_at), guest: true };
  const correct = p.correct === null || p.correct === undefined ? null : c === Number(p.correct) ? 1 : 0;
  await db.run(`INSERT INTO poll_answers (meeting_id, slide, round, student_id, choice, correct, skill, device, at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT (meeting_id, slide, round, student_id) DO UPDATE SET choice = excluded.choice, correct = excluded.correct, device = excluded.device, at = excluded.at`,
  [m.id, p.slide, p.round, st.id, c, correct, p.skill, String(device || '').slice(0, 80), now]);
  // история нажатий (15.11): путь ответа и время — для разбора урока преподавателем и для самого ученика
  try { await db.run('INSERT INTO poll_events (meeting_id, slide, round, student_id, choice, ms, at) VALUES (?, ?, ?, ?, ?, ?, ?)', [m.id, p.slide, p.round, st.id, c, Math.max(0, now - Number(p.started_at)), now]); } catch { /* таблицы ещё нет — итог всё равно сохранён */ }
  return { ok: true, choice: c, round: p.round, endsAt: Number(p.ends_at) };
}

// Ученик: мой ответ на этом слайде (после перезагрузки страницы)
export async function mine(code, { device, slide }, now = Date.now()) {
  const { db, meeting: m, room } = await meetingOf(code, now);
  if (!m) return {};
  const g = await groups.find(room.group_id, { cached: true });
  const st = await voterOf(db, m, g, device);
  if (!st) return {};
  const rows = await db.all('SELECT round, choice, correct FROM poll_answers WHERE meeting_id = ? AND slide = ? AND student_id = ? ORDER BY round', [m.id, slideOf(slide), st.id]);
  return Object.fromEntries(rows.map((r) => [r.round, { choice: Number(r.choice), correct: r.correct === null ? null : !!Number(r.correct) }]));
}
