// Копия базы платформы: кабинет → «База» → «⬇ Копия базы платформы (всё)».
// Сценарий: руководитель провёл урок и скачал копию. До 01.12 в ней было 5 таблиц из 56:
// ни учеников, ни занятий, ни посещаемости. Тест падал на том коде.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startServer } from './helpers.js';
import { getDb } from '../../server/db.js';
import * as staff from '../../server/services/staff.js';

test('копия базы: ученики, занятие и посещаемость в ней есть; счётчиков подбора, входов устройств и отпечатков паролей нет', async () => {
  const { call, server } = await startServer();
  try {
    // сотрудник со своим паролем и один неверный вход: в базе появляются отпечаток пароля и счётчик подбора
    const t = await staff.create({ name: 'Учитель Для Копии', login: 'backup-teacher', role: 'teacher' });
    await call('POST', '/api/teacher/login', { login: 'backup-teacher', password: 'не тот пароль' });
    await call('POST', '/api/teacher/login', { password: 'secret' });
    // группа с учеником, урок по ссылке группы, ученик с телефона прислал «я здесь»
    const g = (await call('POST', '/api/teacher/groups', { title: 'Группа для копии', students: 'Асанова Алина', position: 'js/14' })).data;
    const code = (await call('POST', '/api/live/create', { lesson: 'js/14', group: g.id })).data.code;
    await call('POST', `/api/live/${code}/go`, { state: { slide: 0 } }, { 'x-real-ip': '10.0.0.1' });
    assert.equal((await call('POST', `/api/live/${code}/beat`, { device: 'd-copy', pin: g.students[0].pin, visible: true })).status, 200);

    const res = await call('GET', '/api/teacher/admin/backup/target');
    assert.equal(res.status, 200);
    const tables = res.data.tables;
    const student = tables.students?.find((s) => s.id === g.students[0].id);
    assert.equal(student?.full_name, 'Асанова Алина', 'ученик в копии');
    assert.equal(student.pin, g.students[0].pin, 'код ученика остаётся: без него после восстановления каждому пришлось бы выдавать новый');
    assert.ok(tables.class_meetings?.some((m) => m.group_id === g.id), 'занятие группы в копии');
    assert.ok(tables.attendance?.some((a) => a.student_id === g.students[0].id), 'посещаемость в копии');
    assert.ok(tables.study_groups.some((x) => x.id === g.id), 'группа в копии, как раньше');

    // чего в копии нет: файл лежит на ноутбуке без защиты сайта
    const row = tables.staff.find((s) => s.id === t.id);
    assert.equal(row.login, 'backup-teacher', 'сотрудник в копии есть');
    assert.ok(!('pass_hash' in row), 'отпечатка пароля сотрудника в копии нет');
    assert.ok(!JSON.stringify(res.data).includes('scrypt$'), 'и нигде в файле его нет');
    const skipped = ['rate_limits', 'login_attempts', 'app_sessions'];
    for (const name of skipped) assert.ok(!(name in tables), name + ': служебная таблица, в копию не идёт');

    // «всё» значит все таблицы, которые есть в базе: список берётся из самой базы, а не из кода копии
    const db = await getDb();
    const inDb = (await db.all(db.kind === 'sqlite'
      ? "SELECT name FROM sqlite_master WHERE type = 'table'"
      : "SELECT table_name AS name FROM information_schema.tables WHERE table_schema = 'public'")).map((r) => r.name);
    const expected = inDb.filter((n) => n !== 'schema_meta' && !skipped.includes(n)).sort();
    assert.ok(expected.length > 50, 'в базе больше 50 таблиц');
    assert.deepEqual(Object.keys(tables).sort(), expected);
  } finally { server.close(); }
});
