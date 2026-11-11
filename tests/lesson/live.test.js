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

    // Ably: без ключа — 503 (работает опрос); с ключом — подписанная заявка, у ученика только subscribe
    assert.equal((await call('GET', '/api/live/' + code + '/token?cid=abc12345def')).status, 503);
    process.env.ABLY_API_KEY = 'app1.key1:secretvalue';
    assert.equal((await call('GET', '/api/live/' + code + '/token')).status, 400, 'ученику нужен номер браузера');
    const st = (await call('GET', '/api/live/' + code + '/token?cid=abc12345def')).data;
    assert.equal(st.clientId, 's-abc12345def');
    assert.equal(st.keyName, 'app1.key1');
    assert.deepEqual(JSON.parse(st.capability), { ['live:' + code]: ['subscribe'] });
    assert.ok(st.mac && !JSON.stringify(st).includes('secretvalue'), 'секрет не уходит наружу');
    const crypto = await import('node:crypto');
    const text = [st.keyName, st.ttl, st.capability, st.clientId, st.timestamp, st.nonce].map((x) => x + '\n').join('');
    assert.equal(st.mac, crypto.createHmac('sha256', 'secretvalue').update(text).digest('base64'));
    const tt = (await call('POST', '/api/live/' + code + '/token-teacher')).data;
    assert.deepEqual(JSON.parse(tt.capability), { ['live:' + code]: ['publish', 'subscribe'] });
    delete process.env.ABLY_API_KEY;
    await call('POST', '/api/live/' + code + '/stop');
    assert.equal((await call('GET', '/api/live/' + code)).status, 404);
    assert.equal((await call('PUT', '/api/live/' + code, { state: {} })).status, 404);
  } finally { server.close(); }
});
