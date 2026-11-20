// Группы и ученики: записи с ФИО, личный код ученика и привязка устройства, тест урока и итоговый — от имени ученика,
// результаты и журнал только своей группы, однофамильцы в разных группах, список итогового — один источник.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startServer } from './helpers.js';

const tok = (t) => ({ 'x-attempt-token': t });

test('группы: код ученика вместо списка ФИО, тест урока от имени ученика, результаты и журнал группы', async () => {
  const { call, server } = await startServer();
  try {
    // до групп: ученица прошла тест по общей ссылке, и чужой ученик тоже
    const finish = async (body) => {
      const r = await call('POST', '/api/lesson/start', { lessonId: 'js/14', ...body });
      assert.equal(r.status, 200, JSON.stringify(r.data));
      return (await call('POST', '/api/lesson/finish', undefined, tok(r.data.token))).data;
    };
    await finish({ fullName: 'Иванова Айпери' });
    await finish({ fullName: 'Петров Пётр' });

    assert.equal((await call('GET', '/api/teacher/groups')).status, 401);
    await call('POST', '/api/teacher/login', { password: 'secret' });
    let r = await call('POST', '/api/teacher/groups', { title: 'FS-16', position: 'node/01', students: 'иванова айпери\nТокоев Нурлан Бакытович\n\nАсанова  Алина' });
    assert.equal(r.status, 200);
    const g = r.data;
    assert.deepEqual(g.roster, ['Асанова Алина', 'Иванова Айпери', 'Токоев Нурлан Бакытович']);
    assert.ok(g.students.every((s) => /^\d{6}$/.test(s.pin)), 'у каждого ученика — код из 6 цифр');
    assert.equal(new Set(g.students.map((s) => s.pin)).size, 3, 'коды в группе не повторяются');
    assert.equal((await call('POST', '/api/teacher/groups', { title: 'fs-16' })).status, 409, 'то же название');
    r = await call('POST', '/api/teacher/groups', { title: 'FS-17', students: 'Айпери' });
    assert.equal(r.status, 400);
    assert.equal(r.data.field, 'students');
    const tokoev = g.students.find((x) => x.lastName === 'Токоев');

    const room = (await call('POST', '/api/live/create', { lesson: 'js/14', group: g.id })).data;
    assert.equal((await call('POST', '/api/live/create', { lesson: 'js/14', group: g.id })).data.code, room.code, 'повторно — та же ссылка');

    // ученик по ссылке группы: список ФИО не отдаётся, нужен код
    let info = (await call('GET', `/api/lesson/info?id=js/14&g=${room.code}&device=dev-t`)).data;
    assert.deepEqual(info.group, { title: 'FS-16', needCode: true });
    assert.equal(info.me, null);
    assert.ok(!JSON.stringify(info).includes('Токоев'), 'ФИО одноклассников ученикам не уходят');
    r = await call('POST', '/api/lesson/start', { lessonId: 'js/14', g: room.code, device: 'dev-t' });
    assert.equal(r.status, 401);
    assert.equal(r.data.field, 'pin');
    r = await call('POST', '/api/lesson/start', { lessonId: 'js/14', g: room.code, device: 'dev-t', pin: tokoev.pin === '000000' ? '111111' : '000000' });
    assert.equal(r.status, 400, 'неверный код');
    const done = await finish({ g: room.code, device: 'dev-t', pin: tokoev.pin });
    assert.equal(done.name, 'Токоев Нурлан Бакытович', 'попытка — на ФИО ученика');
    // это устройство теперь привязано: код больше не спрашивается, страница знает, кто это
    info = (await call('GET', `/api/lesson/info?id=js/14&g=${room.code}&device=dev-t`)).data;
    assert.deepEqual(info.me, { name: 'Токоев Нурлан Бакытович' });
    assert.equal((await finish({ g: room.code, device: 'dev-t' })).name, 'Токоев Нурлан Бакытович');
    // общая страница теста (без ссылки группы) — по-старому, вводом имени
    await finish({ fullName: 'Садыков Данияр' });

    // результаты урока по группе: свои (и старая попытка Ивановой — по фамилии и имени), Асанова — «не проходила»
    const res = (await call('GET', `/api/teacher/lessons/js/14/results?group=${g.id}`)).data;
    const by = Object.fromEntries(res.students.map((s) => [s.name, s.missing ? 'нет' : s.tries]));
    assert.deepEqual(by, { 'Асанова Алина': 'нет', 'Иванова Айпери': 1, 'Токоев Нурлан Бакытович': 2 });

    // журнал группы: все из списка, даже без результатов
    const j = (await call('GET', `/api/teacher/groups/${g.id}`)).data.journal;
    assert.deepEqual(j.columns.map((c) => c.id), ['js/14']);
    assert.deepEqual(j.rows.map((x) => [x.name, Object.keys(x.cells).length, x.inRoster]),
      [['Асанова Алина', 0, true], ['Иванова Айпери', 1, true], ['Токоев Нурлан Бакытович', 1, true]]);
    assert.equal((await call('GET', `/api/teacher/groups/${g.id}/journal.csv`)).status, 200);
    const csv = (await call('GET', `/api/teacher/groups/${g.id}/codes.csv`)).data;
    assert.ok(csv.includes(tokoev.pin) && csv.includes('Токоев Нурлан Бакытович'), 'коды учеников — в CSV для преподавателя');

    // итоговое тестирование группы: достаточно группы и блока; список — из группы, пока не закрыто
    const s2 = (await call('POST', '/api/teacher/sessions', { block: 'b3', groupId: g.id })).data;
    assert.match(s2.title, /^FS-16 · React · \d+ \S+$/);
    assert.equal(s2.roster.length, 3);
    assert.ok(s2.durationMin >= 105 && s2.durationMin <= 135);
    const s1 = (await call('POST', '/api/teacher/sessions', { block: 'b2', groupId: g.id })).data;
    await call('PATCH', `/api/teacher/sessions/${s1.id}`, { status: 'closed' });
    r = await call('PATCH', `/api/teacher/groups/${g.id}`, { roster: 'Иванова Айпери\nТокоев Нурлан' });
    assert.equal(r.data.count, 2);
    assert.equal((await call('GET', `/api/teacher/sessions/${s2.id}`)).data.session.roster.length, 2, 'открытое — живой список группы');
    assert.equal((await call('GET', `/api/teacher/sessions/${s1.id}`)).data.session.roster.length, 3, 'закрытое — список на момент закрытия');

    await call('PATCH', `/api/teacher/groups/${g.id}`, { archived: true });
    assert.equal((await call('GET', '/api/teacher/groups')).data.length, 0, 'архивные не в списке');
    assert.equal((await call('GET', '/api/teacher/groups?archived=1')).data.length, 1);
  } finally { server.close(); }
});

