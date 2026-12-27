// Уведомления сотрудника (21.11, Кирилл: «как почта»; docs/UX.md §5и) — то, что пришло само, а не дело (дела — на «Сегодня»).
// Автоматические — «опоздание на урок 2 раза подряд» и «обновление платформы» — создаются при запросе списка, каждое один раз (id — ключ события).
// С 21.12 сигналы менеджеру (to = 'managers'): «не ходит» (absentSignals) и «не платит» (crm-events.js).
// С 24.12 «надо связаться» («не ходит», «договор не подписан») — менеджеру по работе с клиентами (to = 'clients'), если он заведён (contactTo).
// С 08.12 ещё адресные (notify): просьба о подмене с кнопками, ответ на неё (server/services/substitutions.js).
// Кто что видит (08.12): адресное — только адресат; опоздание — тот, кто видит группу (учитель — свои, руководитель и владелец — все);
// менеджер — только адресованное ему. «Прочитано» у каждого своё (notice_reads)
import { getDb } from '../db.js';
import { phoneDigits, formatPhone } from '../../web/app/validate.js';
import * as scope from '../scope.js';
import * as staff from './staff.js';
import * as contacts from './contacts.js';
import { fixedMarks } from './checks.js';
import { scheduledStart, hhmm, TZ, LESSON_MIN, meetingsEndedSince } from './attendance.js';

export const LATE_MIN = 20; // Кирилл 21.11: опоздание — трансляция урока началась позже начала пары больше чем на 20 минут
const DAY = 86_400_000;
const date = (ms) => new Date(ms).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', timeZone: TZ() });

// обновления платформы: при выкладке заметного изменения — строка сюда, новое сверху
export const UPDATES = [
  { id: '2026-12-08', at: Date.UTC(2026, 11, 8, 6), title: 'Подмены',
    text: 'Если учитель не может провести занятие, менеджер просит подменить. Просьба приходит сюда: ответьте кнопкой «Согласен» или «Не могу». Согласившемуся группа открывается в кабинете на день занятия.' },
  { id: '2026-11-21', at: Date.UTC(2026, 10, 21, 0), title: 'Обновление кабинета',
    text: 'Уведомления — колокольчик сверху. Дата — в верхней панели. Без заголовков разделов: раздел видно в меню. Вкладки «Расписание» больше нет — пары дня на «Сегодня». Один шрифт для всего текста.' },
];

// уроки [{ startedAt, slot (начало пары по расписанию или null) }] → опоздания 2 раза подряд: [{ cur, prev }].
// Серия опозданий — одно уведомление, на втором; урок вовремя серию обрывает; урок вне расписания (slot = null) не считается
export function lateTwice(lessons, min = LATE_MIN) {
  const late = (x) => x.startedAt - x.slot > min * 60_000;
  const t = lessons.filter((x) => x.slot !== null && x.slot !== undefined).sort((a, b) => a.startedAt - b.startedAt);
  const out = [];
  for (let i = 1; i < t.length; i++) if (late(t[i]) && late(t[i - 1]) && !(i >= 2 && late(t[i - 2]))) out.push({ cur: t[i], prev: t[i - 1] });
  return out;
}

