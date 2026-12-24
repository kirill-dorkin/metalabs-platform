// Пробный урок (28.11, Кирилл: «"Записать на пробный урок" ненужная функция… Пробный урок проводится по ml-free… надо, чтобы учитель
// о себе инфу мог дописать… через CRM записывают, а по презентации чтобы фактически сколько приходило считалось»; docs/UX.md §5з22).
// Показ — ссылка трансляции урока free/01 (презентация ml-free, web/free/01/) с тем, кто его ведёт. Пришёл — гость показа:
// открыл короткую ссылку /p/код (24.12: без QR и без проверки Wi-Fi), вписал фамилию, имя и телефон (тот же вход гостя, что на уроке группы: web/app/attend.js).
// Записывает людей и связывается с ними CRM; платформа считает, сколько фактически пришло, и показывает это учителю и руководителю.
// Записи на пробный (таблица trials, 23.11–28.11) больше нет; таблица остаётся в базе как история.
import crypto from 'node:crypto';
import { getDb } from '../db.js';
import { HttpError } from '../http.js';
import * as live from './live.js';
import * as staff from './staff.js';
import { nameProblem, capitalize } from './lesson.js';
import { normalizePhone } from '../../web/app/validate.js';

export const LESSON = 'free/01';
const H = 3600_000, DAY = 24 * H;
const SAME_SHOW = 3 * H;   // «Провести» снова в течение 3 часов — тот же показ (перезагрузил, открыл с другого ноутбука): гости не делятся надвое
const LIST_BACK = 90 * DAY; // в кабинете — показы за 3 месяца
export const isTrial = (room) => !!room && room.lesson_id === LESSON && !room.group_id;
const dev = (d) => String(d || '').trim().slice(0, 80);

// «Провести пробный урок» (кабинет): свой показ за последние 3 часа — тот же, иначе новый.
// 02.12 (Кирилл: «не по нажатию на провести пробный начало пробного фиксировалось, а когда начата трансляция. Трансляцию учитель
// сам начинает»): кнопка только готовит ссылку показа и открывает презентацию; урок начинает учитель в ней («▶ Начать урок»,
// web/app/free-live.js → live.go). До этого гости могут прийти по ссылке и листают презентацию сами
export async function start(user, now = Date.now()) {
  const had = await (await getDb()).get('SELECT code FROM live_rooms WHERE lesson_id = ? AND teacher_id = ? AND group_id IS NULL AND updated_at > ? ORDER BY created_at DESC LIMIT 1', [LESSON, user.id, now - SAME_SHOW]);
  return { code: had ? had.code : (await live.create(LESSON, {}, 'ready', null, user.id)).code };
}
// Показ состоялся, если учитель начал урок или на него кто-то пришёл (гость отметился заранее, а «Начать» не нажали).
// Открытая и не начатая презентация показом не считается. Время показа — начало урока; у показов до 02.12 его нет — время открытия
const held = (r, guests) => r.started_at !== null && r.started_at !== undefined || guests.some((g) => g.room_code === r.code);
const atOf = (r) => Number(r.started_at ?? r.created_at);

