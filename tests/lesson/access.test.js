// Права сотрудников — найдено при разборе сервера 24.11 (SPEC.md 7.12): то, что учитель мог получить в обход своей роли,
// и лимит, в который упирался класс за одним Wi-Fi. Каждый тест падал на коде до исправления.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startServer } from './helpers.js';
import * as staff from '../../server/services/staff.js';

test('ключ помощника рассылки даёт права того, кто его взял: учителю — учителя, а не владельца', async () => {
  const { call, server } = await startServer();
  try {
    const t = await staff.create({ name: 'Учитель С Ключом', login: 'key-teacher', role: 'teacher' });
    await call('POST', '/api/teacher/login', { login: 'key-teacher', password: t.password });
    const key = (await call('POST', '/api/teacher/helper-key', {})).data.key;
    const as = (path) => call('GET', path, undefined, { cookie: 'ml_teacher=' + key });
    assert.equal((await as('/api/teacher/me')).data.user.role, 'teacher', 'по ключу — тот же сотрудник');
    assert.equal((await as('/api/teacher/staff')).status, 403, 'список сотрудников и сброс паролей — не учителю');
    // ключ владельца — владелец (помощник рассылки работает как раньше)
    await call('POST', '/api/teacher/login', { password: 'secret' });
    const ownerKey = (await call('POST', '/api/teacher/helper-key', {})).data.key;
    assert.equal((await call('GET', '/api/teacher/me', undefined, { cookie: 'ml_teacher=' + ownerKey })).data.user.role, 'owner');
    // отключили сотрудника — его ключ помощника тоже перестал действовать
    await staff.setActive(t.id, false);
    assert.equal((await as('/api/teacher/me')).data.teacher, false);
  } finally { server.close(); }
});

test('копия всей базы и перенос из старой базы — только руководителю и владельцу', async () => {
  const { call, server } = await startServer();
  try {
    const t = await staff.create({ name: 'Учитель Без Копии', login: 'no-backup', role: 'teacher' });
    await call('POST', '/api/teacher/login', { login: 'no-backup', password: t.password });
    assert.equal((await call('GET', '/api/teacher/admin/backup/target')).status, 403, 'в копии — ученики и результаты всех групп');
    assert.equal((await call('GET', '/api/teacher/admin/status')).status, 403);
    assert.equal((await call('POST', '/api/teacher/admin/sync', {})).status, 403);
    await call('POST', '/api/teacher/login', { password: 'secret' });
    assert.equal((await call('GET', '/api/teacher/admin/status')).status, 200, 'владельцу — как раньше');
    const dump = await call('GET', '/api/teacher/admin/backup/target');
    assert.equal(dump.status, 200); assert.ok(dump.data.tables.study_groups);
  } finally { server.close(); }
});

test('учитель назвал в запросе чужую группу — «не найдено»: посещаемость урока, итоговое тестирование для чужой группы', async () => {
  const { call, server } = await startServer();
  try {
    await call('POST', '/api/teacher/login', { password: 'secret' });
    const t = await staff.create({ name: 'Учитель Свой', login: 'own-group', role: 'teacher' });
    const mine = (await call('POST', '/api/teacher/groups', { title: 'Своя', position: 'js/14', students: 'Асанова Алина' })).data;
    const other = (await call('POST', '/api/teacher/groups', { title: 'Чужая', position: 'js/14', students: 'Беков Тимур' })).data;
    await call('PUT', `/api/teacher/groups/${mine.id}/teacher`, { teacherId: t.id });
    await call('POST', '/api/teacher/login', { login: 'own-group', password: t.password });
    assert.equal((await call('GET', `/api/teacher/lessons/js/14/attendance?group=${other.id}`)).status, 404);
    assert.equal((await call('GET', `/api/teacher/lessons/js/14/polls?group=${other.id}`)).status, 404);
    assert.equal((await call('POST', '/api/teacher/sessions', { title: 'Не моё', block: 'html', groupId: other.id })).status, 404, 'тестирование чужой группе не создать');
    assert.equal((await call('POST', '/api/teacher/lessons/js/14/warmup', { group: other.id })).status, 404);
    assert.equal((await call('GET', `/api/teacher/lessons/js/14/attendance?group=${mine.id}`)).status, 200, 'своя группа — как раньше');
    await call('POST', '/api/teacher/login', { password: 'secret' });
    assert.equal((await call('GET', `/api/teacher/lessons/js/14/attendance?group=${other.id}`)).status, 200, 'владельцу — любая группа');
  } finally { server.close(); }
});

test('класс за одним Wi-Fi: 40 учеников открыли кабинет и обновили страницу — никто не получил «слишком много попыток»', async () => {
  const { call, server } = await startServer();
  try {
    await call('POST', '/api/teacher/login', { password: 'secret' });
    const g = (await call('POST', '/api/teacher/groups', { title: 'Класс у Wi-Fi', position: 'js/14', students: 'Асанова Алина' })).data;
    const { token } = (await call('POST', `/api/teacher/students/${g.students[0].id}/report-link`, {})).data;
    // страница кабинета делает два запроса: кабинет и личная страница; все ученики — с одного адреса школы
    const opens = [];
    for (let i = 0; i < 80; i++) opens.push((await call('GET', `/api/me/${token}/cabinet`, undefined, { cookie: '' })).status, (await call('GET', `/api/me/${token}`, undefined, { cookie: '' })).status);
    assert.deepEqual([...new Set(opens)], [200]);
  } finally { server.close(); }
});
