// Совмещение групп: первую растягивают на второй месяц HTML&CSS (27.11, Кирилл: «только в конце первого месяца первой группы
// становится ясно, будут ли её на 2 месяца растягивать… если группу совмещают, то первая заканчивает вместе со второй»;
// docs/STANDARD.md §2.9 «Растяжка», docs/SCENARIOS.md). Учитель в конце первого месяца отмечает у группы «Растянуть HTML&CSS»:
// после HTML&CSS #13 у неё уроки 14–26 (27.11: свои уроки второго месяца, а не вторые занятия; Кирилл: «идея со вторым занятием
// фигня»), по ним идут ссылка, трансляция и слайды урока. У группы без отметки программа прежняя.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { startServer } from './helpers.js';
import { bindDevice } from '../../server/services/groups.js';

const lessonOf = (text) => { const ctx = { window: {} }; vm.runInNewContext(text, ctx, { timeout: 3000 }); return JSON.parse(JSON.stringify({ ...ctx.window.LESSON, views: undefined })); };

test('растяжка: после HTML&CSS #13 у растянутой группы уроки 14–26, трансляция урока второго месяца; у обычной программа прежняя', async () => {
  const { call, server } = await startServer();
  const base = `http://localhost:${server.address().port}`;
  try {
    await call('POST', '/api/teacher/login', { password: 'secret' });
    const g = (await call('POST', '/api/teacher/groups', { title: 'Первая', students: 'Асанова Алина', position: 'html/13' })).data;
    const plain = (await call('POST', '/api/teacher/groups', { title: 'Обычная', students: 'Беков Тимур', position: 'html/13' })).data;

    // конец первого месяца: учитель растягивает первую группу
    let p = (await call('POST', `/api/teacher/groups/${g.id}/program`, { stretch: true })).data;
    assert.equal(p.stretch.on, true);
    assert.equal(p.stretch.add, 13, 'второй месяц: 13 уроков');
    assert.equal(p.tracks.find((t) => t.id === 'html').total, 26, 'HTML&CSS у растянутой группы: 13 + 13');

    // урок 13 проведён: следующий у растянутой — HTML&CSS #14, свой урок второго месяца
    await call('POST', `/api/teacher/groups/${g.id}/program`, { done: 'html/13' });
    p = (await call('GET', `/api/teacher/groups/${g.id}/program`)).data;
    const next = p.current.find((c) => c.track === 'html');
    assert.deepEqual([next.id, next.name, next.title], ['htmlx/14', 'HTML&CSS #14', 'План лендинга и разделы']);

    // у обычной группы после урока 13 HTML&CSS закончен, второго месяца нет
    await call('POST', `/api/teacher/groups/${plain.id}/program`, { done: 'html/13' });
    const q = (await call('GET', `/api/teacher/groups/${plain.id}/program`)).data;
    assert.equal(q.stretch.on, false);
    assert.equal(q.tracks.find((t) => t.id === 'html').total, 13);
    assert.ok(!q.current.some((c) => c.id.startsWith('htmlx/')), 'у обычной группы уроков 14–26 нет');
    assert.equal((await call('POST', '/api/live/create', { lesson: 'htmlx/14', group: plain.id })).status, 409, 'обычной группе урок второго месяца не открыть');

    // ссылка и трансляция урока второго месяца для растянутой группы; слайды урока HTML&CSS #14
    const room = await call('POST', '/api/live/create', { lesson: 'htmlx/14', group: g.id });
    assert.equal(room.status, 200, JSON.stringify(room.data));
    const go = await call('POST', `/api/live/${room.data.code}/go`, { state: { slide: 0 } });
    assert.equal(go.status, 200, JSON.stringify(go.data));
    const T = lessonOf((await call('GET', `/api/slides/htmlx/14.js?k=${room.data.code}`)).data);
    // 27.11: у #14 своя презентация (course/htmlx/14/lesson.js), её и отдаёт сервер, как у HTML #1–13; без неё слайды собирал бы движок
    assert.deepEqual([!!T.kit, T.lid, T.track, T.n, T.title], [false, 'htmlx/14', 'html', 14, 'План лендинга и разделы'], 'урок второго месяца: своя презентация, свой адрес для трансляции, номер 14');
    assert.ok(T.slides.length > 3 && T.slides.some((s) => s.type === 'task' || s.type === 'practice'));
    await bindDevice(g.students[0].id, g.id, 'st-dev'); // с 23.12 урок открывается с устройства ученика
    const S = lessonOf(await (await fetch(`${base}/api/slides/htmlx/14.js?k=${room.data.code}`, { headers: { cookie: 'mlp_dev=st-dev' } })).text());
    assert.deepEqual(S.slides.map((s) => s.type), T.slides.map((s) => s.type), 'у ученика тот же набор слайдов');

    // убрать растяжку можно, пока второй месяц не начали; после первого проведённого урока второго месяца — нет
    await call('POST', `/api/teacher/groups/${g.id}/program`, { done: 'htmlx/14' });
    const off = await call('POST', `/api/teacher/groups/${g.id}/program`, { stretch: false });
    assert.equal(off.status, 409);
    assert.match(off.data.error, /второй месяц уже идёт/);
  } finally { server.close(); }
});
