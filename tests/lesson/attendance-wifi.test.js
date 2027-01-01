// Посещаемость по Wi-Fi класса (решение преподавателя 13.11: «в классе» — по сети класса, иначе онлайн; код ученика один раз),
// гости урока («пришёл посмотреть») — отдельно от учеников, «ушёл раньше» — по тесту урока на занятии.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startServer } from './helpers.js';
import * as att from '../../server/services/attendance.js';
import { getDb } from '../../server/db.js';

const MIN = 60_000;
const SCHOOL = '77.88.1.10'; // Wi-Fi класса

test('Wi-Fi класса: запоминается по пульту, ученик в этой сети — «в классе» без кодов, остальные — онлайн', async () => {
  const { call, server } = await startServer();
  try {
    await call('POST', '/api/teacher/login', { password: 'secret' });
    const g = (await call('POST', '/api/teacher/groups', { title: 'Wi-Fi 15', students: 'Асанова Алина\nБеков Тимур', position: 'js/14' })).data;
    const st = Object.fromEntries(g.students.map((s) => [s.lastName, s]));
    // два занятия, пульт — в Wi-Fi класса: сеть становится доверенной
    for (const lesson of ['js/14', 'js/15']) {
      const code = (await call('POST', '/api/live/create', { lesson, group: g.id })).data.code;
      assert.equal((await call('POST', `/api/live/${code}/go`, { state: { slide: 0 } }, { 'x-real-ip': SCHOOL })).status, 200, lesson);
      const m = await (await getDb()).get('SELECT * FROM class_meetings WHERE room_code = ?', [code]);
      const t0 = Number(m.started_at);
      for (let t = t0 + MIN; t <= t0 + 30 * MIN; t += MIN) await att.teacherSeen(code, SCHOOL, t);
      await att.teacherStop(code, t0 + 30 * MIN);
    }
    const nets = (await call('GET', '/api/teacher/settings/networks')).data;
    assert.equal(nets.find((n) => n.net === SCHOOL).trusted, true, 'сеть класса запомнена (2 занятия)');
    // третье занятие: ноутбук преподавателя — на раздаче с телефона; ученики в Wi-Fi класса всё равно «в классе»
    const code = (await call('POST', '/api/live/create', { lesson: 'js/16', group: g.id })).data.code;
    await call('POST', `/api/live/${code}/go`, { state: { slide: 0 } }, { 'x-real-ip': '10.200.0.5' });
    let r = await call('POST', `/api/live/${code}/beat`, { device: 'lap-as', pin: st['Асанова'].pin, visible: true }, { 'x-real-ip': SCHOOL });
    assert.equal(r.data.place, 'class');
    r = await call('POST', `/api/live/${code}/beat`, { device: 'ph-bek', pin: st['Беков'].pin, visible: true }, { 'x-real-ip': '93.1.1.1' });
    assert.equal(r.data.place, 'online');
    // повторно код не нужен — устройство помнит ученика
    r = await call('POST', `/api/live/${code}/beat`, { device: 'lap-as', visible: true }, { 'x-real-ip': SCHOOL });
    assert.equal(r.data.name, 'Асанова Алина');
    // преподаватель может сказать «это не сеть класса»
    const off = (await call('PUT', '/api/teacher/settings/networks', { net: SCHOOL, status: 'no' })).data;
    assert.equal(off.find((n) => n.net === SCHOOL).trusted, false);
  } finally { server.close(); }
});

test('гости урока: «пришёл посмотреть» — отдельно от учеников, не в статистике', async () => {
  const { call, server } = await startServer();
  try {
    await call('POST', '/api/teacher/login', { password: 'secret' });
    const g = (await call('POST', '/api/teacher/groups', { title: 'Гости 16', students: 'Асанова Алина', position: 'js/14' })).data;
    const code = (await call('POST', '/api/live/create', { lesson: 'js/14', group: g.id })).data.code;
    await call('POST', `/api/live/${code}/go`, { state: { slide: 0 } }, { 'x-real-ip': SCHOOL });
    // гость: без кода ученика — имя и контакт; дальше устройство его помнит
    assert.equal((await call('POST', `/api/live/${code}/beat`, { device: 'guest-1', visible: true })).status, 401, 'без кода — не ученик');
    assert.equal((await call('POST', `/api/live/${code}/guest`, { device: 'guest-1', name: 'и' })).status, 400);
    assert.equal((await call('POST', `/api/live/${code}/guest`, { device: 'guest-1', name: 'Данияр Усенов', contact: '+996 555 000 111' })).status, 200);
    assert.deepEqual((await call('GET', `/api/live/${code}/who?device=guest-1`)).data.me, { name: 'Данияр Усенов', guest: true });
    const r = await call('POST', `/api/live/${code}/beat`, { device: 'guest-1', visible: true }, { 'x-real-ip': SCHOOL });
    assert.equal(r.data.guest, true); assert.equal(r.data.place, 'class');
    assert.equal((await call('POST', `/api/live/${code}/excuse`, { device: 'guest-1', reason: 'не смогу' })).status, 400, 'гость не отпрашивается');
    // на занятии — отдельной строкой, не в «из N на уроке»
    const j = (await call('GET', `/api/teacher/groups/${g.id}`)).data.attendance;
    const m = j.meetings.at(-1);
    assert.equal(Object.keys(m.cells).length, 1, 'в журнале — только ученики');
    const list = (await call('GET', `/api/teacher/lessons/js/14/attendance?group=${g.id}`)).data;
    assert.equal(list[0].totals.roster, 1); assert.equal(list[0].guests.length, 1); assert.equal(list[0].guests[0].name, 'Данияр Усенов');
  } finally { server.close(); }
});

