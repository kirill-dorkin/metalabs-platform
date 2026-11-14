// Вопросы учеников (14.11): «У меня вопрос» → очередь у преподавателя → «Слушаю» (ученик: говорите в Meet) → «Ответил».
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startServer } from './helpers.js';

const SCHOOL = '77.88.1.10';

test('вопросы: очередь, «Слушаю», «Ответил», отмена; только на идущем уроке; очередь видит только преподаватель', async () => {
  const { call, server } = await startServer();
  const base = `http://localhost:${server.address().port}`;
  try {
    await call('POST', '/api/teacher/login', { password: 'secret' });
    const g = (await call('POST', '/api/teacher/groups', { title: 'Группа вопросов', students: '', position: 'js/21' })).data;
    const code = (await call('POST', '/api/live/create', { lesson: 'js/21', group: g.id })).data.code;
    const A = { device: 'a', name: 'Асанова Алина' }, B = { device: 'b', name: 'Беков Тимур' };
    // урок не начался — вопросов нет
    assert.equal((await call('POST', `/api/live/${code}/question`, A)).status, 409);
    assert.equal((await call('POST', `/api/live/${code}/question/mine`, A)).data.status, 'none');
    await call('POST', `/api/live/${code}/go`, { state: { slide: 0 } }, { 'x-real-ip': SCHOOL });

    let a = (await call('POST', `/api/live/${code}/question`, { ...A, text: 'Почему import не работает без type=module?' })).data;
    assert.deepEqual([a.status, a.place], ['wait', 1]);
    const b = (await call('POST', `/api/live/${code}/question`, B)).data;
    assert.deepEqual([b.status, b.place], ['wait', 2]);
    assert.equal((await call('POST', `/api/live/${code}/question`, A)).data.place, 1, 'повторно — тот же вопрос, не второй');

    // очередь — только преподавателю
    assert.equal((await fetch(`${base}/api/live/${code}/questions`)).status, 401);
    let q = (await call('GET', `/api/live/${code}/questions`)).data;
    assert.deepEqual(q.items.map((x) => x.name), ['Асанова Алина', 'Беков Тимур']);
    assert.equal(q.items[0].text, 'Почему import не работает без type=module?');

    // «Слушаю» Асанову: у неё — now; Беков теперь первый в очереди
    q = (await call('POST', `/api/live/${code}/questions/${q.items[0].id}`, { status: 'now' })).data;
    assert.equal((await call('POST', `/api/live/${code}/question/mine`, A)).data.status, 'now');
    assert.equal((await call('POST', `/api/live/${code}/question/mine`, B)).data.place, 1);
    // «Слушаю» Бекова — Асанова отвечена сама
    q = (await call('POST', `/api/live/${code}/questions/${q.items.find((x) => x.name === 'Беков Тимур').id}`, { status: 'now' })).data;
    assert.deepEqual(q.items.map((x) => [x.name, x.status]), [['Беков Тимур', 'now']]);
    assert.equal(q.answered, 1);
    assert.equal((await call('POST', `/api/live/${code}/question/mine`, A)).data.status, 'none');
    q = (await call('POST', `/api/live/${code}/questions/${q.items[0].id}`, { status: 'done' })).data;
    assert.equal(q.items.length, 0); assert.equal(q.answered, 2);
    assert.equal((await call('POST', `/api/live/${code}/questions/${'x'.repeat(11)}`, { status: 'done' })).status, 404);

    // ученик сам снял вопрос
    await call('POST', `/api/live/${code}/question`, A);
    await call('POST', `/api/live/${code}/question/cancel`, A);
    assert.equal((await call('GET', `/api/live/${code}/questions`)).data.items.length, 0);
  } finally { server.close(); }
});
