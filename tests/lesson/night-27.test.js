// Ночь 27.12: случаи, которые нашли проверки «сам урок», «учёба ученика» и «права доступа». Каждый на старом коде падал
// Сценарии: docs/SCENARIOS.md «Ночь 27.12»
import { test } from 'node:test';
import assert from 'node:assert/strict';
import zlib from 'node:zlib';
import { startServer } from './helpers.js';
import { getDb } from '../../server/db.js';
import * as att from '../../server/services/attendance.js';
import * as groups from '../../server/services/groups.js';
import * as merge from '../../server/services/merge.js';
import * as crm from '../../server/services/crm-events.js';
import { absentRuns } from '../../server/services/notices.js';
import { studentsTable } from '../../server/services/students.js';
import { reportLink } from '../../server/services/summary.js';
import { readZip } from '../../server/zip.js';

const MIN = 60_000, DAY = 864e5, WIFI = '77.88.1.10', HOME = '31.1.2.3', LOGIN = ['POST', '/api/teacher/login', { password: 'secret' }];
const by = (g, n) => g.students.find((s) => s.fullName.startsWith(n));
async function group(call, title, students, position = 'js/14') {
  const g = (await call('POST', '/api/teacher/groups', { title, students, position })).data, db = await getDb();
  await db.run('UPDATE students SET created_at = created_at - ?, joined_at = NULL WHERE group_id = ?', [60 * DAY, g.id]);
  await db.run('UPDATE group_lessons SET at = at - ? WHERE group_id = ?', [60 * DAY, g.id]);
  groups.forgetGroup(g.id);
  return groups.get(g.id);
}
const room = async (call, g, lesson = 'js/14') => (await call('POST', '/api/live/create', { lesson, group: g.id })).data.code;
// трансляция: пульт раз в минуту, ученики раз в 30 секунд
async function run(code, from, to, list) {
  for (let t = from; t <= to; t += 30_000) {
    if ((t - from) % MIN === 0) await (t === from ? att.teacherStart : att.teacherSeen)(code, WIFI, t);
    for (const s of list) if (t >= from + (s.from || 0) * MIN && t <= from + (s.to ?? 1e9) * MIN) await att.beat(code, { device: s.dev, pin: s.pin, visible: true }, s.ip || WIFI, t);
  }
}
const cells = async (g, now) => (await att.groupAttendance(await groups.get(g.id), now)).meetings;
async function past(g, id, lesson, at, here, joint = null) {
  const db = await getDb(), end = at + 90 * MIN;
  await db.run('INSERT INTO class_meetings (id, room_code, group_id, lesson_id, started_at, ended_at, last_teacher_at, teacher_ip, teacher_ips, paused_ms, joint_group, end_reason) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?)',
    [id, 'r-' + id, g.id, lesson, at, end, end, WIFI, JSON.stringify([WIFI]), joint, 'stop']);
  for (const s of here) await db.run('INSERT INTO attendance (meeting_id, name_key, full_name, device, first_seen, last_seen, online_ms, visible_ms, gaps, class_beats, online_beats, student_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, 180, 0, ?)',
    [id, s.key, s.fullName, 'd-' + s.id, at, end, 90 * MIN, 90 * MIN, s.id]);
}

test('вернулся с заморозки, перешёл в другую группу: пропуски чужих дней — не «не ходит» и не долг', async () => {
  const { server, call } = await startServer();
  try {
    await call(...LOGIN);
    const now = Date.now(), g = await group(call, 'Лёд', 'Ледов Иван\nСолнцев Пётр\nПрогулов Ян', 'html/01'), [a, b, c] = ['Ледов', 'Солнцев', 'Прогулов'].map((n) => by(g, n));
    await past(g, 'f1', 'html/01', now - 18 * DAY, [a, b, c]);
    await merge.freeze(a.id, { why: 'health', until: now + 5 * DAY }, null, now - 17 * DAY);
    await past(g, 'f2', 'html/02', now - 10 * DAY, [b]);
    await past(g, 'f3', 'html/03', now - 6 * DAY, [b]);
    await groups.updateStudent(a.id, { archived: false }, now - 3600e3, {});
    const ms = await cells(g, now);
    assert.deepEqual(ms.map((m) => m.cells['s:' + a.id]?.status), ['present', undefined, undefined]);
    assert.deepEqual(ms.map((m) => m.cells['s:' + c.id]?.status), ['present', 'absent', 'absent'], 'кто просто не ходил, виден');
    const table = await studentsTable(0, await groups.get(g.id));
    assert.equal(table.rows.find((r) => r.studentId === a.id).st, undefined, 'служебное в ответ не уходит');
    // перевод: прошлые пропуски и новые занятия — одна лента, группа нынешняя
    const h = await group(call, 'Новая', 'Котов Юрий', 'html/01');
    await merge.moveStudent(c.id, h.id, now - 5 * DAY, null, { reason: 'time', note: '' });
    for (const [i, d] of [3, 1].entries()) await past(h, 'h' + i, 'html/0' + (i + 1), now - d * DAY, [c, h.students[0]]);
    const run2 = (await absentRuns(now)).filter((x) => x.s.studentId === c.id);
    assert.equal(run2.length, 1);
    assert.equal(run2[0].groupId, h.id);
    assert.deepEqual(run2[0].list.map((x) => x.status), ['present', 'absent', 'absent', 'present', 'present']);
    // саппорт исправляет прошлый урок того, кто уже перешёл
    await att.mark('f2', { studentId: c.id, status: 'class', reason: 'был, сел телефон' }, now);
  } finally { server.close(); }
});

