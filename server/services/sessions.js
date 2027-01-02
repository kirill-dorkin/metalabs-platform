// Занятия группы (22.11, docs/TZ.md 3.2): конкретная пара группы в конкретный день. Не хранятся — считаются из расписания
// группы на 14 дней вперёд; хранятся только поправки (session_changes): занятие отменено или перенесено.
// Урок каждому занятию — следующий не пройденный по порядку программы группы (у растянутой с вторым месяцем), как «следующий урок» программы группы.
// С 28.11 параллельных направлений нет: все идут по очереди, у группы один следующий урок (program.js, tracks[].after).
// Если преподаватель провёл не тот урок — отметки программы сдвигают план после каждого урока.
import { getDb } from '../db.js';
import { HttpError } from '../http.js';
import { scheduledSlots, TZ } from './attendance.js';
import { lessonStatus, onPlatform } from './program.js';
import * as live from './live.js';
import * as settings from './settings.js';
import * as scope from '../scope.js';

const MIN = 60_000, DAY = 86_400_000, PAIR = 90 * MIN;
export const DAYS = 14;

// Поправки группы. Совместные группы (27.12): занятие у них одно, поэтому отмена или перенос у любой из двух действует на обе —
// раньше отменённое у одной оставалось у второй, и её ученики ждали урок. Берём только пары из своего расписания
async function changesOf(group) {
  const rows = await (await getDb()).all('SELECT group_id, slot_at, kind, to_at FROM session_changes WHERE group_id IN (?, ?) ORDER BY created_at', [group.id, group.jointWith || group.id]);
  const out = new Map();
  for (const r of rows) {
    const slot = Number(r.slot_at);
    if (r.group_id !== group.id && !scheduledSlots(group.schedule || [], slot, slot + 1).includes(slot)) continue;
    out.set(slot, { slot, kind: r.kind, to: r.to_at === null || r.to_at === undefined ? null : Number(r.to_at) });
  }
  return [...out.values()];
}
export { changesOf as changes };

// до старта группы занятий нет (27.12: у группы со стартом 5 января ученики видели урок «сегодня»)
const started = (g, t) => !g.startsAt || t >= g.startsAt;
// поправки для «Сегодня» учителя (web/app/today.js): к отменам и переносам добавлены пары на каникулах — урока в этот день нет (27.12)
export async function changesWithHolidays(group, now = Date.now()) {
  const [ch, hol] = await Promise.all([changesOf(group), settings.holidays()]);
  return [...ch, ...scheduledSlots(group.schedule || [], now - 2 * DAY, now + 9 * DAY).filter((t) => settings.isOff(hol, t) && !ch.some((c) => c.slot === t)).map((t) => ({ slot: t, kind: 'cancel', to: null }))];
}

// → [{ at, slot, lessonId, moved }] — будущие занятия (начало позже now), по времени
export async function plan(group, p, now = Date.now(), days = DAYS) {
  if (!(group.schedule || []).length) return [];
  const to = now + days * DAY;
  const [ch, hol] = await Promise.all([changesOf(group), settings.holidays()]);
  const off = new Set(ch.map((c) => c.slot));
  // каникулы (26.12): пары в эти дни нет, уроки уходят на следующие пары. Перенос на день каникул — решение человека, он остаётся
  const list = scheduledSlots(group.schedule, now, to).filter((t) => t > now && !off.has(t) && !settings.isOff(hol, t) && started(group, t)).map((t) => ({ at: t, slot: t, moved: false }));
  for (const c of ch) if (c.kind === 'move' && c.to > now && c.to < to) list.push({ at: c.to, slot: c.slot, moved: true });
  list.sort((a, b) => a.at - b.at);
  const queue = p?.set ? left(p) : [];
  return list.map((s, i) => ({ ...s, lessonId: queue[i] ?? null }));
}
// План для кабинета ученика (02.01): пара началась, а урока ещё нет (учитель задержался) — ближайшее занятие она и есть. Раньше в минуту
// начала кабинет показывал уже следующий день. Урок прошёл (трансляция от 10 минут кончилась или его отметили) — план дальше, от «сейчас»
export async function planNow(group, p, now = Date.now(), days = DAYS) {
  const list = await plan(group, p, now - PAIR, days), at = list[0]?.at;
  if (!at || at > now) return list;
  const ms = await (await getDb()).all('SELECT started_at, ended_at FROM class_meetings WHERE (group_id = ? OR joint_group = ?) AND started_at > ? AND ended_at IS NOT NULL', [group.id, group.id, at - 60 * MIN]);
  const held = ms.some((m) => Number(m.ended_at) > at && Number(m.ended_at) - Number(m.started_at) >= 10 * MIN) || p.tracks.some((t) => t.lessons.some((l) => onPlatform(l) && l.date >= at - 60 * MIN));
  return held ? plan(group, p, now, days) : list;
}

