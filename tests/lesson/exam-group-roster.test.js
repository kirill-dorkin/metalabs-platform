// 24.11, Кирилл: «у меня тест не создаётся» (три ответа 400 на /api/teacher/sessions). Тестирование группы берёт список из группы,
// а сервер проверял этот список как введённый руками: ученик, записанный раньше латиницей или одним словом, ронял создание любого теста.
// Список группы — уже ученики группы: проверяется только список, вписанный вручную.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startServer } from './helpers.js';
import { getDb } from '../../server/db.js';

test('итоговое тестирование группы создаётся, даже если в группе есть ученик, записанный латиницей или одним словом', async () => {
  const { call, server } = await startServer();
  try {
    await call('POST', '/api/teacher/login', { password: 'secret' });
    const g = (await call('POST', '/api/teacher/groups', { title: 'FS-14', students: 'Асанова Алина\nБеков Тимур\nОрлова Мира', position: 'ts/01' })).data;
    const db = await getDb();
    // так записаны ученики до 16.11 (латиница) и из старых списков (одно слово)
    await db.run("UPDATE students SET full_name = 'Bekov Timur', name_key = 'bekov timur' WHERE id = ?", [g.students[1].id]);
    await db.run("UPDATE students SET full_name = 'Мира', name_key = 'мира' WHERE id = ?", [g.students[2].id]);
    const r = await call('POST', '/api/teacher/sessions', { block: 'js', groupId: g.id, variants: false });
    assert.equal(r.status, 200, r.data?.error);
    assert.equal(r.data.roster.length, 3, 'в тестировании — все ученики группы');
    // список, вписанный вручную, по-прежнему проверяется
    const bad = await call('POST', '/api/teacher/sessions', { block: 'html', title: 'Без группы', roster: 'Ivanov Ivan' });
    assert.equal(bad.status, 400);
  } finally { server.close(); }
});
