// Совместные занятия (25.12, Кирилл: «их обьединятьь и не надо по факту… 14 с двумя месяцами, а у 15 с одним»): две группы
// (в CRM и LMS разные: оплата и длина программы) учатся вместе — один учитель, одно время, одна аудитория, одна трансляция.
// Ученик каждой входит по общей ссылке, отметка и прогресс — в своей группе, урок пройден у обеих (у растянутой — по её программе).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startServer } from './helpers.js';
import * as att from '../../server/services/attendance.js';
import { getDb } from '../../server/db.js';

const SCHOOL = '77.88.1.10';
const TUE = [{ d: 2, t: '19:00' }, { d: 4, t: '19:00' }, { d: 6, t: '19:00' }];

test('две группы вместе: одна аудитория, одна трансляция, отметка у своей группы, урок пройден у обеих', async () => {
  const { call, server } = await startServer();
  try {
    await call('POST', '/api/teacher/login', { password: 'secret' });
    const mk = async (title, students) => (await call('POST', '/api/teacher/groups', { title, students, position: 'react/03' })).data;
    const g14 = await mk('Fullstack-14', 'Асанова Алина\nБеков Тимур');
    const g15 = await mk('Fullstack-15', 'Иванова Айпери');
    const g18 = await mk('Fullstack-18', 'Касымов Эрлан');
    assert.equal((await call('PUT', `/api/manager/groups/${g18.id}/schedule`, { schedule: TUE })).status, 200);
    assert.equal((await call('PUT', `/api/manager/groups/${g14.id}/schedule`, { schedule: TUE })).status, 200);
    assert.equal((await call('PUT', `/api/manager/groups/${g15.id}/schedule`, { schedule: TUE })).status, 409, 'обе аудитории заняты');
    // вместе: одна аудитория на двоих
    assert.equal((await call('PATCH', `/api/manager/groups/${g15.id}`, { jointWith: g14.id })).status, 200);
    assert.equal((await call('GET', `/api/manager/groups/${g14.id}`)).data.jointWith, g15.id, 'связь в обе стороны');
    assert.equal((await call('PUT', `/api/manager/groups/${g15.id}/schedule`, { schedule: TUE })).status, 200, 'совместной группе аудитория не нужна');

    // второй месяц HTML&CSS у 14 задним числом: следующий урок тот же React #3, программа длиннее
    assert.equal((await call('PATCH', `/api/manager/groups/${g14.id}`, { stretch: true })).status, 200);
    assert.equal((await call('GET', `/api/manager/groups/${g14.id}`)).data.stretch, true);
    const p14 = (await call('GET', `/api/teacher/groups/${g14.id}/program`)).data, p15 = (await call('GET', `/api/teacher/groups/${g15.id}/program`)).data;
    assert.deepEqual(p14.current.map((x) => x.id), ['react/03']);
    assert.deepEqual(p15.current.map((x) => x.id), ['react/03']);
    assert.equal(p14.total - p15.total, p14.stretch.add, 'у 14 второй месяц в программе');
    assert.equal(p14.done - p15.done, p14.stretch.add, 'и он засчитан пройденным');

    // одна ссылка урока на обе группы
    const c14 = (await call('POST', '/api/live/create', { lesson: 'react/03', group: g14.id })).data.code;
    const c15 = (await call('POST', '/api/live/create', { lesson: 'react/03', group: g15.id })).data.code;
    assert.equal(c15, c14, 'ссылка общая');
    await call('POST', `/api/live/${c14}/go`, { state: { slide: 0 } }, { 'x-real-ip': SCHOOL });
    const db = await getDb();
    await db.run('UPDATE group_lessons SET at = at - 86400000');
    await db.run('UPDATE students SET created_at = created_at - 86400000, joined_at = joined_at - 86400000'); // ученики в группах со вчера // место в программе задали вчера (иначе «не пройден» перекрыл бы занятие)
    const m = await db.get('SELECT * FROM class_meetings WHERE room_code = ?', [c14]);
    assert.equal([m.group_id, m.joint_group].sort().join(), [g14.id, g15.id].sort().join(), 'одно занятие на обе группы');
    const t0 = Number(m.started_at) + 1000;
    await att.beat(c14, { device: 'd-alina', pin: g14.students.find((s) => s.fullName.startsWith('Асанова')).pin, visible: true }, SCHOOL, t0);
    const ay = await att.beat(c14, { device: 'd-aypery', pin: g15.students[0].pin, visible: true }, SCHOOL, t0);
    assert.equal(ay.tracking, true, 'ученица 15 вошла в общую трансляцию по коду');
    assert.equal(ay.name, 'Иванова Айпери');
    assert.equal((await db.get('SELECT group_id FROM student_devices WHERE device = ?', ['d-aypery'])).group_id, g15.id, 'устройство — к её группе');
    // сводка практики на экране учителя — ученики обеих групп («прислали N из M»)
    const pv = await (await import('../../server/services/practice.js')).groupView(g15.id, 'js/12');
    const anyPart = Object.values(pv.parts || {})[0];
    assert.ok(anyPart, 'у JS #12 есть практика'); assert.equal(anyPart.students.length, 3, 'практика: ученики обеих групп');
    // занятие прошло 40 минут и закончено
    await db.run("UPDATE class_meetings SET started_at = started_at - 2400000, last_teacher_at = last_teacher_at - 2400000, ended_at = ?, end_reason = 'stop' WHERE id = ?", [Date.now() - 60000, m.id]);

    // урок пройден у обеих
    for (const g of [g14, g15]) {
      const p = (await call('GET', `/api/teacher/groups/${g.id}/program`)).data;
      assert.deepEqual(p.current.map((x) => x.id), ['react/04'], g.title + ': React #3 пройден');
    }
    // журнал каждой группы — её ученики
    const j15 = (await call('GET', `/api/teacher/lessons/react/03/attendance?group=${g15.id}`)).data;
    assert.deepEqual(j15[0].students.map((s) => [s.name, s.status]), [['Иванова Айпери', 'present']]);
    const j14 = (await call('GET', `/api/teacher/lessons/react/03/attendance?group=${g14.id}`)).data;
    assert.deepEqual(j14[0].students.map((s) => s.name).sort(), ['Асанова Алина', 'Беков Тимур']);
    assert.equal(j14[0].students.find((s) => s.name === 'Асанова Алина').status, 'present');
    assert.equal(j14[0].students.find((s) => s.name === 'Беков Тимур').status, 'absent');
    const a15 = await att.groupAttendance(await (await import('../../server/services/groups.js')).get(g15.id));
    assert.equal(a15.meetings.length, 1, 'совместное занятие в журнале 15');
    // учителю на странице урока без группы — ученики обеих
    const all = (await call('GET', '/api/teacher/lessons/react/03/attendance')).data;
    assert.equal(all[0].students.length, 3);

    // снять: группы снова отдельно, связь снята у обеих
    assert.equal((await call('PATCH', `/api/manager/groups/${g14.id}`, { jointWith: null })).status, 200);
    assert.equal((await call('GET', `/api/manager/groups/${g15.id}`)).data.jointWith, null);
  } finally { server.close(); }
});

