// Трансляция по презентации, собранной движком (26.11, Кирилл: «нравится, но нужно, чтобы и трансляцию я мог по этой
// презентации вести»; docs/SCENARIOS.md). Учитель на /kit/?l=ts/01 → «Трансляция» → группа: сервер собирает презентацию под
// группу и хранит её в трансляции. По ссылке трансляции /ts/01/?live=<код> учитель получает её целиком, ученик — тот же набор
// слайдов без ответов (номера слайдов совпадают, ученик следует за учителем). Запуск из обычной презентации возвращает обычную.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { startServer } from './helpers.js';
import { bindDevice } from '../../server/services/groups.js';

// данные из песочницы — в обычные объекты (у массивов из песочницы свой прототип, строгое сравнение их не совпадёт)
const slidesOf = (text) => { const ctx = { window: {} }; vm.runInNewContext(text, ctx, { timeout: 3000 }); return JSON.parse(JSON.stringify({ ...ctx.window.LESSON, views: undefined })); };

test('трансляция по собранной презентации: у учителя и ученика один набор слайдов, у ученика без ответов', async () => {
  const { call, server } = await startServer();
  const base = `http://localhost:${server.address().port}`;
  const student = async (path) => (await fetch(base + path)).text();
  try {
    await call('POST', '/api/teacher/login', { password: 'secret' });
    const g = (await call('POST', '/api/teacher/groups', { title: 'Группа 15', position: 'ts/01', students: 'Асанова Алина\nБеков Тимур' })).data;
    const room = (await call('POST', '/api/live/create', { lesson: 'ts/01', group: g.id, kit: {} }));
    assert.equal(room.status, 200, JSON.stringify(room.data));
    assert.equal(room.data.kit, true, 'трансляция запомнила собранную презентацию');
    const code = room.data.code;

    const teacherText = (await call('GET', `/api/slides/ts/01.js?k=${code}`)).data;
    const T = slidesOf(teacherText);
    assert.equal(T.kit, true, 'учителю по ссылке трансляции — собранная презентация');
    assert.ok(T.slides.some((s) => s.type === 'task' && s.big), 'в ней слайд теста урока с большим кодом');

    await bindDevice(g.students[0].id, g.id, 'kl-dev'); // с 23.12 урок открывается с устройства ученика
    const studentText = await (await fetch(`${base}/api/slides/ts/01.js?k=${code}`, { headers: { cookie: 'mlp_dev=kl-dev' } })).text();
    const S = slidesOf(studentText);
    assert.equal(S.kit, true, 'ученику — та же собранная презентация');
    assert.deepEqual(S.slides.map((s) => s.type), T.slides.map((s) => s.type), 'набор и порядок слайдов совпадают: ученик следует за учителем по номеру');
    assert.equal(S.LESSON_ACCESS, undefined);
    const quizT = T.slides.filter((s) => s.type === 'quiz'), quizS = S.slides.filter((s) => s.type === 'quiz');
    assert.ok(quizT.length && quizT.every((q) => q.correct >= 0), 'у учителя верные ответы есть');
    assert.ok(quizS.every((q) => q.correct === -1 && !q.explain), 'у ученика во время объяснения ответов и разборов нет');
    assert.ok(S.slides.every((s) => !s.notes), 'заметок учителя у ученика нет');

    // запуск из обычной презентации (kit: null) возвращает обычную; ссылка из кабинета без поля kit ничего не меняет
    await call('POST', '/api/live/create', { lesson: 'ts/01', group: g.id });
    assert.equal(slidesOf((await call('GET', `/api/slides/ts/01.js?k=${code}`)).data).kit, true, 'ссылка из кабинета не сбросила собранную презентацию');
    await call('POST', '/api/live/create', { lesson: 'ts/01', group: g.id, kit: null });
    assert.equal(slidesOf((await call('GET', `/api/slides/ts/01.js?k=${code}`)).data).kit, undefined, 'запуск из обычной презентации — обычная презентация');
  } finally { server.close(); }
});