// ───────── Гость показа (web/app/attend.js: «кто вы?» → имя и телефон → «я здесь» раз в 30 с)
export async function who(room, device) {
  const g = device ? await (await getDb()).get('SELECT name FROM trial_guests WHERE room_code = ? AND device = ?', [room.code, dev(device)]) : null;
  return { group: { title: 'Пробный урок', needCode: false, trial: true }, me: g ? { name: g.name, guest: true } : null };
}
// фамилия и имя — те же правила, что у гостя урока группы; телефон обязателен: по нему CRM узнаёт записанного
export async function guest(room, { device, name, contact }, now = Date.now()) {
  const d = dev(device);
  if (!d) throw new HttpError(400, 'Нет номера устройства — обновите страницу', { field: 'device' });
  const problem = nameProblem(name);
  if (problem) throw new HttpError(400, problem, { field: 'name' });
  const ph = normalizePhone(contact);
  if (ph.error) throw new HttpError(400, ph.error, { field: 'contact' });
  const n = capitalize(name).slice(0, 80), db = await getDb();
  const had = await db.get('SELECT id FROM trial_guests WHERE room_code = ? AND device = ?', [room.code, d]);
  if (had) await db.run('UPDATE trial_guests SET name = ?, phone = ?, last_seen = ? WHERE id = ?', [n, ph.digits, now, had.id]);
  else await db.run('INSERT INTO trial_guests (id, room_code, device, name, phone, created_at, last_seen) VALUES (?, ?, ?, ?, ?, ?, ?)', [crypto.randomBytes(8).toString('base64url'), room.code, d, n, ph.digits, now, now]);
  return { ok: true, name: n, guest: true };
}
export async function beat(room, { device }, now = Date.now()) {
  const db = await getDb(), d = dev(device);
  const g = d ? await db.get('SELECT id, name FROM trial_guests WHERE room_code = ? AND device = ?', [room.code, d]) : null;
  if (!g) throw new HttpError(400, 'Напишите фамилию, имя и телефон', { field: 'name' }); // attend.js спросит снова
  await db.run('UPDATE trial_guests SET last_seen = ? WHERE id = ?', [now, g.id]);
  return { tracking: true, next: 30_000, name: g.name };
}
// «не вы?» — это устройство больше не узнаётся (строка остаётся: человек приходил)
export async function forget(room, device) {
  await (await getDb()).run("UPDATE trial_guests SET device = device || '~' WHERE room_code = ? AND device = ?", [room.code, dev(device)]);
}
// пришли — люди, а не устройства: один человек с телефона и с ноутбука — один
export async function count(code) {
  return Number((await (await getDb()).get('SELECT COUNT(DISTINCT phone) AS n FROM trial_guests WHERE room_code = ?', [code])).n);
}

