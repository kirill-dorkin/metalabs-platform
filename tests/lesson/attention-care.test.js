// «Нужно внимание» (19.11, Кирилл: плашка «Нужно внимание 20 — Айтимбеков Адилет, Байдалиева Алия и ещё 18» не объясняет,
// в чём проблема у каждого). Сценарий — docs/SCENARIOS.md «Нужно внимание: причина, заметка, отложить, написать»:
// после урока ученика не было → в списке причина словами и готовые тексты ученику и родителю; преподаватель пишет заметку
// «улетел в Россию» и откладывает на неделю → ученик уходит из списка (и из цифры на карточке) в «Отложены» с заметкой;
// «Вернуть в список» → снова в списке, заметка осталась.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startServer } from './helpers.js';
import * as att from '../../server/services/attendance.js';
import * as live from '../../server/services/live.js';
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

// 20.11 (Кирилл: «Нужно внимание: 34» из 35 — сигнал ничего не значит): одна слабая причина — не в списке, а в карточке ученика;
// пропуски подряд — в списке
test('нужно внимание — только серьёзное: присутствие 67% одно — «на заметке», 2 пропуска подряд — в списке', async () => {
  const { call, server } = await startServer();
  try {
    await call('POST', '/api/teacher/login', { password: 'secret' });
    const g = (await call('POST', '/api/teacher/groups', { title: 'Порог 15', students: 'Слабова Сауле\nПропускова Пери\nХорошева Хадича', position: 'js/14' })).data;
    const st = Object.fromEntries(g.students.map((s) => [s.lastName, s]));
    const t0 = Date.now() - 3 * DAY;
    // ученики в группе с начала — иначе прошлые занятия им не засчитываются (вписан позже — без долгов)
    await (await getDb()).run('UPDATE students SET created_at = ? WHERE group_id = ?', [t0 - DAY, g.id]);
    await (await getDb()).run('UPDATE study_groups SET created_at = ? WHERE id = ?', [t0 - DAY, g.id]);
    for (let k = 0; k < 3; k++) {
      const code = (await call('POST', '/api/live/create', { lesson: 'js/14', group: g.id })).data.code;
      const t1 = t0 + k * DAY;
      await live.go(code, { slide: 0 });
      await att.teacherStart(code, '10.0.0.1', t1); // занятие — в прошлом, по дню на каждое
      const here = ['Хорошева', ...(k > 0 ? ['Слабова'] : []), ...(k === 0 ? ['Пропускова'] : [])]; // Слабова пропустила первое, Пропускова — два последних
      for (let t = 0; t <= 40 * MIN; t += 30_000) {
        if (t % MIN === 0) await att.teacherSeen(code, '10.0.0.1', t1 + t);
        for (const n of here) await att.beat(code, { device: 'd-' + n, pin: st[n].pin, visible: true }, '10.0.0.1', t1 + t);
      }
      await att.teacherStop(code, t1 + 40 * MIN);
    }
    const a = (await call('GET', `/api/teacher/groups/${g.id}/analytics`)).data;
    const names = a.attention.map((x) => x.name);
    assert.ok(names.includes('Пропускова Пери'), 'два пропуска подряд — в списке: ' + names);
    assert.ok(!names.includes('Слабова Сауле'), 'присутствие 67% одно — не в списке');
    assert.ok(!names.includes('Хорошева Хадича'));
    const rep = (await call('GET', `/api/teacher/students/${st['Слабова'].id}/report`)).data;
    assert.ok(rep.attention.some((r) => /присутствие 67%/.test(r)), 'в карточке ученика причина видна: ' + rep.attention);
  } finally { server.close(); }
});

// 21.11 (Кирилл: «Нужно внимание: 73 из 94»): 1) короткие трансляции (проверка дома, сначала открыли не тот урок на 4 минуты) ставили
// всей группе «не был» — два таких подряд = «пропущено 2 занятия подряд» почти у всех; уроком они не считаются и в программе
// (урок проведён — от 15 минут), значит и в посещаемости не считаются. 2) «две проблемы сразу» — это посещаемость И учёба
// (Balfanz и др., 2007), а не тесты и практика: обе — учёба. Ходит на все уроки, но не сделал ДЗ на платформе — «на заметке».
test('нужно внимание: короткие проверочные трансляции — не пропуски; тесты и практика без пропусков — не в списке', async () => {
  const { call, server } = await startServer();
  try {
    await call('POST', '/api/teacher/login', { password: 'secret' });
    const g = (await call('POST', '/api/teacher/groups', { title: 'Ходят 16', students: 'Ходит Хадича\nДомашкина Динара', position: 'js/13' })).data;
    const st = Object.fromEntries(g.students.map((s) => [s.lastName, s]));
    const t0 = Date.now() - 5 * DAY;
    await (await getDb()).run('UPDATE students SET created_at = ? WHERE group_id = ?', [t0 - DAY, g.id]);
    await (await getDb()).run('UPDATE study_groups SET created_at = ? WHERE id = ?', [t0 - DAY, g.id]);
    await (await getDb()).run('UPDATE group_lessons SET at = ? WHERE group_id = ?', [t0 - DAY, g.id]); // позиция «с js/13» — до занятий
    const lesson = async (id, t1, mins, here) => {
      const code = (await call('POST', '/api/live/create', { lesson: id, group: g.id })).data.code;
      await live.go(code, { slide: 0 });
      await att.teacherStart(code, '10.0.0.1', t1);
      for (let t = 0; t <= mins * MIN; t += 30_000) {
        if (t % MIN === 0) await att.teacherSeen(code, '10.0.0.1', t1 + t);
        for (const n of here) await att.beat(code, { device: 'd-' + n, pin: st[n].pin, visible: true }, '10.0.0.1', t1 + t);
      }
      await att.teacherStop(code, t1 + mins * MIN);
    };
    // два настоящих урока — обе были (тестов и практики на платформе не делали); в первый день сначала открыли не тот урок на 4 минуты
    await lesson('js/12', t0 - 10 * MIN, 4, []);
    await lesson('js/13', t0, 40, ['Ходит', 'Домашкина']);
    await lesson('js/14', t0 + 2 * DAY, 40, ['Ходит', 'Домашкина']);
    // потом две проверки дома по 3 минуты — никого
    await lesson('js/14', t0 + 3 * DAY, 3, []);
    await lesson('js/14', t0 + 4 * DAY, 3, []);
    const a = (await call('GET', `/api/teacher/groups/${g.id}/analytics`)).data;
    assert.deepEqual(a.attention.map((x) => x.name), [], 'никто не пропускал настоящих уроков: ' + a.attention.map((x) => x.name + ': ' + x.reasons.join('; ')).join(' | '));
    assert.equal(a.attendance.presence, 100, 'короткие трансляции — не занятия и в присутствии группы');
    // долги по учёбе видны в карточке ученика («на заметке»)
    const rep = (await call('GET', `/api/teacher/students/${st['Домашкина'].id}/report`)).data;
    assert.ok(rep.attention.some((r) => /не пройдены тесты|не сдана практика/.test(r)), 'причина в карточке: ' + rep.attention);
  } finally { server.close(); }
});
