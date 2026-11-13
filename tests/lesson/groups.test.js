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
    assert.deepEqual(g.roster, ['Асанова Алина', 'Иванова Айпери', 'Токоев Нурлан Бакытович']);
    assert.deepEqual(g.students.map((s) => [s.lastName, s.firstName, s.middleName, s.mode]), [['Асанова', 'Алина', '', 'class'], ['Иванова', 'Айпери', '', 'class'], ['Токоев', 'Нурлан', 'Бакытович', 'class']]);
    assert.equal((await call('POST', '/api/teacher/groups', { title: 'fs-16', roster: '' })).status, 409, 'то же название');
    r = await call('POST', '/api/teacher/groups', { title: 'FS-17', roster: 'Айпери' });
    assert.equal(r.status, 400);
    assert.equal(r.data.field, 'students');

    // ссылка урока группы — одна на урок
    const room = (await call('POST', '/api/live/create', { lesson: 'js/14', group: g.id })).data;
    assert.equal(room.group, g.id);
    assert.equal((await call('POST', '/api/live/create', { lesson: 'js/14', group: g.id })).data.code, room.code, 'повторно — та же ссылка');
    assert.equal((await call('GET', '/api/live/rooms?lesson=js/14')).data[0].group, g.id);

    // ученик пришёл к тесту из урока группы: видит список, выбирает себя
    const info = (await call('GET', `/api/lesson/info?id=js/14&g=${room.code}`)).data;
    assert.deepEqual(info.group.students.map((x) => x.name), ['Асанова Алина', 'Иванова Айпери', 'Токоев Нурлан Бакытович'], 'ФИО полностью');
    r = await call('POST', '/api/lesson/start', { lessonId: 'js/14', fullName: 'Сидоров Иван', g: room.code });
    assert.equal(r.status, 400, 'не из списка');
    assert.equal(r.data.field, 'fullName');
    const tokoev = g.students.find((x) => x.lastName === 'Токоев');
    const done = await finishAs('', { g: room.code, studentId: tokoev.id });
    assert.equal(done.name, 'Токоев Нурлан Бакытович', 'попытка — на ФИО ученика');

    // результаты урока по группе: свои (и старая попытка Ивановой по списку), Асанова — «не проходила», Петрова нет
    const res = (await call('GET', `/api/teacher/lessons/js/14/results?group=${g.id}`)).data;
    assert.equal(res.group.title, 'FS-16');
    const by = Object.fromEntries(res.students.map((s) => [s.name, s.missing ? 'нет' : s.tries]));
    assert.deepEqual(by, { 'Асанова Алина': 'нет', 'Иванова Айпери': 1, 'Токоев Нурлан Бакытович': 1 });
    assert.equal((await call('GET', '/api/teacher/lessons/js/14/results')).data.students.length, 3, 'без группы — все, кто проходил');

    // журнал группы: все из списка, даже без результатов
    const j = (await call('GET', `/api/teacher/groups/${g.id}`)).data.journal;
    assert.deepEqual(j.columns.map((c) => c.id), ['js/14']);
    assert.deepEqual(j.rows.map((x) => [x.name, Object.keys(x.cells).length, x.inRoster]),
      [['Асанова Алина', 0, true], ['Иванова Айпери', 1, true], ['Токоев Нурлан Бакытович', 1, true]]);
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

test('ученики: записи с ФИО и форматом обучения, добавление списком, правка, итоговый тест — выбор себя', async () => {
  const { call, server } = await startServer();
  try {
    await call('POST', '/api/teacher/login', { password: 'secret' });
    let g = (await call('POST', '/api/teacher/groups', { title: '17 группа' })).data;
    assert.equal(g.count, 0);
    g = (await call('POST', `/api/teacher/groups/${g.id}/students`, { students: 'ли анна сергеевна\nКим Виктор', mode: 'online' })).data;
    assert.deepEqual(g.students.map((s) => [s.fullName, s.mode]), [['Ким Виктор', 'online'], ['Ли Анна Сергеевна', 'online']]);
    assert.equal((await call('POST', `/api/teacher/groups/${g.id}/students`, { students: 'Анна' })).status, 400, 'одно слово — не ФИО');
    const kim = g.students[0];
    let r = await call('PATCH', `/api/students/${kim.id}`.replace('/api/', '/api/teacher/'), { middleName: 'олегович', mode: 'class' });
    assert.equal(r.data.fullName, 'Ким Виктор Олегович');
    assert.equal(r.data.mode, 'class');
    assert.equal((await call('PATCH', `/api/teacher/students/${kim.id}`, { lastName: 'Ли', firstName: 'Анна' })).status, 409, 'такой ученик уже есть');
    // убрать в архив — пропадает из группы, результаты остаются
    await call('PATCH', `/api/teacher/students/${kim.id}`, { archived: true });
    g = (await call('GET', `/api/teacher/groups/${g.id}/students`)).data;
    assert.deepEqual([g.count, g.archivedStudents.length], [1, 1]);
    await call('POST', `/api/teacher/groups/${g.id}/students`, { students: 'Ким Виктор' });
    g = (await call('GET', `/api/teacher/groups/${g.id}`)).data.group;
    assert.equal(g.count, 2, 'вернулся из архива, не дубль');

    // итоговый тест группы: по коду — список группы, ученик выбирает себя, ФИО — из записи
    const s = (await call('POST', '/api/teacher/sessions', { block: 'b1', groupId: g.id })).data;
    const info = (await call('POST', '/api/exam/check-code', { code: s.code })).data;
    assert.deepEqual(info.group.students.map((x) => x.name), ['Ким Виктор Олегович', 'Ли Анна Сергеевна']);
    const li = info.group.students[1];
    const j = (await call('POST', '/api/exam/join', { code: s.code, studentId: li.id, device: 'dx' })).data;
    assert.ok(j.token);
    const st = (await call('GET', '/api/exam/state', undefined, { 'x-attempt-token': j.token })).data;
    assert.equal(st.fullName, 'Ли Анна Сергеевна');
    assert.equal((await call('POST', '/api/exam/join', { code: s.code, studentId: 'nope', device: 'dy' })).status, 400);
  } finally { server.close(); }
});
