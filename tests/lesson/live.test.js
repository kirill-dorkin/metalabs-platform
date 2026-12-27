// Трансляция урока: только преподаватель создаёт комнату и меняет экран, ученик читает состояние по коду.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startServer } from './helpers.js';
import { getDb } from '../../server/db.js';

test('трансляция: старт, обновления, просмотр, конец', async () => {
  const { call, server } = await startServer();
  try {
    assert.equal((await call('POST', '/api/live/start', { lesson: 'js/11' })).status, 401, 'без входа нельзя');
    assert.equal((await call('POST', '/api/teacher/login', { password: 'secret' })).status, 200);
    assert.equal((await call('POST', '/api/live/start', { lesson: '../etc' })).status, 400);

    let r = await call('POST', '/api/live/start', { lesson: 'js/11', state: { slide: 0 } });
    assert.equal(r.status, 200);
    const code = r.data.code;
    assert.match(code, /^[a-z0-9]{8}$/, 'код ссылки группы — 8 знаков, подобрать нельзя');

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
    assert.equal((await call('GET', '/api/live/' + code)).data.mode, 'closed', 'после конца ссылка остаётся — урок «сам»');
    assert.equal((await call('PUT', '/api/live/' + code, { state: {} })).status, 404);
    // продолжить трансляцию по той же ссылке
    assert.equal((await call('POST', '/api/live/' + code + '/go', { state: { slide: 2 } })).data.mode, 'live');
    assert.equal((await call('GET', '/api/live/' + code)).data.state.slide, 2);
  } finally { server.close(); }
});

test('ссылка группы: создать заранее, урок по коду, без ответов во время объяснения', async () => {
  const { call, server } = await startServer();
  try {
    // без входа и без кода — урок не отдаётся
    let r = await call('GET', '/api/slides/js/20.js');
    assert.match(r.data, /denied: true/);
    assert.ok(!/window\.LESSON\s*=/.test(r.data), 'без кода слайдов нет');
    assert.equal((await call('POST', '/api/live/create', { lesson: 'js/20' })).status, 401);

    assert.equal((await call('POST', '/api/teacher/login', { password: 'secret' })).status, 200);
    r = await call('GET', '/api/slides/js/20.js');
    assert.match(r.data, /"role":"teacher"/, 'преподавателю — всегда');
    const created = (await call('POST', '/api/live/create', { lesson: 'js/20' })).data;
    assert.equal(created.mode, 'ready');
    const code = created.code;
    assert.deepEqual((await call('GET', '/api/live/rooms?lesson=js/20')).data.map((x) => x.code), [code]);
    await call('POST', '/api/teacher/logout');

    // ученик (новый клиент без cookie): урок ещё не начался — версия без ответов
    const st = await startServer();
    try {
      const get = async () => (await st.call('GET', '/api/slides/js/20.js?k=' + code)).data;
      let js = await get();
      assert.match(js, /"role":"student"/);
      assert.match(js, /"mode":"ready"/);
      assert.match(js, /correct: -1/, 'ответов нет');
      assert.ok(!js.includes('notes: \'Подчеркните'), 'заметок преподавателя нет');
      assert.match((await st.call('GET', '/api/slides/js/09.js?k=' + code)).data, /denied: true/, 'код другого урока не подходит');
      assert.match((await st.call('GET', '/api/slides/js/20.js?k=zzzzzzzz')).data, /denied: true/);

      // 23.12 (Кирилл по снимку: ученик видел «Урок открывается по ссылке от преподавателя», а у Neon кончился лимит):
      // база не отвечает — это не «неверная ссылка». Ученику «сервер недоступен» (down), учителю урок открывается, как раньше
      {
        const { getDb } = await import('../../server/db.js');
        const db = await getDb(), get0 = db.get;
        db.get = async () => { throw new Error('Your account or project has exceeded the quota.'); };
        try {
          const down = (await st.call('GET', '/api/slides/js/20.js?k=' + code)).data;
          assert.match(down, /denied: true/);
          assert.match(down, /down: true/, 'ученик видит, что сервер недоступен, а не «нет ссылки»');
          await call('POST', '/api/teacher/login', { password: 'secret' });
          assert.match((await call('GET', '/api/slides/js/20.js?k=' + code)).data, /"role":"teacher"/, 'учитель открывает урок');
        } finally { db.get = get0; }
      }

      // преподаватель начинает трансляцию по этой ссылке — ученику по-прежнему без ответов
      await call('POST', '/api/teacher/login', { password: 'secret' });
      await call('POST', '/api/live/' + code + '/go', { state: { slide: 0 } });
      js = await get();
      assert.match(js, /"mode":"live"/);
      assert.match(js, /correct: -1/);
      // практика — полный урок
      await call('POST', '/api/live/' + code + '/mode', { mode: 'free' });
      js = await get();
      assert.match(js, /"mode":"free"/);
      assert.ok(!js.includes('correct: -1'), 'на практике ответы есть');
      // конец — по той же ссылке урок «сам»
      await call('POST', '/api/live/' + code + '/stop');
      js = await get();
      assert.match(js, /"mode":"closed"/);
      assert.ok(!js.includes('correct: -1'));
    } finally { st.server.close(); }
  } finally { server.close(); }
});

// 27.12: урок открыт на двух ноутбуках. Опоздавшая запись первого возвращала учеников на его слайд
test('два ноутбука: устаревшее состояние одного не затирает слайд другого', async () => {
  const { call, server } = await startServer();
  try {
    await call('POST', '/api/teacher/login', { password: 'secret' });
    const { code } = (await call('POST', '/api/live/start', { lesson: 'js/11', state: { slide: 0 } })).data;
    const put = async (state, base) => (await call('PUT', '/api/live/' + code, { state, base })).data;
    const slide = async () => (await call('GET', '/api/live/' + code)).data.state.slide;
    await put({ slide: 2, tab: 'A', seq: 10 }, 0);
    assert.equal((await put({ slide: 4, tab: 'B', seq: 20 }, 10)).other, undefined, 'B видел слайд A: пишет');
    assert.equal((await put({ slide: 2, tab: 'A', seq: 30 }, 10)).other.slide, 4, 'A слайда B не видел: получает его');
    assert.equal(await slide(), 4);
    assert.equal((await put({ slide: 5, tab: 'A', seq: 40 }, 20)).other, undefined, 'увидел: снова ведёт');
    assert.equal(await slide(), 5);
    await put({ slide: 6, tab: 'A', seq: 35 }, 20);
    assert.equal(await slide(), 5, 'свой прежний слайд, опоздавший в пути, не затирает новый');
    const go = (state) => call('POST', `/api/live/${code}/go`, { state }).then((r) => r.data);
    assert.equal((await go({ slide: 0, tab: 'B', seq: 90 })).other.slide, 5, '«Начать урок» на втором ноутбуке: класс остаётся на слайде');
    assert.equal(await slide(), 5);
    // репетиция дома, «Закончить» не нажали: через час урок начинается со своего слайда
    const db = await getDb();
    await db.run('UPDATE live_rooms SET updated_at = ? WHERE code = ?', [Date.now() - 3600_000, code]);
    assert.equal((await go({ slide: 0, tab: 'B', seq: 92 })).other, undefined);
    assert.equal(await slide(), 0, 'урок с обложки');
    await put({ slide: 5, tab: 'A', seq: 94 }, 92);
    assert.equal((await go({ slide: 1, tab: 'A', seq: 95 })).other, undefined);
    assert.equal(await slide(), 1, 'тот же ноутбук начинает со своего слайда');
  } finally { server.close(); }
});