test('отпросился на день, а не на урок: в этот день вели другой урок, а на следующий раз не пришёл', async () => {
  const { server, call } = await startServer();
  try {
    await call(...LOGIN);
    const g = await group(call, 'Дни', 'Просов Глеб\nДругов Ян', 'html/05'), p = by(g, 'Просов'), other = by(g, 'Другов'), db = await getDb(), now = Date.now();
    await db.run('UPDATE study_groups SET schedule = ? WHERE id = ?', [JSON.stringify([1, 2, 3, 4, 5, 6, 7].map((d) => ({ d, t: '19:00' }))), g.id]);
    groups.forgetGroup(g.id);
    const k = (await reportLink(p.id)).token;
    assert.equal((await call('POST', `/api/me/${k}/excuse`, { reason: 'иду к врачу', device: 'dx' })).status, 200);
    const at = Number((await db.get('SELECT for_at FROM attendance_excuses WHERE student_id = ?', [p.id])).for_at);
    assert.ok(at > now);
    await past(g, 'e1', 'html/04', at, [other]);
    await past(g, 'e2', 'html/05', at + DAY, [other]);
    assert.deepEqual((await cells(g, at + 2 * DAY)).map((m) => m.cells['s:' + p.id].status), ['excused', 'absent']);
  } finally { server.close(); }
});

test('урок: забыли закончить, случайно закончили, вторая отметка при Wi-Fi, заглянули в практику', async () => {
  const { server, call } = await startServer();
  try {
    await call(...LOGIN);
    const g = await group(call, 'Урок', 'Асанова Алина\nБеков Тимур'), A = by(g, 'Асанова'), B = by(g, 'Беков');
    const t0 = Date.now() - 30 * DAY, code = await room(call, g), online = { dev: 'a', pin: A.pin, ip: HOME }, inClass = { dev: 'b', pin: B.pin };
    // ноутбук остался открыт ещё 3 часа
    await run(code, t0, t0 + 270 * MIN, [{ ...online, to: 90 }, { ...inClass, to: 90 }]);
    await att.teacherStop(code, t0 + 270 * MIN);
    let m = (await cells(g, t0 + DAY)).at(-1).cells['s:' + A.id];
    assert.deepEqual([m.status, !!m.left], ['present', false]);
    // «Закончить» случайно, через 2 минуты продолжили; Беков ушёл за минуту до этого
    const t1 = t0 + 2 * DAY;
    await run(code, t1, t1 + 70 * MIN, [online, { ...inClass, to: 69 }]);
    await att.teacherStop(code, t1 + 70 * MIN);
    await run(code, t1 + 72 * MIN, t1 + 92 * MIN, [online]);
    await att.teacherStop(code, t1 + 92 * MIN);
    const list = await cells(g, t1 + DAY);
    assert.equal(list.length, 2, 'одно занятие, а не два');
    // вторая отметка: узнанного по Wi-Fi о ней не спрашивают, значит, и «ушёл раньше» нет
    const t2 = t1 + 2 * DAY;
    await run(code, t2, t2 + 40 * MIN, [inClass]);
    await att.startCheck2(code, t2 + 40 * MIN);
    await run(code, t2 + 41 * MIN, t2 + 89 * MIN, [inClass]);
    await att.teacherStop(code, t2 + 90 * MIN);
    m = (await cells(g, t2 + DAY)).at(-1).cells['s:' + B.id];
    assert.deepEqual([m.status, !!m.left], ['present', false]);
  } finally { server.close(); }
});