test('ученики: формат обучения, правка ФИО, архив, новый код, итоговый тест по коду, подбор кода ограничен', async () => {
  const { call, server } = await startServer();
  try {
    await call('POST', '/api/teacher/login', { password: 'secret' });
    let g = (await call('POST', '/api/teacher/groups', { title: '17 группа', position: 'js/01' })).data;
    assert.equal(g.count, 0);
    g = (await call('POST', `/api/teacher/groups/${g.id}/students`, { students: 'ли анна сергеевна\nКим Виктор', mode: 'online' })).data;
    assert.deepEqual(g.students.map((s) => [s.fullName, s.mode]), [['Ким Виктор', 'online'], ['Ли Анна Сергеевна', 'online']]);
    assert.equal((await call('POST', `/api/teacher/groups/${g.id}/students`, { students: 'Анна' })).status, 400, 'одно слово — не ФИО');
    const [kim, li] = g.students;
    let r = await call('PATCH', `/api/teacher/students/${kim.id}`, { middleName: 'олегович', mode: 'class' });
    assert.equal(r.data.fullName, 'Ким Виктор Олегович');
    assert.equal(r.data.mode, 'class');
    assert.equal((await call('PATCH', `/api/teacher/students/${kim.id}`, { lastName: 'Ли', firstName: 'Анна' })).status, 409, 'такой ученик уже есть');

    // итоговый тест группы: по коду тестирования — без списка ФИО; ученик подтверждает себя своим кодом
    const s = (await call('POST', '/api/teacher/sessions', { block: 'html', groupId: g.id })).data;
    let info = (await call('POST', '/api/exam/check-code', { code: s.code, device: 'dx' })).data;
    assert.deepEqual(info.group, { title: '17 группа', needCode: true });
    assert.ok(!JSON.stringify(info).includes('Ким'));
    assert.equal((await call('POST', '/api/exam/join', { code: s.code, device: 'dx' })).status, 401, 'без кода ученика — нельзя');
    let j = (await call('POST', '/api/exam/join', { code: s.code, pin: li.pin, device: 'dx' })).data;
    assert.ok(j.token);
    assert.equal((await call('GET', '/api/exam/state', undefined, tok(j.token))).data.fullName, 'Ли Анна Сергеевна');
    info = (await call('POST', '/api/exam/check-code', { code: s.code, device: 'dx' })).data;
    assert.deepEqual(info.me, { name: 'Ли Анна Сергеевна' }, 'устройство узнаёт ученицу');
    // ученика нет в группе — может войти, введя ФИО сам (в отчёте — «не из списка»)
    j = (await call('POST', '/api/exam/join', { code: s.code, manual: true, lastName: 'Новиков', firstName: 'Олег', confirm: true, device: 'dz' })).data;
    assert.ok(j.token);

    // новый код ученику — старый не подходит, привязанные устройства снова спросят код
    const fresh = (await call('PATCH', `/api/teacher/students/${li.id}`, { newCode: true })).data;
    assert.notEqual(fresh.pin, li.pin);
    assert.equal((await call('POST', '/api/exam/check-code', { code: s.code, device: 'dx' })).data.me, null);

    // подбор кода: 8 неверных попыток с устройства — дальше 429 даже с верным кодом
    for (let i = 0; i < 8; i++) assert.equal((await call('POST', '/api/exam/join', { code: s.code, pin: String(100000 + i), device: 'brute' })).status, 400);
    assert.equal((await call('POST', '/api/exam/join', { code: s.code, pin: fresh.pin, device: 'brute' })).status, 429);

    // убрать в архив — пропадает из группы, вернуть — без дубля
    await call('PATCH', `/api/teacher/students/${kim.id}`, { archived: true });
    g = (await call('GET', `/api/teacher/groups/${g.id}/students`)).data;
    assert.deepEqual([g.count, g.archivedStudents.length], [1, 1]);
    await call('POST', `/api/teacher/groups/${g.id}/students`, { students: 'Ким Виктор' });
    assert.equal((await call('GET', `/api/teacher/groups/${g.id}`)).data.group.count, 2);
  } finally { server.close(); }
});

