// Уроки по выбору группы (02.01, SPEC.md §7.43; Кирилл: «сделай что бы учитель мог после прохождения выбрать какие доп уроки провести»):
// группа прошла всю программу → учитель отмечает до 10 уроков → они идут по одному, как обычные.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startServer } from './helpers.js';
import { PLUS, PLUS_MAX, COURSE } from '../../server/services/program.js';

const all = Object.keys(PLUS);
const of = (topic) => COURSE.electives.topics.find((t) => t.id === topic).lessons.map((l) => l.id);
const last = COURSE.tracks.at(-1);

test('уроки по выбору: открываются после всей программы, идут по порядку, проведённый не убрать', async () => {
  const { call, server } = await startServer();
  try {
    await call('POST', '/api/teacher/login', { password: 'secret' });
    const g = (await call('POST', '/api/teacher/groups', { title: 'Выпускная', students: 'Асанова Алина', position: last.id + '/' + String(last.lessons.at(-1).n).padStart(2, '0') })).data;
    const url = `/api/teacher/groups/${g.id}/program`, set = (plus) => call('POST', url, { plus });

    // программа ещё идёт: выбирать рано
    let p = (await call('GET', url)).data;
    assert.equal(p.plus.open, false);
    assert.equal((await set(of('docker'))).status, 409);
    assert.ok(!p.tracks.some((t) => t.id === 'plus'), 'раздела «По выбору» до выбора нет');

    // последний урок проведён: можно выбирать
    await call('POST', url, { done: p.current[0].id });
    p = (await call('GET', url)).data;
    assert.equal(p.plus.open, true, 'вся программа пройдена');
    assert.equal(p.plus.max, 10);

    // неверный выбор сервер не берёт
    assert.equal((await set(['plus/99'])).status, 400, 'нет такого урока');
    assert.equal((await set([of('docker')[1]])).status, 400, 'второй урок темы без первого');
    assert.equal((await set(all)).status, 400, `больше ${PLUS_MAX} уроков`);
    assert.equal((await set('docker')).status, 400, 'не список');

    // Tailwind раньше Docker: порядок задаёт учитель
    const want = [...of('tailwind'), of('docker')[0]];
    p = (await set(want)).data;
    assert.deepEqual(p.plus.on, want);
    const t = p.tracks.find((x) => x.id === 'plus');
    assert.deepEqual([t.total, t.done], [3, 0]);
    assert.equal(p.blocks.at(-1).title, 'Уроки по выбору');
    assert.deepEqual([p.current[0].id, p.current[0].name], [want[0], 'Tailwind #1']);

    // урок открывается обычной трансляцией; невыбранный не открыть
    assert.equal((await call('POST', '/api/live/create', { lesson: want[0], group: g.id })).status, 200);
    assert.equal((await call('POST', '/api/live/create', { lesson: of('next')[0], group: g.id })).status, 409);

    // проведённый урок из списка не убрать, остальные менять можно
    await call('POST', url, { done: want[0] });
    assert.equal((await set(of('docker'))).status, 409);
    p = (await set([want[0], ...of('tests')])).data;
    assert.deepEqual(p.plus.on, [want[0], ...of('tests')]);
    assert.equal(p.current[0].name, 'Тесты кода #1');
  } finally { server.close(); }
});
