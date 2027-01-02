// Рецензия 27.12: ошибки, которые внесла ночная работа
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startServer } from './helpers.js';
import { getDb } from '../../server/db.js';
import * as groups from '../../server/services/groups.js';
import * as ses from '../../server/services/sessions.js';

const sched = (days, t = '17:00') => days.map((d) => ({ d, t }));
async function start() { const s = await startServer(); await s.call('POST', '/api/teacher/login', { password: 'secret' }); return s; }

test('совместные группы: поправка на одно занятие у обеих, расписание сменили — сохраняется, а не ошибка', async () => {
  const { server, call } = await start();
  try {
    const mk = async (title) => (await call('POST', '/api/teacher/groups', { title, students: 'Асанова Алина', position: 'js/14' })).data;
    const a = await mk('Первая'), b = await mk('Вторая');
    for (const g of [a, b]) await groups.setSchedule(g.id, sched([1, 3, 5]));
    const db = await getDb(), slot = (await call('GET', `/api/teacher/groups/${a.id}/sessions`)).data.sessions[1].slot;
    for (const g of [a, b]) await ses.cancel(g.id, slot);
    await db.run('UPDATE study_groups SET joint_with = ? WHERE id = ?', [b.id, a.id]); await db.run('UPDATE study_groups SET joint_with = ? WHERE id = ?', [a.id, b.id]);
    groups.forgetGroup(a.id); groups.forgetGroup(b.id);
    // 02.01: расписание у пары одно и меняется у обеих; отмена переходит на ту же дату в новое время
    assert.deepEqual((await groups.setSchedule(a.id, sched([1, 3, 5], '19:00'))).schedule, sched([1, 3, 5], '19:00'));
    const mate = await groups.get(b.id);
    assert.deepEqual(mate.schedule, sched([1, 3, 5], '19:00'));
    for (const g of [await groups.get(a.id), mate]) assert.deepEqual((await ses.changes(g)).map((c) => c.slot), [slot + 2 * 3600e3]);
  } finally { server.close(); }
});

test('группа из архива: её аудиторию уже заняли — две группы в одной аудитории не встают', async () => {
  const { server, call } = await start();
  try {
    const mk = (title) => call('POST', '/api/manager/groups', { title, position: 'js/01', schedule: sched([2, 4, 6], '19:00'), room: '1' });
    const a = (await mk('Старая')).data;
    assert.equal((await call('PATCH', '/api/manager/groups/' + a.id, { archived: true })).status, 200);
    const b = await mk('Новая'); assert.equal(b.status, 200, JSON.stringify(b.data));
    const r = await call('PATCH', '/api/manager/groups/' + a.id, { archived: false });
    const [x, y] = [await groups.get(a.id), await groups.get(b.data.id)];
    assert.ok(x.archived || x.room !== y.room, `статус ${r.status}, обе в аудитории ${x.room}`);
  } finally { server.close(); }
});

test('анкета: ученик из CRM заполняет её с телефона, где вошёл в кабинет; с чужого телефона — отказ', async () => {
  const { server, call } = await start();
  try {
    const g = (await call('POST', '/api/teacher/groups', { title: 'Анкетная', students: 'Асанова Алина Бековна\nБеков Тимур Асанович', position: 'js/14' })).data, db = await getDb(), st = g.students[0];
    await db.run("INSERT INTO crm_codes (code, name, stage, updated_at, student_id) VALUES ('Aa1', 'Алина Асанова', 'paid', ?, ?)", [Date.now(), st.id]);
    const { create, submit } = await import('../../server/services/enroll.js');
    await create(g.id, 'Алина +996555123456'); const token = (await db.get('SELECT token FROM enroll_invites WHERE group_id = ?', [g.id])).token;
    const body = { lastName: 'Асанова', firstName: 'Алина', middleName: 'Бековна', mode: 'class', phone: '0555123456', birth: '05.05.2005', parentName: 'Асанов Бек', parentPhone: '0555123457', aim: 'job', chose: ['program'], consent: true, confirm: true };
    await assert.rejects(submit(token, body, { device: 'чужой' }), (e) => e.status === 409);
    await db.run('INSERT INTO student_devices (student_id, device, group_id, created_at, last_seen) VALUES (?, ?, ?, ?, ?)', [st.id, 'свой', g.id, 1, 1]);
    await submit(token, body, { device: 'свой' });
    assert.ok((await db.get('SELECT enrolled_at FROM students WHERE id = ?', [st.id])).enrolled_at);
  } finally { server.close(); }
});

test('TypeScript: одно имя у значения и у типа (const Role и type Role) — import значения работает', async () => {
  const { runJs } = await import('../../engine/js-check.js'), { readFileSync } = await import('node:fs');
  const t = JSON.parse(readFileSync(new URL('../../engine/practice-checks.json', import.meta.url), 'utf8'))['ts/06'].solo;
  const r = await runJs(t, { 'src/main.ts': "import { Role, type User } from './role';\nconst r: Role = Role.Admin;\nconsole.log(r);", 'src/role.ts': "export const Role = { Admin: 'admin' } as const;\nexport type Role = (typeof Role)[keyof typeof Role];\nexport interface User { role: Role }" });
  assert.equal(r.error, null); assert.deepEqual(r.logs, ['admin']);
});

test('практику открыли на 14-й минуте и остались на ней: конец обязательной части записан; вернулись к объяснению — нет', async () => {
  const pace = await import('../../server/services/pace.js'), db = await getDb(), now = Date.now(), M = 60_000;
  const { server, call } = await start();
  try {
    const g = (await call('POST', '/api/teacher/groups', { title: 'Практика рано', students: 'Асанова Алина', position: 'js/14' })).data;
    const slides = pace.lessonPlan('js/14').slides, pr = slides.findIndex((s) => s.part === 'Практика урока'); assert.ok(pr > 0);
    const run = async (id, back) => {
      await db.run('INSERT INTO class_meetings (id, room_code, group_id, lesson_id, started_at, last_teacher_at) VALUES (?, ?, ?, ?, ?, ?)', [id, id, g.id, 'js/14', now - 20 * M, now]);
      await pace.log(id, { slide: pr }, now - 6 * M); // 14-я минута
      if (back) await pace.log(id, { slide: 2 }, now - 5.5 * M);
      await pace.tick(id, now);
      return Number((await db.get('SELECT practice_at FROM class_meetings WHERE id = ?', [id])).practice_at || 0);
    };
    assert.ok(await run('den27-stay', false) > 0); assert.equal(await run('den27-back', true), 0);
  } finally { server.close(); }
});

test('соревнование: класс из 40 телефонов за одним Wi-Fi, минута опроса — сервер никому не отказывает', async () => {
  const { server, call } = await start();
  try {
    const { code } = (await call('POST', '/api/live/start', { lesson: 'js/11', state: { slide: 0 } })).data;
    const bad = [];
    for (let k = 0; k < 40; k++) { // 40 телефонов по 40 вопросов в минуту
      const all = await Promise.all(Array.from({ length: 40 }, (_, i) => call('GET', `/api/live/${code}/battle?device=d${i}`, undefined, { 'x-real-ip': '77.88.1.10' })));
      bad.push(...all.filter((r) => r.status === 429));
    }
    assert.equal(bad.length, 0, `отказов ${bad.length}`);
  } finally { server.close(); }
});