test('пара групп: тёзки, вопросы, «не вы?», доп. занятие, «Всё верно» и запись', async () => {
  const { server, call } = await startServer();
  try {
    await call(...LOGIN);
    const x = await group(call, 'Пара А', 'Асанова Алина'), y = await group(call, 'Пара Б', 'Асанова Алина');
    await groups.setJoint(x.id, y.id);
    const code = await room(call, x), beat = (dev, pin) => call('POST', `/api/live/${code}/beat`, { device: dev, pin, visible: true }, { 'x-real-ip': WIFI });
    assert.equal((await call('POST', `/api/live/${code}/go`, { state: { slide: 0 } }, { 'x-real-ip': WIFI })).status, 200);
    assert.equal((await beat('d1', x.students[0].pin)).status, 200);
    assert.equal((await beat('d2', y.students[0].pin)).status, 200, 'тёзка из второй группы отмечается');
    assert.equal((await beat('d2')).status, 200);
    assert.equal(Number((await (await getDb()).get("SELECT COUNT(*) AS n FROM attendance WHERE device IN ('d1', 'd2')")).n), 2);
    await call('POST', `/api/live/${code}/question`, { device: 'd1', text: 'секрет первой' });
    assert.equal((await call('POST', `/api/live/${code}/question/mine`, { device: 'd2' })).data.status, 'none');
    assert.equal((await call('GET', `/api/live/${code}/attendance`)).data.students.length, 2, 'второй экран — обе группы');
    await att.forgetDevice(code, 'd2');
    assert.equal((await beat('d2')).status, 401);
    // «Всё верно» по одной группе не закрывает вторую
    const now = Date.now(), checks = await import('../../server/services/checks.js'), U = { id: 'u1', name: 'Саппорт', role: 'support' };
    await past(x, 'jj', 'html/01', now - 5 * DAY, [x.students[0]], y.id);
    await checks.confirm('jj', U, now, x.id);
    const seen = async (g) => { const o = await checks.overview([{ id: g.id }], now); return !!Object.values(o).flat().find((m) => m.meetingId === 'jj').check; };
    assert.deepEqual([await seen(x), await seen(y)], [true, false]);
    // запись общего урока видна обеим
    const rec = await import('../../server/services/recordings.js');
    await rec.setPart(x.id, 'html/01', 1, 'https://youtu.be/dQw4w9WgXcQ');
    assert.equal((await rec.shown(y.id, 'html/01')).parts.length, 1);
    // пара занимает одну аудиторию: вторая свободна для доп. занятия
    // 3 часа ночи: группы соседних тестов на это время не попадают (тест падал в понедельник вечером)
    const at = Math.floor((now + 6 * 36e5) / DAY + 3) * DAY - 3 * 36e5, d = new Date(at + 6 * 36e5), t = d.toISOString().slice(11, 16), w = d.getUTCDay() || 7;
    await (await getDb()).run('UPDATE study_groups SET schedule = ? WHERE id IN (?, ?)', [JSON.stringify([{ d: w, t }]), x.id, y.id]);
    groups.forgetGroup(x.id); groups.forgetGroup(y.id);
    await (await import('../../server/services/extra.js')).check(at, 'другой', 'room');
  } finally { server.close(); }
});

test('доступ: новый пароль закрывает кабинет; чужой тест, итоговый и анкету по имени не открыть', async () => {
  const { server, call } = await startServer();
  try {
    await call(...LOGIN);
    const g = (await call('POST', '/api/manager/groups', { title: 'Доступ', position: 'js/14' })).data, db = await getDb();
    await crm.apply('students', 'student.sale', { id: 1, type: 'student.sale', at: new Date().toISOString(), code: 'Ab1Cd2', name: 'Беков Тимур', phone: '0555 111 222', status: 'paid', reason: null });
    const sid = (await call('POST', '/api/manager/accounts/codes/Ab1Cd2/place', { groupId: g.id })).data.studentId;
    // одноклассник вошёл первым по номеру и 0000
    const login = await call('POST', '/api/account/login', { login: '0555111222', password: '0000' });
    const k = (await call('POST', '/api/account/state', { a: login.data.a, device: 'чужой' })).data.k;
    assert.equal((await call('GET', `/api/me/${k}/cabinet`)).status, 200);
    const own = await call('POST', '/api/account/password', { a: login.data.a, password: 'timur-2026!' });
    assert.equal((await call('GET', `/api/me/${k}/cabinet`)).status, 404, 'прежний ключ закрыт');
    assert.equal(Number((await db.get('SELECT COUNT(*) AS n FROM student_devices WHERE student_id = ?', [sid])).n), 0, 'чужой телефон забыт');
    const st = (await call('POST', '/api/account/state', { a: own.data.a, device: 'свой' })).data;
    assert.equal((await call('GET', `/api/me/${st.k}/cabinet`)).status, 200, 'сам ученик входит');

    // тест урока: открытую попытку ученика по одному имени не отдаём
    const code = await room(call, g), mine = (await call('POST', '/api/lesson/start', { lessonId: 'js/14', g: code, device: 'свой' })).data;
    assert.ok(mine.token);
    const alien = await call('POST', '/api/lesson/start', { lessonId: 'js/14', fullName: 'Беков Тимур', device: 'чужой' });
    assert.notEqual(alien.data.token, mine.token);

    // итоговый: «меня нет в списке» под именем одноклассника
    const s = (await call('POST', '/api/teacher/sessions', { groupId: g.id, block: 'html' })).data;
    const join = (b) => call('POST', '/api/exam/join', { code: s.code, ...b });
    assert.equal((await join({ manual: true, lastName: 'Беков', firstName: 'Тимур', confirm: true, device: 'чужой' })).status, 409);
    assert.equal((await join({ device: 'свой' })).status, 200);

    // анкета по чужой ссылке: у записи уже есть аккаунт
    const link = (await call('POST', `/api/teacher/groups/${g.id}/invites`, { list: '+996 700 123 456 Ким' })).data;
    const token = (await db.get('SELECT token FROM enroll_invites WHERE group_id = ?', [g.id]))?.token;
    assert.ok(token, JSON.stringify(link).slice(0, 200));
    const r = await call('POST', `/api/anketa/${token}`, { lastName: 'Беков', firstName: 'Тимур', middleName: 'Асанович', phone: '+996700123456', birth: '05.05.2005', consent: true, mode: 'class', aim: 'job', chose: ['program'], parentName: '', parentPhone: '', confirm: true, device: 'чужой' });
    assert.equal(r.status, 409, JSON.stringify(r.data).slice(0, 300));
  } finally { server.close(); }
});