// Новости расписания для кабинета ученика: [{ slot, to }] — было и стало; to: null — занятия не будет. Три источника:
// поправки (перенесённое потом отменили — отменено то время, которое ученик видел), каникулы (строка на весь период: holiday, slot —
// первая пара, которой не будет) и новое расписание или старт (regular: первое сменившееся занятие было в одно время, стало в другое)
export async function newsOf(g, now, joined = 0) {
  const [ch, hol] = await Promise.all([changesOf(g), settings.holidays()]), since = now - PAIR, off = new Set(ch.map((c) => c.slot));
  const news = g.news || {}, old = (t) => news.was?.[t] || t; // время, которое ученик знал: расписание сменили уже после переноса (rescheduled)
  const out = ch.filter((c) => Math.max(c.slot, c.to || 0) > since && started(g, c.slot)).map((c) => (c.kind === 'cancel' ? { slot: c.to || old(c.slot), to: null } : { slot: old(c.slot), to: c.to }));
  const missed = scheduledSlots(g.schedule || [], since, now + 9 * DAY).filter((t) => settings.isOff(hol, t) && !off.has(t) && started(g, t));
  for (const h of hol) { const slot = missed.find((t) => settings.isOff([h], t)); if (slot && !out.some((x) => x.slot === slot)) out.push({ slot, to: null, holiday: { title: h.title || '', from: h.from, to: h.to } }); }
  // занятие на новом времени отменили или перенесли: о новом расписании говорит следующее сменившееся
  const m = joined <= news.at && (news.pairs || []).find(([, to]) => !off.has(to) && !settings.isOff(hol, to));
  if (m && m[1] > since && started(g, m[1]) && scheduledSlots(g.schedule || [], m[1], m[1] + 1).includes(m[1])) out.push({ slot: m[0], to: m[1], regular: true });
  return out;
}
// Меняем группам ids расписание или старт (fn): занятия встали на другое время, запоминаем пары «было → стало» для newsOf (02.01: ученик
// узнавал об отмене одной пары, а о новом расписании нет; потом нет, если ближайшая пара была перенесена или осталась прежней)
export async function withNews(ids, fn, now = Date.now()) {
  const { find, forgetGroup } = await import('./groups.js'), was = new Map();
  const load = async (id) => { forgetGroup(id); const g = await everyone(() => find(id)); return { news: g?.news || {}, at: g ? (await plan(g, null, now, 120)).map((x) => x.at) : [] }; };
  for (const id of ids) was.set(id, await load(id));
  const r = await fn();
  for (const id of ids) {
    const a = was.get(id), b = await load(id), gone = a.at.filter((t) => !b.at.includes(t)), come = b.at.filter((t) => !a.at.includes(t));
    if (!a.at.length || !b.at.length || !gone.length && !come.length) continue;
    // день убрали или добавили (старт позже или раньше): вместо этого занятия следующее за ним
    const pairs = gone.length && come.length ? gone.slice(0, 10).map((t, i) => [t, come.find((x) => dayOf(x) === dayOf(t)) ?? come[i]]) : gone.length ? [[gone[0], b.at.find((t) => t > gone[0])]] : [[a.at.find((t) => t > come[0]), come[0]]];
    const before = a.news.pairs?.[0]?.[0] > now ? a.news.pairs : []; // меняли дважды: «было» то, что ученик видел сначала
    await keepNews(id, { at: now, pairs: pairs.map(([s, to]) => [before.find((x) => x[1] === s)?.[0] ?? s, to]).filter(([s, to]) => s && to && s !== to) });
  }
  return r;
}
// Новости расписания группы (study_groups.next_moved): at и pairs, что сменилось; was, прежнее время перенесённых и отменённых пар
async function keepNews(id, patch) {
  const db = await getDb(), old = JSON.parse((await db.get('SELECT next_moved FROM study_groups WHERE id = ?', [id]))?.next_moved || '{}');
  await db.run('UPDATE study_groups SET next_moved = ? WHERE id = ?', [JSON.stringify({ ...old, ...patch, was: { ...old.was, ...patch.was } }), id]);
  (await import('./groups.js')).forgetGroup(id);
}
// непройденные уроки по порядку программы группы (у растянутой — и второй месяц HTML&CSS, program.js shape)
const left = (p) => (p?.tracks || []).flatMap((t) => t.lessons).filter((l) => !l.done).map((l) => l.id);

