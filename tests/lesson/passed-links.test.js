// 16.11, Кирилл: «ученица 17 группы попросила уроки с 1 по 8, а я не могу скинуть — трансляцию не запустить, и вообще неудобно».
// Было: ссылка на пройденный урок ждала трансляцию («Урок скоро начнётся»), а трансляцию пройденного урока платформа не даёт.
// Стало: ссылка на пройденный урок группы сразу открывает урок «сам» (без трансляции и отметки);
// ссылки на все пройденные уроки создаются сами (ими пользуется кабинет ученика).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startServer } from './helpers.js';
import * as live from '../../server/services/live.js';
import * as program from '../../server/services/program.js';
import { bindDevice } from '../../server/services/groups.js';

test('пройденные уроки группы: ссылки сами, открываются как урок «сам»; созданная раньше ссылка тоже не ждёт трансляцию', async () => {
  const { call, server } = await startServer();
  try {
    await call('POST', '/api/teacher/login', { password: 'secret' });
    const g = (await call('POST', '/api/teacher/groups', { title: 'Группа 17', students: 'Асанова Алина', position: 'html/02' })).data;
    // с 23.12 урок (кроме вводных) открывается только с устройства ученика: вход в кабинет или на уроке запоминает устройство
    await bindDevice(g.students[0].id, g.id, 'pl-dev');
    // ссылку на html/02 сделали, когда он был следующим, — урок провели без платформы, группа ушла дальше
    const early = (await call('POST', '/api/live/create', { lesson: 'html/02', group: g.id })).data;
    assert.equal(early.mode, 'ready');
    assert.equal((await call('POST', `/api/teacher/groups/${g.id}/program`, { position: 'html/05' })).status, 200);

    // ученица открывает старую ссылку: урок целиком, «сам», без ожидания
    const a = await live.slidesAccess('html/02', early.code, false, 'pl-dev');
    assert.equal(a.access.mode, 'closed', 'не «урок скоро начнётся»');
    assert.equal(a.variant, 'full');
    assert.equal((await live.view(early.code)).mode, 'closed', 'и опрос состояния не возвращает «ждём преподавателя»');

    // новая ссылка на пройденный урок — сразу «сам»
    const fresh = (await call('POST', '/api/live/create', { lesson: 'html/03', group: g.id })).data;
    assert.equal(fresh.mode, 'closed');

    // страница группы: ссылки на все пройденные (html/01–04), по порядку, у html/02 — та же ссылка
    const links = await program.passedLinks(g.id);
    assert.deepEqual(links.map((x) => x.lesson), ['start/01', 'start/02', 'html/01', 'html/02', 'html/03', 'html/04'], 'вводные «Старт» тоже пройдены (27.11)');
    assert.equal(links.find((x) => x.lesson === 'html/02').code, early.code);
    assert.equal(links.find((x) => x.lesson === 'html/03').code, fresh.code);
    assert.ok(links.every((x) => x.name && x.title && x.path === `/${x.lesson}/?live=${x.code}`), JSON.stringify(links[0]));
    for (const x of links) assert.equal((await live.slidesAccess(x.lesson, x.code, false, 'pl-dev')).access.mode, 'closed', x.lesson);
    // повторно — те же ссылки, новые не плодятся
    assert.deepEqual((await program.passedLinks(g.id)).map((x) => x.code), links.map((x) => x.code));

    // следующий урок (html/05) — как раньше: ссылка ждёт трансляцию
    const next = (await call('POST', '/api/live/create', { lesson: 'html/05', group: g.id })).data;
    assert.equal(next.mode, 'ready');
    assert.equal((await live.slidesAccess('html/05', next.code, false, 'pl-dev')).access.mode, 'ready');
  } finally { server.close(); }
});
