// Программа группы: у каждой группы своя линия прогресса. Урок проведён — сам (трансляция ≥ 25 минут) или отметкой.
// Защита на сервере: не тот урок группе не создать и не начать; итоговый — только по пройденному блоку; аналитика.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startServer } from './helpers.js';
import * as att from '../../server/services/attendance.js';

const MIN = 60_000;

test('программа группы: место задаётся один раз, дальше урок «проведён» сам; не тот урок — невозможно', async () => {
  const { call, server } = await startServer();
  try {
    await call('POST', '/api/teacher/login', { password: 'secret' });
    // группа без места в программе: ни ссылки, ни трансляции
    const g0 = (await call('POST', '/api/teacher/groups', { title: 'Прогр 0', students: 'Асанова Алина' })).data;
    let r = await call('POST', '/api/live/create', { lesson: 'html/01', group: g0.id });
    assert.equal(r.status, 409);
    assert.match(r.data.error, /Прогр 0: место в программе ещё не задано/);

    // 16 группа: «сейчас на JS #10» (до этого — HTML, Git и JS 1–9 пройдены до платформы)
    const g = (await call('POST', '/api/teacher/groups', { title: 'Прогр 16', students: 'Беков Тимур\nИванова Айпери', position: 'js/10' })).data;
    let p = (await call('GET', `/api/teacher/groups/${g.id}/program`)).data;
    assert.equal(p.set, true);
    assert.deepEqual(p.current.map((c) => c.id), ['js/10']);
    assert.equal(p.tracks.find((t) => t.id === 'js').done, 9);
    assert.equal(p.blocks[0].complete, true);

    // ссылка: следующий урок и один после него — можно; дальше, назад и другое направление — нет
    assert.equal((await call('POST', '/api/live/create', { lesson: 'js/10', group: g.id })).status, 200);
    const soon = await call('POST', '/api/live/create', { lesson: 'js/11', group: g.id });
    assert.equal(soon.status, 200, 'следующий после следующего — подготовить ссылку заранее');
    r = await call('POST', '/api/live/create', { lesson: 'js/12', group: g.id });
    assert.equal(r.status, 409); assert.match(r.data.error, /Прогр 16: рано — сейчас у группы JavaScript #10/);
    r = await call('POST', '/api/live/create', { lesson: 'react/01', group: g.id });
    assert.equal(r.status, 409); assert.match(r.data.error, /до этого направления группа ещё не дошла/);
    r = await call('POST', '/api/live/create', { lesson: 'html/05', group: g.id });
    assert.equal(r.status, 200, 'пройденный урок: ссылка нужна для теста');

    // трансляция: «JS #11» до JS #10 — не начнётся; пройденный давно — тоже
    r = await call('POST', `/api/live/${soon.data.code}/go`, { state: { slide: 0 } });
    assert.equal(r.status, 409); assert.match(r.data.error, /после JavaScript #10/);
    const oldRoom = (await call('POST', '/api/live/create', { lesson: 'html/05', group: g.id })).data.code;
    r = await call('POST', `/api/live/${oldRoom}/go`, { state: { slide: 0 } });
    assert.equal(r.status, 409); assert.match(r.data.error, /уже пройден/);

    // JS #10: 30 минут трансляции → проведён сам; следующий — JS #11
    const room10 = (await call('POST', '/api/live/create', { lesson: 'js/10', group: g.id })).data.code;
    assert.equal((await call('POST', `/api/live/${room10}/go`, { state: { slide: 0 } })).status, 200);
    const t0 = Date.now();
    for (let t = MIN; t <= 30 * MIN; t += MIN) await att.teacherSeen(room10, '10.0.0.1', t0 + t);
    await att.teacherStop(room10, t0 + 30 * MIN);
    p = (await call('GET', `/api/teacher/groups/${g.id}/program`)).data;
    const js = p.tracks.find((t) => t.id === 'js');
    assert.equal(js.done, 10);
    assert.equal(js.lessons[9].source, 'meeting');
    assert.deepEqual(p.current.map((c) => c.id), ['js/11']);
    // теперь JS #11 начинается; JS #10 можно продолжить (не уложились в одно занятие)
    assert.equal((await call('POST', `/api/live/${soon.data.code}/go`, { state: { slide: 0 } })).status, 200);
    assert.equal((await call('POST', `/api/live/${room10}/go`, { state: { slide: 0 } })).status, 200, 'продолжение последнего проведённого');

    // короткое занятие (10 минут) урок не закрывает
    const g2 = (await call('POST', '/api/teacher/groups', { title: 'Прогр 17', students: 'Касымов Эрлан', position: 'html/12' })).data;
    const room12 = (await call('POST', '/api/live/create', { lesson: 'html/12', group: g2.id })).data.code;
    await call('POST', `/api/live/${room12}/go`, { state: { slide: 0 } });
    const t1 = Date.now();
    for (let t = MIN; t <= 10 * MIN; t += MIN) await att.teacherSeen(room12, '10.0.0.1', t1 + t);
    await att.teacherStop(room12, t1 + 10 * MIN);
    p = (await call('GET', `/api/teacher/groups/${g2.id}/program`)).data;
    // 28.11 (Кирилл по снимку 18 группы: «почему два след урока?»): Git после HTML&CSS, как шли группы на деле — следующий один
    assert.deepEqual(p.current.map((c) => c.id), ['html/12'], 'у группы один следующий урок: Git ждёт конца HTML&CSS');
    assert.equal(p.tracks.find((t) => t.id === 'git').status, 'locked');

    // «провели без трансляции» — только следующий урок
    r = await call('POST', `/api/teacher/groups/${g2.id}/program`, { done: 'html/13' });
    assert.equal(r.status, 409);
    r = await call('POST', `/api/teacher/groups/${g2.id}/program`, { done: 'html/12' });
    assert.equal(r.status, 200);
    assert.equal(r.data.tracks.find((t) => t.id === 'html').done, 12);

    // правка направления: Git пройдено 2 урока
    r = await call('POST', `/api/teacher/groups/${g2.id}/program`, { track: 'git', count: 2 });
    assert.equal(r.data.tracks.find((t) => t.id === 'git').done, 2);
    assert.equal((await call('POST', `/api/teacher/groups/${g2.id}/program`, { track: 'git', count: 9 })).status, 400);

    // итоговые тесты HTML&CSS и Git — отдельно (20.11): каждый после своих уроков; 16 — можно, но одно открытое на тест
    r = await call('POST', '/api/teacher/sessions', { groupId: g2.id, block: 'html' });
    assert.equal(r.status, 409); assert.match(r.data.error, /«HTML&CSS» ещё не пройден — HTML&CSS 12 из 13\./);
    r = await call('POST', '/api/teacher/sessions', { groupId: g2.id, block: 'git' });
    assert.equal(r.status, 409); assert.match(r.data.error, /«Git & GitHub» ещё не пройден — Git & GitHub 2 из 4\./);
    assert.equal((await call('POST', '/api/teacher/sessions', { groupId: g.id, block: 'html' })).status, 200);
    assert.equal((await call('POST', '/api/teacher/sessions', { groupId: g.id, block: 'git' })).status, 200);
    r = await call('POST', '/api/teacher/sessions', { groupId: g.id, block: 'html' });
    assert.equal(r.status, 409); assert.match(r.data.error, /итоговое тестирование «HTML&CSS» уже открыто/);
    r = await call('POST', '/api/teacher/sessions', { groupId: g.id, block: 'b1' });
    assert.equal(r.status, 400, 'старый общий тест «Вёрстка и Git» — только для истории');
    r = await call('POST', '/api/teacher/sessions', { groupId: g.id, block: 'b2' });
    assert.equal(r.status, 400, 'старый общий тест «JavaScript и TypeScript» — только для истории');
    r = await call('POST', '/api/teacher/sessions', { groupId: g.id, block: 'js' });
    assert.equal(r.status, 409, 'JavaScript у 16 группы ещё идёт');

    // урок глазами групп — для страницы урока
    const view = (await call('GET', '/api/teacher/lessons/js/11/program')).data;
    const by = Object.fromEntries(view.map((x) => [x.title, x.state]));
    assert.equal(by['Прогр 16'], 'next');
    assert.equal(by['Прогр 17'], 'locked');
    assert.equal(by['Прогр 0'], 'unset');
  } finally { server.close(); }
});

// 14.12, Кирилл: «прошёл на уроке JavaScript #5 вместе с JavaScript #4… надо, чтобы можно было объединять темы, если учитель
// считает уместным». Сценарий docs/SCENARIOS.md «Две темы за одно занятие»
test('две темы за одно занятие: «Прошли вместе с прошлым уроком» засчитывает следующий урок тем же занятием', async () => {
  const { call, server } = await startServer();
  try {
    await call('POST', '/api/teacher/login', { password: 'secret' });
    const g = (await call('POST', '/api/teacher/groups', { title: 'Вместе 17', students: 'Асанова Алина', position: 'js/04' })).data;
    // объединить можно только с пройденным прошлым уроком: JS #4 ещё не проведён
    let r = await call('POST', `/api/teacher/groups/${g.id}/program`, { joined: 'js/04' });
    assert.equal(r.status, 409);
    assert.match(r.data.error, /JavaScript #3/, 'у JS #4 прошлый урок JS #3 пройден до платформы: объединять с ним нечего на этом занятии');
    // JS #4: 30 минут трансляции, на том же занятии разобрали и JS #5
    const room = (await call('POST', '/api/live/create', { lesson: 'js/04', group: g.id })).data.code;
    await call('POST', `/api/live/${room}/go`, { state: { slide: 0 } });
    const t0 = Date.now();
    for (let t = MIN; t <= 30 * MIN; t += MIN) await att.teacherSeen(room, '10.0.0.1', t0 + t);
    await att.teacherStop(room, t0 + 30 * MIN);
    r = await call('POST', `/api/teacher/groups/${g.id}/program`, { joined: 'js/06' });
    assert.equal(r.status, 409, 'только следующий урок группы');
    r = await call('POST', `/api/teacher/groups/${g.id}/program`, { joined: 'js/05' });
    assert.equal(r.status, 200);
    const js = r.data.tracks.find((t) => t.id === 'js');
    assert.deepEqual(r.data.current.map((c) => c.id), ['js/06'], 'следующий урок: Функции');
    assert.equal(js.lessons[4].source, 'joined');
    assert.equal(js.lessons[4].date, js.lessons[3].lastMeeting, 'дата: то самое занятие JS #4');
    // JS #6 начинается; повторно объединить JS #5 нельзя
    const room6 = (await call('POST', '/api/live/create', { lesson: 'js/06', group: g.id })).data.code;
    assert.equal((await call('POST', `/api/live/${room6}/go`, { state: { slide: 0 } })).status, 200);
    assert.equal((await call('POST', `/api/teacher/groups/${g.id}/program`, { joined: 'js/05' })).status, 409);
  } finally { server.close(); }
});

test('аналитика группы: темп, прогноз блока, присутствие, тесты, кому нужно внимание; сводка по группам', async () => {
  const { call, server } = await startServer();
  try {
    await call('POST', '/api/teacher/login', { password: 'secret' });
    const g = (await call('POST', '/api/teacher/groups', { title: 'Анлт 15', students: 'Асанова Алина\nБеков Тимур', position: 'js/14' })).data;
    const st = Object.fromEntries(g.students.map((s) => [s.lastName, s]));
    const code = (await call('POST', '/api/live/create', { lesson: 'js/14', group: g.id })).data.code;
    await call('POST', `/api/live/${code}/go`, { state: { slide: 0 } });
    const t0 = Date.now();
    for (let t = 0; t <= 40 * MIN; t += 30_000) {
      if (t % MIN === 0) await att.teacherSeen(code, '10.0.0.1', t0 + t);
      await att.beat(code, { device: 'd-as', pin: st['Асанова'].pin, visible: true }, '10.0.0.1', t0 + t);
    }
    await att.teacherStop(code, t0 + 40 * MIN);
    // тест урока: Асанова — прошла
    const s = (await call('POST', '/api/lesson/start', { lessonId: 'js/14', g: code, device: 'd-as' })).data;
    const q = (await call('GET', '/api/lesson/state', undefined, { 'x-attempt-token': s.token })).data;
    const bank = (await call('GET', '/api/teacher/lessons/js/14/bank')).data.questions;
    for (const qq of q.questions) {
      const b = bank.find((x) => x.id === qq.id), good = b.correct.map((k) => b.options[k]);
      await call('PUT', '/api/lesson/answer', { id: qq.id, choice: qq.options.map((o, k) => [o, k]).filter(([o]) => good.includes(o)).map(([, k]) => k) }, { 'x-attempt-token': s.token });
    }
    await call('POST', '/api/lesson/finish', undefined, { 'x-attempt-token': s.token });

    const a = (await call('GET', `/api/teacher/groups/${g.id}/analytics`)).data;
    assert.deepEqual(a.program.current.map((c) => c.id), ['js/15']);
    assert.equal(a.pace.recent, 1);
    assert.equal(a.forecast.block, 2);
    assert.equal(a.forecast.left, 16, 'JS 15–24 и TS 1–6');
    assert.equal(a.attendance.meetings.length, 1);
    assert.equal(a.attendance.meetings[0].here, 1);
    assert.equal(a.attendance.presence, 50);
    assert.equal(a.tests.lessons.length, 1, 'уроки до платформы в тесты не входят');
    assert.equal(a.tests.lessons[0].passed, 1);
    assert.equal(a.tests.passRate, 50);
    const bek = a.attention.find((x) => x.name === 'Беков Тимур');
    assert.ok(bek && bek.reasons.some((x) => /присутствие 0%/.test(x)), 'Беков не был — нужен присмотр');
    assert.equal(a.attention.some((x) => x.name === 'Асанова Алина'), false);

    const all = (await call('GET', '/api/teacher/groups-overview')).data;
    const mine = all.find((x) => x.id === g.id);
    assert.equal(mine.presence, 50);
    assert.equal(mine.current[0].name, 'JavaScript #15');
  } finally { server.close(); }
});