// ───────── «О себе» на слайде знакомства (ml-free: слайд «Знакомство · кто ведёт занятие»). Хранится в настройках: about:<id сотрудника>
const ABOUT = { name: 40, role: 60, bio: 600, instagram: 200, site: 200 };
const aboutKey = (uid) => 'about:' + uid;
async function aboutOf(db, uid) {
  const r = await db.get('SELECT value FROM settings WHERE key = ?', [aboutKey(uid)]);
  try { return r ? JSON.parse(r.value) : null; } catch { return null; }
}
const base = (user) => ({ name: user.id === 'root' ? '' : user.name || '', role: 'Ментор · MetaLabs', bio: '', instagram: '', site: '' });
export async function about(user) {
  return { ...base(user), ...(await aboutOf(await getDb(), user.id)) };
}
// ссылка: https://… или @имя в Instagram; другое — ошибка (на слайде это кнопка, кривая ссылка никуда не ведёт)
function link(v, field) {
  let s = String(v ?? '').trim();
  if (!s) return '';
  if (field === 'instagram' && /^@?[\w.]{1,30}$/.test(s)) s = 'https://www.instagram.com/' + s.replace(/^@/, '') + '/';
  if (!/^https?:\/\//i.test(s)) s = 'https://' + s;
  let u;
  try { u = new URL(s); } catch { u = null; }
  if (!u || !/^https?:$/.test(u.protocol) || !u.hostname.includes('.')) throw new HttpError(400, field === 'instagram' ? 'Instagram: ссылка на профиль или @имя' : 'Сайт: ссылка вида https://example.com', { field });
  return u.href.slice(0, ABOUT[field]);
}
export async function setAbout(user, body = {}) {
  const clean = (k) => String(body[k] ?? '').replace(/\r/g, '').replace(k === 'bio' ? /[ \t]+/g : /\s+/g, ' ').replace(/\n{3,}/g, '\n\n').trim().slice(0, ABOUT[k]);
  const next = { name: clean('name'), role: clean('role') || 'Ментор · MetaLabs', bio: clean('bio'), instagram: link(body.instagram, 'instagram'), site: link(body.site, 'site') };
  if (!next.name) throw new HttpError(400, 'Как вас называть на слайде', { field: 'name' });
  const db = await getDb();
  if (await db.get('SELECT key FROM settings WHERE key = ?', [aboutKey(user.id)])) await db.run('UPDATE settings SET value = ? WHERE key = ?', [JSON.stringify(next), aboutKey(user.id)]);
  else await db.run('INSERT INTO settings (key, value) VALUES (?, ?)', [aboutKey(user.id), JSON.stringify(next)]);
  return next;
}
// слайд знакомства на показе: кто ведёт этот показ (code) — или сам вошедший преподаватель (посмотреть свой слайд без показа)
export async function mentor(code, user) {
  if (code) {
    const db = await getDb();
    const room = await db.get('SELECT lesson_id, group_id, teacher_id FROM live_rooms WHERE code = ?', [String(code).slice(0, 12)]);
    if (!isTrial(room) || !room.teacher_id) return null;
    const t = room.teacher_id === 'root' ? { id: 'root', name: '' } : await staff.byId(room.teacher_id);
    return t ? about(t) : null;
  }
  return user && user.role !== 'manager' && user.role !== 'client' ? about(user) : null;
}

// ───────── «Пробный урок» в кабинете: показы и кто пришёл. Учитель — свои показы и имена (связывается CRM);
// руководитель, владелец и менеджер — все показы с телефонами
export async function shows(user, now = Date.now()) {
  const all = user.role !== 'teacher' && user.role !== 'support', db = await getDb();
  const opened = await db.all(`SELECT code, teacher_id, created_at, started_at FROM live_rooms WHERE lesson_id = ? AND group_id IS NULL AND teacher_id IS NOT NULL AND created_at > ?${all ? '' : ' AND teacher_id = ?'} ORDER BY created_at DESC`,
    [LESSON, now - LIST_BACK, ...(all ? [] : [user.id])]);
  const codes = opened.map((r) => r.code);
  const guests = codes.length ? await db.all(`SELECT room_code, name, phone, created_at, last_seen FROM trial_guests WHERE room_code IN (${codes.map(() => '?').join(', ')}) ORDER BY created_at`, codes) : [];
  const rows = opened.filter((r) => held(r, guests)).sort((a, b) => atOf(b) - atOf(a));
  const [people, abouts] = await Promise.all([staff.list(), db.all("SELECT key, value FROM settings WHERE key LIKE 'about:%'")]);
  const names = Object.fromEntries(people.map((s) => [s.id, s.name]));
  for (const a of abouts) { try { const v = JSON.parse(a.value); if (v.name) names[a.key.slice(6)] = v.name; } catch { /* */ } }
  // записанные CRM (29.11): к каждому показу — записанные на этот день; пришёл — его телефон среди гостей
  const signups = (await signupsWithResult(now - LIST_BACK, now + 14 * DAY, now)).filter((x) => all || rows.some((r) => r.code === x.show));
  return {
    now, all, signups: signups.map((x) => ({ id: x.id, name: x.name, ...(all ? { phone: x.phone } : {}), at: x.at, show: x.show, came: x.came })),
    shows: rows.map((r) => {
      const seen = new Map(); // один человек — одна строка (по телефону), время — первого прихода
      for (const g of guests) if (g.room_code === r.code && !seen.has(g.phone)) seen.set(g.phone, { name: g.name, ...(all ? { phone: g.phone } : {}), at: Number(g.created_at) });
      return { code: r.code, at: atOf(r), teacher: names[r.teacher_id] || (r.teacher_id === 'root' ? 'Владелец' : ''), guests: [...seen.values()] };
    }),
  };
}

// ───────── Записанные на пробный (29.11, Кирилл: «С CRM нужно, чтобы LMS запрашивала записанные и давала сразу фактический результат»).
// CRM присылает записанных (PUT /api/crm/v1/trials/signups) и забирает, кто пришёл (GET /api/crm/v1/trials). Пришёл — его телефон
// среди гостей показа в тот же день (по Бишкеку): гость сам вписывает телефон, открыв ссылку показа.
const dayOf = (t) => Math.floor((t + 6 * H) / DAY);
export async function saveSignups(list, now = Date.now()) {
  if (!Array.isArray(list) || list.length > 500) throw new HttpError(400, 'signups: список до 500 записей', { field: 'signups' });
  const db = await getDb(), clean = [];
  list.forEach((x, i) => {
    const id = String(x?.id ?? '').trim(), name = String(x?.name ?? '').replace(/\s+/g, ' ').trim(), ph = normalizePhone(x?.phone), at = Number(x?.at);
    if (!id || id.length > 64) throw new HttpError(400, `signups[${i}].id: от 1 до 64 знаков`);
    if (!name) throw new HttpError(400, `signups[${i}].name: пусто`);
    if (ph.error) throw new HttpError(400, `signups[${i}].phone: ${ph.error}`);
    if (!Number.isFinite(at) || at <= 0) throw new HttpError(400, `signups[${i}].at: время пробного в миллисекундах`);
    clean.push([id, name.slice(0, 80), ph.digits, at, String(x?.teacher ?? '').trim().slice(0, 80) || null]);
  });
  await db.tx(async () => {
    for (const [id, name, phone, at, teacher] of clean) {
      if (await db.get('SELECT id FROM trial_signups WHERE id = ?', [id])) await db.run('UPDATE trial_signups SET name = ?, phone = ?, at = ?, teacher = ?, updated_at = ? WHERE id = ?', [name, phone, at, teacher, now, id]);
      else await db.run('INSERT INTO trial_signups (id, name, phone, at, teacher, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)', [id, name, phone, at, teacher, now, now]);
    }
  });
  return { saved: clean.length };
}
// Записанные с итогом: came — true (пришёл), false (день прошёл, не пришёл), null (пробный ещё впереди); show — код показа
export async function signupsWithResult(from, to, now = Date.now()) {
  const db = await getDb();
  const list = await db.all('SELECT id, name, phone, at, teacher FROM trial_signups WHERE at >= ? AND at < ? ORDER BY at', [from, to]);
  if (!list.length) return [];
  const opened = await db.all('SELECT code, teacher_id, created_at, started_at FROM live_rooms WHERE lesson_id = ? AND group_id IS NULL AND teacher_id IS NOT NULL AND created_at >= ? AND created_at < ?', [LESSON, from - DAY, to + DAY]);
  const codes = opened.map((r) => r.code);
  const guests = codes.length ? await db.all(`SELECT room_code, phone FROM trial_guests WHERE room_code IN (${codes.map(() => '?').join(', ')})`, codes) : [];
  const rooms = opened.filter((r) => held(r, guests)); // открытая и не начатая презентация показом не считается
  return list.map((x) => {
    const at = Number(x.at), same = rooms.filter((r) => dayOf(atOf(r)) === dayOf(at));
    const hit = same.find((r) => guests.some((g) => g.room_code === r.code && g.phone === x.phone));
    const show = hit || same.sort((a, b) => Math.abs(atOf(a) - at) - Math.abs(atOf(b) - at))[0] || null;
    return { id: x.id, name: x.name, phone: x.phone, at, teacher: x.teacher || null, show: show ? show.code : null, came: hit ? true : dayOf(at) < dayOf(now) || (show && now - atOf(show) > 2 * H) ? false : null }; // показ идёт меньше 2 часов — ещё может прийти
  });
}
// Для CRM: записанные с итогом и пришедшие без записи (по показам), за период
export async function results(since, now = Date.now()) {
  const from = Number.isFinite(Number(since)) && Number(since) > 0 ? Number(since) : now - 30 * DAY;
  const signups = await signupsWithResult(from, now + 14 * DAY, now);
  const db = await getDb();
  const opened = await db.all('SELECT code, teacher_id, created_at, started_at FROM live_rooms WHERE lesson_id = ? AND group_id IS NULL AND teacher_id IS NOT NULL AND created_at >= ? ORDER BY created_at', [LESSON, from]);
  const names = Object.fromEntries((await staff.list()).map((s) => [s.id, s.name]));
  const codes = opened.map((r) => r.code);
  const guests = codes.length ? await db.all(`SELECT room_code, name, phone, created_at FROM trial_guests WHERE room_code IN (${codes.map(() => '?').join(', ')}) ORDER BY created_at`, codes) : [];
  const rooms = opened.filter((r) => held(r, guests)).sort((a, b) => atOf(a) - atOf(b));
  const known = new Set(signups.filter((x) => x.came).map((x) => x.show + ':' + x.phone));
  return {
    signups: signups.map((x) => { const r = rooms.find((y) => y.code === x.show); return { id: x.id, came: x.came, showAt: r ? atOf(r) : null }; }),
    shows: rooms.map((r) => {
      const seen = new Map();
      for (const g of guests) if (g.room_code === r.code && !seen.has(g.phone)) seen.set(g.phone, g);
      return { code: r.code, at: atOf(r), teacher: names[r.teacher_id] || (r.teacher_id === 'root' ? 'Владелец' : ''), came: seen.size,
        walkIns: [...seen.values()].filter((g) => !known.has(r.code + ':' + g.phone)).map((g) => ({ name: g.name, phone: g.phone, at: Number(g.created_at) })) };
    }),
  };
}
