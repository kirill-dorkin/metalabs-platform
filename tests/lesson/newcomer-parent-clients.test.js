// Новичок, родитель и менеджер по клиентам (27.12, дневная проверка): docs/journal/2026-12-27-den.md
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startServer } from './helpers.js';
import { getDb } from '../../server/db.js';
import * as crm from '../../server/services/crm-events.js';
import * as clients from '../../server/services/clients.js';
import { phoneDigits } from '../../web/app/validate.js';

let id = 97000;
const sale = (code, name, phone) => crm.apply('students', 'student.sale', { id: ++id, type: 'student.sale', at: new Date().toISOString(), code, name, phone, status: 'paid', reason: null });
const DAY = 864e5, M = 60_000;

test('номер, скопированный из WhatsApp (невидимые знаки, неразрывный дефис), тот же номер', () => {
  assert.equal(phoneDigits('\u202a+996 555\u2011100\u2011777\u202c'), '996555100777');
  assert.equal(phoneDigits('0555 abc'), null);
});

test('заморозка: не «ждёт группу», прогресс не остаётся в брошенной записи; родитель видит правду; повторная заявка входит; пропуски сверяются с карточкой', async () => {
  const { call, server } = await startServer();
  try {
    await call('POST', '/api/teacher/login', { password: 'secret' });
    const [a, b] = [(await call('POST', '/api/manager/groups', { title: 'Группа А', position: 'js/14' })).data, (await call('POST', '/api/manager/groups', { title: 'Группа Б', position: 'js/14' })).data];
    const place = async (code, g) => (await call('POST', `/api/manager/accounts/codes/${code}/place`, { groupId: g.id }));
    const db = await getDb();
    await sale('Fz1Aa1', 'Асанов Айбек', '0555 700 001');
    const sid = (await place('Fz1Aa1', a)).data.studentId;
    await db.run("UPDATE students SET parent_phone = '0700 700 001' WHERE id = ?", [sid]);
    const { a: key } = (await call('POST', '/api/account/login', { login: '0555700001', password: '0000' })).data;
    const p0 = (await call('POST', '/api/account/login', { login: '0700700001', password: '0000' })).data.p;
    const { p } = (await call('POST', '/api/parent/password', { p: p0, password: 'mama-2026' })).data;
    await db.run("UPDATE students SET archived = 1, left_reason = 'freeze', left_at = ? WHERE id = ?", [Date.now(), sid]);

    const st = (await call('POST', '/api/account/state', { a: key })).data;
    assert.deepEqual([st.step, st.left], ['group', 'freeze']);
    assert.equal((await call('GET', '/api/manager/accounts/waiting')).data.list.length, 0, 'замороженный не ждёт группу');
    const no = await place('Fz1Aa1', b);
    assert.equal(no.status, 409); assert.match(no.data.error, /Разморозить/);
    assert.equal((await db.get('SELECT student_id FROM student_accounts WHERE crm_code = ?', ['Fz1Aa1'])).student_id, sid, 'аккаунт при прежней записи');
    const ps = (await call('POST', '/api/parent/state', { p })).data;
    assert.deepEqual([ps.children, ps.away], [[], [{ name: 'Асанов Айбек', frozen: true, done: false }]]);
    // то, что советует ошибка, работает: вернуть в карточке, потом перевести
    assert.equal((await call('PATCH', `/api/manager/students/${sid}`, { archived: false, backReason: 'freeze' })).status, 200);
    const mv = await call('POST', `/api/manager/students/${sid}/move`, { groupId: b.id, reason: 'time' });
    assert.equal(mv.status, 200, JSON.stringify(mv.data));
    assert.equal((await db.get('SELECT group_id FROM students WHERE id = ?', [sid])).group_id, b.id);

    // повторная заявка того же человека: входит в запись, которая стоит в группе; двое без группы — не угадываем
    await sale('Tw1Aa1', 'Абдиева Нурия', '0555 700 002'); await sale('Tw2Bb2', 'Нурия Абдиева', '0555 700 002');
    assert.equal((await call('POST', '/api/account/login', { login: '0555700002', password: '0000' })).status, 409);
    const tw = (await place('Tw1Aa1', a)).data.studentId;
    assert.equal((await call('POST', '/api/account/login', { login: '0555700002', password: '0000' })).status, 200);

    // 12 пропусков за 5 недель: столько и в списке; номер ученика совпал с номером родителя — пишем родителю
    await db.run('UPDATE students SET created_at = ?, parent_phone = ? WHERE id = ?', [Date.now() - 60 * DAY, '+996555700002', tw]);
    for (let i = 0; i < 12; i++) { const t = Date.now() - (1 + i * 3) * DAY; await db.run('INSERT INTO class_meetings (id, room_code, group_id, lesson_id, started_at, ended_at, last_teacher_at) VALUES (?, ?, ?, ?, ?, ?, ?)', ['np' + i, 'r-np' + i, a.id, 'js/14', t, t + 80 * M, t + 80 * M]); }
    const row = (await clients.board({ id: 'x' })).todo.find((x) => x.id === tw);
    assert.equal(row.missed.length, 12);
    assert.deepEqual([row.phone, row.parentPhone], [null, '996555700002']);
  } finally { server.close(); }
});
