// Объединение групп: 14 влита в 15 — ученики с историей, кодами и устройствами; прошлые занятия не переписываются;
// старые ссылки 14 ведут в 15; одинаковые ученики и совпавшие коды; отмена объединения.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startServer } from './helpers.js';
import * as att from '../../server/services/attendance.js';
import { getDb } from '../../server/db.js';

const SCHOOL = '77.88.1.10';

test('объединение групп: 14 → 15, история, коды, устройства, ссылки, отмена', async () => {
  const { call, server } = await startServer();
  try {
    await call('POST', '/api/teacher/login', { password: 'secret' });
    const g14 = (await call('POST', '/api/teacher/groups', { title: '14 группа', students: 'Асанова Алина\nБеков Тимур', position: 'js/14' })).data;
    const g15 = (await call('POST', '/api/teacher/groups', { title: '15 группа', students: 'Иванова Айпери\nКасымов Эрлан', position: 'js/14' })).data;
    const db = await getDb();
    const DAY = 864e5, old = Date.now() - 10 * DAY;
    await db.run('UPDATE students SET created_at = ? WHERE group_id IN (?, ?)', [old, g14.id, g15.id]);
    // по занятию у каждой группы (две недели назад — неделю назад), все пришли
    const meet = async (g, shift) => {
      const code = (await call('POST', '/api/live/create', { lesson: 'js/14', group: g.id })).data.code;
      await call('POST', `/api/live/${code}/go`, { state: { slide: 0 } }, { 'x-real-ip': SCHOOL });
      const m = await db.get('SELECT * FROM class_meetings WHERE room_code = ? ORDER BY started_at DESC', [code]);
      for (const [k, s] of g.students.entries()) await att.beat(code, { device: g.title + k, pin: s.pin, visible: true }, SCHOOL, Number(m.started_at) + 1000);
      await db.run("UPDATE class_meetings SET started_at = started_at - ?, last_teacher_at = last_teacher_at - ?, ended_at = started_at - ? + 2400000, end_reason = 'stop' WHERE id = ?", [shift, shift, shift, m.id]);
      await db.run('UPDATE attendance SET first_seen = first_seen - ?, last_seen = last_seen - ? WHERE meeting_id = ?', [shift, shift, m.id]);
      return code;
    };
    const room14 = await meet(g14, 3 * DAY);
    await meet(g15, 2 * DAY);
    // код Бекова совпадает с кодом Ивановой — после объединения у Бекова новый код
    await db.run('UPDATE students SET pin = ? WHERE id = ?', [g15.students[0].pin, g14.students[1].id]);

    // до объединения: попытка практики ученика 14 и открытое итоговое тестирование 14
    await db.run("INSERT INTO practice_attempts (id, who, group_id, meeting_id, student_id, lesson_id, part, done, total, ok_steps, first_bad, notes, files_hash, at) VALUES ('pa1', ?, ?, NULL, ?, 'js/14', 'joint', 3, 5, '[]', 4, 0, 'h', ?)", ['s:' + g14.students[0].id, g14.id, g14.students[0].id, Date.now() - DAY]);
    const sess = (await call('POST', '/api/teacher/sessions', { block: 'html', groupId: g14.id })).data;
    let pv = (await call('GET', `/api/teacher/groups/${g15.id}/merge-preview?from=${g14.id}`)).data;
    assert.equal(pv.ok, true); assert.equal(pv.total, 4);
    assert.deepEqual(pv.newCodes, ['Беков Тимур']);

    const r = (await call('POST', `/api/teacher/groups/${g15.id}/merge`, { from: g14.id, title: '15 группа (объединённая)', position: 'js/14', schedule: [{ d: 2, t: '19:00' }, { d: 4, t: '19:00' }, { d: 6, t: '19:00' }] })).data;
    assert.equal(r.moved, 2); assert.equal(r.group.count, 4); assert.equal(r.group.title, '15 группа (объединённая)');
    assert.equal(r.newCodes.length, 1); assert.equal(r.newCodes[0].name, 'Беков Тимур');
    const groupsNow = (await call('GET', '/api/teacher/groups')).data;
    assert.ok(!groupsNow.some((g) => g.id === g14.id), '14 группа — в архиве');
    const prog = (await call('GET', `/api/teacher/groups/${g15.id}/program`)).data;
    assert.ok(JSON.stringify(prog).includes('js/14'), 'следующий урок объединённой группы задан');
    assert.deepEqual(r.group.schedule.map((x) => x.t), ['19:00', '19:00', '19:00'], 'расписание объединённой группы — 19:00');

    // практика влитого ученика видна в объединённой группе; итоговое тестирование 14 — теперь у объединённой
    const pr = (await call('GET', `/api/teacher/groups/${g15.id}/practice?lesson=js/14`)).data;
    assert.equal(pr.parts.joint.students.find((s) => s.id === g14.students[0].id).tries, 1, 'практика влитого ученика — в объединённой группе');
    assert.equal((await db.get('SELECT group_id FROM exam_sessions WHERE id = ?', [sess.id])).group_id, g15.id, 'открытое итоговое — в объединённой группе');
    // прошлые занятия: у 15 — без учеников 14 (их тогда не было); у 14 — по-прежнему с ними
    const l15 = (await call('GET', `/api/teacher/lessons/js/14/attendance?group=${g15.id}`)).data;
    assert.deepEqual(l15[0].students.map((s) => s.name).sort(), ['Иванова Айпери', 'Касымов Эрлан']);
    const l14 = (await call('GET', `/api/teacher/lessons/js/14/attendance?group=${g14.id}`)).data;
    assert.deepEqual(l14[0].students.map((s) => s.name).sort(), ['Асанова Алина', 'Беков Тимур']);
    assert.ok(l14[0].students.every((s) => s.status === 'present' || s.status === 'partial'), 'их присутствие в 14 сохранилось');
    const an15 = (await call('GET', `/api/teacher/groups/${g15.id}/analytics`)).data;
    assert.equal(an15.attendance.meetings[0].expected, 2, 'присутствие 15 за прошлое — из её состава тогда');

    // страница ученика: и занятие в 14 группе
    const asanova = r.group.students.find((s) => s.lastName === 'Асанова');
    const rep = (await call('GET', `/api/teacher/students/${asanova.id}/report`)).data;
    assert.ok(rep.attendance.meetings.some((m) => m.groupTitle === '14 группа' && m.cell), 'занятие в 14 группе видно у ученика');

    // устройство и старая ссылка 14: ученик узнан уже в объединённой группе
    await call('POST', `/api/live/${room14}/go`, { state: { slide: 0 } }, { 'x-real-ip': SCHOOL });
    const b = await att.beat(room14, { device: '14 группа0', visible: true }, SCHOOL);
    assert.equal(b.name, 'Асанова Алина', 'код повторно вводить не нужно');
    const room = await db.get('SELECT group_id FROM live_rooms WHERE code = ?', [room14]);
    assert.equal(room.group_id, g15.id, 'старая ссылка 14 ведёт в объединённую группу');

    // группа 15: «влиты» — и отмена
    const info = (await call('GET', `/api/teacher/groups/${g15.id}`)).data.merges;
    assert.equal(info.from.length, 1); assert.equal(info.from[0].title, '14 группа');
    assert.equal((await call('POST', `/api/teacher/merges/${info.from[0].id}/undo`)).status, 200);
    const back14 = (await call('GET', `/api/teacher/groups/${g14.id}`)).data.group;
    assert.equal(back14.archived, false); assert.equal(back14.count, 2);
    assert.equal((await db.get('SELECT group_id FROM exam_sessions WHERE id = ?', [sess.id])).group_id, g14.id, 'итоговое вернулось к 14');
    const back15 = (await call('GET', `/api/teacher/groups/${g15.id}`)).data.group;
    assert.equal(back15.count, 2);
    // занятие, которое прошло вместе (сегодня по старой ссылке 14 — уже в 15), осталось в 15 с Асановой
    const together = (await call('GET', `/api/teacher/lessons/js/14/attendance?group=${g15.id}`)).data.find((m) => !m.endedAt || m.live);
    assert.ok(together && together.students.some((s) => s.name === 'Асанова Алина'), 'совместное занятие — с учениками 14');
  } finally { server.close(); }
});