test('«ушёл раньше» в классе — только если тест урока на занятии проводили, а ученик его не начал; с 28.12 тест дома, по нему не судим', async () => {
  const { call, server } = await startServer();
  att.setTestHomeSince(Date.now() + 864e5); // занятие ещё по прежнему правилу
  try {
    await call('POST', '/api/teacher/login', { password: 'secret' });
    const g = (await call('POST', '/api/teacher/groups', { title: 'Тест-конец 17', students: 'Асанова Алина\nБеков Тимур\nИванова Айпери', position: 'js/14' })).data;
    const st = Object.fromEntries(g.students.map((s) => [s.lastName, s]));
    const code = (await call('POST', '/api/live/create', { lesson: 'js/14', group: g.id })).data.code;
    await call('POST', `/api/live/${code}/go`, { state: { slide: 0 } }, { 'x-real-ip': SCHOOL });
    const db = await getDb();
    const m = await db.get('SELECT * FROM class_meetings WHERE room_code = ?', [code]);
    const t0 = Number(m.started_at);
    // как на уроке: пульт раз в минуту, ученики — пока страница открыта (Беков ушёл на 40-й минуте)
    const last = { Асанова: 85, Беков: 40, Иванова: 85 };
    for (let t = 0; t <= 90 * MIN; t += 30_000) {
      if (t % MIN === 0 && t > 0) await att.teacherSeen(code, SCHOOL, t0 + t);
      for (const k of Object.keys(last)) if (t <= last[k] * MIN) await att.beat(code, { device: 'd-' + k, pin: t === 0 ? st[k].pin : undefined, visible: true }, SCHOOL, t0 + t);
    }
    await att.teacherStop(code, t0 + 90 * MIN);
    // тест урока в конце занятия: Асанова и Иванова начали, Беков ушёл на 40-й минуте
    for (const k of ['Асанова', 'Иванова']) await db.run("INSERT INTO quiz_attempts (id, lesson_id, token, full_name, name_key, status, created_at, layout, answers, student_id) VALUES (?, 'js/14', ?, ?, ?, 'active', ?, '{}', '{}', ?)", ['qa-' + k, 'tok-' + k, k, k.toLowerCase(), t0 + 80 * MIN, st[k].id]);
    const list = (await call('GET', `/api/teacher/lessons/js/14/attendance?group=${g.id}`)).data;
    const by = Object.fromEntries(list[0].students.map((s) => [s.name.split(' ')[0], s]));
    assert.equal(by['Беков'].left, true);
    assert.ok(by['Беков'].evidence.some((e) => /тест урока на занятии не начал/.test(e)));
    assert.equal(by['Асанова'].left, false);
    assert.ok(by['Асанова'].evidence.some((e) => /тест урока на занятии/.test(e)));
    // тест теперь проходят дома: двое сделали его ещё в классе, третий из-за этого не «ушёл раньше»
    att.setTestHomeSince(0);
    const now = (await call('GET', `/api/teacher/lessons/js/14/attendance?group=${g.id}`)).data[0].students.find((s) => /Беков/.test(s.name));
    assert.equal(now.left, false);
  } finally { server.close(); }
});

