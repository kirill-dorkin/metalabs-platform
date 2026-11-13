// Группы: список учеников → ссылка урока группы → тест из урока (выбор себя из списка) → результаты и журнал группы.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startServer } from './helpers.js';

const tok = (t) => ({ 'x-attempt-token': t });

test('группы: ссылка урока, тест по списку, результаты и журнал только своей группы', async () => {
  const { call, server } = await startServer();
  try {
    // до групп: ученица прошла тест по общей ссылке, и чужой ученик тоже
    const finishAs = async (fullName, extra = {}) => {
      const r = await call('POST', '/api/lesson/start', { lessonId: 'js/14', fullName, ...extra });
      assert.equal(r.status, 200, JSON.stringify(r.data));
      return (await call('POST', '/api/lesson/finish', undefined, tok(r.data.token))).data;
    };
    await finishAs('Иванова Айпери');
    await finishAs('Петров Пётр');

    assert.equal((await call('GET', '/api/teacher/groups')).status, 401);
    await call('POST', '/api/teacher/login', { password: 'secret' });

    let r = await call('POST', '/api/teacher/groups', { title: 'FS-16', roster: 'иванова айпери\nТокоев Нурлан Бакытович\n\nАсанова  Алина' });
    assert.equal(r.status, 200);
    const g = r.data;
    assert.deepEqual(g.roster, ['Иванова Айпери', 'Токоев Нурлан Бакытович', 'Асанова Алина']);
    assert.equal((await call('POST', '/api/teacher/groups', { title: 'fs-16', roster: '' })).status, 409, 'то же название');
    r = await call('POST', '/api/teacher/groups', { title: 'FS-17', roster: 'Айпери' });
    assert.equal(r.status, 400);
    assert.equal(r.data.field, 'roster');

    // ссылка урока группы — одна на урок
    const room = (await call('POST', '/api/live/create', { lesson: 'js/14', group: g.id })).data;
    assert.equal(room.group, g.id);
    assert.equal((await call('POST', '/api/live/create', { lesson: 'js/14', group: g.id })).data.code, room.code, 'повторно — та же ссылка');
    assert.equal((await call('GET', '/api/live/rooms?lesson=js/14')).data[0].group, g.id);

    // ученик пришёл к тесту из урока группы: видит список, выбирает себя
    const info = (await call('GET', `/api/lesson/info?id=js/14&g=${room.code}`)).data;
    assert.deepEqual(info.group, { title: 'FS-16', names: ['Иванова Айпери', 'Токоев Нурлан', 'Асанова Алина'] });
    r = await call('POST', '/api/lesson/start', { lessonId: 'js/14', fullName: 'Сидоров Иван', g: room.code });
    assert.equal(r.status, 400, 'не из списка');
    assert.equal(r.data.field, 'fullName');
    const done = await finishAs('токоев нурлан', { g: room.code });
    assert.equal(done.name, 'Токоев Нурлан');

    // результаты урока по группе: свои (и старая попытка Ивановой по списку), Асанова — «не проходила», Петрова нет
    const res = (await call('GET', `/api/teacher/lessons/js/14/results?group=${g.id}`)).data;
    assert.equal(res.group.title, 'FS-16');
    const by = Object.fromEntries(res.students.map((s) => [s.name, s.missing ? 'нет' : s.tries]));
    assert.deepEqual(by, { 'Асанова Алина': 'нет', 'Иванова Айпери': 1, 'Токоев Нурлан': 1 });
    assert.equal((await call('GET', '/api/teacher/lessons/js/14/results')).data.students.length, 3, 'без группы — все, кто проходил');

    // журнал группы: все из списка, даже без результатов
    const j = (await call('GET', `/api/teacher/groups/${g.id}`)).data.journal;
    assert.deepEqual(j.columns.map((c) => c.id), ['js/14']);
    assert.deepEqual(j.rows.map((x) => [x.name, Object.keys(x.cells).length, x.inRoster]),
      [['Асанова Алина', 0, true], ['Иванова Айпери', 1, true], ['Токоев Нурлан', 1, true]]);
    assert.equal((await call('GET', `/api/teacher/groups/${g.id}/journal.csv`)).status, 200);

    // итоговое тестирование группы
    const s = (await call('POST', '/api/teacher/sessions', { title: 'FS-16 · блок 2', block: 'b2', groupId: g.id, roster: g.roster.join('\n') })).data;
    assert.equal(s.groupId, g.id);
    // достаточно группы и блока: название, список и время подставляются сами
    const s2 = (await call('POST', '/api/teacher/sessions', { block: 'b3', groupId: g.id })).data;
    assert.match(s2.title, /^FS-16 · блок 3 · \d+ \S+$/);
    assert.equal(s2.roster.length, 3);
    assert.ok(s2.durationMin >= 105 && s2.durationMin <= 135, 'время — по банку блока: ' + s2.durationMin);
    const ex = (await call('GET', '/api/teacher/exams')).data;
    assert.ok(ex.every((b) => b.duration >= 10), 'у блоков есть время по умолчанию');

    // правка списка: открытые тестирования группы получают новый список, закрытые — нет
    await call('PATCH', `/api/teacher/sessions/${s.id}`, { status: 'closed' });
    r = await call('PATCH', `/api/teacher/groups/${g.id}`, { roster: 'Иванова Айпери\nТокоев Нурлан' });
    assert.equal(r.data.count, 2);
    assert.equal((await call('GET', `/api/teacher/sessions/${s2.id}`)).data.session.roster.length, 2, 'открытое — обновилось');
    assert.equal((await call('GET', `/api/teacher/sessions/${s.id}`)).data.session.roster.length, 3, 'закрытое — как было');
    await call('PATCH', `/api/teacher/groups/${g.id}`, { archived: true });
    assert.equal((await call('GET', '/api/teacher/groups')).data.length, 0, 'архивные не в списке');
    assert.equal((await call('GET', '/api/teacher/groups?archived=1')).data.length, 1);
  } finally { server.close(); }
});
