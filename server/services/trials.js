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
import { notify } from './notices.js';
import { nameProblem, capitalize } from './lesson.js';
import { normalizePhone } from '../../web/app/validate.js';

export const LESSON = 'free/01';
const H = 3600_000, DAY = 24 * H;
const SAME_SHOW = 3 * H;   // «Провести» снова в течение 3 часов — тот же показ (перезагрузил, открыл с другого ноутбука): гости не делятся надвое
const LIST_BACK = 90 * DAY; // в кабинете — показы за 3 месяца
export const isTrial = (room) => !!room && room.lesson_id === LESSON && !room.group_id;
const dev = (d) => String(d || '').trim().slice(0, 80);

// 27.12: законченный показ — уже прошлый: второй пробный за вечер получал ссылку первого, и гости складывались
// «Провести пробный урок» (кабинет): свой показ за последние 3 часа — тот же, иначе новый.
// 02.12 (Кирилл: «не по нажатию на провести пробный начало пробного фиксировалось, а когда начата трансляция. Трансляцию учитель
// сам начинает»): кнопка только готовит ссылку показа и открывает презентацию; урок начинает учитель в ней («▶ Начать урок»,
// web/app/free-live.js → live.go). До этого гости могут прийти по ссылке и листают презентацию сами
export async function start(user, now = Date.now()) {
  const had = await (await getDb()).get("SELECT code FROM live_rooms WHERE lesson_id = ? AND teacher_id = ? AND group_id IS NULL AND ((status = 'ready' AND created_at >= ?) OR (status <> 'ready' AND updated_at > ? AND COALESCE(started_at, created_at) > ? AND (status <> 'closed' OR updated_at > ?))) ORDER BY created_at DESC LIMIT 1", [LESSON, user.id, dayOf(now) * DAY - 6 * H, now - SAME_SHOW, now - 100 * 60_000, now - 15 * 60_000]);
  return { code: had ? had.code : (await live.create(LESSON, {}, 'ready', null, user.id)).code };
}
// Показ состоялся, если учитель начал урок или на него кто-то пришёл (гость отметился заранее, а «Начать» не нажали).
// Открытая и не начатая презентация показом не считается. Время показа — начало урока; у показов до 02.12 его нет — время открытия
const CAME = ` AND EXISTS (SELECT 1 FROM live_rooms r WHERE r.code = trial_guests.room_code AND (r.started_at IS NULL
  OR (trial_guests.last_seen >= r.started_at - ${H} AND trial_guests.created_at <= r.started_at + ${3 * H})))`;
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
  if (!String(contact || '').trim()) throw new HttpError(400, 'Введите телефон', { field: 'contact' }); // поле так и названо: «Телефон»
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
  return Number((await (await getDb()).get('SELECT COUNT(DISTINCT phone) AS n FROM trial_guests WHERE room_code = ?' + CAME, [code])).n);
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
  const guests = codes.length ? await db.all(`SELECT room_code, name, phone, created_at, last_seen FROM trial_guests WHERE room_code IN (${codes.map(() => '?').join(', ')})${CAME} ORDER BY created_at`, codes) : [];
  const rows = opened.filter((r) => held(r, guests)).sort((a, b) => atOf(b) - atOf(a));
  const [people, abouts] = await Promise.all([staff.list(), db.all("SELECT key, value FROM settings WHERE key LIKE 'about:%'")]);
  const names = Object.fromEntries(people.map((s) => [s.id, s.name]));
  for (const a of abouts) { try { const v = JSON.parse(a.value); if (v.name) names[a.key.slice(6)] = v.name; } catch { /* */ } }
  // записанные CRM (29.11): к каждому показу — записанные на этот день; пришёл — его телефон среди гостей
  const signups = (await signupsWithResult(now - LIST_BACK, now + 14 * DAY, now)).filter((x) => all || rows.some((r) => r.code === x.show));
  return {
    now, all, signups: signups.map((x) => ({ id: x.id, name: x.name, ...(all ? { phone: x.phone, teacher: x.teacher } : {}), at: x.at, show: x.show, came: x.came })),
    shows: rows.map((r) => {
      const seen = new Map(); // один человек — одна строка (по телефону), время — первого прихода
      for (const g of guests) if (g.room_code === r.code && !seen.has(g.phone)) seen.set(g.phone, { name: g.name, ...(all ? { phone: g.phone } : {}), at: Number(g.created_at) });
      return { code: r.code, at: atOf(r), teacherId: r.teacher_id, teacher: names[r.teacher_id] || (r.teacher_id === 'root' ? 'Владелец' : ''), guests: [...seen.values()] };
    }),
  };
}

