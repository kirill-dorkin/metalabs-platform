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

// 28.11 (проход по всему проекту): учитель обходил «только свои группы» по номеру ученика, занятия, анкеты, попытки, тестирования —
// например, делал личную ссылку чужому ученику (его кабинет) и видел чужие результаты в списках урока без названной группы
test('учитель и записи чужой группы по их номерам: ученик, занятие, анкета, попытки, тестирование — «не найдено», в списках их нет', async () => {
  const { call, server } = await startServer();
  try {
    const { getDb } = await import('../../server/db.js');
    const db = await getDb();
    await call('POST', '/api/teacher/login', { password: 'secret' });
    const t = await staff.create({ name: 'Учитель Свой', login: 'own-ids', role: 'teacher' });
    const mine = (await call('POST', '/api/teacher/groups', { title: 'Своя по номерам', position: 'js/14', students: 'Асанова Алина' })).data;
    const other = (await call('POST', '/api/teacher/groups', { title: 'Чужая по номерам', position: 'js/14', students: 'Беков Тимур' })).data;
    await call('PUT', `/api/teacher/groups/${mine.id}/teacher`, { teacherId: t.id });
    const sid = other.students[0].id, now = Date.now();
    const session = (await call('POST', '/api/teacher/sessions', { block: 'html', groupId: other.id })).data;
    await db.run('INSERT INTO class_meetings (id, room_code, group_id, lesson_id, started_at, last_teacher_at) VALUES (?, ?, ?, ?, ?, ?)', ['m-other', 'room-o', other.id, 'js/14', now, now]);
    await db.run('INSERT INTO enroll_invites (token, group_id, hint_name, phone, created_at) VALUES (?, ?, ?, ?, ?)', ['inv-other', other.id, 'Беков', '+996700000000', now]);
    await db.run("INSERT INTO quiz_attempts (id, lesson_id, token, full_name, name_key, status, created_at, layout, answers, group_id, student_id) VALUES (?, 'js/14', ?, 'Беков Тимур', 'беков тимур', 'done', ?, '[]', '{}', ?, ?)", ['qa-other', 'tok-qa', now, other.id, sid]);
    await call('POST', '/api/teacher/login', { login: 'own-ids', password: t.password });
    const denied = [
      ['GET', `/students/${sid}/practice`], ['POST', `/students/${sid}/report-link`, {}], ['PUT', `/students/${sid}/care`, { note: 'x' }],
      ['POST', '/meetings/m-other/mark', { studentId: sid, status: 'present' }], ['POST', '/meetings/m-other/class-net', { net: '1.2.3' }],
      ['POST', '/invites/inv-other/sent', { what: 'send' }], ['DELETE', '/invites/inv-other'],
      ['GET', `/sessions/${session.id}`], ['GET', `/sessions/${session.id}/stats`], ['GET', `/sessions/${session.id}/export.csv`],
      ['PATCH', `/sessions/${session.id}`, { title: 'Взлом' }], ['DELETE', `/sessions/${session.id}`],
      ['GET', '/lesson-attempts/qa-other'], ['DELETE', '/lesson-attempts/qa-other'],
    ];
    for (const [m, p, b] of denied) assert.equal((await call(m, '/api/teacher' + p, b)).status, 404, `${m} ${p}`);
    // обход проверки: другой регистр в адресе и закодированный номер (маршрутизатор их понимает)
    const enc = [...sid].map((c) => '%' + c.charCodeAt(0).toString(16).padStart(2, '0')).join('');
    for (const p of [`/STUDENTS/${sid}/report-link`, `/students/${enc}/report-link`]) assert.equal((await call('POST', '/api/teacher' + p, {})).status, 404, p);
    assert.ok(!(await call('GET', '/api/teacher/sessions')).data.sessions.some((s) => s.id === session.id), 'тестирование чужой группы не в списке');
    assert.ok(!(await call('GET', '/api/teacher/lessons/js/14/attendance')).data.some((m) => m.id === 'm-other'), 'занятие чужой группы не в посещаемости урока');
    assert.ok(!(await call('GET', '/api/teacher/lessons/js/14/results')).data.students.some((s) => s.name === 'Беков Тимур'), 'чужой ученик не в результатах урока');
    // 21.12: личную ссылку ученика и родителя учителю не выдаём даже для своего ученика (это делает менеджер, tests/lesson/teacher-private.test.js)
    assert.equal((await call('POST', `/api/teacher/students/${mine.students[0].id}/report-link`, {})).status, 403, 'свой ученик — ссылку даёт менеджер');
    await call('POST', '/api/teacher/login', { password: 'secret' });
    assert.equal((await call('GET', `/api/teacher/sessions/${session.id}`)).status, 200, 'владельцу — любое тестирование');
    assert.equal((await call('POST', `/api/teacher/students/${sid}/report-link`, {})).status, 200, 'владельцу — любой ученик');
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