// 26.12, Кирилл: «не смог провести занятие группе по ссылке». Ссылки у 14 и 15 были готовы до того, как группы связали, и на новый урок
// кабинет готовит их обеим одновременно: учитель вёл по одной, вторая группа весь урок видела «Урок скоро начнётся»
test('две группы вместе: ссылки были у каждой — после связи обе ведут в один урок, начать может учитель любой из двух', async () => {
  const { call, server } = await startServer();
  try {
    await call('POST', '/api/teacher/login', { password: 'secret' });
    const mk = async (title) => (await call('POST', '/api/teacher/groups', { title, students: 'Асанова Алина', position: 'react/03' })).data;
    const g14 = await mk('Fullstack-14s'), g15 = await mk('Fullstack-15s');
    const link = async (g, lesson = 'react/03') => (await call('POST', '/api/live/create', { lesson, group: g.id })).data.code;
    const c14 = await link(g14), c15 = await link(g15);
    assert.notEqual(c14, c15, 'пока группы отдельно, ссылки разные');
    assert.equal((await call('PATCH', `/api/manager/groups/${g15.id}`, { jointWith: g14.id })).status, 200);

    // учитель только у 15, начинает по её ссылке
    const nur = (await call('POST', '/api/teacher/staff', { name: 'Нурлан Учитель', login: 'nur-s', role: 'teacher' })).data;
    const db = await getDb(), gs = await import('../../server/services/groups.js');
    await db.run('UPDATE study_groups SET teacher_id = ? WHERE id = ?', [nur.id, g15.id]); gs.forgetGroup(g14.id); gs.forgetGroup(g15.id);
    assert.equal((await call('POST', '/api/teacher/login', { login: 'nur-s', password: nur.password })).status, 200);
    assert.equal((await call('POST', `/api/live/${c15}/go`, { state: { slide: 0, seq: 1 } })).status, 200, 'урок начался по ссылке 15');
    assert.equal((await call('PUT', `/api/live/${c15}`, { state: { slide: 6, st: { step: 2 }, seq: 2 } })).status, 200);
    for (const c of [c14, c15]) { const v = (await call('GET', '/api/live/' + c)).data; assert.deepEqual([v.mode, v.state.slide, v.state.st.step], ['live', 6, 2], 'обе ссылки: тот же слайд и шаг'); }
    assert.equal(Number((await db.get('SELECT COUNT(*) AS n FROM class_meetings WHERE group_id IN (?, ?)', [g14.id, g15.id])).n), 1, 'занятие одно');
    assert.equal((await call('POST', `/api/live/${c14}/stop`)).status, 200);

    await call('POST', '/api/teacher/login', { password: 'secret' });
    const rooms = (await call('GET', '/api/live/rooms?lesson=react/03')).data;
    assert.equal(rooms.find((r) => r.group === g14.id)?.code, rooms.find((r) => r.group === g15.id)?.code, 'на странице урока ссылка есть у обеих групп');

    // новый урок: кабинет готовит ссылки обеим сразу
    const two = await Promise.all([link(g14, 'react/04'), link(g15, 'react/04')]);
    const [a, b] = await Promise.all(two.map(async (c) => (await call('GET', '/api/live/' + c)).data.code));
    assert.equal(a, b, 'созданы одновременно — всё равно одна трансляция');

    // «Готов ли урок» (26.12): занятие в ближайшие сутки. Всё в порядке — дел нет; урок у пары разный — первым делом учителю и менеджеру
    const at = new Date(Date.now() + 6 * 3600_000 + 3 * 3600_000), slot = [{ d: at.getUTCDay() || 7, t: String(at.getUTCHours()).padStart(2, '0') + ':00' }];
    for (const g of [g14, g15]) await db.run('UPDATE study_groups SET schedule = ? WHERE id = ?', [JSON.stringify(slot), g.id]);
    gs.forgetGroup(g14.id); gs.forgetGroup(g15.id);
    const ready = await import('../../server/services/ready.js'), mine = async () => (await ready.check()).problems.filter((x) => [g14.id, g15.id].includes(x.group));
    assert.deepEqual(await mine(), [], 'обе группы готовы');
    assert.ok((await call('GET', '/api/health')).data.ready.next24h >= 2, 'проверка видит занятия');
    assert.equal((await call('POST', `/api/teacher/groups/${g15.id}/program`, { position: 'react/06' })).status, 200);
    assert.ok((await mine()).some((x) => /урок там другой/.test(x.why)), JSON.stringify(await mine()));
    assert.equal((await call('GET', '/api/teacher/todo')).data[0].kind, 'ready', 'учителю — первым делом');
    assert.equal((await call('GET', '/api/manager/todo')).data[0].kind, 'ready', 'менеджеру тоже');

    // урок идёт 5 минут, у 14 не пришёл никто: пульт называет группу; ученица открыла — предупреждения нет
    const m = await db.get('SELECT * FROM class_meetings WHERE group_id IN (?, ?)', [g14.id, g15.id]), late = Number(m.started_at) + 6 * 60_000;
    assert.deepEqual((await att.nobody(m.id, late)).sort(), ['Fullstack-14s', 'Fullstack-15s']);
    assert.deepEqual(await att.nobody(m.id, Number(m.started_at) + 60_000), [], 'в первые минуты не торопим');
    await db.run('INSERT INTO attendance (meeting_id, name_key, full_name, student_id, first_seen, last_seen) VALUES (?, ?, ?, ?, ?, ?)', [m.id, 'x', 'Асанова Алина', g14.students[0].id, late, late]);
    assert.deepEqual(await att.nobody(m.id, late), ['Fullstack-15s']);

    // больше не вместе: у каждой своя ссылка
    assert.equal((await call('PATCH', `/api/manager/groups/${g14.id}`, { jointWith: null })).status, 200);
    assert.notEqual((await call('GET', '/api/live/' + c14)).data.code, (await call('GET', '/api/live/' + c15)).data.code);
  } finally { server.close(); }
});