// Сигнал менеджеру «не ходит» (21.12, Кирилл: «чтобы менеджеру приходило типо он не ходит»): ученик без причины пропустил
// два занятия группы подряд. Одно уведомление на серию — на втором пропуске; пришёл или отпросился — серия обрывается (как lateTwice).
// meetings [{ id, startedAt, status }] одного ученика → [{ cur, prev }]
export function absentTwice(meetings) {
  const t = [...meetings].sort((a, b) => a.startedAt - b.startedAt), no = (x) => x.status === 'absent';
  const out = [];
  for (let i = 1; i < t.length; i++) if (no(t[i]) && no(t[i - 1]) && !(i >= 2 && no(t[i - 2]))) out.push({ cur: t[i], prev: t[i - 1] });
  return out;
}
const MIN_MEETING_MIN = 15; // короткая трансляция (проверка, не тот урок) — не занятие; так же в crm.js и todo.js
// занятия за 3 недели (days) по каждому ученику группы: [{ s: { studentId, name }, groupId, list: [{ id, startedAt, status }] }] (по времени).
// Общее для сигнала «не ходит» и списка «С кем связаться» (server/services/clients.js)
export async function absentRuns(now = Date.now(), days = 21) {
  const ms = (await meetingsEndedSince(now - days * DAY, now)).filter((m) => m.groupId && (m.minutes ?? 0) >= MIN_MEETING_MIN);
  const per = new Map();
  for (const m of ms) for (const s of m.students) if (s.studentId && s.inRoster) {
    const k = s.studentId; // одна лента через все группы: перешёл и ходит — пропуски прежней группы уже не «не ходит» (27.12)
    if (!per.has(k)) per.set(k, { s, groupId: m.groupId, list: [] });
    per.get(k).list.push({ id: m.id, startedAt: m.startedAt, status: s.status });
  }
  // группа — та, где ученик сейчас (у совместного занятия в m.groupId группа, которую открыл учитель)
  const db = await getDb(), now_ = new Map((await db.all('SELECT id, group_id FROM students')).map((r) => [r.id, r.group_id]));
  const test = new Set((await db.all('SELECT id FROM study_groups WHERE is_test = 1')).map((r) => r.id)); // тестовым ученикам не звонят (27.12)
  for (const [k, x] of per) { if (test.has(now_.get(k))) { per.delete(k); continue; } x.groupId = now_.get(x.s.studentId) || x.groupId; x.list.sort((a, b) => a.startedAt - b.startedAt); }
  return [...per.values()];
}
// кому сигналы «надо связаться» (24.12, Кирилл: «Именно по этой роли надо, что бы приходили "надо связаться"»): менеджеру по работе
// с клиентами; пока такого сотрудника нет — менеджерам, как с 21.12, чтобы сигнал не потерялся
export const contactTo = async () => ((await staff.list()).some((x) => x.role === 'client' && x.active) ? 'clients' : 'managers');
let absentAt = 0; // расчёт тяжёлый (посещаемость всех групп за 3 недели): одна копия сервера — не чаще раза в 10 минут; повтор id ничего не меняет
async function absentSignals(db, now) {
  if (now - absentAt < 10 * 60_000) return;
  absentAt = now;
  const to = await contactTo();
  const titles = new Map((await db.all('SELECT id, title FROM study_groups')).map((g) => [g.id, g.title]));
  for (const { s, groupId, list } of await absentRuns(now)) for (const { cur, prev } of absentTwice(list)) {
    await notify({ id: `absent:${s.studentId}:${cur.id}`, kind: 'absent', title: 'Не ходит: 2 занятия подряд', at: cur.startedAt, to, href: to === 'clients' ? '/clients/' : `/manager/students/${s.studentId}`,
      text: `${s.name}, ${titles.get(groupId) || 'группа'}: не был ${date(prev.startedAt)} и ${date(cur.startedAt)}, не отпрашивался.` }, db);
  }
  // договор не подписан (24.12): CRM сообщила contract_signed = 0. Пока CRM этого не присылает, строк нет и сигнала нет
  for (const r of await db.all(`SELECT c.code, c.name, COALESCE(c.student_id, a.student_id) AS sid, c.updated_at FROM crm_codes c
      LEFT JOIN student_accounts a ON a.crm_code = c.code WHERE c.contract_signed = 0`)) {
    await notify({ id: `contract:${r.code}`, kind: 'contract', title: 'Договор не подписан', at: Number(r.updated_at), to,
      href: to === 'clients' ? '/clients/' : r.sid ? `/manager/students/${r.sid}` : null, text: `${r.name || 'Ученик'} (${await phoneOf(db, r.code)}): договор не подписан по данным CRM.` }, db);
  }
}

const sched = (v) => { try { const a = JSON.parse(v || '[]'); return Array.isArray(a) ? a : []; } catch { return []; } };
const line = (x) => `${x.group}, ${date(x.startedAt)}: начало в ${hhmm(x.startedAt)} вместо ${hhmm(x.slot)}`;

