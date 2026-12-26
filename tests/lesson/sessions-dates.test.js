// Каникулы, отмены и переносы в связке с остальным (27.12, ночная проверка): «Сегодня» учителя, подмены, доп. занятия, опоздания,
// старт группы, смена расписания. Сценарий: docs/SCENARIOS.md «31 декабря: каникулы и перенесённые занятия»
import { test } from 'node:test';
import assert from 'node:assert/strict';
import './helpers.js';
import { getDb } from '../../server/db.js';
import * as groups from '../../server/services/groups.js';
import * as program from '../../server/services/program.js';
import * as sessions from '../../server/services/sessions.js';
import * as settings from '../../server/services/settings.js';
import * as staff from '../../server/services/staff.js';
import * as analytics from '../../server/services/analytics.js';
import { scheduledStart } from '../../server/services/attendance.js';
import { slots } from '../../web/app/today.js';

process.env.TZ = 'Asia/Bishkek'; // «Сегодня» считает по часам ноутбука преподавателя
const T = (m, d, h = 19, y = 2026) => Date.UTC(y, m - 1, d, h - 6);
const NOW = T(12, 27, 12), MWF = [1, 3, 5], TTS = [2, 4, 6];
const by = { id: 'm1', name: 'Мээрим', role: 'manager' };
let n = 0;
async function mk(title, days, teacher, time = '19:00') {
  const g = await groups.create({ title, students: 'Асанова Алина' + 'абвгдежзик'[n++] });
  await program.setPosition(g.id, 'js/14');
  if (teacher) await groups.setTeacher(g.id, teacher.id);
  await groups.setSchedule(g.id, days.map((d) => ({ d, t: time })));
  return groups.get(g.id);
}
const plan = async (id, now = NOW) => { const g = await groups.get(id); return (await sessions.plan(g, await program.program(id, now), now)).map((x) => x.at); };
const told = async (uid) => (await (await getDb()).all('SELECT title, text FROM notices WHERE to_uid = ? ORDER BY at', [uid]));

test('каникулы: 31 декабря «Сегодня» учителя не зовёт начинать урок, следующая пара 4 января', async () => {
  await settings.setHolidays([{ from: '2026-12-31', to: '2027-01-03', title: 'Новый год' }]);
  const g = await mk('Каникулы-чт', [4, 5], null), now = T(12, 31, 18), day = [5, 1];
  await groups.setSchedule(g.id, [...day, 4].map((d) => ({ d, t: '19:00' })));
  const o = (await analytics.overview(now)).find((x) => x.id === g.id);
  assert.deepEqual(slots(o.schedule, now, o.changes).filter((t) => t > now), [T(1, 4, 19, 2027), T(1, 7, 19, 2027)]);
  await settings.setHolidays([]);
  await groups.update(g.id, { archived: true });
});

test('перенесённое занятие: отменяется и после прежнего времени; «Вернуть» тогда не убирает его молча', async () => {
  const t = await staff.create({ name: 'Айдай Первая', login: 'sd-1', role: 'teacher' }), g = await mk('Поздно', MWF, t);
  const slot = T(12, 28), to = T(12, 31, 12), wed = T(12, 30, 10);
  await sessions.move(g.id, slot, to, NOW, by);
  await assert.rejects(sessions.restore(g.id, slot, wed, by), /Прежнее время уже прошло/);
  assert.ok((await plan(g.id, wed)).includes(to));
  await sessions.cancel(g.id, slot, wed, by);
  assert.ok(!(await plan(g.id, wed)).includes(to));
  assert.deepEqual((await told(t.id)).map((x) => x.title), ['Занятие перенесено', 'Занятие отменено']);
});

