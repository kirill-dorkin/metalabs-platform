// Трансляция урока: только преподаватель создаёт комнату и меняет экран, ученик читает состояние по коду.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startServer } from './helpers.js';

test('трансляция: старт, обновления, просмотр, конец', async () => {
  const { call, server } = await startServer();
  try {
    assert.equal((await call('POST', '/api/live/start', { lesson: 'js/11' })).status, 401, 'без входа нельзя');
    assert.equal((await call('POST', '/api/teacher/login', { password: 'secret' })).status, 200);
    assert.equal((await call('POST', '/api/live/start', { lesson: '../etc' })).status, 400);

    let r = await call('POST', '/api/live/start', { lesson: 'js/11', state: { slide: 0 } });
    assert.equal(r.status, 200);
    const code = r.data.code;
    assert.match(code, /^\d{4}$/);

    r = await call('GET', '/api/live/' + code);
    assert.deepEqual([r.data.lesson, r.data.version, r.data.state.slide], ['js/11', 1, 0]);

    r = await call('PUT', '/api/live/' + code, { state: { slide: 6, st: { answer: 1 } } });
    assert.equal(r.data.version, 2);
    r = await call('GET', '/api/live/' + code);
    assert.deepEqual(r.data.state, { slide: 6, st: { answer: 1 } });

    assert.equal(r.data.mode, 'live');
    // самостоятельная работа: ученики листают сами; потом снова за преподавателем
    assert.equal((await call('POST', '/api/live/' + code + '/mode', { mode: 'free' })).data.mode, 'free');
    assert.equal((await call('GET', '/api/live/' + code)).data.mode, 'free');
    assert.equal((await call('POST', '/api/live/' + code + '/mode', { mode: 'boss' })).status, 400);
    assert.equal((await call('POST', '/api/live/' + code + '/mode', { mode: 'live' })).data.mode, 'live');
    assert.equal((await call('PUT', '/api/live/' + code, { state: { x: 'a'.repeat(70000) } })).status, 413);
    assert.equal((await call('GET', '/api/live/12')).status, 404);

    await call('POST', '/api/live/' + code + '/stop');
    assert.equal((await call('GET', '/api/live/' + code)).status, 404);
    assert.equal((await call('PUT', '/api/live/' + code, { state: {} })).status, 404);
  } finally { server.close(); }
});
