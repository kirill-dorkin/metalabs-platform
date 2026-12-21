// Учитель занимается обучением, люди у менеджера (21.12, Кирилл: «инфу об учениках учителю зачем давать с их кодом ученика,
// это по логике через менеджера должно проходить»; «Его успеваемость и посещаемость, и возможность быстро написать в вацап.
// Больше учителю ничего не надо»; родителям пишет только менеджер). Сценарий: docs/SCENARIOS.md «Учитель без кодов и родителей»
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startServer } from './helpers.js';
import { getDb } from '../../server/db.js';
import * as staff from '../../server/services/staff.js';

const PRIVATE = ['pin', 'parentName', 'parentPhone', 'birthDate'];
// все ключи ответа, на любой глубине
const keysOf = (o, out = new Set()) => {
  if (Array.isArray(o)) o.forEach((x) => keysOf(x, out));
  else if (o && typeof o === 'object') for (const [k, v] of Object.entries(o)) { out.add(k); keysOf(v, out); }
  return out;
};

test('учитель видит успеваемость и WhatsApp ученика, но не коды и не родителей; менеджер видит код и выдаёт новый', async () => {
  const { call, server } = await startServer();
  try {
    await call('POST', '/api/teacher/login', { password: 'secret' }); // владелец
    const g = (await call('POST', '/api/teacher/groups', { title: 'Группа учителя', position: 'js/14', students: 'Асанова Алина' })).data;
    const st = g.students[0];
    const db = await getDb();
    await db.run('UPDATE students SET phone = ?, parent_name = ?, parent_phone = ?, birth_date = ?, enrolled_at = ? WHERE id = ?',
      ['996700111222', 'Гульнара', '996555333444', '2010-05-01', Date.now(), st.id]);
    const t = await staff.create({ name: 'Учитель Группы', login: 'priv-t', role: 'teacher' });
    await call('PUT', `/api/teacher/groups/${g.id}/teacher`, { teacherId: t.id });
    const ownerView = (await call('GET', `/api/teacher/groups/${g.id}/students`)).data;
    assert.ok(JSON.stringify(ownerView).includes(st.pin), 'владелец по-прежнему видит код');
    await call('POST', '/api/teacher/logout');

    await call('POST', '/api/teacher/login', { login: 'priv-t', password: t.password });
    for (const path of [`/groups/${g.id}/students`, `/groups/${g.id}`, '/groups', '/groups-board', `/groups/${g.id}/analytics`, `/students/${st.id}/report`, '/todo']) {
      const r = await call('GET', '/api/teacher' + path);
      assert.equal(r.status, 200, path);
      const keys = keysOf(r.data), text = JSON.stringify(r.data);
      for (const k of PRIVATE) assert.ok(!keys.has(k), `${path}: нет ${k}`);
      assert.ok(!text.includes(st.pin) && !text.includes('996555333444') && !text.includes('Гульнара'), `${path}: ни кода, ни родителя`);
    }
    const card = (await call('GET', `/api/teacher/students/${st.id}/report`)).data;
    assert.equal(card.student.phone, '996700111222', 'WhatsApp ученика учителю нужен');
    assert.ok(card.attendance && card.lessons, 'посещаемость и успеваемость на месте');
    // то, что раздаёт коды и ссылки родителям, учителю закрыто
    assert.equal((await call('GET', `/api/teacher/groups/${g.id}/invites`)).status, 403, 'анкеты');
    assert.equal((await call('POST', `/api/teacher/groups/${g.id}/invites`, { list: [st.id] })).status, 403);
    assert.equal((await call('GET', `/api/teacher/groups/${g.id}/anketa.csv`)).status, 403, 'выгрузка анкет с кодами');
    assert.equal((await call('POST', `/api/teacher/students/${st.id}/report-link`, {})).status, 403, 'личная ссылка ученика и родителя');
    assert.equal((await call('PATCH', `/api/teacher/students/${st.id}`, { newCode: true })).status, 403, 'новый код выдаёт менеджер');
    assert.equal((await db.get('SELECT pin FROM students WHERE id = ?', [st.id])).pin, st.pin, 'код не сменился');
    await call('POST', '/api/teacher/logout');

    const m = await staff.create({ name: 'Менеджер', login: 'priv-m', role: 'manager' });
    await call('POST', '/api/teacher/login', { login: 'priv-m', password: m.password });
    const mc = (await call('GET', `/api/manager/students/${st.id}`)).data;
    assert.equal(mc.student.code, st.pin, 'менеджер видит код ученика');
    assert.equal(mc.student.parentPhone, '996555333444', 'и родителя');
    const fresh = (await call('POST', `/api/manager/students/${st.id}/code`)).data;
    assert.match(fresh.code, /^\d{6}$/);
    assert.notEqual(fresh.code, st.pin, 'менеджер выдаёт новый код');
    assert.equal((await db.get('SELECT pin FROM students WHERE id = ?', [st.id])).pin, fresh.code);
  } finally { server.close(); }
});
