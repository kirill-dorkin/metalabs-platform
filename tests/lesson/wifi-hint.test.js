// 14.11: ноутбук преподавателя вышел в интернет через VPN — весь класс «онлайн». Платформа видит: трое и больше «онлайн»
// из одной сети, которой нет у пульта, — предлагает «Да, это Wi-Fi класса»; отметки пересчитываются, дальше — «в классе».
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startServer } from './helpers.js';
import * as att from '../../server/services/attendance.js';

const VPN = '104.28.10.20', SCHOOL = '77.88.1.10', HOME = '95.1.2.3';

test('Wi-Fi класса: пульт через VPN — подсказка, подтверждение, пересчёт', async () => {
  const { call, server } = await startServer();
  try {
    await call('POST', '/api/teacher/login', { password: 'secret' });
    const g = (await call('POST', '/api/teacher/groups', { title: 'Группа VPN', students: '', position: 'js/21' })).data;
    const code = (await call('POST', '/api/live/create', { lesson: 'js/21', group: g.id })).data.code;
    await call('POST', `/api/live/${code}/go`, { state: { slide: 0 } }, { 'x-real-ip': VPN });
    for (const n of ['Асанова Алина', 'Беков Тимур', 'Касымова Айпери']) await att.beat(code, { device: n, name: n, visible: true }, SCHOOL);
    await att.beat(code, { device: 'h', name: 'Иванова Дарина', visible: true }, HOME);
    let m = (await call('GET', `/api/teacher/lessons/js/21/attendance?group=${g.id}`)).data[0];
    assert.equal(m.totals.inClass, 0, 'сначала все «онлайн»');
    assert.deepEqual(m.wifiHint, { net: SCHOOL, count: 3 });
    // саппорту адрес сети не уходит
    const sh = (await call('POST', `/api/teacher/meetings/${m.id}/share`, {})).data;
    const pub = (await call('GET', '/api/share/' + sh.path.split('k=')[1])).data;
    assert.ok(!JSON.stringify(pub).includes(SCHOOL));

    // VPN выключили посреди урока: пульт уже в сети класса — ранние «онлайн» всё равно предлагается пересчитать
    await call('POST', `/api/live/${code}/go`, { state: { slide: 1 } }, { 'x-real-ip': SCHOOL });
    m = (await call('GET', `/api/teacher/lessons/js/21/attendance?group=${g.id}`)).data[0];
    assert.deepEqual(m.wifiHint, { net: SCHOOL, count: 3 }, 'подсказка и после выключения VPN');
    assert.equal((await call('POST', `/api/teacher/meetings/${m.id}/class-net`, { net: HOME + '9' })).status, 400, 'чужая сеть — нет');
    const r = (await call('POST', `/api/teacher/meetings/${m.id}/class-net`, { net: SCHOOL })).data;
    assert.equal(r.moved, 3);
    m = (await call('GET', `/api/teacher/lessons/js/21/attendance?group=${g.id}`)).data[0];
    assert.equal(m.totals.inClass, 3); assert.equal(m.totals.online, 1); assert.equal(m.wifiHint, null);
    // дальше сигналы из этой сети — «в классе»
    const b = await att.beat(code, { device: 'new', name: 'Маратов Эмир', visible: true }, SCHOOL);
    assert.equal(b.place, 'class');
  } finally { server.close(); }
});