// 26.12, Кирилл (скриншот «Групп»: у Fullstack-14 саппорт Бакыт, у связанной Fullstack-15 Айдай): «Я поменял саппорта, саппорт и у
// связанной группы должен был поменяться автоматически». Одно занятие на две группы: учитель и саппорт общие
test('две группы вместе: смена саппорта и учителя у одной меняет их и у связанной', async () => {
  const { call, server } = await startServer();
  try {
    await call('POST', '/api/teacher/login', { password: 'secret' });
    const mk = async (title) => (await call('POST', '/api/teacher/groups', { title, students: 'Асанова Алина', position: 'react/03' })).data;
    const g14 = await mk('Fullstack-14j'), g15 = await mk('Fullstack-15j'), g20 = await mk('Fullstack-20j');
    assert.equal((await call('PATCH', `/api/manager/groups/${g15.id}`, { jointWith: g14.id })).status, 200);
    const staff = async (name, login) => (await call('POST', '/api/teacher/staff', { name, login, role: 'teacher' })).data;
    const kirill = await staff('Кирилл Учитель', 'kir-j'), bakyt = await staff('Бакыт Саппорт', 'bak-j'), aidai = await staff('Айдай Саппорт', 'aid-j');
    assert.ok(kirill?.id && bakyt?.id && aidai?.id, 'сотрудники созданы');
    assert.equal((await call('PUT', `/api/manager/groups/${g14.id}/teacher`, { teacherId: kirill.id })).status, 200);
    assert.equal((await call('PUT', `/api/manager/groups/${g15.id}/support`, { supportId: aidai.id })).status, 200);
    assert.equal((await call('PUT', `/api/manager/groups/${g14.id}/support`, { supportId: bakyt.id })).status, 200);
    const get = async (g) => (await call('GET', `/api/manager/groups/${g.id}`)).data;
    assert.equal((await get(g15)).supportId, bakyt.id, 'саппорт связанной группы сменился вместе');
    assert.equal((await get(g15)).teacherId, kirill.id, 'учитель тоже общий');
    assert.equal((await get(g20)).supportId ?? null, null, 'несвязанную группу не трогает');

    // разные саппорты (как было до общей смены): дело менеджеру в «Сегодня», после выбора одного — дела нет
    const db = await getDb();
    await db.run('UPDATE study_groups SET support_id = ? WHERE id = ?', [aidai.id, g15.id]);
    const { forgetGroup } = await import('../../server/services/groups.js'); forgetGroup?.(g15.id);
    const diff = async () => (await call('GET', '/api/manager/todo')).data.filter((x) => /разные саппорты/.test(x.title));
    const d = await diff();
    assert.equal(d.length, 1, 'одно дело на пару');
    assert.match(d[0].text, /Бакыт Саппорт/); assert.match(d[0].text, /Айдай Саппорт/);
    assert.equal((await call('PUT', `/api/manager/groups/${g15.id}/support`, { supportId: aidai.id })).status, 200);
    assert.equal((await diff()).length, 0, 'выбрали одного — дело ушло');
    // тот же человек у связанной группы стоит учителем: ошибки нет, связанную группу не меняем, дело показывает разницу
    assert.equal((await call('PUT', `/api/manager/groups/${g20.id}/teacher`, { teacherId: kirill.id })).status, 200);
    await db.run('UPDATE study_groups SET teacher_id = ? WHERE id = ?', [bakyt.id, g15.id]); forgetGroup?.(g15.id);
    assert.equal((await call('PUT', `/api/manager/groups/${g14.id}/support`, { supportId: bakyt.id })).status, 200, 'без ошибки');
    assert.equal((await get(g15)).supportId, aidai.id, 'у связанной Бакыт учитель — саппортом его туда не ставим');
    assert.ok((await call('GET', '/api/manager/todo')).data.some((x) => /разные/.test(x.title)), 'разница в делах');
  } finally { server.close(); }
});