test('однофамильцы в разных группах: старые попытки без группы ни к кому не относятся', async () => {
  const { call, server } = await startServer();
  try {
    const r = await call('POST', '/api/lesson/start', { lessonId: 'js/14', fullName: 'Ким Виктор' });
    await call('POST', '/api/lesson/finish', undefined, tok(r.data.token));
    await call('POST', '/api/teacher/login', { password: 'secret' });
    const a = (await call('POST', '/api/teacher/groups', { title: 'Группа А', students: 'Ким Виктор' })).data;
    const b = (await call('POST', '/api/teacher/groups', { title: 'Группа Б', students: 'Ким Виктор Олегович' })).data;
    for (const g of [a, b]) {
      const res = (await call('GET', `/api/teacher/lessons/js/14/results?group=${g.id}`)).data;
      assert.deepEqual(res.students.map((s) => [s.name, !!s.missing]), [[g.students[0].fullName, true]], g.title + ': чужая попытка не засчитана');
    }
  } finally { server.close(); }
});

test('журнал группы: итоговый из тестирования без группы (ФИО с отчеством) — у своего ученика, чужие не попадают', async () => {
  const { call, server } = await startServer();
  try {
    await call('POST', '/api/teacher/login', { password: 'secret' });
    const g = (await call('POST', '/api/teacher/groups', { title: 'Журнал-тест', students: 'Орлова Мария' })).data;
    const s = (await call('POST', '/api/teacher/sessions', { title: 'Старое тестирование', block: 'html' })).data;
    for (const [last, first, middle] of [['Орлова', 'Мария', 'Ивановна'], ['Чужой', 'Человек', '']]) {
      const j = (await call('POST', '/api/exam/join', { code: s.code, lastName: last, firstName: first, middleName: middle, confirm: true, device: 'e-' + last })).data;
      await call('POST', '/api/exam/start', undefined, tok(j.token));
      await call('POST', '/api/exam/finish', {}, tok(j.token));
    }
    const j = (await call('GET', `/api/teacher/groups/${g.id}`)).data.journal;
    assert.deepEqual(j.columns.map((c) => c.id), ['exam:html']);
    assert.deepEqual(j.rows.map((r) => [r.name, !!r.cells['exam:html']]), [['Орлова Мария', true]]);
  } finally { server.close(); }
});