// Даты группы (26.12, Кирилл: «Занятия пусть привязываются к датам. В случае отмены, переноса, каникул и так далее надо, что бы дата
// алгоритмически смещалась… + сразу в таблице группы надо отображать Старт и окончание»). Не хранятся: каждый раз из старта, расписания,
// поправок (отмена, перенос) и каникул. start — старт группы (из CRM или менеджера; нет — первое занятие на платформе);
// next — ближайшее занятие и его урок; end — занятие с последним непройденным уроком. Группа без места в программе после старта:
// где она, неизвестно, окончания нет (null); до старта считаем с первого урока
// known — место группы в программе известно (по умолчанию: задано или группа ещё не началась; у менеджера: не program.unplaced)
export async function dates(group, p, now = Date.now(), known = p.set || group.planned) {
  let start = group.startsAt || null;
  if (!start) {
    const r = await (await getDb()).get('SELECT MIN(started_at) AS t FROM class_meetings WHERE group_id = ? OR joint_group = ?', [group.id, group.id]);
    start = r?.t ? Number(r.t) : null;
  }
  const from = Math.max(now, group.startsAt || 0), n = known ? left(p).length : 0;
  const per = (group.schedule || []).length;
  if (!per) return { start, next: null, end: null };
  // запас по времени: недели на уроки + на каникулы и отмены; пар меньше уроков — окончание неизвестно
  const list = await plan(group, known ? { ...p, set: true } : p, from, Math.ceil(n / per) * 7 + 120);
  const end = !n ? null : list[n - 1]?.at ?? null;
  return { start, next: list[0] ? { at: list[0].at, lessonId: list[0].lessonId } : null, end, left: n };
}

// пара по расписанию группы (не выдуманное время): ищем её среди пар за сутки вокруг; с поправкой — и пара прежнего расписания
function assertSlot(group, slotAt, ch) {
  const s = Number(slotAt);
  if (!Number.isFinite(s) || (!scheduledSlots(group.schedule || [], s - DAY, s + DAY).includes(s) && !ch.some((c) => c.slot === s))) throw new HttpError(404, 'Такой пары нет в расписании группы');
  return s;
}

const everyone = (fn) => scope.run({ groupIds: null }, fn); // занятость смотрим по всем группам, а не только по своим учителя
const pairIds = (g) => [g.id, g.jointWith || g.id];
async function put(g, slot, kind, to, now) {
  const db = await getDb();
  if (g.jointWith) await db.run('DELETE FROM session_changes WHERE group_id = ? AND slot_at = ?', [g.jointWith, slot]); // у пары одна поправка на занятие
  await db.run('INSERT INTO session_changes (group_id, slot_at, kind, to_at, created_at) VALUES (?, ?, ?, ?, ?) ON CONFLICT (group_id, slot_at) DO UPDATE SET kind = EXCLUDED.kind, to_at = EXCLUDED.to_at, created_at = EXCLUDED.created_at', [g.id, slot, kind, to, now]);
}
// Кто узнаёт об отмене и переносе (27.12): сделал менеджер — учитель группы (и пары), сделал учитель — менеджер
const at = (t) => new Date(t).toLocaleString('ru-RU', { timeZone: TZ(), weekday: 'short', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });
async function tell(g, by, title, text, now) {
  if (!by) return;
  const { find } = await import('./groups.js'), { notify } = await import('./notices.js');
  const mate = g.jointWith ? await everyone(() => find(g.jointWith)) : null, name = [g.title, mate?.title].filter(Boolean).join(' и ');
  const own = [...new Set([g.teacherId, mate?.teacherId].filter(Boolean))];
  const to = [...own.filter((id) => id !== by.id), ...(own.includes(by.id) || ['teacher', 'support'].includes(by.role) ? ['managers'] : [])]; // саппорт или подменяющий — тоже (27.12)
  for (const uid of to) await notify({ id: `session:${g.id}:${now}:${uid}`, kind: 'session', title, text: `${name}: ${text}. ${by.name || 'Сотрудник'}`, href: (uid === 'managers' ? '/manager/groups/' : '/teacher/groups/') + g.id, at: now, to: uid });
}