test('«Вернуть» и перенос видят, чем занят учитель: другая группа, подмена, доп. занятие; своя пара совместной группы', async () => {
  const t = await staff.create({ name: 'Бакыт Второй', login: 'sd-2', role: 'teacher' }), other = await staff.create({ name: 'Нурлан Третий', login: 'sd-3', role: 'teacher' });
  const a = await mk('Возврат-А', MWF, t, '12:00'), b = await mk('Возврат-Б', TTS, t, '12:00'), c = await mk('Чужая', TTS, other, '09:00');
  const slot = T(1, 6, 12, 2027);
  await sessions.move(a.id, slot, T(1, 6, 15, 2027), NOW, by);
  await sessions.move(b.id, T(1, 7, 12, 2027), slot, NOW, by);
  await assert.rejects(sessions.restore(a.id, slot, NOW, by), /преподаватель ведёт «Возврат-Б»/);
  // подмена: другой учитель попросил, согласились
  const db = await getDb();
  await db.run('INSERT INTO substitutions (id, group_id, slot_at, at, from_teacher, asked_to, teacher_id, status, created_at, asked_by, until_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)', ['s1', c.id, T(12, 29, 9), T(12, 29, 9), other.id, t.id, t.id, 'accepted', NOW, 'm1', T(12, 29, 9)]);
  await assert.rejects(sessions.move(a.id, T(12, 28, 12), T(12, 29, 9), NOW, by), /подменяет другого учителя/);
  // занятие с подменой отменили: подмены нет, учителю сказали
  await sessions.cancel(c.id, T(12, 29, 9), NOW, by);
  assert.equal((await db.get("SELECT status FROM substitutions WHERE id = 's1'")).status, 'cancelled');
  assert.ok((await told(t.id)).some((x) => x.title === 'Подмена не нужна' && /Чужая/.test(x.text)));
  await sessions.move(a.id, T(12, 28, 12), T(12, 29, 9), NOW, by); // время освободилось
  // совместные группы с разным расписанием: на пару второй нельзя
  await groups.setJoint(a.id, b.id);
  await assert.rejects(sessions.move(a.id, T(12, 30, 12), T(12, 31, 12), NOW, by), /«Возврат-Б» своё занятие/);
});

test('сменили расписание: отмена остаётся на своём дне, перенос с исчезнувшего дня не висит лишним занятием', async () => {
  const g = await mk('Смена', MWF, null);
  await sessions.cancel(g.id, T(12, 30), NOW, by);
  await sessions.move(g.id, T(1, 1, 19, 2027), T(1, 2, 12, 2027), NOW, by);
  await sessions.rescheduled({ ...await groups.get(g.id), schedule: MWF.map((d) => ({ d, t: '17:00' })) }, NOW);
  assert.deepEqual((await sessions.changes({ ...g })).map((c) => [c.slot, c.kind]).sort(), [[T(12, 30, 17), 'cancel'], [T(1, 1, 17, 2027), 'move']]);
  await sessions.rescheduled({ ...await groups.get(g.id), schedule: TTS.map((d) => ({ d, t: '17:00' })) }, NOW);
  assert.deepEqual(await sessions.changes(g), []);
});

test('до старта группы занятий нет; перенесённый на час урок — не опоздание', async () => {
  const g = await mk('Старт позже', MWF, null, '09:00');
  await (await getDb()).run('UPDATE study_groups SET started_at = ? WHERE id = ?', [T(1, 5, 0, 2027), g.id]);
  assert.equal((await sessions.plan({ ...g, startsAt: T(1, 5, 0, 2027) }, null, NOW))[0].at, T(1, 6, 9, 2027));
  const sch = MWF.map((d) => ({ d, t: '19:00' }));
  assert.equal(scheduledStart(sch, T(12, 28, 20)), T(12, 28));
  assert.equal(scheduledStart(sch, T(12, 28, 20), [{ slot: T(12, 28), kind: 'move', to: T(12, 28, 20) }]), T(12, 28, 20));
  assert.equal(scheduledStart(sch, T(12, 28, 19), [{ slot: T(12, 28), kind: 'cancel', to: null }]), null);
});
