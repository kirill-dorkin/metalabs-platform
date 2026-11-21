// «Ученики» одним запросом (22.11, Кирилл: «начинает лагать»): раньше страница делала 1 + 2 × групп запросов (группы, у каждой —
// журнал с посещаемостью и аналитика). /students-all отдаёт то же самое одним ответом — то, что страница из них берёт
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startServer } from './helpers.js';

test('/students-all — те же ученики, посещаемость, тесты и «Нужно внимание», что по отдельным запросам групп', async () => {
  const { call, server } = await startServer();
  try {
    await call('POST', '/api/teacher/login', { password: 'secret' });
    await call('POST', '/api/teacher/groups', { title: 'Все-15', position: 'js/14', students: 'Асанова Алина\nБеков Тимур' });
    await call('POST', '/api/teacher/groups', { title: 'Все-16', position: 'js/12', students: 'Семёнов Пётр' });
    const groups = (await call('GET', '/api/teacher/groups')).data;
    const all = (await call('GET', '/api/teacher/students-all')).data;
    assert.deepEqual(all.map((x) => x.group.id), groups.map((g) => g.id), 'все группы, в том же порядке');
    for (const [i, g] of groups.entries()) {
      const full = (await call('GET', '/api/teacher/groups/' + g.id)).data, an = (await call('GET', '/api/teacher/groups/' + g.id + '/analytics')).data;
      assert.deepEqual(all[i].group.students, g.students, g.title + ': ученики');
      assert.deepEqual(all[i].perStudent, full.attendance.perStudent, g.title + ': посещаемость');
      assert.deepEqual(all[i].journal, full.journal.rows.map((r) => ({ studentId: r.studentId, passed: r.passed, lessons: r.lessons })), g.title + ': тесты');
      assert.deepEqual(all[i].attention, an.attention.map((x) => ({ studentId: x.studentId, reasons: x.reasons })), g.title + ': «Нужно внимание»');
    }
    assert.equal((await call('GET', '/api/teacher/students-all', undefined, { cookie: '' })).status, 401, 'без входа — нет');
  } finally { server.close(); }
});
