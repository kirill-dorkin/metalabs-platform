// Батл группы на уроке (30.11, SPEC.md §7.28): преподаватель запускает с проектора, ученики отвечают с телефонов.
// По исследованию (docs/research/app-battles-2026-11.md): вся группа против цели, а не ученик против ученика; на проекторе доля
// верных по вопросу и итог группы, без имён и мест; свои очки каждый видит только у себя. Очки за верный ответ
// 800 + 200 × (1 − время/лимит): скорость меняет не больше 20%, самый медленный верный всегда выше неверного (у Kahoot 500–1000).
// Вопросы — с вариантами (их видно на проекторе, ответ одним касанием), только из уроков, которые группа прошла.
// Правильный ответ уходит на телефоны только после «Показать ответ»; время считает сервер с показа вопроса.
import crypto from 'node:crypto';
import { getDb } from '../db.js';
import { HttpError, parseJson as parse } from '../http.js';
import * as kit from '../../engine/kit/index.js';
import * as groups from './groups.js';
import { meetingOf, guestHere } from './attendance.js';
import { voterOf, presentIds } from './polls.js';
import { groupTaught, pack } from './learn.js';
import { pickItems } from './battles.js';

export const COUNT = 5;
export const SECONDS = 30;       // лимит на вопрос: прочитать код и подумать (исследование: не короче 20, с кодом 30–45)
export const GOAL = 0.7;         // цель группы: 70% верных ответов
const GRACE_MS = 1500;           // ответ, нажатый в последнюю секунду, успевает дойти
export const TYPES = new Set(['choice', 'multi']);
export const points = (ok, ms, limitMs) => (ok ? Math.round(800 + 200 * (1 - Math.min(1, Math.max(0, ms / limitMs)))) : 0);

async function current(db, meetingId) {
  return db.get('SELECT * FROM class_battles WHERE meeting_id = ? ORDER BY created_at DESC LIMIT 1', [meetingId]);
}
async function ctxOf(code, now) {
  const { db, meeting: m, room } = await meetingOf(code, now);
  if (!m) throw new HttpError(409, 'Батл группы — во время урока: начните трансляцию', { reason: 'no-lesson' });
  return { db, m, room };
}

async function view(db, m, b, now, voter = null) {
  if (!b) return { on: false };
  const items = parse(b.items, []), n = Number(b.cur), limitMs = Number(b.seconds) * 1000;
  const P = await pack(); // опрос раз в 1–1,5 с с каждого телефона: только пакет курса из памяти, программа группы — при старте
  const all = await db.all('SELECT q, voter, ok, points FROM class_battle_answers WHERE battle_id = ?', [b.id]);
  const present = (await presentIds(db, m.id, now)).length;
  const out = { on: b.phase !== 'closed', id: b.id, phase: b.phase, n: n + 1, of: items.length, seconds: Number(b.seconds), goal: GOAL };
  if (b.phase === 'ask' || b.phase === 'reveal') {
    const it = P.items[items[n]];
    out.item = { ...kit.view(it, b.id), skillTitle: P.skills[it.skill]?.title || '' };
    out.endsAt = Number(b.shown_at) + limitMs;
    const here = all.filter((a) => Number(a.q) === n);
    out.answered = here.length; out.present = Math.max(present, here.length);
    if (b.phase === 'reveal') {
      const g = kit.grade(it, it.type === 'multi' ? [] : ''); // правильный ответ и объяснение — только после «Показать ответ»
      out.right = g.right; out.explain = g.explain;
      out.share = here.length ? here.filter((a) => Number(a.ok)).length / here.length : 0;
    }
  }
  if (b.phase === 'done' || b.phase === 'closed') {
    const byQ = items.map((_, q) => { const h = all.filter((a) => Number(a.q) === q); return h.length ? h.filter((a) => Number(a.ok)).length / h.length : 0; });
    const total = all.length ? all.filter((a) => Number(a.ok)).length / all.length : 0;
    out.result = { share: total, byQuestion: byQ, reached: total >= GOAL, answers: all.length };
  }
  if (voter) {
    const mine = all.filter((a) => a.voter === voter);
    out.me = { answered: mine.some((a) => Number(a.q) === n), points: mine.reduce((s, a) => s + Number(a.points), 0), right: mine.filter((a) => Number(a.ok)).length, of: items.length };
    if (b.phase === 'reveal') { const a = mine.find((x) => Number(x.q) === n); out.me.ok = a ? !!Number(a.ok) : null; }
  }
  return out;
}