test('объединение: один и тот же ученик в обеих группах — не объединяем, объясняем', async () => {
  const { call, server } = await startServer();
  try {
    await call('POST', '/api/teacher/login', { password: 'secret' });
    const a = (await call('POST', '/api/teacher/groups', { title: 'Группа А', students: 'Асанова Алина\nБеков Тимур', position: 'js/14' })).data;
    const b = (await call('POST', '/api/teacher/groups', { title: 'Группа Б', students: 'Асанова Алина\nКасымов Эрлан', position: 'js/14' })).data;
    const pv = (await call('GET', `/api/teacher/groups/${a.id}/merge-preview?from=${b.id}`)).data;
    assert.equal(pv.ok, false); assert.match(pv.problems[0], /Асанова Алина/);
    assert.equal((await call('POST', `/api/teacher/groups/${a.id}/merge`, { from: b.id })).status, 409);
  } finally { server.close(); }
});

test('объединение: у обеих групп была ссылка на один урок — одна трансляция для всех, отмена разводит обратно', async () => {
  const { call, server } = await startServer();
  try {
    await call('POST', '/api/teacher/login', { password: 'secret' });
    const db = await getDb();
    const g14 = (await call('POST', '/api/teacher/groups', { title: 'Группа 14 (вечер)', students: 'Асанова Алина\nБеков Тимур', position: 'js/21' })).data;
    const g15 = (await call('POST', '/api/teacher/groups', { title: 'Группа 15 (вечер)', students: 'Иванова Айпери\nКасымов Эрлан', position: 'js/21' })).data;
    // ссылки на урок 21 созданы заранее и уже в CRM у обеих групп; у 14 — ещё и на урок 22
    const link14 = (await call('POST', '/api/live/create', { lesson: 'js/21', group: g14.id })).data.code;
    const link15 = (await call('POST', '/api/live/create', { lesson: 'js/21', group: g15.id })).data.code;
    const next14 = (await call('POST', '/api/live/create', { lesson: 'js/22', group: g14.id })).data.code;
    assert.notEqual(link14, link15);
    await db.run('INSERT INTO lesson_prep (group_id, lesson_id, student_id, at) VALUES (?, ?, ?, ?)', [g14.id, 'js/21', g14.students[1].id, Date.now()]);
    const m = (await call('POST', `/api/teacher/groups/${g15.id}/merge`, { from: g14.id })).data;
    assert.ok(m.id, JSON.stringify(m));
    // преподаватель берёт ссылку урока 21 у объединённой группы — это ссылка 15, и ведёт по ней
    const again = (await call('POST', '/api/live/create', { lesson: 'js/21', group: g15.id })).data;
    assert.equal(again.code, link15, 'у объединённой группы одна ссылка на урок');
    assert.equal((await call('POST', '/api/live/create', { lesson: 'js/22', group: g15.id })).data.code, next14, 'ссылка 14 на урок 22 — теперь ссылка объединённой');
    await call('POST', `/api/live/${link15}/go`, { state: { slide: 3 } }, { 'x-real-ip': SCHOOL });
    // ученик 14 открывает старую ссылку из CRM — он в той же трансляции
    const pr = (await call('GET', `/api/teacher/lessons/js/21/prep?group=${g15.id}`)).data;
    assert.equal(pr.students.find((x) => x.id === g14.students[1].id).ready, true, 'подготовка до объединения сохранилась');
    const v = (await call('GET', `/api/live/${link14}`)).data;
    assert.equal(v.code, link15); assert.equal(v.mode, 'live'); assert.equal(v.state.slide, 3);
    const b = await att.beat(link14, { device: 'dev-a', pin: g14.students[0].pin, visible: true }, SCHOOL);
    assert.equal(b.name, 'Асанова Алина');
    await att.beat(link15, { device: 'dev-i', pin: g15.students[0].pin, visible: true }, SCHOOL);
    const now = (await call('GET', `/api/live/${link15}/attendance`)).data;
    const names = JSON.stringify(now);
    assert.ok(names.includes('Асанова') && names.includes('Иванова'), 'обе группы — на одном занятии');
    // список ссылок урока для CRM — без склеенной
    const crm = (await call('GET', '/api/live/rooms/js/21')).data;
    if (Array.isArray(crm)) assert.ok(!crm.some((r) => r.code === link14), 'склеенная ссылка не предлагается');
    // отмена: у 14 снова своя ссылка
    await call('POST', `/api/teacher/merges/${m.id}/undo`);
    assert.equal((await call('GET', `/api/live/${link14}`)).data.code, link14);
    assert.equal((await call('POST', '/api/live/create', { lesson: 'js/21', group: g14.id })).data.code, link14);
  } finally { server.close(); }
});

