// Разбор голосований (запрос преподавателя 15.11): каждое нажатие записывается; у ученика — первый и итоговый ответ, путь, время,
// итог одним словом; преподавателю — ученики × вопросы и типичная ошибка; ученику — только свои ответы в закрытых голосованиях.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startServer } from './helpers.js';
import * as att from '../../server/services/attendance.js';
import * as polls from '../../server/services/polls.js';
import * as pollstats from '../../server/services/pollstats.js';
import { lessonPlan, quizSlides } from '../../server/services/pace.js';
import { getDb } from '../../server/db.js';

const SCHOOL = '77.88.1.10';

test('разбор голосования: исправился, понял сразу, сбился, не ответил; типичная ошибка; «Мои ответы» ученика', async () => {
  const { call, server } = await startServer();
  try {
    await call('POST', '/api/teacher/login', { password: 'secret' });
    const names = ['Асанова Алина', 'Беков Тимур', 'Иванова Айпери', 'Касымов Эрлан'];
    const g = (await call('POST', '/api/teacher/groups', { title: 'Разбор 15', students: names.join('\n'), position: 'js/14' })).data;
    const code = (await call('POST', '/api/live/create', { lesson: 'js/14', group: g.id })).data.code;
    await call('POST', `/api/live/${code}/go`, { state: { slide: 0 } }, { 'x-real-ip': SCHOOL });
    const db = await getDb();
    const m = await db.get('SELECT * FROM class_meetings WHERE room_code = ?', [code]);
    const t0 = Number(m.started_at);
    const by = Object.fromEntries(g.students.map((s, k) => [s.lastName, { s, dev: 'd' + k }]));
    for (const { s, dev } of Object.values(by)) await att.beat(code, { device: dev, pin: s.pin, visible: true }, SCHOOL, t0 + 1000);

    const q = lessonPlan('js/14').slides.find((x) => x.type === 'quiz').i; // настоящий слайд-вопрос урока — с текстом
    await polls.start(code, { slide: q, correct: 0, seconds: 60 }, t0 + 2000);
    const tap = (who, c, at) => polls.answer(code, { device: by[who].dev, slide: q, choice: c }, at);
    await tap('Асанова', 2, t0 + 6000); await tap('Асанова', 0, t0 + 20_000); // сначала неверно, потом верно — исправилась
    await tap('Беков', 0, t0 + 12_000); // сразу верно
    await tap('Иванова', 0, t0 + 10_000); await tap('Иванова', 2, t0 + 25_000); // было верно — сбилась
    // Касымов на уроке, но не ответил
    await polls.close(code, { slide: q, force: true }, t0 + 40_000);

    // нажатия записаны все — путь, а не только итог
    assert.equal((await db.all('SELECT * FROM poll_events WHERE meeting_id = ?', [m.id])).length, 5);

    // преподаватель: страница урока
    const list = (await call('GET', `/api/teacher/lessons/js/14/polls?group=${g.id}`)).data;
    assert.equal(list.length, 1);
    const r = list[0], Q = r.questions[0];
    assert.ok(Q.question.length > 3 && Q.choices.length >= 2, 'текст вопроса и варианты — из урока');
    // 02.01 верный вариант в уроках переставили; занятие записано по старым номерам (верный 0) и должно подписывать верный ответ верным текстом
    const now = (await quizSlides('js/14', null))[q];
    assert.notEqual(now.correct, 0, 'для проверки нужен вопрос, где верный вариант теперь не первый');
    assert.equal(Q.choices[0], now.choices[now.correct]); assert.equal(Q.choices[now.correct], now.choices[0]);
    const cell = (who) => Q.cells[by[who].s.id];
    assert.equal(cell('Асанова').status, 'fixed'); assert.deepEqual(cell('Асанова').path, [2, 0]); assert.equal(cell('Асанова').sec, 4);
    assert.equal(cell('Беков').status, 'sure'); assert.equal(cell('Беков').changes, 0);
    assert.equal(cell('Иванова').status, 'broke'); assert.equal(cell('Иванова').first, 0); assert.equal(cell('Иванова').final, 2);
    assert.equal(cell('Касымов').status, 'none', 'был на уроке, не ответил');
    assert.equal(Q.stats.answered, 3); assert.equal(Q.stats.rightFirst, 2); assert.equal(Q.stats.rightFinal, 2); assert.equal(Q.stats.changed, 2);
    assert.equal(Q.stats.topWrong.choice, 2, 'типичная ошибка — вариант C'); assert.equal(Q.stats.topWrong.letter, 'C');
    const sum = Object.fromEntries(r.students.map((x) => [x.name.split(' ')[0], x]));
    assert.equal(sum['Асанова'].fixed, 1); assert.equal(sum['Иванова'].broke, 1); assert.equal(sum['Касымов'].none, 1);

    // ученик видит только свои ответы — путь, верный ответ, объяснение; чужих нет
    const mine = (await call('GET', `/api/live/${code}/poll/my?device=${by['Асанова'].dev}`)).data;
    assert.equal(mine.items.length, 1);
    assert.deepEqual(mine.items[0].path, [2, 0]); assert.equal(mine.items[0].verdict, 'сначала нет, потом верно'); assert.equal(mine.items[0].correct, 0);
    assert.ok(!JSON.stringify(mine).includes('Беков'), 'чужих имён нет');
    assert.deepEqual((await call('GET', `/api/live/${code}/poll/my?device=stranger`)).data.items, [], 'незнакомое устройство — ничего');

    // открытое голосование ученик в «Моих ответах» не видит (иначе ответ раскрылся бы до разбора)
    const q2 = lessonPlan('js/14').slides.filter((x) => x.type === 'quiz')[1]?.i;
    if (q2 !== undefined) {
      await polls.start(code, { slide: q2, correct: 1, seconds: 60 }, t0 + 50_000);
      await polls.answer(code, { device: by['Асанова'].dev, slide: q2, choice: 1 }, t0 + 55_000);
      assert.equal((await call('GET', `/api/live/${code}/poll/my?device=${by['Асанова'].dev}`)).data.items.length, 1, 'открытое — не показано');
    }

    // страница ученика: голосования по урокам
    const rep = (await call('GET', `/api/teacher/students/${by['Иванова'].s.id}/report`)).data;
    assert.equal(rep.polls.length, 1); assert.equal(rep.polls[0].items[0].status, 'broke'); assert.equal(rep.polls[0].items[0].pathText, 'A → C');

    // без входа разбор урока не открыть
    assert.equal((await fetch(`http://localhost:${server.address().port}/api/teacher/lessons/js/14/polls?group=${g.id}`)).status, 401);
  } finally { server.close(); }
});
