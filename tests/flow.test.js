import test from 'node:test';
import assert from 'node:assert/strict';
import { startServer, BANK } from './helpers.js';

const Q = BANK.lessons[0].questions;
// ответ «по смыслу»: найти номер варианта на экране ученика по тексту
const pick = (q, texts) => texts.map((t) => q.options.indexOf(t));

test('полный сценарий: группа → тест → два ученика → журнал', async () => {
  const { server, call } = await startServer();
  try {
    assert.equal((await call('GET', '/api/teacher/groups')).status, 401);
    assert.equal((await call('POST', '/api/teacher/login', { password: 'nope' })).status, 401);
    assert.equal((await call('POST', '/api/teacher/login', { password: 'secret' })).status, 200);

    const lessons = (await call('GET', '/api/teacher/lessons')).data;
    assert.deepEqual(lessons.map((l) => l.count), [3]);

    const g = (await call('POST', '/api/teacher/groups', { name: 'Группа 16', roster: 'Иванова Айпери\nТокоев Нурлан\nИванова айпери\nодно' })).data;
    assert.equal(g.size, 2, 'дубли и одно слово отброшены');

    const s = (await call('POST', '/api/teacher/sessions', { groupId: g.id, lessonId: 'js/14' })).data;
    assert.match(s.code, /^\d{6}$/);

    assert.equal((await call('POST', '/api/student/check-code', { code: '000000' })).status, 404);
    const info = (await call('POST', '/api/student/check-code', { code: s.code })).data;
    assert.equal(info.count, 3);

    // ученик 1: всё верно, кроме q3 — уверенно ошибся
    const a1 = (await call('POST', '/api/student/join', { code: s.code, lastName: 'иванова', firstName: 'Айпери' })).data;
    const st1 = (await call('GET', '/api/student/state', undefined, { 'x-attempt-token': a1.token })).data;
    assert.equal(st1.status, 'active');
    assert.equal(st1.questions.length, 3);
    assert.ok(!('correct' in st1.questions[0]), 'правильный ответ не уходит на клиент');
    const byId = Object.fromEntries(st1.questions.map((q) => [q.id, q]));
    const tk1 = { 'x-attempt-token': a1.token };
    assert.equal((await call('PUT', '/api/student/answer', { id: 'q1', choice: pick(byId.q1, ['null']) }, tk1)).status, 400, 'без уверенности нельзя');
    await call('PUT', '/api/student/answer', { id: 'q1', choice: pick(byId.q1, ['null']), conf: 'sure' }, tk1);
    await call('PUT', '/api/student/answer', { id: 'q2', choice: pick(byId.q2, ['NodeList']), conf: 'doubt' }, tk1);
    await call('PUT', '/api/student/answer', { id: 'q3', choice: pick(byId.q3, ['forEach', 'map']), conf: 'sure' }, tk1);

    // вернулся с другого устройства — та же попытка, ответы на месте
    const again = (await call('POST', '/api/student/join', { code: s.code, lastName: 'Иванова', firstName: 'айпери' })).data;
    assert.equal(again.token, a1.token);
    assert.equal(again.resumed, true);

    const done1 = (await call('POST', '/api/student/finish', undefined, tk1)).data;
    assert.equal(done1.status, 'done');
    assert.equal(done1.review.right, 2);
    assert.equal(done1.review.percent, 67);
    assert.deepEqual(done1.review.counts, { know: 1, unsure: 1, miscon: 1, gap: 0 });
    assert.equal(done1.review.repeat[0].skill, 'querySelectorAll', 'первым — навык с уверенной ошибкой');
    assert.equal(done1.review.items[2].slideUrl, 'https://slides.test/js/14/#5');
    assert.equal((await call('PUT', '/api/student/answer', { id: 'q1', choice: [0], conf: 'sure' }, tk1)).status, 409);

    // ученик 2: не из списка, отвечает только на q1 и неверно наугад
    const a2 = (await call('POST', '/api/student/join', { code: s.code, lastName: 'Петров', firstName: 'Иван' })).data;
    const st2 = (await call('GET', '/api/student/state', undefined, { 'x-attempt-token': a2.token })).data;
    const q1b = st2.questions.find((q) => q.id === 'q1');
    await call('PUT', '/api/student/answer', { id: 'q1', choice: pick(q1b, ['undefined']), conf: 'guess' }, { 'x-attempt-token': a2.token });

    // преподаватель видит одного прошедшего и одного в процессе
    let d = (await call('GET', '/api/teacher/sessions/' + s.id)).data;
    assert.deepEqual(d.students.map((x) => [x.name, x.status, x.inRoster]), [['Иванова Айпери', 'done', true], ['Петров Иван', 'active', false]]);
    assert.deepEqual(d.missing, ['Токоев Нурлан']);

    // закрыть вход и завершить у всех
    await call('POST', '/api/teacher/sessions/' + s.id + '/status', { status: 'closed' });
    assert.equal((await call('POST', '/api/student/join', { code: s.code, lastName: 'Новый', firstName: 'Ученик' })).status, 403);
    await call('POST', '/api/teacher/sessions/' + s.id + '/status', { status: 'finished' });
    d = (await call('GET', '/api/teacher/sessions/' + s.id)).data;
    assert.equal(d.students[1].status, 'done');
    assert.equal(d.students[1].percent, 0);
    assert.equal(d.avg, 34);
    const q3 = d.questions.find((q) => q.id === 'q3');
    assert.equal(q3.miscon, 1);
    assert.deepEqual(q3.picks, [1, 0, 1], 'выбор вариантов в исходном порядке');
    assert.equal(d.skills[0].skill, 'querySelectorAll');

    // журнал группы
    const j = (await call('GET', '/api/teacher/groups/' + g.id + '/journal')).data;
    assert.equal(j.columns.length, 1);
    const row = (n) => j.rows.find((r) => r.name === n);
    assert.equal(row('Иванова Айпери').avg, 67);
    assert.equal(row('Токоев Нурлан').missed, 1);
    assert.equal(row('Петров Иван').inRoster, false);
    const csv = (await call('GET', '/api/teacher/groups/' + g.id + '/journal.csv')).data;
    assert.match(csv, /Иванова Айпери";"67%"/);
  } finally {
    server.close();
  }
});