// 28.11 (известная проблема с 24.11): объединение шло без транзакции — ошибка или обрыв функции посередине оставляли
// учеников наполовину в двух группах, а записи об объединении (и «Отменить») не было. Теперь — целиком или никак
test('объединение с ошибкой в конце — ничего не изменилось: ученики, ссылки и архив как были', async () => {
  const { call, server } = await startServer();
  try {
    await call('POST', '/api/teacher/login', { password: 'secret' });
    const a = (await call('POST', '/api/teacher/groups', { title: 'Целиком А', position: 'js/14', students: 'Асанова Алина' })).data;
    const b = (await call('POST', '/api/teacher/groups', { title: 'Целиком Б', position: 'js/14', students: 'Беков Тимур\nКасымов Арсен' })).data;
    const r = await call('POST', `/api/teacher/groups/${a.id}/merge`, { from: b.id, title: 'Целиком АБ', schedule: [{ d: 9, t: '19:00' }] });
    assert.equal(r.status, 400, 'неверное расписание — отказ');
    const ga = (await call('GET', `/api/teacher/groups/${a.id}/students`)).data, gb = (await call('GET', `/api/teacher/groups/${b.id}/students`)).data;
    assert.deepEqual([ga.title, ga.count, gb.count, !!gb.archived], ['Целиком А', 1, 2, false], 'ученики, название и архив — как до объединения');
    assert.deepEqual((await call('GET', `/api/teacher/groups/${a.id}`)).data.merges.from, [], 'объединения нет');
  } finally { server.close(); }
});