// Подмена просилась на прежнее время: занятие отменили или перенесли — подмены нет, учителю, который согласился, сообщаем (27.12)
async function dropSubs(g, slot, what, now) {
  const db = await getDb(), { notify } = await import('./notices.js'), ids = pairIds(g);
  const rows = await db.all("SELECT id, asked_to, teacher_id, at FROM substitutions WHERE group_id IN (?, ?) AND slot_at = ? AND status IN ('asked', 'accepted')", [...ids, slot]);
  for (const r of rows) await db.run("UPDATE substitutions SET status = 'cancelled', cancelled_at = ? WHERE id = ?", [now, r.id]);
  for (const uid of new Set(rows.map((r) => r.teacher_id || r.asked_to).filter(Boolean))) await notify({ id: `subgone:${g.id}:${now}:${uid}`, kind: 'sub-info', title: 'Подмена не нужна', text: `${g.title}: занятие ${what}`, href: '/teacher', at: now, to: uid });
  return rows.length;
}

// Расписание сменили, добавили каникулы: занятия, на которое просили подмену, больше нет — просьба снимается, учитель узнаёт (27.12)
export async function syncSubs(now = Date.now()) {
  const db = await getDb(), { find } = await import('./groups.js'), { notify } = await import('./notices.js');
  const rows = await db.all("SELECT id, group_id, slot_at, at, asked_to, teacher_id FROM substitutions WHERE status IN ('asked', 'accepted') AND at > ? AND at < ?", [now, now + (DAYS - 1) * DAY]);
  const told = new Set();
  for (const r of rows) {
    const g = await everyone(() => find(r.group_id));
    if (!g || (await plan(g, null, now)).some((x) => x.slot === Number(r.slot_at) && x.at === Number(r.at))) continue;
    await db.run("UPDATE substitutions SET status = 'cancelled', cancelled_at = ? WHERE id = ?", [now, r.id]);
    const uid = r.teacher_id || r.asked_to, key = uid + '|' + r.at; // пара групп — одно сообщение
    if (uid && !told.has(key)) await notify({ id: `subgone:${r.id}:${now}`, kind: 'sub-info', title: 'Подмена не нужна', text: `${g.title}: занятия ${at(Number(r.at))} больше нет в расписании`, href: '/teacher', at: now, to: uid });
    told.add(key);
  }
}
// Чем учитель занят во время занятия t: своя группа, подмена, доп. занятие (подмену он взять не может). null — свободен (27.12)
export async function busyWith(uid, t, except = []) {
  const { list } = await import('./groups.js'), { LEN } = await import('./extra.js'), db = await getDb(), hol = await settings.holidays();
  for (const o of await everyone(() => list({ noTest: true }))) if (!o.archived && o.teacherId === uid && !except.includes(o.id) && (await around(o, t, hol)).some((x) => Math.abs(x - t) < PAIR)) return `ведёт «${o.title}»`;
  if (await db.get("SELECT id FROM substitutions WHERE teacher_id = ? AND status = 'accepted' AND at > ? AND at < ?", [uid, t - PAIR, t + PAIR])) return 'уже подменяет другого учителя';
  if (await db.get("SELECT id FROM extra_lessons WHERE teacher_id = ? AND status = 'planned' AND at > ? AND at < ?", [uid, t - LEN, t + PAIR])) return 'ведёт доп. занятие';
  return null;
}

