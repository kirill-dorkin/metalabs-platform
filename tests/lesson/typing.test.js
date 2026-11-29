// «Печатаем код» (29.11, Кирилл: «напечатайте код за столько-то времени, и чтобы всё фиксировалось»): ученик по ссылке урока
// присылает результат → записан за ним; на следующем уроке видит прошлый результат; учитель видит, сколько напечатали;
// в кабинете — скорость по урокам. Без ссылки группы и с подделанными числами — не записывается.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startServer } from './helpers.js';

test('набор кода: запись, прошлый результат, счётчик учителя, кабинет', async () => {
  const { call, server } = await startServer();
  const base = `http://localhost:${server.address().port}`;
  const pub = async (method, path, body) => { const r = await fetch(base + path, { method, headers: body ? { 'Content-Type': 'application/json' } : {}, body: body ? JSON.stringify(body) : undefined }); return { status: r.status, data: await r.json() }; };
  try {
    await call('POST', '/api/teacher/login', { password: 'secret' });
    const g = (await call('POST', '/api/teacher/groups', { title: 'Печатаем', students: 'Асанова Алина', position: 'js/14' })).data;
    const st = g.students[0];
    const room = async (lesson) => { const code = (await call('POST', '/api/live/create', { lesson, group: g.id })).data.code; await call('POST', `/api/live/${code}/go`, { state: { slide: 0 } }); return code; };
    const c1 = await room('js/03');
    await pub('POST', `/api/live/${c1}/beat`, { device: 'dev-a', pin: st.pin, visible: true }); // устройство узнаёт ученика
    const res = (code, o) => pub('POST', `/api/live/${code}/typing`, { device: 'dev-a', lesson: 'js/03', item: 0, code: 'const a = 1;', chars: 60, of: 60, errors: 2, ms: 60_000, done: true, ...o });
    assert.equal((await res(c1, { device: 'чужое' })).status, 401, 'незнакомое устройство — не записываем');
    assert.equal((await res(c1, { chars: 80 })).status, 400, 'набрано больше, чем в коде');
    let r = await res(c1);
    assert.equal(r.status, 200, JSON.stringify(r.data)); assert.deepEqual(r.data, { cpm: 60, prev: null });
    await res(c1, { item: 1, chars: 40, of: 40, ms: 30_000 }); // 80 знаков в минуту
    // учитель: сколько напечатали код 0 и 1
    assert.deepEqual((await call('GET', `/api/live/${c1}/typing?item=0`)).data, { done: 1, cpm: 60 });
    assert.equal((await pub('GET', `/api/live/${c1}/typing?item=0`)).status, 401, 'ученику счётчик не нужен');
    // следующий урок: прошлый результат — средний за прошлый урок (60 и 80 → 70)
    const c2 = await room('js/04');
    await pub('POST', `/api/live/${c2}/beat`, { device: 'dev-a', visible: true });
    r = await res(c2, { lesson: 'js/04', chars: 90, of: 90, ms: 60_000 });
    assert.deepEqual(r.data, { cpm: 90, prev: 70 });
    // кабинет: скорость по урокам, от первого к последнему
    const k = (await call('POST', `/api/teacher/students/${st.id}/report-link`, { renew: false })).data.token;
    assert.deepEqual((await pub('GET', `/api/me/${k}/cabinet`)).data.typing.map((x) => [x.lessonId, x.cpm]), [['js/03', 70], ['js/04', 90]]);
  } finally { server.close(); }
});
