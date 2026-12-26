// Обмен с CRM компании (22.11, docs/CRM-API.md): CRM по ключу забирает группы с учениками, посещаемость прошедших занятий
// и материалы уроков. Только чтение; без ключа на сервере — 503, неверный ключ — 401.
import { test } from 'node:test';
import * as settings from '../../server/services/settings.js';
import assert from 'node:assert/strict';
import { startServer } from './helpers.js';
import * as att from '../../server/services/attendance.js';
import { getDb } from '../../server/db.js';

const KEY = 'k'.repeat(32), SCHOOL = '77.88.1.10';

test('CRM: ключ, группы с учениками, посещаемость закончившихся занятий, материалы урока', async () => {
  const { call, server } = await startServer();
  const base = `http://localhost:${server.address().port}`;
  const crm = (p, key = KEY) => fetch(base + '/api/crm/v1' + p, { headers: key ? { authorization: 'Bearer ' + key } : {} }).then(async (r) => ({ status: r.status, data: await r.json() }));
  const saved = process.env.CRM_API_KEY;
  try {
    // ключ на сервере не задан — обмен закрыт
    delete process.env.CRM_API_KEY;
    assert.equal((await crm('/groups')).status, 503);
    process.env.CRM_API_KEY = KEY;
    assert.equal((await crm('/groups', null)).status, 401);
    assert.equal((await crm('/groups', 'x'.repeat(32))).status, 401, 'неверный ключ той же длины');

    await call('POST', '/api/teacher/login', { password: 'secret' });
    const g = (await call('POST', '/api/teacher/groups', { title: 'CRM 15', students: 'Асанова Алина\nБеков Тимур', position: 'js/21' })).data;
    const db = await getDb();
    await db.run("UPDATE students SET phone = '+996700111222' WHERE id = ?", [g.students[0].id]);
    await db.run('UPDATE students SET created_at = ? WHERE group_id = ?', [Date.now() - 7 * 864e5, g.id]); // в группе неделю — на занятии в счёт

    const gr = (await crm('/groups')).data;
    const mine = gr.groups.find((x) => x.id === g.id);
    assert.equal(mine.title, 'CRM 15');
    assert.deepEqual(mine.students.map((s) => [s.fullName, s.phone]), [['Асанова Алина', '+996700111222'], ['Беков Тимур', '']]);
    assert.ok(!JSON.stringify(gr).includes(g.students[0].pin), 'коды учеников не отдаём');

    // занятие: Асанова в классе, Беков не пришёл; закончилось 20 минут спустя
    const code = (await call('POST', '/api/live/create', { lesson: 'js/21', group: g.id })).data.code;
    await call('POST', `/api/live/${code}/go`, { state: { slide: 0 } }, { 'x-real-ip': SCHOOL });
    const m = await db.get('SELECT * FROM class_meetings WHERE room_code = ?', [code]);
    await att.beat(code, { device: 'a', pin: g.students[0].pin, visible: true }, SCHOOL, Number(m.started_at) + 1000);
    // пока идёт — в обмене его нет
    assert.equal((await crm('/attendance')).data.meetings.length, 0, 'идущее занятие не отдаём');
    const t0 = Number(m.started_at) - 40 * 60_000;
    await db.run("UPDATE class_meetings SET started_at = ?, last_teacher_at = ?, ended_at = ?, end_reason = 'stop' WHERE id = ?", [t0, t0 + 30 * 60_000, t0 + 30 * 60_000, m.id]);
    await db.run('UPDATE attendance SET first_seen = ?, last_seen = ? WHERE meeting_id = ?', [t0 + 60_000, t0 + 29 * 60_000, m.id]);
    const a = (await crm('/attendance?since=' + (t0 - 1))).data;
    assert.equal(a.meetings.length, 1);
    const one = a.meetings[0];
    assert.equal(one.groupId, g.id); assert.equal(one.lessonId, 'js/21'); assert.match(one.lessonTitle, /JavaScript #21/);
    const byName = Object.fromEntries(one.students.map((s) => [s.fullName, s]));
    assert.equal(byName['Асанова Алина'].status, 'present'); assert.equal(byName['Асанова Алина'].place, 'class');
    assert.equal(byName['Асанова Алина'].studentId, g.students[0].id);
    assert.equal(byName['Беков Тимур'].status, 'absent');
    assert.equal((await crm('/attendance?since=' + (t0 + 31 * 60_000))).data.meetings.length, 0, 'после since — ничего нового');
    assert.equal((await crm('/attendance?since=abc')).status, 200, 'кривой since — с начала');

    // короткая трансляция (проверка, < 15 минут) — не занятие
    await db.run('UPDATE class_meetings SET ended_at = started_at + 300000, last_teacher_at = started_at + 300000 WHERE id = ?', [m.id]);
    assert.equal((await crm('/attendance?since=0')).data.meetings.length, 0, 'короткая трансляция — не занятие');

    // материалы урока — как в «Для CRM»
    const ls = (await crm('/lessons')).data.lessons;
    assert.ok(ls.some((l) => l.id === 'js/21' && /Модули/.test(l.title)));
    const mat = (await crm('/lessons/js/21')).data;
    assert.match(mat.title, /JavaScript #21/);
    assert.ok(mat.materials.some((z) => z.url.endsWith('/js/21/materials/joint.zip')));
    assert.ok(mat.homework.length > 20, 'описание ДЗ');
    assert.ok(mat.links.some((l) => l.url.includes('/quiz/?lesson=js/21')));
    assert.deepEqual(mat.groupLinks.map((x) => [x.groupId, x.url.endsWith('?live=' + code), x.test.endsWith(`/quiz/?lesson=js/21&g=${code}`)]), [[g.id, true, true]], 'презентация и тест — за группой');
    assert.match(mat.description, /script\.js делим на файлы/, 'описание урока — с обложки');
    assert.equal(mat.goals.length, 5); assert.ok(!mat.goals.join(' ').includes('`'), 'цели без разметки');
    assert.ok(mat.presentation.endsWith('/js/21/'));
    assert.equal((await crm('/lessons/js/99')).status, 404);

    // занятия группы на 2 недели: дата → урок и его ссылки (CRM привязывает к своим занятиям по группе и дате)
    await call('PUT', `/api/teacher/groups/${g.id}/schedule`, { schedule: [1, 2, 3, 4, 5, 6, 7].map((d) => ({ d, t: '19:00' })) });
    const ses = (await crm(`/groups/${g.id}/sessions`)).data.sessions;
    const hol = await settings.holidays(), off = [...Array(14).keys()].filter((i) => settings.isOff(hol, Date.now() + (i + 1) * 864e5)).length;
    assert.ok(ses.length >= 13 - off, 'каждый день две недели, кроме каникул (26.12)');
    assert.ok(ses.every((x, i) => i === 0 || x.at > ses[i - 1].at), 'по времени');
    assert.ok(ses[0].lessonId && ses[0].title && ses[0].materials.endsWith('/api/crm/v1/lessons/' + ses[0].lessonId));
    assert.ok(ses[0].url && ses[0].test, 'ближайший урок — со ссылкой и тестом, даже если кабинет никто не открывал');
    const first = ses.find((x) => x.lessonId === 'js/21');
    if (first) assert.ok(first.url.endsWith('?live=' + code), 'существующая ссылка группы, не новая');
    assert.ok(ses.some((x) => x.url === null), 'дальние уроки — без ссылки, пока её нельзя создать');
    assert.equal((await crm('/groups/nope/sessions')).status, 404);
    // группа, для которой ссылки никто не создавал (кабинет не открывали): ближайший урок всё равно со ссылкой
    const g2 = (await call('POST', '/api/teacher/groups', { title: 'CRM 16', students: 'Ли Анна', position: 'js/10' })).data;
    await call('PUT', `/api/teacher/groups/${g2.id}/schedule`, { schedule: [{ d: 1, t: '19:00' }, { d: 3, t: '19:00' }, { d: 5, t: '19:00' }] });
    const s2 = (await crm(`/groups/${g2.id}/sessions`)).data.sessions;
    assert.equal(s2[0].lessonId, 'js/10');
    assert.ok(s2[0].url && s2[0].url.includes('/js/10/?live='), 'ссылка ближайшего урока создана сама');
  } finally { process.env.CRM_API_KEY = saved ?? ''; if (saved === undefined) delete process.env.CRM_API_KEY; server.close(); }
});
