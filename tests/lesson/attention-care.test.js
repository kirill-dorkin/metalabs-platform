// «Нужно внимание» (19.11, Кирилл: плашка «Нужно внимание 20 — Айтимбеков Адилет, Байдалиева Алия и ещё 18» не объясняет,
// в чём проблема у каждого). Сценарий — docs/SCENARIOS.md «Нужно внимание: причина, заметка, отложить, написать»:
// после урока ученика не было → в списке причина словами и готовые тексты ученику и родителю; преподаватель пишет заметку
// «улетел в Россию» и откладывает на неделю → ученик уходит из списка (и из цифры на карточке) в «Отложены» с заметкой;
// «Вернуть в список» → снова в списке, заметка осталась.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startServer } from './helpers.js';
import * as att from '../../server/services/attendance.js';
import { getDb } from '../../server/db.js';

const MIN = 60_000, DAY = 864e5;

test('нужно внимание: причина словами, тексты ученику и родителю, заметка и «отложить», вернуть в список', async () => {
  const { call, server } = await startServer();
  try {
    await call('POST', '/api/teacher/login', { password: 'secret' });
    const g = (await call('POST', '/api/teacher/groups', { title: 'Внимание 15', students: 'Асанова Алина\nБекова Айпери', position: 'js/14' })).data;
    const st = Object.fromEntries(g.students.map((s) => [s.lastName, s]));
    // анкета: у Бековой — номер родителя
    await (await getDb()).run('UPDATE students SET parent_phone = ?, parent_name = ?, enrolled_at = ? WHERE id = ?', ['996700111222', 'Гульнара', Date.now(), st['Бекова'].id]);
    // урок: Асанова была, Бековой не было
    const code = (await call('POST', '/api/live/create', { lesson: 'js/14', group: g.id })).data.code;
    await call('POST', `/api/live/${code}/go`, { state: { slide: 0 } });
    const t0 = Date.now();
    for (let t = 0; t <= 40 * MIN; t += 30_000) {
      if (t % MIN === 0) await att.teacherSeen(code, '10.0.0.1', t0 + t);
      await att.beat(code, { device: 'd-as', pin: st['Асанова'].pin, visible: true }, '10.0.0.1', t0 + t);
    }
    await att.teacherStop(code, t0 + 40 * MIN);

    let a = (await call('GET', `/api/teacher/groups/${g.id}/analytics`)).data;
    const bek = a.attention.find((x) => x.name === 'Бекова Айпери');
    assert.ok(bek, 'Бековой не было — она в списке');
    assert.ok(bek.reasons.some((r) => /присутствие 0%/.test(r)), bek.reasons.join(' / '));
    assert.ok(bek.reasons.every((r) => !/пропустил |не прошёл/.test(r)), 'слова без рода: в группе и девочки');
    assert.equal(bek.parentPhone, '996700111222');
    assert.match(bek.texts.student, /^Айпери, здравствуйте! .*присутствие 0%/);
    assert.match(bek.texts.parent, /^Здравствуйте, Гульнара! .*Бекова Айпери.*присутствие 0%/);
    assert.ok(!a.attention.some((x) => x.name === 'Асанова Алина'));
    assert.deepEqual(a.snoozed, []);

    // заметка и «не беспокоить неделю»
    const r = await call('PUT', `/api/teacher/students/${st['Бекова'].id}/care`, { note: 'Улетела в Россию, пока не может  ', until: Date.now() + 7 * DAY });
    assert.equal(r.status, 200);
    assert.equal(r.data.careNote, 'Улетела в Россию, пока не может');
    a = (await call('GET', `/api/teacher/groups/${g.id}/analytics`)).data;
    assert.equal(a.attention.length, 0, 'отложенная — не в списке');
    assert.equal(a.snoozed.length, 1);
    assert.equal(a.snoozed[0].note, 'Улетела в Россию, пока не может');
    assert.equal((await call('GET', '/api/teacher/groups-overview')).data.find((x) => x.id === g.id).attention, 0, 'и не в цифре на карточке группы');
    // страница ученика — причины видны и у отложенного
    assert.ok((await call('GET', `/api/teacher/students/${st['Бекова'].id}/report`)).data.attention.length);

    // ошибки ввода
    assert.equal((await call('PUT', `/api/teacher/students/${st['Бекова'].id}/care`, { note: 'я'.repeat(501) })).status, 400);
    assert.equal((await call('PUT', `/api/teacher/students/${st['Бекова'].id}/care`, { until: Date.now() + 800 * DAY })).status, 400);
    assert.equal((await call('PUT', '/api/teacher/students/нет-такого/care', { note: 'x' })).status, 404);

    // «Вернуть в список» — заметка остаётся
    await call('PUT', `/api/teacher/students/${st['Бекова'].id}/care`, { until: 0 });
    a = (await call('GET', `/api/teacher/groups/${g.id}/analytics`)).data;
    assert.equal(a.attention.length, 1);
    assert.equal(a.attention[0].note, 'Улетела в Россию, пока не может');
  } finally { server.close(); }
});