test('«прошёл урок» отдельно от «присутствовал»: тест не ниже порога, порог — в настройках', async () => {
  const { call, server } = await startServer();
  try {
    await call('POST', '/api/teacher/login', { password: 'secret' });
    const g = (await call('POST', '/api/teacher/groups', { title: 'Пройден-тест', position: 'js/14', students: 'Отличник Олег\nСлабый Сергей\nНовиков Никита' })).data;
    const room = (await call('POST', '/api/live/create', { lesson: 'js/14', group: g.id })).data;
    const pin = Object.fromEntries(g.students.map((s) => [s.lastName, s.pin]));
    const take = async (last, right) => {
      const r = (await call('POST', '/api/lesson/start', { lessonId: 'js/14', g: room.code, device: 'd-' + last, pin: pin[last] })).data;
      const st = (await call('GET', '/api/lesson/state', undefined, tok(r.token))).data;
      const pos = (q, t) => q.options.indexOf(t);
      if (right) {
        await call('PUT', '/api/lesson/answer', { id: 'q1', choice: [pos(st.questions[0], 'null')] }, tok(r.token));
        await call('PUT', '/api/lesson/answer', { id: 'q2', choice: [pos(st.questions[1], 'NodeList')] }, tok(r.token));
        await call('PUT', '/api/lesson/answer', { id: 'q3', choice: [pos(st.questions[2], 'forEach'), pos(st.questions[2], 'length')] }, tok(r.token));
      } else await call('PUT', '/api/lesson/answer', { id: 'q2', choice: [pos(st.questions[1], 'NodeList')] }, tok(r.token));
      await call('POST', '/api/lesson/finish', undefined, tok(r.token));
    };
    await take('Отличник', true);  // 100%
    await take('Слабый', false);   // 33%
    let res = (await call('GET', `/api/teacher/lessons/js/14/results?group=${g.id}`)).data;
    const by = Object.fromEntries(res.students.map((s) => [s.name, s.passed]));
    assert.deepEqual(by, { 'Новиков Никита': false, 'Отличник Олег': true, 'Слабый Сергей': false });
    assert.deepEqual([res.passPercent, res.passedCount], [70, 1]);
    let j = (await call('GET', `/api/teacher/groups/${g.id}`)).data.journal;
    assert.deepEqual(j.rows.map((r) => [r.name, r.passed, r.lessons]), [['Новиков Никита', 0, 1], ['Отличник Олег', 1, 1], ['Слабый Сергей', 0, 1]]);
    assert.equal(j.rows.find((r) => r.name === 'Слабый Сергей').cells['js/14'].passed, false);
    // порог 30% — и Слабый «прошёл»
    await call('PUT', '/api/teacher/settings/attendance', { passPercent: 30 });
    j = (await call('GET', `/api/teacher/groups/${g.id}`)).data.journal;
    assert.equal(j.rows.find((r) => r.name === 'Слабый Сергей').passed, 1);
    await call('PUT', '/api/teacher/settings/attendance', { passPercent: 70 });
  } finally { server.close(); }
});