export async function cancel(groupId, slotAt, now = Date.now(), by = null) {
  const { get } = await import('./groups.js');
  const g = await get(groupId), ch = await changesOf(g), s = assertSlot(g, slotAt, ch);
  const real = ch.find((c) => c.slot === s && c.kind === 'move')?.to ?? s; // перенесённое отменяют по новому времени
  if (real + PAIR < now) throw new HttpError(400, 'Это занятие уже прошло');
  await put(g, s, 'cancel', real === s ? null : real, now); // время, которое отменили, нужно кабинету ученика (newsOf)
  const subs = await dropSubs(g, s, `${at(real)} отменено`, now);
  await tell(g, by, 'Занятие отменено', at(real) + (subs ? ', подмена тоже' : ''), now);
  return { ok: true };
}
// занятия группы вокруг времени t: по расписанию без отменённых, перенесённых и каникул, плюс перенесённые сюда
export async function around(g, t, hol, exceptSlot = null, onlyMoved = false) {
  const ch = (await changesOf(g)).filter((c) => c.slot !== exceptSlot), off = new Set(ch.map((c) => c.slot));
  return (onlyMoved ? [] : scheduledSlots(g.schedule || [], t - DAY, t + DAY).filter((x) => x !== exceptSlot && !off.has(x) && !settings.isOff(hol, x) && started(g, x)))
    .concat(ch.filter((c) => c.kind === 'move').map((c) => c.to));
}
// Свободно ли время t для занятия s группы g: сама группа и пара, учитель (другие группы, подмена, доп. занятие), аудитория.
// onlyMoved — возврат на своё место в расписании: мешает только то, что поставили сюда потом, а не соседи по расписанию
async function assertFree(g, t, s, onlyMoved = false) {
  const { list, find, ROOM_NAMES } = await import('./groups.js'), { LEN } = await import('./extra.js');
  const db = await getDb(), hol = await settings.holidays(), near = (xs) => xs.some((x) => Math.abs(x - t) < PAIR);
  const no = (code, text) => { throw new HttpError(code, text, { field: 'to' }); };
  const mate = g.jointWith ? await everyone(() => find(g.jointWith)) : null;
  // не ближе пары к другому занятию группы и её пары (после всех поправок, кроме этой)
  for (const x of [g, mate]) if (x && near(await around(x, t, hol, s, onlyMoved))) no(400, x === g ? 'В это время у группы уже есть занятие' : `В это время у группы «${x.title}» своё занятие`);
  // 27.12: учитель и аудитория заняты другой группой — иначе в один вечер у учителя два урока, а в аудитории две группы
  const busy = [];
  for (const o of await everyone(() => list({ noTest: true }))) if (!o.archived && !pairIds(g).includes(o.id) && near(await around(o, t, hol, null, onlyMoved))) busy.push(o);
  const same = g.teacherId && busy.find((o) => o.teacherId === g.teacherId);
  if (same) no(409, `В это время преподаватель ведёт «${same.title}»`);
  if (g.teacherId && await db.get("SELECT id FROM substitutions WHERE teacher_id = ? AND status = 'accepted' AND at > ? AND at < ?", [g.teacherId, t - PAIR, t + PAIR])) no(409, 'В это время преподаватель подменяет другого учителя');
  const extras = await db.all("SELECT teacher_id, place FROM extra_lessons WHERE status = 'planned' AND at > ? AND at < ?", [t - LEN, t + PAIR]);
  if (g.teacherId && extras.some((x) => x.teacher_id === g.teacherId)) no(409, 'В это время у преподавателя доп. занятие');
  // и ученик: у него на это время доп. занятие (02.01: перенос проходил молча, и у ученика было два занятия в одну минуту)
  const kid = await db.get("SELECT s.full_name FROM extra_lessons e JOIN students s ON s.id = e.student_id WHERE e.status = 'planned' AND s.archived = 0 AND s.group_id IN (?, ?) AND e.at > ? AND e.at < ?", [...pairIds(g), t - LEN, t + PAIR]);
  if (kid) no(409, `В это время доп. занятие у ученика: ${kid.full_name}`);
  const inRoom = g.room && busy.find((o) => o.room === g.room);
  if (inRoom) no(409, `Аудитория ${g.room} в это время занята: «${inRoom.title}»`);
  const rooms = busy.filter((o) => !busy.some((x) => x.id === o.jointWith && x.id < o.id)).map((o) => `«${o.title}»`).concat(extras.filter((x) => x.place === 'room').map(() => 'доп. занятие'));
  if (rooms.length >= ROOM_NAMES.length) no(409, 'В это время обе аудитории заняты: ' + rooms.join(', '));
}
export async function move(groupId, slotAt, toAt, now = Date.now(), by = null) {
  const { get } = await import('./groups.js');
  const g = await get(groupId), ch = await changesOf(g), s = assertSlot(g, slotAt, ch), t = Number(toAt);
  if (!Number.isFinite(t) || t <= now) throw new HttpError(400, 'Перенести можно только на время в будущем, не в прошлое', { field: 'to' });
  if (t === s) return restore(groupId, s, now, by); // перенос на своё же время: поправки больше нет
  await assertFree(g, t, s);
  await put(g, s, 'move', t, now);
  const subs = await dropSubs(g, s, `перенесено: ${at(s)} → ${at(t)}`, now);
  await tell(g, by, 'Занятие перенесено', `${at(s)} → ${at(t)}` + (subs ? ', подмена отменена: на новое время попросите заново' : ''), now);
  return { ok: true };
}
export async function restore(groupId, slotAt, now = Date.now(), by = null) {
  const { get } = await import('./groups.js');
  const g = await get(groupId), s = Number(slotAt), c = (await changesOf(g)).find((x) => x.slot === s);
  if (!c) return { ok: true }; // уже вернули
  // прежнее время прошло: «вернуть» молча убрало бы занятие совсем (27.12)
  if (s <= now && c.to > now) throw new HttpError(400, 'Прежнее время уже прошло: перенесите занятие на другой день или отмените');
  if (s > now) await assertFree(g, s, s, true);
  await (await getDb()).run('DELETE FROM session_changes WHERE group_id IN (?, ?) AND slot_at = ?', [...pairIds(g), s]);
  if (g.news?.was?.[s]) for (const id of pairIds(g)) await keepNews(id, { was: { [s]: undefined } });
  if (s > now) await tell(g, by, 'Занятие снова по расписанию', at(s), now);
  return { ok: true };
}
// Расписание сменили (groups.setSchedule): будущие поправки переходят на пару того же дня; пары в этот день больше нет — поправка
// не нужна. Иначе занятие, перенесённое со старой пятницы, оставалось лишним рядом с новым расписанием (27.12)
export async function rescheduled(g, now = Date.now()) {
  const db = await getDb(), was = {};
  for (const r of await db.all('SELECT slot_at FROM session_changes WHERE group_id = ? AND slot_at > ?', [g.id, now])) {
    const s = Number(r.slot_at), day = scheduledSlots(g.schedule || [], s - DAY, s + DAY).filter((t) => dayOf(t) === dayOf(s));
    if (day.includes(s)) continue;
    if (day[0] > now) {
      await db.run('DELETE FROM session_changes WHERE group_id = ? AND slot_at = ?', [g.id, day[0]]); // там поправка уже бывает: две на одно занятие база не примет
      await db.run('UPDATE session_changes SET slot_at = ? WHERE group_id = ? AND slot_at = ?', [day[0], g.id, s]);
      was[day[0]] = g.news?.was?.[s] || s;
    } else await db.run('DELETE FROM session_changes WHERE group_id = ? AND slot_at = ?', [g.id, s]);
  }
  // ученику называем прежнее время (newsOf): «перенесено с 17:00» он не поймёт, если его пара была в 19:00 (02.01)
  if (Object.keys(was).length) for (const id of pairIds(g)) await keepNews(id, { was });
}
const dayOf = (t) => new Date(t).toLocaleDateString('sv-SE', { timeZone: TZ() });

// Ссылки уроков создаются сами (docs/TZ.md 3.2 п. 3): следующий урок и один после — по каждому открытому направлению,
// только если программа разрешает (те же правила, что у кнопки «Подготовить урок»). Повторный вызов ссылку не дублирует.
export async function prepareRooms(group, p) {
  if (!p?.set) return [];
  const out = [];
  for (const t of p.tracks) for (const l of [t.next, t.after]) {
    if (!l || !lessonStatus(p, group, l.id).canLink) continue;
    const r = await live.create(l.id, undefined, 'ready', group.id);
    out.push({ lessonId: l.id, code: r.code, created: !r.existed });
  }
  return out;
}