test('обязательная часть: после «Отпустить на практику» онлайн может отключиться — присутствие по объяснению', async () => {
  const { call, server } = await startServer();
  try {
    await call('POST', '/api/teacher/login', { password: 'secret' });
    const g = (await call('POST', '/api/teacher/groups', { title: 'Обяз 15', students: 'Асанова Алина\nБеков Тимур\nИванова Айпери', position: 'js/14' })).data;
    const st = Object.fromEntries(g.students.map((s) => [s.lastName, s]));
    const code = (await call('POST', '/api/live/create', { lesson: 'js/14', group: g.id })).data.code;
    await call('POST', `/api/live/${code}/go`, { state: { slide: 0 } }, { 'x-real-ip': SCHOOL });
    const db = await getDb();
    const m = await db.get('SELECT * FROM class_meetings WHERE room_code = ?', [code]);
    const t0 = Number(m.started_at);
    // онлайн из дома: Асанова — до конца объяснения (60 мин), Беков — ушёл на 30-й, Иванова — всю пару
    const last = { Асанова: 61, Беков: 30, Иванова: 90 };
    for (let t = 0; t <= 90 * MIN; t += 30_000) {
      if (t % MIN === 0 && t > 0) await att.teacherSeen(code, SCHOOL, t0 + t);
      if (t === 60 * MIN) await att.practiceStart(code, t0 + t); // «Отпустить на практику»
      for (const k of Object.keys(last)) if (t <= last[k] * MIN) await att.beat(code, { device: 'h-' + k, pin: t === 0 ? st[k].pin : undefined, visible: true }, '93.1.1.' + k.length, t0 + t);
    }
    await att.teacherStop(code, t0 + 90 * MIN);
    const list = (await call('GET', `/api/teacher/lessons/js/14/attendance?group=${g.id}`)).data;
    assert.equal(list[0].practiceAt, t0 + 60 * MIN);
    const by = Object.fromEntries(list[0].students.map((s) => [s.name.split(' ')[0], s]));
    assert.equal(by['Асанова'].status, 'present', 'была всё объяснение, ушла на практике — «была»');
    assert.equal(by['Асанова'].left, false);
    assert.equal(by['Беков'].status, 'partial', 'ушёл посреди объяснения');
    assert.equal(by['Беков'].left, true);
    assert.equal(by['Иванова'].status, 'present');
    assert.ok(by['Иванова'].evidence.some((e) => /объяснение: 60 из 60 мин, практика 30 мин \(необязательно\)/.test(e)), by['Иванова'].evidence.join(' | '));
  } finally { server.close(); }
});

test('обязательная часть: дошли до слайда «Сам» — граница ставится сама', async () => {
  const { call, server } = await startServer();
  try {
    await call('POST', '/api/teacher/login', { password: 'secret' });
    const g = (await call('POST', '/api/teacher/groups', { title: 'Обяз 16', students: 'Асанова Алина', position: 'html/11' })).data;
    const code = (await call('POST', '/api/live/create', { lesson: 'html/11', group: g.id })).data.code;
    await call('POST', `/api/live/${code}/go`, { state: { slide: 0 } }, { 'x-real-ip': SCHOOL });
    const db = await getDb();
    const { lessonPlan } = await import('../../server/services/pace.js');
    // 27.11: практику урока каждый делает сам, обязательная часть заканчивается на ней (SPEC.md §7.23)
    // 29.11: практика начинается с «Печатаем код» (слайд перед практикой урока)
    const prac = lessonPlan('html/11').slides.find((s) => s.part === 'Проект урока' || s.part === 'Практика урока').i;
    await call('PUT', `/api/live/${code}`, { state: { slide: prac - 1, st: {} } }, { 'x-real-ip': SCHOOL });
    assert.equal((await db.get('SELECT practice_at FROM class_meetings WHERE room_code = ?', [code])).practice_at, null);
    // 27.12: первые 15 минут практика ничего не отмечает (учитель заглянул вперёд и вернулся)
    await call('PUT', `/api/live/${code}`, { state: { slide: prac, st: {} } }, { 'x-real-ip': SCHOOL });
    assert.equal((await db.get('SELECT practice_at FROM class_meetings WHERE room_code = ?', [code])).practice_at, null);
    await call('PUT', `/api/live/${code}`, { state: { slide: prac - 1, st: {} } }, { 'x-real-ip': SCHOOL });
    await db.run('UPDATE class_meetings SET started_at = started_at - 1200000 WHERE room_code = ?', [code]);
    await call('PUT', `/api/live/${code}`, { state: { slide: prac, st: {} } }, { 'x-real-ip': SCHOOL });
    assert.ok((await db.get('SELECT practice_at FROM class_meetings WHERE room_code = ?', [code])).practice_at, 'слайд практики урока — конец обязательной части');
  } finally { server.close(); }
});

