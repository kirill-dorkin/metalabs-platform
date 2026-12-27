// Ночь 27.12, третья часть: рабочий день менеджера при плохой связи и двух открытых карточках. Каждый случай на старом коде падает
// Сценарии: docs/SCENARIOS.md «Менеджер: связь пропала, карточка устарела (27.12)»
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startServer } from './helpers.js';
import { getDb } from '../../server/db.js';
import * as groups from '../../server/services/groups.js';
import * as staff from '../../server/services/staff.js';
import * as crm from '../../server/services/crm-events.js';
import * as settings from '../../server/services/settings.js';
import * as contacts from '../../server/services/contacts.js';
import * as extra from '../../server/services/extra.js';
import { reportLink } from '../../server/services/summary.js';

const DAY = 864e5, M = { id: 'm1', name: 'Менеджер', role: 'manager' };

test('менеджер: повтор запроса не задваивает, старая карточка не стирает заморозку, занятая аудитория не оставляет полгруппы', async () => {
  const { server, call } = await startServer();
  try {
    await call('POST', '/api/teacher/login', { password: 'secret' });
    const db = await getDb(), now = Date.now();
    const g = (await call('POST', '/api/teacher/groups', { title: 'Менеджерская', students: 'Осмонов Салтанат\nБеков Тимур', position: 'js/14' })).data;
    const [a, b] = g.students;

    // «Связался»: тот же запрос второй раз
    for (let i = 0; i < 2; i++) await contacts.mark(a.id, M, 'перезвонить', now + i * 1000);
    assert.equal(Number((await db.get('SELECT COUNT(*) AS n FROM student_contacts WHERE student_id = ?', [a.id])).n), 1, 'отметка одна');

    // доп. занятие: ответ потерялся, браузер повторил запрос
    const t = await staff.create({ name: 'Препод Допов', role: 'teacher', login: 'dopov-27c' });
    const body = { teacherId: t.id, date: new Date(now + 3 * DAY).toISOString().slice(0, 10), time: '09:00', place: 'online', topic: 'Массивы' };
    const x1 = await extra.create(M, a.id, body), x2 = await extra.create(M, a.id, body);
    assert.equal(x1.id, x2.id, 'то же занятие, а не «преподаватель занят»');

    // двойное нажатие: одни каникулы
    const h = { from: '2027-03-01', to: '2027-03-05' };
    await settings.setHolidays([h, h]);
    assert.equal((await settings.holidays()).length, 1);
    await settings.setHolidays([]);

    // другой менеджер заморозил, у этого карточка старая
    assert.equal((await call('POST', `/api/manager/students/${b.id}/freeze`, { why: 'health', until: now + 20 * DAY })).status, 200);
    assert.equal((await call('PATCH', '/api/manager/students/' + b.id, { archived: true, leftReason: 'silent' })).status, 409, 'срок заморозки не стёрт');
    assert.equal((await call('GET', '/api/manager/people')).data.groups.flatMap((y) => y.students).find((s) => s.id === b.id).frozen, true, 'в поиске «заморозка», а не «ушёл»');

    // имя в письме ушедшему: CRM пишет «Имя Фамилия»
    await db.run("UPDATE students SET full_name = 'Салтанат Осмонов' WHERE id = ?", [a.id]);
    assert.equal((await reportLink(a.id)).name, 'Салтанат');

    // аудиторию заняли, пока окно открыто: группы после отказа нет
    const sched = [1, 3, 5].map((d) => ({ d, t: '17:00' })), make = (title, room) => call('POST', '/api/manager/groups', { title, position: 'js/01', schedule: sched, room });
    assert.equal((await make('Первая в смене', '1')).status, 200);
    assert.equal((await make('Вторая в смене', '1')).status, 409);
    assert.ok(!(await groups.list({ archived: true })).some((y) => y.title === 'Вторая в смене'), 'половины группы не осталось');
    assert.equal((await make('Вторая в смене', '2')).status, 200, 'с другой аудиторией то же название проходит');

    // просроченная оплата старше других напоминаний: всё равно первая и предел её не отрезает
    const ev = (id, type, days, i) => ({ id, type, code: 'Zz1Yy' + i, name: 'Плательщик ' + i, phone: null, at: new Date(now - DAY).toISOString(), kind: type === 'payment.overdue' ? 'overdue' : 'before', days, text: 'оплата', payment: { title: 'Месяц 2', amount: 10000, due: '2027-01-15' } });
    await crm.apply('payments', 'payment.overdue', ev(900, 'payment.overdue', 2, 0));
    for (let i = 1; i <= 5; i++) await crm.apply('payments', 'payment.reminder', ev(900 + i, 'payment.reminder', 3, i));
    const r = await crm.reminders({ limit: 3 });
    assert.equal(r.length, 3); assert.equal(r[0].overdue, true);
  } finally { server.close(); }
});