// ───────── Пробные уроки списком (26.12, Кирилл: «на пробном Кто пришёл не надо указывать думаю. Создают его в CRM и приходит он из CRM.
// В LMS просто надо выбрать, кто его проведёт и посмотреть, сколько пришло»; docs/UX.md §5з65). Пробный — время из записей CRM:
// у него «записаны N», кто проводит (выбирают руководитель, владелец, менеджер) и «пришли K» (гости показа). Показ без записи в CRM
// (провели, а CRM не прислала) — тоже пробный: иначе пришедших не увидеть. Имён в списке нет: людьми занимается CRM
const CAN_LEAD = ['teacher', 'head'];
export async function list(user, now = Date.now()) {
  const canAssign = !['teacher', 'support'].includes(user.role), db = await getDb();
  const d = await shows({ id: user.id, role: 'head' }, now); // все показы и записи; учителю ниже остаются только его
  const people = await staff.list(), names = Object.fromEntries(people.map((s) => [s.id, s.name]));
  const chosen = Object.fromEntries((await db.all('SELECT at, teacher_id FROM trial_teachers')).map((r) => [Number(r.at), r.teacher_id]));
  const slots = new Map();
  for (const x of d.signups) { if (!slots.has(x.at)) slots.set(x.at, []); slots.get(x.at).push(x); }
  const used = new Set(), out = [];
  // один показ — одно время, ближайшее к его началу: иначе пришедших считали дважды, а непроведённый пробный выглядел проведённым (27.12)
  const codeOf = (xs, at) => d.shows.filter((s) => xs.some((x) => x.show === s.code)).sort((a, b) => Math.abs(a.at - at) - Math.abs(b.at - at))[0]?.code || null, owner = new Map();
  for (const [at, xs] of slots) { const s = d.shows.find((x) => x.code === codeOf(xs, at)); if (s && !(Math.abs(owner.get(s.code) - s.at) <= Math.abs(at - s.at))) owner.set(s.code, at); }
  for (const [at, xs] of slots) {
    const code = owner.get(codeOf(xs, at)) === at ? codeOf(xs, at) : null, show = code ? d.shows.find((s) => s.code === code) : null;
    if (show) used.add(code);
    const tid = chosen[at] || null;
    out.push({ at, teacherId: tid, teacher: tid ? names[tid] || '' : show?.teacher || null, crmTeacher: xs.find((x) => x.teacher)?.teacher || null,
      by: show?.teacherId || null, signed: xs.length, came: show ? show.guests.length : xs.filter((x) => x.came).length, held: !!show, over: xs.every((x) => x.came !== null) });
  }
  for (const s of d.shows) if (!used.has(s.code)) out.push({ at: s.at, teacherId: null, teacher: s.teacher, crmTeacher: null, by: s.teacherId, signed: null, came: s.guests.length, held: true, over: true });
  const mine = canAssign ? out : out.filter((x) => x.teacherId === user.id || x.by === user.id);
  return {
    trials: mine.map(({ by, ...x }) => x).sort((a, b) => (a.over - b.over) || (a.over ? b.at - a.at : a.at - b.at)), // впереди — по порядку, прошедшие — свежие сверху
    teachers: canAssign ? people.filter((s) => s.active && CAN_LEAD.includes(s.role)).map((s) => ({ id: s.id, name: s.name })) : [],
    canAssign, now,
  };
}

