// Разминка под группу (SPEC.md, модуль 3): вопросы по ошибкам группы из пройденных уроков; ученику — без ответа;
// закрепляется при «Вести урок»; номера слайдов в «Как прошёл урок» учитывают вставку.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startServer, BANK } from './helpers.js';
import { getDb } from '../../server/db.js';
import { planFor, lessonPlan } from '../../server/services/pace.js';
import { slidesOf } from '../../server/services/warmup.js';

test('разминка под группу: по ошибкам группы, ученику без ответа, закрепляется при «Вести урок»', async () => {
  const { call, server } = await startServer();
  try {
    await call('POST', '/api/teacher/login', { password: 'secret' });
    const g = (await call('POST', '/api/teacher/groups', { title: 'Разминка 16', students: 'Асанова Алина\nБеков Тимур', position: 'js/15' })).data;
    const db = await getDb();
    // JS #14 пройден (до платформы); в его тесте группа ошиблась
    for (const [k, s] of g.students.entries()) {
      await db.run("INSERT INTO quiz_attempts (id, lesson_id, token, full_name, name_key, status, created_at, finished_at, layout, answers, result, student_id) VALUES (?, 'js/14', ?, 'x', 'x', 'done', ?, ?, '{}', '{}', ?, ?)",
        ['w' + k, 'tw' + k, Date.now() - 3 * 864e5, Date.now() - 3 * 864e5, JSON.stringify({ items: BANK.lessons[0].questions.map((q) => ({ id: q.id, correct: false })) }), s.id]);
    }
    // страница урока JS #15: разминка для группы
    let w = (await call('GET', `/api/teacher/lessons/js/15/warmup?group=${g.id}`)).data;
    assert.equal(w.locked, false);
    assert.equal(w.picks.length, 1, 'один пройденный урок с тестом — один вопрос (не больше одного на урок)');
    assert.equal(w.picks[0].lesson, 'js/14');
    assert.match(w.picks[0].reason, /не освоили 2 из 2/);
    assert.ok(BANK.lessons[0].questions.find((q) => q.id === w.picks[0].qid && (!Array.isArray(q.correct) || q.correct.length === 1)), 'только с одним верным ответом');
    // «другой вопрос»
    const before = w.picks[0].qid;
    w = (await call('POST', '/api/teacher/lessons/js/15/warmup', { group: g.id, action: 'replace', qid: 'js/14:' + before })).data;
    assert.notEqual(w.picks[0]?.qid, before);
    // слайды по ссылке группы: ученик (урок ещё не начался) — без ответа; преподаватель — с ответом и причиной
    const code = (await call('POST', '/api/live/create', { lesson: 'js/15', group: g.id })).data.code;
    const stud = await (await fetch(server.address ? `http://localhost:${server.address().port}/api/slides/js/15.js?k=${code}` : '')).text();
    assert.match(stud, /разминка · по ошибкам группы/);
    assert.match(stud, /"correct":-1/); assert.doesNotMatch(stud, /Почему этот вопрос/);
    const teach = (await call('GET', `/api/slides/js/15.js?k=${code}`)).data;
    assert.match(String(teach), /Почему этот вопрос: не освоили 2 из 2/);
    // 02.01: в банке верный вариант почти всегда первый, и порядок из банка выдавал ответ в исходнике страницы. Порядок свой у каждого
    // набора и один у учителя и учеников; набор, закреплённый раньше (без order), остаётся как был: на него записаны голоса
    const added = (t) => JSON.parse(/var add=(\[.*?\]);var at=/.exec(String(t))[1])[0];
    const p0 = w.picks[0] || (await call('GET', `/api/teacher/lessons/js/15/warmup?group=${g.id}`)).data.picks[0], q0 = BANK.lessons[0].questions.find((q) => q.id === p0.qid);
    assert.deepEqual([...p0.order].sort(), q0.options.map((_, i) => i), 'порядок вариантов закреплён вместе с вопросом');
    assert.deepEqual(added(stud).choices, p0.order.map((i) => q0.options[i]));
    assert.deepEqual(added(teach).choices, added(stud).choices);
    assert.equal(added(teach).choices[added(teach).correct], q0.options[[q0.correct].flat()[0]], 'верный вариант учителя тот же');
    assert.deepEqual(slidesOf([{ ...p0, order: undefined }], { withAnswers: true })[0].choices, q0.options);
    // «Вести урок» — набор закреплён; менять нельзя
    await call('POST', `/api/live/${code}/go`, { state: { slide: 0 } });
    const m = await db.get('SELECT id FROM class_meetings WHERE room_code = ?', [code]);
    assert.equal((await call('POST', '/api/teacher/lessons/js/15/warmup', { group: g.id, action: 'refresh' })).status, 200, 'черновик можно, урок уже по закреплённому');
    const locked = await db.get('SELECT picks FROM warmup_picks WHERE meeting_id = ?', [m.id]);
    assert.deepEqual(JSON.parse(locked.picks).map((x) => x.qid), w.picks.map((x) => x.qid));
    // план занятия: вопрос разминки вставлен после авторской разминки — дальше номера сдвинуты на 1
    const base = lessonPlan('js/15'), plan = await planFor('js/15', m.id);
    assert.equal(plan.slides.length, base.slides.length + 1);
    const at = base.slides.reduce((a, s, i) => (s.part === 'Разминка' ? i + 1 : a), 1);
    assert.equal(plan.slides[at].warmup, true);
    assert.equal(plan.slides[at + 1].title, base.slides[at].title);
  } finally { server.close(); }
});

// 27.12: учитель открыл презентацию, потом на странице урока нажал «другой вопрос» и начал урок в прежней вкладке:
// за уроком закреплён новый вопрос, у учителя на экране старый. «Начать» отвечает, какой набор закреплён, — презентация сверяет
test('разминка: «Начать урок» сообщает закреплённый набор — тот же ключ, что в слайдах учеников', async () => {
  const { call, server } = await startServer();
  try {
    await call('POST', '/api/teacher/login', { password: 'secret' });
    const g = (await call('POST', '/api/teacher/groups', { title: 'Разминка ключ', students: 'Асанова Алина', position: 'js/15' })).data;
    const db = await getDb();
    await db.run("INSERT INTO quiz_attempts (id, lesson_id, token, full_name, name_key, status, created_at, finished_at, layout, answers, result, student_id) VALUES ('wk1', 'js/14', 'twk1', 'x', 'x', 'done', ?, ?, '{}', '{}', ?, ?)",
      [Date.now() - 3 * 864e5, Date.now() - 3 * 864e5, JSON.stringify({ items: BANK.lessons[0].questions.map((q) => ({ id: q.id, correct: false })) }), g.students[0].id]);
    const code = (await call('POST', '/api/live/create', { lesson: 'js/15', group: g.id })).data.code;
    const key = async () => /L\.warmupKey="([^"]*)"/.exec(String((await call('GET', `/api/slides/js/15.js?k=${code}`)).data))?.[1] || '';
    const opened = await key();
    assert.ok(opened);
    const qid = (await call('GET', `/api/teacher/lessons/js/15/warmup?group=${g.id}`)).data.picks[0];
    assert.equal((await call('POST', '/api/teacher/lessons/js/15/warmup', { group: g.id, action: 'remove', qid: qid.lesson + ':' + qid.qid })).data.picks.length, 0);
    const go = (await call('POST', `/api/live/${code}/go`, { state: { slide: 0, wk: opened } })).data;
    assert.equal(go.wk, await key(), 'ключ закреплённого набора');
    assert.notEqual(go.wk, opened, 'открытая раньше презентация устарела');
  } finally { server.close(); }
});
