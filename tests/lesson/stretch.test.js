// Совмещение групп: первую растягивают на второй месяц HTML&CSS (27.11, Кирилл: «только в конце первого месяца первой группы
// становится ясно, будут ли её на 2 месяца растягивать… если группу совмещают, то первая заканчивает вместе со второй»;
// docs/STANDARD.md §2.9 «Растяжка», docs/SCENARIOS.md). Учитель в конце первого месяца отмечает у группы «Растянуть HTML&CSS»:
// после HTML&CSS #13 у неё уроки 14–25 (вторые занятия уроков 2–13), по ним идут ссылка, трансляция и слайды второго занятия.
// У группы без отметки программа прежняя.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { startServer } from './helpers.js';

const lessonOf = (text) => { const ctx = { window: {} }; vm.runInNewContext(text, ctx, { timeout: 3000 }); return JSON.parse(JSON.stringify({ ...ctx.window.LESSON, views: undefined })); };

test('растяжка: после HTML&CSS #13 у растянутой группы уроки 14–25, трансляция второго занятия; у обычной программа прежняя', async () => {
  const { call, server } = await startServer();
  const base = `http://localhost:${server.address().port}`;
  try {
    await call('POST', '/api/teacher/login', { password: 'secret' });
    const g = (await call('POST', '/api/teacher/groups', { title: 'Первая', students: 'Асанова Алина', position: 'html/13' })).data;
    const plain = (await call('POST', '/api/teacher/groups', { title: 'Обычная', students: 'Беков Тимур', position: 'html/13' })).data;

    // конец первого месяца: учитель растягивает первую группу
    let p = (await call('POST', `/api/teacher/groups/${g.id}/program`, { stretch: true })).data;
    assert.equal(p.stretch.on, true);
    assert.equal(p.stretch.add, 12, 'второй месяц: 12 занятий');
    assert.equal(p.tracks.find((t) => t.id === 'html').total, 25, 'HTML&CSS у растянутой группы: 13 + 12');

    // урок 13 проведён: следующий у растянутой — HTML&CSS #14, второе занятие урока 2
    await call('POST', `/api/teacher/groups/${g.id}/program`, { done: 'html/13' });
    p = (await call('GET', `/api/teacher/groups/${g.id}/program`)).data;
    const next = p.current.find((c) => c.track === 'html');
    assert.deepEqual([next.id, next.name, next.title], ['htmlx/02', 'HTML&CSS #14', 'Структура HTML-документа, второе занятие']);

    // у обычной группы после урока 13 HTML&CSS закончен, второго месяца нет
    await call('POST', `/api/teacher/groups/${plain.id}/program`, { done: 'html/13' });
    const q = (await call('GET', `/api/teacher/groups/${plain.id}/program`)).data;
    assert.equal(q.stretch.on, false);
    assert.equal(q.tracks.find((t) => t.id === 'html').total, 13);
    assert.ok(!q.current.some((c) => c.id.startsWith('htmlx/')), 'у обычной группы уроков 14–25 нет');
    assert.equal((await call('POST', '/api/live/create', { lesson: 'htmlx/02', group: plain.id })).status, 409, 'обычной группе второе занятие не открыть');

    // ссылка и трансляция второго занятия для растянутой группы; слайды — второе занятие урока 2 (дополнительные навыки)
    const room = await call('POST', '/api/live/create', { lesson: 'htmlx/02', group: g.id });
    assert.equal(room.status, 200, JSON.stringify(room.data));
    const go = await call('POST', `/api/live/${room.data.code}/go`, { state: { slide: 0 } });
    assert.equal(go.status, 200, JSON.stringify(go.data));
    const T = lessonOf((await call('GET', `/api/slides/htmlx/02.js?k=${room.data.code}`)).data);
    assert.deepEqual([T.kit, T.lid, T.no, T.track, T.n], [true, 'htmlx/02', 14, 'html', 2], 'страница второго занятия: свой урок для трансляции, номер 14, материалы урока 2');
    assert.ok(T.slides.length > 3 && T.slides.some((s) => s.type === 'task' || s.type === 'practice'));
    const S = lessonOf(await (await fetch(`${base}/api/slides/htmlx/02.js?k=${room.data.code}`)).text());
    assert.deepEqual(S.slides.map((s) => s.type), T.slides.map((s) => s.type), 'у ученика тот же набор слайдов');

    // из собранной презентации второго занятия (/kit/?l=html/02&part=extra) трансляция идёт как HTML&CSS #14 этой группы
    const fromKit = await call('POST', '/api/live/create', { lesson: 'html/02', group: g.id, kit: { part: 'extra' } });
    assert.equal(fromKit.status, 200, JSON.stringify(fromKit.data));
    assert.equal(fromKit.data.lesson, 'htmlx/02');

    // убрать растяжку можно, пока второй месяц не начали; после первого проведённого второго занятия — нет
    await call('POST', `/api/teacher/groups/${g.id}/program`, { done: 'htmlx/02' });
    const off = await call('POST', `/api/teacher/groups/${g.id}/program`, { stretch: false });
    assert.equal(off.status, 409);
    assert.match(off.data.error, /второй месяц уже идёт/);
  } finally { server.close(); }
});