// выбрать, кто проводит пробный: время должно быть из записей CRM; учителю — уведомление со временем и числом записанных
export async function assign(user, at, teacherId, now = Date.now()) {
  at = Number(at);
  const db = await getDb(), n = (await db.get('SELECT COUNT(*) AS n FROM trial_signups WHERE at = ?', [at]))?.n;
  if (!Number(n)) throw new HttpError(404, 'Такого пробного нет: его время приходит из CRM');
  const was = await db.get('SELECT teacher_id FROM trial_teachers WHERE at = ?', [at]);
  const when = new Date(at).toLocaleString('ru-RU', { timeZone: 'Asia/Bishkek', weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });
  const release = async () => was && at > now && notify({ id: `trialoff:${at}:${was.teacher_id}:${now}`, kind: 'trial', title: 'Пробный урок ведёте не вы', text: `${when}. Преподавателя сменили.`, href: '/teacher/trials', at: now, to: was.teacher_id });
  if (!teacherId) { await release(); await db.run('DELETE FROM trial_teachers WHERE at = ?', [at]); return { at, teacherId: null }; }
  const t = (await staff.list()).find((s) => s.id === String(teacherId) && s.active && CAN_LEAD.includes(s.role));
  if (!t) throw new HttpError(400, 'Выберите преподавателя', { field: 'teacherId' });
  if (was) await db.run('UPDATE trial_teachers SET teacher_id = ?, set_by = ?, updated_at = ? WHERE at = ?', [t.id, String(user.id), now, at]);
  else await db.run('INSERT INTO trial_teachers (at, teacher_id, set_by, updated_at) VALUES (?, ?, ?, ?)', [at, t.id, String(user.id), now]);
  if (was?.teacher_id !== t.id) {
    await release();
    await notify({ id: `trial:${at}:${t.id}:${now}`, kind: 'trial', title: 'Вы проводите пробный урок', text: `${when}. Записались: ${n}. Презентация: «Пробный» → «Провести пробный урок».`, href: '/teacher/trials', at: now, to: t.id }, db);
  }
  return { at, teacherId: t.id };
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
  const moved = new Map(); // прежнее время → новые: пробный перенесли
  await db.tx(async () => {
    for (const [id, name, phone, at, teacher] of clean) {
      const was = await db.get('SELECT at FROM trial_signups WHERE id = ?', [id]);
      if (was && Number(was.at) !== at) moved.set(Number(was.at), (moved.get(Number(was.at)) || new Set()).add(at));
      if (was) await db.run('UPDATE trial_signups SET name = ?, phone = ?, at = ?, teacher = ?, updated_at = ? WHERE id = ?', [name, phone, at, teacher, now, id]);
      else await db.run('INSERT INTO trial_signups (id, name, phone, at, teacher, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)', [id, name, phone, at, teacher, now, now]);
    }
  });
  // перенесли всех на одно новое время — преподаватель переходит вместе с пробным и узнаёт новое время (27.12: раньше выбор терялся)
  for (const [from, to] of moved) {
    const t = await db.get('SELECT teacher_id, set_by FROM trial_teachers WHERE at = ?', [from]), [at] = to;
    if (!t || from < now || to.size > 1 || await db.get('SELECT 1 AS x FROM trial_signups WHERE at = ?', [from])) continue;
    if (await db.get('SELECT 1 AS x FROM trial_teachers WHERE at = ?', [at])) {
      await notify({ id: `trialoff:${from}:${t.teacher_id}:${now}`, kind: 'trial', title: 'Пробный урок перенесли', text: 'На новое время уже назначен преподаватель.', href: '/teacher/trials', at: now, to: t.teacher_id });
      await db.run('DELETE FROM trial_teachers WHERE at = ?', [from]); continue;
    }
    await assign({ id: t.set_by || 'crm' }, at, t.teacher_id, now).then(() => db.run('DELETE FROM trial_teachers WHERE at = ?', [from])).catch((e) => console.error('trial teacher', e.message));
  }
  return { saved: clean.length };
}
// Записанные с итогом: came — true (пришёл), false (день прошёл, не пришёл), null (пробный ещё впереди); show — код показа
export async function signupsWithResult(from, to, now = Date.now()) {
  const db = await getDb();
  const list = await db.all('SELECT id, name, phone, at, teacher FROM trial_signups WHERE at >= ? AND at < ? ORDER BY at', [from, to]);
  if (!list.length) return [];
  const opened = await db.all('SELECT code, teacher_id, created_at, started_at FROM live_rooms WHERE lesson_id = ? AND group_id IS NULL AND teacher_id IS NOT NULL AND created_at >= ? AND created_at < ?', [LESSON, from - DAY, to + DAY]);
  const codes = opened.map((r) => r.code);
  const guests = codes.length ? await db.all(`SELECT room_code, phone FROM trial_guests WHERE room_code IN (${codes.map(() => '?').join(', ')})${CAME}`, codes) : [];
  const rooms = opened.filter((r) => held(r, guests)); // открытая и не начатая презентация показом не считается
  return list.map((x) => {
    const at = Number(x.at), same = rooms.filter((r) => dayOf(atOf(r)) === dayOf(at));
    const hit = same.find((r) => guests.some((g) => g.room_code === r.code && g.phone === x.phone));
    // в один день бывает два пробных: чужой показ не итог вечерней записи (27.12)
    const show = hit || same.filter((r) => Math.abs(atOf(r) - at) <= 3 * H).sort((a, b) => Math.abs(atOf(a) - at) - Math.abs(atOf(b) - at))[0] || null;
    return { id: x.id, name: x.name, phone: x.phone, at, teacher: x.teacher || null, show: show ? show.code : null, came: hit ? true : dayOf(at) < dayOf(now) || (show && now - Math.max(atOf(show), at) > 2 * H) ? false : null }; // показ идёт меньше 2 часов — ещё может прийти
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
  const guests = codes.length ? await db.all(`SELECT room_code, name, phone, created_at FROM trial_guests WHERE room_code IN (${codes.map(() => '?').join(', ')})${CAME} ORDER BY created_at`, codes) : [];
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