// Преподаватель: start — новый батл (5 вопросов); next — «Показать ответ» → «Следующий вопрос» → итог; stop — закрыть
export async function control(code, { action, n, phase } = {}, now = Date.now()) {
  const { db, m } = await ctxOf(code, now);
  let b = await current(db, m.id);
  if (action === 'start') {
    if (b && b.phase !== 'closed' && b.phase !== 'done') return view(db, m, b, now);
    const { P, taught } = await groupTaught(m.group_id, now);
    const id = crypto.randomBytes(9).toString('base64url');
    const pool = { ...P, items: Object.fromEntries(Object.entries(P.items).filter(([, it]) => TYPES.has(it.type))) };
    const items = pickItems(pool, taught, id, COUNT);
    if (items.length < 3) throw new HttpError(409, 'Пока мало пройденных тем с вопросами для батла');
    await db.run('INSERT INTO class_battles (id, meeting_id, items, seconds, cur, phase, shown_at, created_at) VALUES (?, ?, ?, ?, 0, ?, ?, ?)', [id, m.id, JSON.stringify(items), SECONDS, 'ask', now, now]);
    return view(db, m, await current(db, m.id), now);
  }
  if (!b) throw new HttpError(409, 'Батл не начат');
  if (action === 'stop') await db.run("UPDATE class_battles SET phase = 'closed' WHERE id = ?", [b.id]);
  else if (action === 'next') {
    // нажато на том, чего уже нет: браузер сам повторил запрос после обрыва или нажали на другом ноутбуке — шаг не делаем дважды (27.12)
    if (phase && (phase !== b.phase || Number(n) !== Number(b.cur) + 1)) return view(db, m, b, now);
    const last = Number(b.cur) + 1 >= parse(b.items, []).length;
    if (b.phase === 'ask') await db.run("UPDATE class_battles SET phase = 'reveal' WHERE id = ?", [b.id]);
    else if (b.phase === 'reveal') await db.run(last ? "UPDATE class_battles SET phase = 'done' WHERE id = ?" : "UPDATE class_battles SET phase = 'ask', cur = cur + 1, shown_at = ? WHERE id = ?", last ? [b.id] : [now, b.id]);
  } else throw new HttpError(400, 'Неизвестное действие');
  return view(db, m, await current(db, m.id), now);
}

// Ученик и проектор: что сейчас (device — чтобы показать свои очки)
export async function state(code, { device } = {}, now = Date.now()) {
  const { db, meeting: m, room } = await meetingOf(code, now);
  if (!m) return { on: false };
  const b = await current(db, m.id);
  let voter = null;
  if (device) { const g = await groups.find(room.group_id, { cached: true }); voter = (await voterOf(db, m, g, device))?.id || null; }
  return view(db, m, b, now, voter);
}

export async function answer(code, { device, item, answer: given } = {}, now = Date.now()) {
  const { db, m, room } = await ctxOf(code, now);
  const g = await groups.find(room.group_id, { cached: true });
  const v = await voterOf(db, m, g, device);
  // гость на занятии (24.12): отвечает как все, но в очки и итоги класса не попадает — ответ не записывается
  const guest = !v && await guestHere(db, m.id, device);
  if (!v && !guest) throw new HttpError(403, 'Отвечают ученики группы и гости на занятии', { reason: 'guest' });
  const b = await current(db, m.id);
  if (!b || b.phase !== 'ask') throw new HttpError(409, 'Сейчас вопроса нет', { reason: 'closed' });
  const items = parse(b.items, []), n = Number(b.cur), limitMs = Number(b.seconds) * 1000;
  if (String(item || '') !== items[n]) throw new HttpError(409, 'Это не текущий вопрос', { reason: 'stale' });
  const ms = now - Number(b.shown_at);
  if (ms > limitMs + GRACE_MS) throw new HttpError(409, 'Время на вопрос вышло', { reason: 'late' });
  const P = await pack();
  const ok = kit.grade(P.items[items[n]], given).ok;
  if (guest) return { ok: true, first: true, guest: true };
  // засчитывается первый ответ, как на настоящей викторине: поменять ответ нельзя
  const had = await db.get('SELECT 1 AS x FROM class_battle_answers WHERE battle_id = ? AND q = ? AND voter = ?', [b.id, n, v.id]);
  if (!had) await db.run('INSERT INTO class_battle_answers (battle_id, q, voter, ok, ms, points, at) VALUES (?, ?, ?, ?, ?, ?, ?)', [b.id, n, v.id, ok ? 1 : 0, ms, points(ok, ms, limitMs), now]);
  return { ok: true, first: !had }; // верно или нет — только после «Показать ответ»
}
