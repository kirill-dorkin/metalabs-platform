// Саппорт проверяет посещаемость (22.12, SPEC.md §7.35; Кирилл: «у саппорта что бы отображалось что вот какие студенты были на урооке
// и он проерял и поддтверждал правильно ли работает система на всякий случай»). Сценарий: docs/SCENARIOS.md «Саппорт проверяет посещаемость»
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startServer } from './helpers.js';
import { getDb } from '../../server/db.js';
import * as staff from '../../server/services/staff.js';
import { order } from '../../server/services/checks.js';

const DAY = 864e5, M = 60_000;

test('саппорт: кого система посчитала на уроке; «Всё верно» после окончания; исправление сразу в статистике, «внимании» и сигнале менеджеру', async () => {
  const { call, server } = await startServer();
  try {
    const db = await getDb();
    const mgr = await staff.create({ name: 'Менеджер Айгерим', login: 'sa-m', role: 'manager' });
    const sup = await staff.create({ name: 'Саппорт Нурлан', login: 'sa-s', role: 'support' });
    const tch = await staff.create({ name: 'Учитель Азамат', login: 'sa-t', role: 'teacher' });
    await call('POST', '/api/teacher/login', { login: 'sa-m', password: mgr.password });
    const made = await call('POST', '/api/manager/groups', { title: 'Проверка 1', position: 'js/14', students: 'Пропускова Айсулуу\nХодоков Бакыт\nНовенькая Алия' });
    assert.equal(made.status, 200, 'группа создана: ' + JSON.stringify(made.data));
    const g = made.data;
    await call('PUT', `/api/manager/groups/${g.id}/support`, { supportId: sup.id });
    await call('PUT', `/api/manager/groups/${g.id}/teacher`, { teacherId: tch.id });
    const st = await db.all('SELECT id, full_name FROM students WHERE group_id = ?', [g.id]);
    const miss = st.find((x) => x.full_name.startsWith('Пропускова')), here = st.find((x) => x.full_name.startsWith('Ходоков'));
    const now = Date.now();
    await db.run('UPDATE students SET created_at = ? WHERE group_id = ?', [now - 30 * DAY, g.id]);
    // три прошедших урока: Пропусковой система не видела ни разу; Ходоков был. Четвёртый идёт сейчас
    const starts = [now - 10 * DAY, now - 6 * DAY, now - 2 * DAY];
    for (const [i, id] of ['js/14', 'js/15', 'js/16'].entries()) {
      await db.run('INSERT INTO class_meetings (id, room_code, group_id, lesson_id, started_at, ended_at, last_teacher_at) VALUES (?, ?, ?, ?, ?, ?, ?)', ['sam' + i, 'r-sa' + i, g.id, id, starts[i], starts[i] + 80 * M, starts[i] + 80 * M]);
      await db.run('INSERT INTO attendance_marks (meeting_id, student_id, status, reason, at) VALUES (?, ?, ?, ?, ?)', ['sam' + i, here.id, 'class', 'тест', starts[i] + M]);
    }
    await db.run('INSERT INTO class_meetings (id, room_code, group_id, lesson_id, started_at, ended_at, last_teacher_at) VALUES (?, ?, ?, ?, ?, ?, ?)', ['samLive', 'r-saL', g.id, 'js/17', now - 20 * M, null, now - M]);
    // новенькая: в группе с последнего прошедшего урока
    await db.run("UPDATE students SET created_at = ? WHERE group_id = ? AND full_name = 'Новенькая Алия'", [starts[2] - DAY, g.id]);
    // сигнал менеджеру «не ходит» пришёл на втором пропуске подряд (notices.absentTwice)
    const sig = (await call('GET', '/api/manager/notices')).data.items.find((x) => x.id === `absent:${miss.id}:sam1`);
    assert.ok(sig, 'сигнал «не ходит» у менеджера до проверки');
    await call('POST', '/api/teacher/logout');

    await call('POST', '/api/teacher/login', { login: 'sa-s', password: sup.password });
    let c = (await call('GET', '/api/teacher/support')).data.checks;
    assert.deepEqual(c.live.map((x) => x.meetingId), ['samLive'], 'идущий урок — отдельно, не на проверку');
    assert.deepEqual(c.pending.map((x) => x.meetingId), ['sam2', 'sam1', 'sam0'], 'не проверены — свежие сверху');
    const last = c.pending[0];
    assert.equal(last.lesson, 'JavaScript #16');
    assert.equal(last.group, 'Проверка 1');
    assert.deepEqual(last.students.map((s) => [s.name, s.status, s.newcomer]), [['Новенькая Алия', 'absent', true], ['Пропускова Айсулуу', 'absent', false], ['Ходоков Бакыт', 'present', false]], 'каждый ученик словами системы; новичок помечен');
    assert.ok(!c.pending[2].students.some((s) => s.newcomer), 'на первом уроке группы новичков нет');
    // идущий урок подтвердить нельзя
    const early = await call('POST', '/api/teacher/meetings/samLive/confirm');
    assert.equal(early.status, 409);
    assert.match(early.data.error, /после его окончания/);
    // ошибка системы: Пропускова была в классе (сел телефон) — исправляет обычной ручной отметкой, потом «Всё верно»
    assert.equal((await call('POST', '/api/teacher/meetings/sam1/mark', { studentId: miss.id, status: 'class', reason: 'была в классе, сел телефон' })).status, 200);
    const ok = await call('POST', '/api/teacher/meetings/sam1/confirm');
    assert.equal(ok.status, 200, JSON.stringify(ok.data));
    assert.deepEqual([ok.data.check.by, ok.data.check.roleWord, ok.data.check.fixes], ['Саппорт Нурлан', 'саппорт', 1]);
    c = (await call('GET', '/api/teacher/support')).data.checks;
    assert.deepEqual(c.pending.map((x) => x.meetingId), ['sam2', 'sam0']);
    const done = c.done.find((x) => x.meetingId === 'sam1');
    assert.deepEqual(done.fixes.map((f) => [f.name, f.was, f.now, f.reason, f.by, f.roleWord]), [['Пропускова Айсулуу', 'не был', 'в классе', 'была в классе, сел телефон', 'Саппорт Нурлан', 'саппорт']], 'что исправил: было → стало, кто, почему');
    const row = await db.get("SELECT by_uid, by_role, was FROM attendance_marks WHERE meeting_id = 'sam1' AND student_id = ?", [miss.id]);
    assert.deepEqual([row.by_uid, row.by_role, row.was], [sup.id, 'support', 'absent'], 'в базе: кто исправил и что было');
    // исправление сразу в статистике и «Требуют внимания»: серии из трёх пропусков больше нет
    const a = (await call('GET', `/api/teacher/groups/${g.id}/analytics`)).data;
    const item = [...a.attention, ...a.watch].find((x) => x.studentId === miss.id);
    assert.ok(!item || !item.reasons.some((r) => /подряд/.test(r)), 'пропусков подряд нет: ' + JSON.stringify(item?.reasons));
    const grp = (await call('GET', `/api/teacher/groups/${g.id}`)).data;
    assert.equal(grp.attendance.perStudent['s:' + miss.id].present, 1, 'в журнале урок засчитан');
    // исправил после «Всё верно» — урок снова на проверку
    await call('POST', '/api/teacher/meetings/sam1/mark', { studentId: here.id, status: 'online', reason: 'был онлайн из дома' });
    c = (await call('GET', '/api/teacher/support')).data.checks;
    assert.deepEqual(c.pending.map((x) => x.meetingId), ['sam2', 'sam1', 'sam0'], 'изменили после проверки — снова на проверку');
    assert.equal(c.pending[1].changed, true);
    await call('POST', '/api/teacher/logout');

    // учитель группы не подтверждает (проверка — второй взгляд), но исправление видит
    await call('POST', '/api/teacher/login', { login: 'sa-t', password: tch.password });
    assert.equal((await call('POST', '/api/teacher/meetings/sam1/confirm')).status, 403);
    await call('POST', '/api/teacher/logout');

    // менеджер: сигнал «не ходит» помечен — урок исправлен
    await call('POST', '/api/teacher/login', { login: 'sa-m', password: mgr.password });
    const sig2 = (await call('GET', '/api/manager/notices')).data.items.find((x) => x.id === `absent:${miss.id}:sam1`);
    assert.deepEqual([sig2.fixed?.now, sig2.fixed?.by, sig2.fixed?.roleWord], ['в классе', 'Саппорт Нурлан', 'саппорт']);
  } finally { server.close(); }
});

test('порядок проверки: спорные первыми, потом свежие; проверенные и идущие отдельно', () => {
  const r = order([
    { meetingId: 'a', startedAt: 3, disputed: 0, live: false, check: null },
    { meetingId: 'b', startedAt: 1, disputed: 2, live: false, check: null },
    { meetingId: 'c', startedAt: 2, disputed: 0, live: false, check: { at: 1 }, changed: false },
    { meetingId: 'd', startedAt: 4, disputed: 0, live: true, check: null },
    { meetingId: 'e', startedAt: 0, disputed: 0, live: false, check: { at: 1 }, changed: true },
  ]);
  assert.deepEqual([r.pending.map((x) => x.meetingId), r.done.map((x) => x.meetingId), r.live.map((x) => x.meetingId)], [['b', 'a', 'e'], ['c'], ['d']]);
});
