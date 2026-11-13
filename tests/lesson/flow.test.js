// Сценарий: ученик выбирает урок → проходит → пересдаёт; преподаватель видит все попытки.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startServer } from './helpers.js';

test('урок → ФИО → тест → пересдача → результаты', async () => {
  const { call, server } = await startServer();
  try {
    const lessons = (await call('GET', '/api/lesson/lessons')).data;
    assert.equal(lessons[0].id, 'js/14');

    // неполное имя
    let r = await call('POST', '/api/lesson/start', { lessonId: 'js/14', fullName: 'айпери' });
    assert.equal(r.status, 400);
    assert.equal(r.data.field, 'fullName');

    r = await call('POST', '/api/lesson/start', { lessonId: 'js/14', fullName: '  иванова   айпери ' });
    assert.equal(r.status, 200);
    const t1 = r.data.token;

    // закрыл вкладку и вошёл снова — та же попытка
    r = await call('POST', '/api/lesson/start', { lessonId: 'js/14', fullName: 'Иванова Айпери' });
    assert.equal(r.data.token, t1);
    assert.equal(r.data.resumed, true);

    let s = (await call('GET', '/api/lesson/state', undefined, { 'x-attempt-token': t1 })).data;
    assert.equal(s.name, 'Иванова Айпери');
    assert.equal(s.questions.length, 3);
    assert.ok(!('correct' in s.questions[0]), 'ответы не уходят ученику');

    // отвечаем: q1 неверно, q2 верно, q3 не отвечаем
    const pos = (q, text) => q.options.indexOf(text);
    await call('PUT', '/api/lesson/answer', { id: 'q1', choice: [pos(s.questions[0], 'undefined')] }, { 'x-attempt-token': t1 });
    await call('PUT', '/api/lesson/answer', { id: 'q2', choice: [pos(s.questions[1], 'NodeList')] }, { 'x-attempt-token': t1 });
    s = (await call('POST', '/api/lesson/finish', undefined, { 'x-attempt-token': t1 })).data;
    assert.equal(s.status, 'done');
    assert.equal(s.review.percent, 33);
    assert.deepEqual(s.history, [33]);
    assert.deepEqual(s.review.repeat.map((w) => w.skill).sort(), ['querySelector', 'querySelectorAll']); // q1 неверно, q3 без ответа

    // пересдача — новая попытка, всё верно
    const t2 = (await call('POST', '/api/lesson/retake', undefined, { 'x-attempt-token': t1 })).data.token;
    assert.notEqual(t2, t1);
    s = (await call('GET', '/api/lesson/state', undefined, { 'x-attempt-token': t2 })).data;
    await call('PUT', '/api/lesson/answer', { id: 'q1', choice: [pos(s.questions[0], 'null')] }, { 'x-attempt-token': t2 });
    await call('PUT', '/api/lesson/answer', { id: 'q2', choice: [pos(s.questions[1], 'NodeList')] }, { 'x-attempt-token': t2 });
    await call('PUT', '/api/lesson/answer', { id: 'q3', choice: [pos(s.questions[2], 'forEach'), pos(s.questions[2], 'length')] }, { 'x-attempt-token': t2 });
    s = (await call('POST', '/api/lesson/finish', undefined, { 'x-attempt-token': t2 })).data;
    assert.equal(s.review.percent, 100);
    assert.deepEqual(s.history, [33, 100]);

    // второй ученик начал, но не закончил
    await call('POST', '/api/lesson/start', { lessonId: 'js/14', fullName: 'Токоев Нурлан' });

    // преподаватель
    assert.equal((await call('GET', '/api/teacher/lessons/overview')).status, 401);
    assert.equal((await call('POST', '/api/teacher/login', { password: 'secret' })).status, 200);
    const ov = (await call('GET', '/api/teacher/lessons/overview')).data;
    assert.equal(ov[0].lessonId, 'js/14');
    assert.equal(ov[0].students, 2);
    assert.equal(ov[0].attempts, 3);
    assert.equal(ov[0].active, 1);

    const d = (await call('GET', '/api/teacher/lessons/js/14/results')).data;
    const ai = d.students.find((x) => x.name === 'Иванова Айпери');
    assert.equal(ai.tries, 2);
    assert.equal(ai.first, 33);
    assert.equal(ai.best, 100);
    assert.equal(ai.last, 100);
    assert.equal(d.students.find((x) => x.name === 'Токоев Нурлан').active.answered, 0);
    assert.equal(d.avgFirst, 33);
    // вопросы считаются по первой попытке
    assert.equal(d.questions[0].right, 0);
    assert.equal(d.questions[1].right, 1);

    const detail = (await call('GET', '/api/teacher/lesson-attempts/' + ai.attempts[0].id)).data;
    assert.equal(detail.review.percent, 33);

    // «сегодня» — фильтр по времени
    const future = Date.now() + 60_000;
    assert.equal((await call('GET', '/api/teacher/lessons/overview?since=' + future)).data.length, 0);

    const table = (await call('GET', '/api/teacher/students')).data;
    assert.equal(table.rows.find((x) => x.name === 'Иванова Айпери').cells['js/14'].tries, 2);

    const csv = await call('GET', '/api/teacher/lessons/js/14/results.csv');
    assert.match(csv.data, /Иванова Айпери/);

    // удалить попытку
    await call('DELETE', '/api/teacher/lesson-attempts/' + ai.attempts[0].id);
    const d2 = (await call('GET', '/api/teacher/lessons/js/14/results')).data;
    assert.equal(d2.students.find((x) => x.name === 'Иванова Айпери').tries, 1);
  } finally {
    server.close();
  }
});

test('тест урока: под одним именем с разных устройств — пометка у преподавателя, ученика не блокирует', async () => {
  const { call, server } = await startServer();
  try {
    const go = async (name, device) => {
      const t = (await call('POST', '/api/lesson/start', { lessonId: 'js/14', fullName: name, device })).data.token;
      assert.equal((await call('POST', '/api/lesson/finish', undefined, { 'x-attempt-token': t })).data.status, 'done');
      return t;
    };
    const t = await go('Садыкова Бермет', 'dev-a');
    const t2 = (await call('POST', '/api/lesson/retake', undefined, { 'x-attempt-token': t })).data.token; // пересдача — то же устройство
    await call('POST', '/api/lesson/finish', undefined, { 'x-attempt-token': t2 });
    await go('Асанов Эрлан', 'dev-b');
    const r = await call('POST', '/api/lesson/start', { lessonId: 'js/14', fullName: 'садыкова бермет', device: 'dev-c' });
    assert.equal(r.status, 200, 'другое устройство не блокируется');
    await call('POST', '/api/teacher/login', { password: 'secret' });
    const res = (await call('GET', '/api/teacher/lessons/js/14/results')).data;
    const by = Object.fromEntries(res.students.filter((s) => /Садыкова|Асанов/.test(s.name)).map((s) => [s.name, s.devices]));
    assert.deepEqual(by, { 'Садыкова Бермет': 2, 'Асанов Эрлан': 1 });
    assert.ok(!('deviceSet' in res.students[0]), 'сами номера устройств не уходят');
  } finally { server.close(); }
});
