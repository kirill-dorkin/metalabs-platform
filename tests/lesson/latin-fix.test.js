// 16.11, Кирилл: «а те, что уже на английском написаны, можем исправить?» — с 16.11 имена только по-русски,
// а записанные раньше латиницей остались: в списке группы, у гостей, у вписавших имя сами (посещаемость, тесты урока).
// Страница группы → «Имена латиницей»: платформа предлагает русское написание, преподаватель проверяет и нажимает «Исправить».
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startServer } from './helpers.js';
import * as att from '../../server/services/attendance.js';
import { getDb } from '../../server/db.js';
import { toRussian } from '../../server/services/latin.js';

test('латиница → русские буквы (предложение, преподаватель проверяет)', () => {
  const cases = {
    'Asanova Alina': 'Асанова Алина',
    'zhumabekov aibek': 'Жумабеков Айбек',
    'Kydyrov Erlan': 'Кыдыров Эрлан',
    'Toktogulova Aiperi': 'Токтогулова Айпери',
    'Shamshiev Chyngyz': 'Шамшиев Чынгыз',
    'Kurmanbek uulu Daniyar': 'Курманбек уулу Данияр',
    'Yusupova Maria': 'Юсупова Мария',
    'Tsoi Viktoriya': 'Цой Виктория',
    'Acaнова Алина': 'Асанова Алина', // латинские двойники в русском слове
  };
  for (const [lat, ru] of Object.entries(cases)) assert.equal(toRussian(lat), ru, lat);
});

test('страница группы: имена латиницей — список с предложением и «Исправить» (ученик, гость, вписавший сам)', async () => {
  const { call, server } = await startServer();
  try {
    await call('POST', '/api/teacher/login', { password: 'secret' });
    const g = (await call('POST', '/api/teacher/groups', { title: 'Группа 15', students: 'Беков Тимур', position: 'js/14' })).data;
    const code = (await call('POST', '/api/live/create', { lesson: 'js/14', group: g.id })).data.code;
    await call('POST', `/api/live/${code}/go`, { state: { slide: 0 } });
    const t0 = Date.now();
    await att.teacherSeen(code, '10.0.0.1', t0);
    // как в базе до 16.11: ученик в списке латиницей, гость латиницей, вписавший сам — латиницей (посещаемость и тест урока)
    const db = await getDb();
    const m = await db.get('SELECT id FROM class_meetings WHERE room_code = ?', [code]);
    const bek = g.students[0];
    await db.run("UPDATE students SET last_name = 'Bekov', first_name = 'Timur', full_name = 'Bekov Timur', name_key = 'bekov timur' WHERE id = ?", [bek.id]);
    await db.run("INSERT INTO lesson_guests (id, group_id, device, name, contact, created_at) VALUES ('gst1', ?, 'dg', 'Usenov Daniyar', NULL, ?)", [g.id, t0]);
    await db.run(`INSERT INTO attendance (meeting_id, name_key, full_name, device, first_seen, last_seen, online_ms, visible_ms, gaps, class_beats, online_beats, student_id, guest_id)
      VALUES (?, 'guest:gst1', 'Usenov Daniyar', 'dg', ?, ?, 600000, 600000, 0, 20, 0, NULL, 'gst1')`, [m.id, t0, t0 + 600000]);
    await db.run(`INSERT INTO attendance (meeting_id, name_key, full_name, device, first_seen, last_seen, online_ms, visible_ms, gaps, class_beats, online_beats, student_id, guest_id)
      VALUES (?, 'asanova alina', 'Asanova Alina', 'da', ?, ?, 600000, 600000, 0, 20, 0, NULL, NULL)`, [m.id, t0, t0 + 600000]);
    await db.run(`INSERT INTO quiz_attempts (id, lesson_id, token, full_name, name_key, status, created_at, layout, answers, group_id)
      VALUES ('qa1', 'js/14', 'tok-qa1', 'Asanova Alina', 'asanova alina', 'done', ?, '[]', '{}', ?)`, [t0, g.id]);
    const { forgetGroup } = await import('../../server/services/groups.js');
    forgetGroup(g.id);

    const list = (await call('GET', `/api/teacher/groups/${g.id}/latin`)).data;
    const by = Object.fromEntries(list.map((x) => [x.name, x]));
    assert.equal(list.length, 3, JSON.stringify(list));
    assert.equal(by['Bekov Timur'].kind, 'student'); assert.equal(by['Bekov Timur'].suggest, 'Беков Тимур');
    assert.equal(by['Usenov Daniyar'].kind, 'guest'); assert.equal(by['Usenov Daniyar'].suggest, 'Усенов Данияр');
    assert.equal(by['Asanova Alina'].kind, 'name'); assert.equal(by['Asanova Alina'].suggest, 'Асанова Алина');

    // латиницей «исправить» нельзя — только по-русски
    assert.equal((await call('POST', `/api/teacher/groups/${g.id}/latin`, { kind: 'name', id: by['Asanova Alina'].id, name: 'Asanova Alina' })).status, 400);
    for (const x of list) assert.equal((await call('POST', `/api/teacher/groups/${g.id}/latin`, { kind: x.kind, id: x.id, name: x.suggest })).status, 200, x.name);

    assert.equal((await call('GET', `/api/teacher/groups/${g.id}/latin`)).data.length, 0, 'латиницей больше нет');
    const st = (await call('GET', `/api/teacher/groups/${g.id}`)).data.group.students[0];
    assert.equal(st.fullName, 'Беков Тимур'); assert.equal(st.pin, bek.pin, 'код ученика тот же');
    const [mv] = await att.lessonMeetings('js/14', g.id, t0 + 600000);
    assert.ok(mv.students.some((s) => s.name === 'Асанова Алина' && s.status === 'present'), JSON.stringify(mv.students));
    assert.equal(mv.guests[0].name, 'Усенов Данияр');
    const qa = await db.get("SELECT full_name, name_key FROM quiz_attempts WHERE id = 'qa1'");
    assert.deepEqual({ ...qa }, { full_name: 'Асанова Алина', name_key: 'асанова алина' });
  } finally { server.close(); }
});