// 20.11, Кирилл: «и онлайн можно пройти, и после — если на уроке нет времени; фиксировать, кто проходил после и когда; 2 дня хватит»
test('итоговый позже: 2 дня на тест онлайн, «позже · дата» в мониторе и журнале, вход закрывается сам, «+1 день» открывает', async () => {
  const { call, server } = await startServer();
  const { getDb } = await import('../../server/db.js');
  const { openUntilFrom } = await import('../../server/services/exam.js');
  const DAY = 86_400_000;
  const local = (ms) => new Date(ms).toLocaleString('sv-SE', { timeZone: 'Asia/Bishkek' });
  try {
    await call('POST', '/api/teacher/login', { password: 'secret' });
    // срок: до конца дня через 2 дня по Бишкеку (пятница 18:00 → воскресенье 23:59:59)
    const fri = Date.parse('2026-11-20T18:00:00+06:00');
    assert.equal(local(openUntilFrom(fri)), '2026-11-22 23:59:59');
    assert.equal(local(openUntilFrom(Date.parse('2026-11-20T23:30:00+06:00'))), '2026-11-22 23:59:59', 'поздно вечером — тот же день');

    const g = (await call('POST', '/api/teacher/groups', { title: 'Позже-тест', students: 'Орлова Мария\nСеитов Бек' })).data;
    const s = (await call('POST', '/api/teacher/sessions', { title: 'HTML · урок', block: 'html' })).data;
    assert.ok(s.openUntil > Date.now() + DAY, 'вход открыт ещё минимум сутки');
    const pass = async (last, first, dev) => {
      const j = (await call('POST', '/api/exam/join', { code: s.code, lastName: last, firstName: first, middleName: '', confirm: true, device: dev })).data;
      assert.ok(j.token, JSON.stringify(j));
      await call('POST', '/api/exam/start', undefined, tok(j.token));
      await call('POST', '/api/exam/finish', {}, tok(j.token));
    };
    await pass('Орлова', 'Мария', 'd-o'); // на уроке
    const onLesson = (await call('GET', `/api/teacher/sessions/${s.id}`)).data.attempts[0];
    assert.equal(onLesson.late, null, 'сдала в день теста — без отметки');
    // урок был вчера: Сеитов сдаёт сегодня из дома
    const db = await getDb();
    await db.run('UPDATE exam_sessions SET created_at = created_at - ? WHERE id = ?', [DAY, s.id]);
    await pass('Сеитов', 'Бек', 'd-s');

    const att = (await call('GET', `/api/teacher/sessions/${s.id}`)).data.attempts;
    assert.equal(att.find((a) => a.fullName.startsWith('Сеитов')).late > 0, true, 'Сеитов — позже, с датой');
    const j = (await call('GET', `/api/teacher/groups/${g.id}`)).data.journal;
    const cellOf = (name) => j.rows.find((r) => r.name === name).cells['exam:html'];
    assert.ok(cellOf('Сеитов Бек').late, 'в журнале группы — «позже · дата»');

    // срок вышел: вход закрывается сам, новый ученик не войдёт — понятная причина
    await db.run('UPDATE exam_sessions SET open_until = ? WHERE id = ?', [Date.now() - 1000, s.id]);
    const r = await call('POST', '/api/exam/join', { code: s.code, lastName: 'Новый', firstName: 'Ученик', middleName: '', confirm: true, device: 'd-n' });
    assert.equal(r.status, 403);
    assert.match(r.data.error, /Время на этот тест вышло/);
    assert.equal((await call('POST', '/api/exam/check-code', { code: s.code })).data.timeUp, true);
    assert.equal((await call('GET', `/api/teacher/sessions/${s.id}`)).data.session.status, 'closed');

    // «+1 день» — снова можно
    const ext = (await call('PATCH', `/api/teacher/sessions/${s.id}`, { extendDay: true })).data;
    assert.equal(ext.status, 'open');
    assert.ok(ext.openUntil > Date.now() + 12 * 3600_000);
    assert.equal((await call('POST', '/api/exam/join', { code: s.code, lastName: 'Новый', firstName: 'Ученик', middleName: '', confirm: true, device: 'd-n' })).status, 200);
  } finally { server.close(); }
});
