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
    const fast = await res(c1, { ms: 2000 }); // 60 знаков за 2 секунды = 1800 в минуту: вставка
    assert.equal(fast.status, 400, 'невозможная скорость не записывается'); assert.match(fast.data.error, /руками не набрать/);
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

// 30.11 (Кирилл: «учителю не нужно печатать… показывать прогресс учеников на этом слайде»): ученик, пока печатает, присылает ход
// набора; преподаватель видит всех присутствующих (по алфавиту): кто ещё не начал, сколько набрано, кто закончил. Итог не
// перезаписывается поздним ходом; другой запуск («Ещё раз») — с чистого листа.
test('набор кода на трансляции: ход учеников у преподавателя', async () => {
  const { call, server } = await startServer();
  const base = `http://localhost:${server.address().port}`;
  const pub = async (method, path, body) => { const r = await fetch(base + path, { method, headers: body ? { 'Content-Type': 'application/json' } : {}, body: body ? JSON.stringify(body) : undefined }); return { status: r.status, data: await r.json() }; };
  try {
    await call('POST', '/api/teacher/login', { password: 'secret' });
    const g = (await call('POST', '/api/teacher/groups', { title: 'Ход', students: 'Беков Тимур\nАсанова Алина', position: 'js/14' })).data;
    const [a, b] = ['Асанова Алина', 'Беков Тимур'].map((n) => g.students.find((s) => s.fullName === n));
    const code = (await call('POST', '/api/live/create', { lesson: 'js/14', group: g.id })).data.code;
    await call('POST', `/api/live/${code}/go`, { state: { slide: 0 } });
    await pub('POST', `/api/live/${code}/beat`, { device: 'dev-a', pin: a.pin, visible: true });
    await pub('POST', `/api/live/${code}/beat`, { device: 'dev-b', pin: b.pin, visible: true });
    const board = async (run = 'r1') => (await call('GET', `/api/live/${code}/typing/board?item=0&run=${run}`)).data;
    let v = await board();
    assert.deepEqual(v.students.map((x) => [x.name, x.started]), [['Асанова Алина', false], ['Беков Тимур', false]], 'присутствующие по алфавиту, ещё не начали');
    const live = (o) => pub('POST', `/api/live/${code}/typing/live`, { device: 'dev-a', item: 0, run: 'r1', chars: 20, of: 60, errors: 1, ms: 15_000, ...o });
    assert.equal((await live({ device: 'чужое' })).status, 401, 'незнакомое устройство');
    assert.equal((await live({ chars: 61 })).status, 400, 'набрано больше, чем в коде');
    assert.equal((await live()).status, 200);
    v = await board();
    // 01.12: точность считается из того, что уже хранится (верные знаки и ошибки): 20 верных из 21 нажатия
    assert.deepEqual(v.students[0], { name: 'Асанова Алина', chars: 20, of: 60, errors: 1, cpm: 80, done: false, started: true, acc: 95, prev: null });
    assert.equal(v.typing, 1); assert.equal(v.done, 0);
    // итог — через обычную запись результата с номером запуска
    await pub('POST', `/api/live/${code}/typing`, { device: 'dev-a', lesson: 'js/14', item: 0, run: 'r1', code: 'x', chars: 60, of: 60, errors: 1, ms: 45_000, done: true });
    await live({ chars: 30 }); // поздний ход после итога
    v = await board();
    assert.deepEqual([v.students[0].chars, v.students[0].done, v.students[0].cpm, v.done, v.cpm], [60, true, 80, 1, 80], 'итог не перезаписан поздним ходом');
    assert.deepEqual([v.students[0].acc, v.acc, v.better, v.compared], [98, 98, 0, 0], 'итог класса: точность (60 верных из 61 нажатия); сравнивать с прошлым разом пока не с чем');
    assert.equal((await board('r2')).students.every((x) => !x.started), true, '«Ещё раз» — новый запуск с чистого листа');
    assert.equal((await pub('GET', `/api/live/${code}/typing/board?item=0&run=r1`)).status, 401, 'ученику доска не отдаётся');
    // 01.12 (вернули работу от 30.11, Кирилл: «доработай как надо, продуманно»): на другом уроке тот же ученик печатает быстрее
    // своего прошлого раза — у преподавателя «быстрее прошлого раза: 1 из 1» и прошлый результат ученика; мест и сравнения с другими нет
    const code2 = (await call('POST', '/api/live/create', { lesson: 'js/13', group: g.id })).data.code;
    await call('POST', `/api/live/${code2}/go`, { state: { slide: 0 } });
    await pub('POST', `/api/live/${code2}/beat`, { device: 'dev-a', visible: true });
    const r2 = await pub('POST', `/api/live/${code2}/typing`, { device: 'dev-a', lesson: 'js/13', item: 0, run: 'q1', code: 'y', chars: 60, of: 60, errors: 0, ms: 30_000, done: true });
    assert.equal(r2.status, 200, JSON.stringify(r2.data));
    assert.deepEqual(r2.data, { cpm: 120, prev: 80 });
    const v2 = (await call('GET', `/api/live/${code2}/typing/board?item=0&run=q1`)).data;
    const me = v2.students.find((x) => x.started);
    assert.deepEqual([me.cpm, me.prev, me.acc, v2.acc, v2.better, v2.compared], [120, 80, 100, 100, 1, 1], 'на доске прошлый результат ученика; итог «быстрее прошлого раза»');
  } finally { server.close(); }
});

// 26.12 (журнал сайта, урок 24.12 в 20:08): 14 итогов и 5 ходов набора за 2 секунды получили 400. Страница присылает итог без имени
// (только устройство), а группа без списка узнаёт ученика по имени. Ученик группы без списка — тот, кто отметился на этом занятии
test('набор кода: группа без списка — итог и ход записываются по устройству, отмеченному на занятии', async () => {
  const { call, server } = await startServer();
  const base = `http://localhost:${server.address().port}`;
  const pub = async (path, body) => { const r = await fetch(base + path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }); return { status: r.status, data: await r.json().catch(() => null) }; };
  try {
    await call('POST', '/api/teacher/login', { password: 'secret' });
    const g = (await call('POST', '/api/teacher/groups', { title: 'Без списка', students: '', position: 'js/14' })).data;
    const code = (await call('POST', '/api/live/create', { lesson: 'js/14', group: g.id })).data.code;
    await call('POST', `/api/live/${code}/go`, { state: { slide: 0 } });
    assert.equal((await pub(`/api/live/${code}/beat`, { device: 'dev-n', name: 'Ахмедова Айжан', visible: true })).data.tracking, true, 'отмечена на занятии');
    const r = await pub(`/api/live/${code}/typing`, { device: 'dev-n', lesson: 'js/14', item: 0, run: 'r1', code: 'const a = 1;', chars: 60, of: 60, errors: 0, ms: 60_000, done: true });
    assert.equal(r.status, 200, 'итог записан: ' + JSON.stringify(r.data));
    const l = await pub(`/api/live/${code}/typing/live`, { device: 'dev-n', item: 1, run: 'r1', chars: 10, of: 60, errors: 0, ms: 5000 });
    assert.equal(l.status, 200, 'ход набора: ' + JSON.stringify(l.data));
    assert.equal((await pub(`/api/live/${code}/typing`, { device: 'chuzhoe', lesson: 'js/14', item: 0, chars: 60, of: 60, errors: 0, ms: 60_000 })).status, 400, 'не отмечен на занятии — не записываем');
  } finally { server.close(); }
});