test('урок = трансляция: опоздание от более позднего из «пара по расписанию» и «начало трансляции»; «Завершить» — урок проведён', async () => {
  const { call, server } = await startServer();
  try {
    await call('POST', '/api/teacher/login', { password: 'secret' });
    const g = (await call('POST', '/api/teacher/groups', { title: 'Урок=трансл 15', students: 'Асанова Алина\nБеков Тимур', position: 'js/14' })).data;
    const st = Object.fromEntries(g.students.map((s) => [s.lastName, s]));
    const now = Date.now();
    const hh = new Date(now).toLocaleTimeString('ru-RU', { hour: '2-digit', timeZone: process.env.APP_TZ || 'Asia/Bishkek' });
    await call('PUT', `/api/teacher/groups/${g.id}/schedule`, { schedule: [1, 2, 3, 4, 5, 6, 7].map((d) => ({ d, t: hh + ':00' })) });
    const code = (await call('POST', '/api/live/create', { lesson: 'js/14', group: g.id })).data.code;
    await call('POST', `/api/live/${code}/go`, { state: { slide: 0 } }, { 'x-real-ip': SCHOOL });
    const db = await getDb();
    const m = await db.get('SELECT * FROM class_meetings WHERE room_code = ?', [code]);
    const t0 = Number(m.started_at);
    // Асанова — сразу с началом трансляции (не опоздала, даже если пара по расписанию началась раньше); Беков — через 20 минут
    for (let t = 0; t <= 16 * MIN; t += 30_000) {
      if (t % MIN === 0 && t > 0) await att.teacherSeen(code, SCHOOL, t0 + t);
      await att.beat(code, { device: 'a', pin: t === 0 ? st['Асанова'].pin : undefined, visible: true }, SCHOOL, t0 + t);
      if (t >= 12 * MIN) await att.beat(code, { device: 'b', pin: t === 12 * MIN ? st['Беков'].pin : undefined, visible: true }, SCHOOL, t0 + t);
    }
    await att.teacherStop(code, t0 + 16 * MIN); // «Завершить трансляцию» на 16-й минуте
    const list = (await call('GET', `/api/teacher/lessons/js/14/attendance?group=${g.id}`)).data;
    assert.equal(list[0].endReason, 'stop');
    const by = Object.fromEntries(list[0].students.map((s) => [s.name.split(' ')[0], s]));
    assert.equal(by['Асанова'].late, false, 'пришла к началу трансляции — не опоздала');
    assert.equal(by['Беков'].late, true); assert.equal(by['Беков'].lateMin, 12);
    // программа: «Завершить» после 15+ минут — урок проведён
    const p = (await call('GET', `/api/teacher/groups/${g.id}/program`)).data;
    assert.equal(p.tracks.find((t) => t.id === 'js').done, 14, 'JS #14 проведён');
    // «Завершить» через 5 минут — похоже на ошибку: урок не засчитан
    const code2 = (await call('POST', '/api/live/create', { lesson: 'js/15', group: g.id })).data.code;
    await call('POST', `/api/live/${code2}/go`, { state: { slide: 0 } }, { 'x-real-ip': SCHOOL });
    const m2 = await db.get('SELECT * FROM class_meetings WHERE room_code = ?', [code2]);
    for (let t = MIN; t <= 5 * MIN; t += MIN) await att.teacherSeen(code2, SCHOOL, Number(m2.started_at) + t);
    await att.teacherStop(code2, Number(m2.started_at) + 5 * MIN);
    const p2 = (await call('GET', `/api/teacher/groups/${g.id}/program`)).data;
    assert.equal(p2.tracks.find((t) => t.id === 'js').done, 14, 'JS #15 за 5 минут — не проведён');
  } finally { server.close(); }
});

test('режим «сам»: попытка до ответа сохраняется за учеником; неизвестное устройство — нет', async () => {
  const { call, server } = await startServer();
  try {
    await call('POST', '/api/teacher/login', { password: 'secret' });
    const g = (await call('POST', '/api/teacher/groups', { title: 'Сам 15', students: 'Асанова Алина', position: 'js/14' })).data;
    const code = (await call('POST', '/api/live/create', { lesson: 'js/14', group: g.id })).data.code;
    await call('POST', `/api/live/${code}/beat`, { device: 'd-as', pin: g.students[0].pin, visible: true }); // устройство привязано
    let r = await call('POST', `/api/live/${code}/self-answer`, { device: 'd-as', lesson: 'js/14', slide: 3, kind: 'guess', item: '1', text: 'null' });
    assert.equal(r.data.ok, true);
    r = await call('POST', `/api/live/${code}/self-answer`, { device: 'chuzhoi', slide: 3, kind: 'guess', item: '1', text: 'x' });
    assert.equal(r.data.ok, false, 'неизвестное устройство — не сохраняем');
    assert.equal((await call('POST', `/api/live/${code}/self-answer`, { device: 'd-as', slide: 3, kind: 'hack', text: 'x' })).status, 400);
    const rows = await (await getDb()).all('SELECT * FROM self_answers');
    assert.equal(rows.length, 1); assert.equal(rows[0].student_id, g.students[0].id); assert.equal(rows[0].lesson_id, 'js/14');
  } finally { server.close(); }
});