async function sync(db, now, user) {
  if (user && user.role !== 'teacher' && user.role !== 'support') await absentSignals(db, now).catch((e) => console.error('absent signals', e.message));
  // уроки за 2 недели: старше — уже не новость
  const rows = await db.all(`SELECT m.id, m.group_id, m.lesson_id, m.started_at, m.ended_at, m.last_teacher_at, g.title, g.schedule, g.joint_with
    FROM class_meetings m JOIN study_groups g ON g.id = m.group_id WHERE m.started_at >= ?`, [now - 14 * DAY]);
  const ch = await db.all('SELECT group_id, slot_at, kind, to_at FROM session_changes WHERE slot_at >= ? OR to_at >= ?', [now - 15 * DAY, now - 15 * DAY]); // перенесённый урок начинают в новое время: это не опоздание (27.12)
  const chOf = (r) => ch.filter((c) => c.group_id === r.group_id || c.group_id === r.joint_with).map((c) => ({ slot: Number(c.slot_at), kind: c.kind, to: Number(c.to_at) }));
  const lessons = rows
    .filter((r) => (Number(r.ended_at || r.last_teacher_at) - Number(r.started_at)) >= LESSON_MIN * 60_000) // проверочная трансляция — не урок
    .map((r) => ({ id: r.id, group: r.title, groupId: r.group_id, lesson: r.lesson_id, startedAt: Number(r.started_at), slot: scheduledStart(sched(r.schedule), Number(r.started_at), chOf(r)) }));
  for (const { cur, prev } of lateTwice(lessons)) {
    await notify({ id: 'late:' + cur.id, kind: 'late', title: 'Опоздание на урок 2 раза подряд', text: line(cur) + '. До этого — ' + line(prev) + '.', href: `/teacher/l/${cur.lesson}?g=${cur.groupId}`, at: cur.startedAt, group: cur.groupId }, db);
  }
  for (const u of UPDATES) if (u.at <= now) await notify({ id: 'update:' + u.id, kind: 'update', title: u.title, text: u.text, href: null, at: u.at }, db);
}

// новое уведомление; повтор того же id ничего не меняет. to — кому (id сотрудника или root), group — чья группа, sub — просьба о подмене
export async function notify({ id, kind, title, text, href = null, at = Date.now(), to = null, group = null, sub = null }, db) {
  db = db || await getDb();
  await db.run('INSERT INTO notices (id, kind, title, text, href, at, to_uid, group_id, sub_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT (id) DO NOTHING', [id, kind, title, text, href, at, to, group, sub]);
}

// 27.12 (Кирилл о коде в уведомлении: «код ученику в целом теперь же не нужен?»): код CRM остаётся внутри, по нему сверяются базы.
// Людям вместо него номер телефона: по нему ученик входит и по нему звонят
export async function phoneOf(db, code) {
  const r = await db.get('SELECT phone FROM crm_codes WHERE code = ?', [code]);
  return (r?.phone && formatPhone(phoneDigits(r.phone))) || 'номера в CRM нет';
}
const OLD_CODE = /\(код ([A-Za-z0-9]{6})(?=[,)])/;
const isSet = (v) => v !== null && v !== undefined;
// опоздания до 08.12 записаны без группы: группа — из ссылки «…?g=<группа>»
const groupOf = (r) => r.group_id || (/[?&]g=([^&]+)/.exec(r.href || '') || [])[1] || null;

