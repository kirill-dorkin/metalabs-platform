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
    assert.equal((await call('GET', '/api/teacher/groups-board')).status, 401);
    assert.equal((await call('POST', '/api/teacher/login', { password: 'secret' })).status, 200);
    const ov = (await call('GET', '/api/teacher/groups-board')).data.tests;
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
    assert.equal((await call('GET', '/api/teacher/groups-board?since=' + future)).data.tests.length, 0);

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

// 02.12 (ошибка из жизни, Кирилл по снимку «Групп»: «Почему у 15 группы сегодня тест? Сегодня у 17 группы тест вообще-то»).
// Сервер считал попытки теста по уроку без группы, а страница приписывала строку «Тест сегодня» первой по списку группе,
// у которой этот урок уже был: тест, который проходили ученики 17 группы, стоял у 15. Теперь числа приходят по группам:
// тест виден у той группы, чьи ученики его проходили
test('тест урока сегодня: числа по группам; тест учеников одной группы не попадает другой, у которой тот же урок позади', async () => {
  const { call, server } = await startServer();
  try {
    assert.equal((await call('POST', '/api/teacher/login', { password: 'secret' })).status, 200);
    const a = (await call('POST', '/api/teacher/groups', { title: '15 группа', students: 'Асанова Алина', position: 'js/15' })).data;
    const b = (await call('POST', '/api/teacher/groups', { title: '17 группа', students: 'Беков Тимур\nТокоев Нурлан', position: 'js/15' })).data;
    // двое из 17 группы проходят тест урока, который позади у обеих групп; один закончил
    const t = (await call('POST', '/api/lesson/start', { lessonId: 'js/14', fullName: 'Беков Тимур' })).data.token;
    await call('POST', '/api/lesson/finish', undefined, { 'x-attempt-token': t });
    await call('POST', '/api/lesson/start', { lessonId: 'js/14', fullName: 'Токоев Нурлан' });
    const x = (await call('GET', '/api/teacher/groups-board')).data.tests.find((y) => y.lessonId === 'js/14');
    assert.ok(x.students >= 2, 'общий счёт урока остался (в нём все, кто проходил тест, и ученики не из списков)');
    assert.deepEqual(Object.keys(x.groups), [b.id], 'тест приписан 17 группе и только ей');
    assert.deepEqual({ students: x.groups[b.id].students, active: x.groups[b.id].active, avgBest: x.groups[b.id].avgBest }, { students: 2, active: 1, avgBest: 0 });
    assert.equal(x.groups[a.id], undefined, 'у 15 группы этого теста сегодня нет');
    // ученик не из списков: попытка в общем счёте урока, но ни у одной группы
    await call('POST', '/api/lesson/start', { lessonId: 'js/14', fullName: 'Ибраимов Тилек' });
    const y = (await call('GET', '/api/teacher/groups-board')).data.tests.find((z) => z.lessonId === 'js/14');
    assert.equal(y.students, x.students + 1);
    assert.equal(y.groups[b.id].students, 2);
  } finally {
    await server.close();
  }
});