test('тест урока: вопрос убрали, пока попытка открыта, — тест открывается и считается по оставшимся', async () => {
  const { server, call } = await startServer();
  try {
    const db = await getDb(), t = (await call('POST', '/api/lesson/start', { lessonId: 'js/14', fullName: 'Асанова Алина', device: 'q' })).data.token, H = { 'x-attempt-token': t };
    const a = await db.get('SELECT layout FROM quiz_attempts WHERE token = ?', [t]);
    await db.run('UPDATE quiz_attempts SET layout = ? WHERE token = ?', [JSON.stringify([...JSON.parse(a.layout), { id: 'убран', perm: [0, 1] }]), t]);
    const s = await call('GET', '/api/lesson/state', undefined, H);
    assert.equal(s.status, 200); assert.equal(s.data.questions.length, 3);
    assert.equal((await call('POST', '/api/lesson/finish', {}, H)).data.review.total, 3);
    const [x, y] = [await call('POST', '/api/lesson/retake', {}, H), await call('POST', '/api/lesson/retake', {}, H)];
    assert.equal(x.data.token, y.data.token, 'двойное нажатие — одна попытка');
  } finally { server.close(); }
});

// маленький архив: записи указывают на одни и те же сжатые данные, а размер в заголовке занижен
function zip(names, body, declared = body.length, flags = 0) {
  const data = zlib.deflateRawSync(body), head = Buffer.alloc(30);
  head.writeUInt32LE(0x04034b50, 0); head.writeUInt16LE(8, 8);
  const cd = names.map((n) => { const raw = Buffer.isBuffer(n) ? n : Buffer.from(n), h = Buffer.alloc(46); h.writeUInt32LE(0x02014b50, 0); h.writeUInt16LE(flags, 8); h.writeUInt16LE(8, 10); h.writeUInt32LE(data.length, 20); h.writeUInt32LE(declared, 24); h.writeUInt16LE(raw.length, 28); return Buffer.concat([h, raw]); });
  const dir = Buffer.concat(cd), end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(names.length, 10); end.writeUInt32LE(dir.length, 12); end.writeUInt32LE(30 + data.length, 16);
  return Buffer.concat([head, data, dir, end]);
}
test('архив: настоящий размер, а не записанный; русские имена из Windows', () => {
  const big = Buffer.alloc(2 * 1024 * 1024 - 1, 97);
  assert.throws(() => readZip(zip(Array.from({ length: 30 }, (_, i) => `p/${i}.txt`), big, 10)), (e) => e.status === 413);
  const cp866 = Buffer.from([0x84, 0xae, 0xac, 0xa0, 0x2f, 0x61, 0x2e, 0x63, 0x73, 0x73]); // «Дома/a.css»
  assert.deepEqual(Object.keys(readZip(zip([cp866], Buffer.from('a{}')))), ['Дома/a.css']);
  assert.deepEqual(Object.keys(readZip(zip(['Стили.css'], Buffer.from('a{}')))), ['Стили.css']);
});
