// «Старт #1–2» в программе групп (27.11, Кирилл: «таких 3 занятия должно быть на первую неделю. И тоже считать в счёт курса»;
// «всё с базы данных в движок, с движка в LMS»). Список уроков группы — из движка, вводные занятия в нём есть: новая группа
// начинает со «Старт #1», по нему идут ссылка, трансляция и слайды, собранные движком. У групп, которые начали до вводных
// занятий (их «Старт» не отмечен), он считается пройденным: следующий урок у них не меняется.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { startServer } from './helpers.js';
import { getDb } from '../../server/db.js';

const lessonOf = (text) => { const ctx = { window: {} }; vm.runInNewContext(text, ctx, { timeout: 3000 }); return JSON.parse(JSON.stringify({ ...ctx.window.LESSON, views: undefined })); };

test('«Старт» в программе группы: новая группа начинает с него, трансляция по нему открывается; у старых групп ничего не сбивается', async () => {
  const { call, server } = await startServer();
  try {
    await call('POST', '/api/teacher/login', { password: 'secret' });

    // новая группа с первого занятия: следующий — «Старт #1», HTML&CSS и Git откроются после вводных
    const g = (await call('POST', '/api/teacher/groups', { title: 'Новенькие', students: 'Асанова Алина', position: 'start/01' }));
    assert.equal(g.status, 200, JSON.stringify(g.data));
    let p = (await call('GET', `/api/teacher/groups/${g.data.id}/program`)).data;
    assert.deepEqual(p.current.map((c) => [c.id, c.name]), [['start/01', 'Старт #1']]);
    assert.equal(p.total, 88, 'в счёт курса: 86 уроков и два вводных');

    // ссылка, трансляция и слайды «Старт #1»: презентацию собирает движок, у ученика тот же набор слайдов без ответов
    const room = await call('POST', '/api/live/create', { lesson: 'start/01', group: g.data.id });
    assert.equal(room.status, 200, JSON.stringify(room.data));
    assert.equal((await call('POST', `/api/live/${room.data.code}/go`, { state: { slide: 0 } })).status, 200);
    const T = lessonOf((await call('GET', `/api/slides/start/01.js?k=${room.data.code}`)).data);
    assert.deepEqual([T.kit, T.track, T.n], [true, 'start', 1]);
    assert.ok(T.slides.length > 10 && T.slides[0].type === 'cover');

    // вводные проведены: открывается HTML&CSS #1, Git — после HTML&CSS (28.11, Кирилл по снимку 18 группы: «почему два след урока?»)
    await call('POST', `/api/teacher/groups/${g.data.id}/program`, { done: 'start/01' });
    await call('POST', `/api/teacher/groups/${g.data.id}/program`, { done: 'start/02' });
    p = (await call('GET', `/api/teacher/groups/${g.data.id}/program`)).data;
    assert.deepEqual(p.current.map((c) => c.id), ['html/01'], 'один следующий урок');
    // HTML&CSS пройден целиком — следующий Git #1, и он один
    await call('POST', `/api/teacher/groups/${g.data.id}/program`, { track: 'html', count: 13 });
    p = (await call('GET', `/api/teacher/groups/${g.data.id}/program`)).data;
    assert.deepEqual(p.current.map((c) => c.id), ['git/01'], 'после HTML&CSS — Git');

    // группа, которая начала до вводных занятий: место задано раньше, отметок «Старт» у неё нет (как у групп на сайте)
    const old = (await call('POST', '/api/teacher/groups', { title: 'Старая', students: 'Беков Тимур', position: 'js/10' })).data;
    await (await getDb()).run("DELETE FROM group_lessons WHERE group_id = ? AND lesson_id LIKE 'start/%'", [old.id]);
    p = (await call('GET', `/api/teacher/groups/${old.id}/program`)).data;
    assert.deepEqual(p.current.map((c) => c.id), ['js/10'], 'следующий урок прежний');
    assert.equal(p.tracks.find((t) => t.id === 'start').done, 2, '«Старт» засчитан: группа ушла дальше');
    assert.equal((await call('POST', '/api/live/create', { lesson: 'start/01', group: old.id })).data.mode, 'closed', 'пройденный «Старт»: ссылка только для повторения');
  } finally { server.close(); }
});