// что видит этот сотрудник: последние 30 и число новых. Просьба о подмене, на которую ещё можно ответить, остаётся новой до ответа
async function visible(db, user, now = Date.now()) {
  const rows = await db.all(`SELECT n.id, n.kind, n.title, n.text, n.href, n.at, n.read_at, n.to_uid, n.group_id, r.at AS my_read,
      s.id AS sub_id, s.status AS sub_status, s.at AS sub_at, s.asked_to, s.from_teacher, s.teacher_id
    FROM notices n LEFT JOIN notice_reads r ON r.notice_id = n.id AND r.uid = ? LEFT JOIN substitutions s ON s.id = n.sub_id
    WHERE n.to_uid IS NULL OR n.to_uid = ? OR n.to_uid IN ('managers', 'clients') ORDER BY n.at DESC LIMIT 200`, [user.id, user.id]);
  // to_uid 'managers' (21.12, сигналы «не ходит», «не платит») — менеджеру, руководителю и владельцу; учителю нет (люди и деньги у менеджера)
  // саппорт (22.12) — как учитель: «не ходит» он видит в своём кабинете («Требуют внимания»), а «не платит» — не его
  // to_uid 'clients' (24.12, «надо связаться») — менеджеру по работе с клиентами, руководителю и владельцу; «не платит» ему не приходит
  const mine = rows.filter((r) => (r.to_uid === 'managers' ? ['manager', 'head', 'owner'].includes(user.role)
    : r.to_uid === 'clients' ? ['client', 'head', 'owner'].includes(user.role)
    : user.role === 'manager' || user.role === 'client' ? r.to_uid === user.id : r.to_uid === user.id || !groupOf(r) || scope.allowed(groupOf(r))));
  const names = mine.some((r) => r.sub_id) ? Object.fromEntries((await staff.list()).map((x) => [x.id, x.name])) : {};
  // в уведомлениях до 27.12 записан код CRM: показываем номер телефона, запись в базе не трогаем
  for (const r of mine) { const c = OLD_CODE.exec(r.text); if (c) r.text = r.text.replace(c[0], '(' + await phoneOf(db, c[1])); }
  return mine.map((r) => {
    const sub = r.sub_id ? {
      id: r.sub_id, status: r.sub_status, open: !r.asked_to, mine: r.teacher_id === user.id, by: r.teacher_id ? names[r.teacher_id] || '' : null,
      canAnswer: r.sub_status === 'asked' && Number(r.sub_at) + 90 * 60_000 > now && (r.asked_to ? r.asked_to === user.id : r.from_teacher !== user.id),
    } : null;
    return { id: r.id, kind: r.kind, title: r.title, text: r.text, href: r.href || null, at: Number(r.at), read: isSet(r.my_read) || isSet(r.read_at), ...(sub ? { sub } : {}) };
  });
}

export async function list(user, now = Date.now()) {
  const db = await getDb();
  await sync(db, now, user);
  const items = await visible(db, user, now);
  // «не ходит»: связался ли уже кто-то (саппорт, учитель, менеджер) после этого сигнала — чтобы не звонили дважды (22.12, SPEC.md §7.35)
  const sid = (x) => (x.kind === 'absent' && /^absent:([^:]+):/.exec(x.id)?.[1]) || null; // ученик — из id сигнала: у сигнала менеджеру по клиентам ссылка без ученика
  const marks = await contacts.latest([...new Set(items.map(sid).filter(Boolean))], now);
  for (const x of items) { const c = sid(x) && marks[sid(x)]; if (c && c.at >= x.at) x.contact = c; }
  // shortcut: смотрим только второй пропуск серии (его номер в id сигнала); исправили первый — сигнал остаётся, пока не нужен номер первого
  // «не ходит», а потом урок исправили вручную (саппорт проверил: был, отпросился) — сигнал больше не правда: пишем, кто исправил (22.12)
  const pair = (x) => { const m = x.kind === 'absent' && /^absent:([^:]+):(.+)$/.exec(x.id); return m ? { studentId: m[1], meetingId: m[2] } : null; };
  const fixed = await fixedMarks(items.map(pair).filter(Boolean));
  for (const x of items) { const p = pair(x), f = p && fixed[p.studentId + ':' + p.meetingId]; if (f) x.fixed = f; }
  const unread = items.filter((x) => !x.read || x.sub?.canAnswer).length;
  return { unread, items: items.slice(0, 30) };
}

// открыл колокольчик — все его уведомления прочитаны (как «прочитать всё» в почте); у других сотрудников — нет
export async function readAll(user, now = Date.now()) {
  const db = await getDb();
  for (const x of await visible(db, user, now)) if (!x.read) await db.run('INSERT INTO notice_reads (notice_id, uid, at) VALUES (?, ?, ?) ON CONFLICT (notice_id, uid) DO NOTHING', [x.id, user.id, now]);
  return { ok: true };
}
