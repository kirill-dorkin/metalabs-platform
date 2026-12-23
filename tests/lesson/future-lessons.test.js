// Тест урока, который группа ещё не проходила, не делает урок долгом (22.12, найдено проверкой: у ученицы, сдавшей тесты всех уроков,
// набралось 59 долгов, в том числе по HTML&CSS #14–#26, которых на карте её группы нет). Открыть такой тест легко: кнопка «Тест урока»
// на итоговом слайде любой презентации. Долгами, оценками и «тестов сдано» становятся только уроки, которые группа уже проходила
// (проведён или отмечен пройденным) и которые есть на карте курса группы. Сдал тест урока впрок — не долг; урок пройдут — засчитается
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startServer, BANK } from './helpers.js';
import { setBankForTests } from '../../engine/lessons.js';
import { getDb } from '../../server/db.js';
import * as program from '../../server/services/program.js';
import * as summary from '../../server/services/summary.js';
import { setWorkSince } from '../../server/services/work.js';

const copy = (id, track, n) => ({ ...BANK.lessons[0], id, track, n, title: id });

test('тест урока впрок (будущий урок и урок не с карты группы): не долг, не «тестов сдано», не столбец журнала', async () => {
  setBankForTests({ ...BANK, lessons: [BANK.lessons[0], copy('js/20', 'js', 20), copy('htmlx/14', 'htmlx', 14)] });
  const { call, server } = await startServer();
  try {
    setWorkSince(0);
    await call('POST', '/api/teacher/login', { password: 'secret' });
    const g = (await call('POST', '/api/teacher/groups', { title: 'Впрок', students: 'Асанова Алина\nБеков Тимур', position: 'js/15' })).data;
    const db = await getDb();
    const alina = (await db.get("SELECT id FROM students WHERE group_id = ? AND full_name = 'Асанова Алина'", [g.id])).id;
    const token = (await summary.reportLink(alina)).token;
    // группа прошла js/14 (место в программе js/15); Алина сдаёт тесты js/14 и впрок js/20 и htmlx/14 (второе занятие растянутой группы)
    for (const id of ['js/14', 'js/20', 'htmlx/14']) {
      const s = await call('POST', '/api/lesson/start', { lessonId: id, me: token, device: 'fl-dev' });
      assert.equal(s.status, 200, id + ': ' + JSON.stringify(s.data));
      const tk = { 'x-attempt-token': s.data.token };
      for (const q of (await call('GET', '/api/lesson/state', undefined, tk)).data.questions) {
        const orig = BANK.lessons[0].questions.find((x) => x.id === q.id);
        await call('PUT', '/api/lesson/answer', { id: q.id, choice: [].concat(orig.correct).map((i) => q.options.indexOf(orig.options[i])) }, tk);
      }
      await call('POST', '/api/lesson/finish', {}, tk);
    }
    assert.ok((await program.program(g.id)).tracks.find((t) => t.id === 'js').lessons.find((l) => l.id === 'js/14').done, 'js/14 группа прошла');

    const cab = (await call('GET', `/api/me/${token}/cabinet`)).data;
    const ids = cab.lessons.map((l) => l.lessonId);
    assert.ok(ids.includes('js/14'), 'пройденный урок на месте: ' + ids);
    assert.ok(!ids.includes('js/20'), 'будущий урок — не урок кабинета (не долг ДЗ, не задание): ' + ids);
    assert.ok(!ids.includes('htmlx/14'), 'урока нет на карте группы — его нет и в кабинете: ' + ids);
    assert.equal(cab.progress.lessons, 1, '«тестов сдано … из N»: N — только пройденные группой');
    assert.equal(cab.progress.passed, 1);
    assert.ok(!cab.grades.recommend.some((r) => /#20|htmlx/i.test(JSON.stringify(r))), 'и в рекомендациях их нет: ' + JSON.stringify(cab.grades));

    // журнал учителя: столбцы — уроки группы; у Бекова будущий урок не долг
    const j = (await call('GET', `/api/teacher/groups/${g.id}`)).data.journal;
    assert.deepEqual(j.columns.filter((c) => !c.exam).map((c) => c.id), ['js/14']);
    assert.equal(j.rows.find((r) => r.name === 'Беков Тимур').lessons, 1);
  } finally { server.close(); setBankForTests(BANK); }
});
