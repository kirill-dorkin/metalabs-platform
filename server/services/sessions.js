// Занятия группы (22.11, docs/TZ.md 3.2): конкретная пара группы в конкретный день. Не хранятся — считаются из расписания
// группы на 14 дней вперёд; хранятся только поправки (session_changes): занятие отменено или перенесено.
// Урок каждому занятию — следующий не пройденный по порядку программы группы (у растянутой с вторым месяцем), как «следующий урок» программы группы.
// С 28.11 параллельных направлений нет: все идут по очереди, у группы один следующий урок (program.js, tracks[].after).
// Если преподаватель провёл не тот урок — отметки программы сдвигают план после каждого урока.
import { getDb } from '../db.js';
import { HttpError } from '../http.js';
import { scheduledSlots, TZ } from './attendance.js';
import { lessonStatus } from './program.js';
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

// → [{ at, slot, lessonId, moved }] — будущие занятия (начало позже now), по времени
export async function plan(group, p, now = Date.now(), days = DAYS) {
  if (!(group.schedule || []).length) return [];
  const to = now + days * DAY;
  const [ch, hol] = await Promise.all([changesOf(group), settings.holidays()]);
  const off = new Set(ch.map((c) => c.slot));
  // каникулы (26.12): пары в эти дни нет, уроки уходят на следующие пары. Перенос на день каникул — решение человека, он остаётся
  const list = scheduledSlots(group.schedule, now, to).filter((t) => t > now && !off.has(t) && !settings.isOff(hol, t)).map((t) => ({ at: t, slot: t, moved: false }));
  for (const c of ch) if (c.kind === 'move' && c.to > now && c.to < to) list.push({ at: c.to, slot: c.slot, moved: true });
  list.sort((a, b) => a.at - b.at);
  const queue = p?.set ? left(p) : [];
  return list.map((s, i) => ({ ...s, lessonId: queue[i] ?? null }));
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

// пара по расписанию группы (не выдуманное время): ищем её среди пар за сутки вокруг
function assertSlot(group, slotAt) {
  const s = Number(slotAt);
  if (!Number.isFinite(s) || !scheduledSlots(group.schedule || [], s - DAY, s + DAY).includes(s)) throw new HttpError(404, 'Такой пары нет в расписании группы');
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
  const to = [...own.filter((id) => id !== by.id), ...(own.includes(by.id) ? ['managers'] : [])];
  for (const uid of to) await notify({ id: `session:${g.id}:${now}:${uid}`, kind: 'session', title, text: `${name}: ${text}. ${by.name || 'Сотрудник'}`, href: (uid === 'managers' ? '/manager/groups/' : '/teacher/groups/') + g.id, at: now, to: uid });
}

export async function cancel(groupId, slotAt, now = Date.now(), by = null) {
  const { get } = await import('./groups.js');
  const g = await get(groupId), s = assertSlot(g, slotAt);
  if (s + PAIR < now) throw new HttpError(400, 'Это занятие уже прошло');
  await put(g, s, 'cancel', null, now);
  await tell(g, by, 'Занятие отменено', at(s), now);
  return { ok: true };
}
// занятия группы вокруг времени t: по расписанию без отменённых, перенесённых и каникул, плюс перенесённые сюда
async function around(g, t, hol, exceptSlot = null) {
  const ch = (await changesOf(g)).filter((c) => c.slot !== exceptSlot), off = new Set(ch.map((c) => c.slot));
  return scheduledSlots(g.schedule || [], t - DAY, t + DAY).filter((x) => x !== exceptSlot && !off.has(x) && !settings.isOff(hol, x))
    .concat(ch.filter((c) => c.kind === 'move').map((c) => c.to));
}
export async function move(groupId, slotAt, toAt, now = Date.now(), by = null) {
  const { get, list, ROOM_NAMES } = await import('./groups.js');
  const g = await get(groupId), s = assertSlot(g, slotAt), t = Number(toAt);
  if (!Number.isFinite(t) || t <= now) throw new HttpError(400, 'Перенести можно только на время в будущем, не в прошлое', { field: 'to' });
  const hol = await settings.holidays(), near = (xs) => xs.some((x) => Math.abs(x - t) < PAIR);
  // не ближе пары к другому занятию группы (после всех поправок, кроме этой)
  if (near(await around(g, t, hol, s))) throw new HttpError(400, 'В это время у группы уже есть занятие', { field: 'to' });
  // 27.12: учитель и аудитория заняты другой группой — иначе в один вечер у учителя два урока, а в аудитории две группы
  const busy = [];
  for (const o of await everyone(() => list({ noTest: true }))) if (!o.archived && !pairIds(g).includes(o.id) && near(await around(o, t, hol))) busy.push(o);
  const same = g.teacherId && busy.find((o) => o.teacherId === g.teacherId);
  if (same) throw new HttpError(409, `В это время преподаватель ведёт «${same.title}»`, { field: 'to' });
  const inRoom = g.room && busy.find((o) => o.room === g.room);
  if (inRoom) throw new HttpError(409, `Аудитория ${g.room} в это время занята: «${inRoom.title}»`, { field: 'to' });
  if (busy.filter((o) => !busy.some((x) => x.id === o.jointWith && x.id < o.id)).length >= ROOM_NAMES.length) throw new HttpError(409, 'В это время обе аудитории заняты: ' + busy.map((o) => `«${o.title}»`).join(', '), { field: 'to' });
  await put(g, s, 'move', t, now);
  await tell(g, by, 'Занятие перенесено', `${at(s)} → ${at(t)}`, now);
  return { ok: true };
}
export async function restore(groupId, slotAt, now = Date.now(), by = null) {
  const { get } = await import('./groups.js');
  const g = await get(groupId), s = Number(slotAt);
  await (await getDb()).run('DELETE FROM session_changes WHERE group_id IN (?, ?) AND slot_at = ?', [...pairIds(g), s]);
  if (s > now) await tell(g, by, 'Занятие снова по расписанию', at(s), now);
  return { ok: true };
}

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
