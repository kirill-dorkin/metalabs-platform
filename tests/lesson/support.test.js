// Саппорт — второй учитель группы со своим кабинетом (22.12, SPEC.md §7.35; Кирилл: «Есть второй учитель, его называют саппортом.
// У него тоже должен быть свой кабинет. Там у него тоже высвечиваться должно, кто требует внимания. Типо не ходят или не сдают дз.
// Что бы они связывались. Либо они, либо менеджер»). Сценарий: docs/SCENARIOS.md «Саппорт: кто требует внимания, связался»
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startServer } from './helpers.js';
import { getDb } from '../../server/db.js';
import * as staff from '../../server/services/staff.js';
import { setWorkSince } from '../../server/services/work.js';

const DAY = 864e5, M = 60_000;

test('саппорт: менеджер ставит его группе; в кабинете — кто требует внимания (не ходит, не сдаёт ДЗ) и отметка «связался» у всех', async () => {
  const { call, server } = await startServer();
  try {
    setWorkSince(0);
    const db = await getDb();
    const mgr = await staff.create({ name: 'Менеджер Айгерим', login: 'sp-m', role: 'manager' });
    const sup = await staff.create({ name: 'Саппорт Нурлан', login: 'sp-s', role: 'support' });
    const tch = await staff.create({ name: 'Учитель Азамат', login: 'sp-t', role: 'teacher' });
    await call('POST', '/api/teacher/login', { login: 'sp-m', password: mgr.password });
    const g = (await call('POST', '/api/manager/groups', { title: 'Саппорт 1', position: 'js/14', students: 'Пропускова Айсулуу\nХодоков Бакыт' })).data;
    const other = (await call('POST', '/api/manager/groups', { title: 'Саппорт 2', position: 'js/14', students: 'Чужой Ученик' })).data;
    // саппорт — преподаватель (23.12, Кирилл: «Пусть будет преподаватель роль, а у группы как основной преподаватель или как саппорт»);
    // менеджер саппортом быть не может. Преподаватель-учитель саппортом другой группы — tests/lesson/teacher-and-support.test.js
    assert.equal((await call('PUT', `/api/manager/groups/${g.id}/support`, { supportId: mgr.id })).status, 400);
    const r = await call('PUT', `/api/manager/groups/${g.id}/support`, { supportId: sup.id });
    assert.equal(r.status, 200, JSON.stringify(r.data));
    assert.equal(r.data.supportId, sup.id);
    const list = (await call('GET', '/api/manager/groups')).data;
    assert.equal(list.groups.find((x) => x.id === g.id).supportId, sup.id);
    assert.ok(list.supports.some((x) => x.id === sup.id), 'в выборе — саппорты');
    await call('POST', '/api/teacher/logout');

    // данные: у Пропусковой — три пропуска подряд и два урока без ДЗ; родитель записан
    const full = (await db.all('SELECT id, full_name FROM students WHERE group_id = ?', [g.id]));
    const miss = full.find((x) => x.full_name === 'Пропускова Айсулуу'), here = full.find((x) => x.full_name === 'Ходоков Бакыт');
    await db.run('UPDATE students SET created_at = ?, parent_phone = ?, parent_name = ?, phone = ? WHERE group_id = ?', [Date.now() - 60 * DAY, '996700111222', 'Гульнара', '996555000111', g.id]);
    const now = Date.now();
    for (const [i, id] of ['js/14', 'js/15', 'js/16'].entries()) {
      const start = now - (30 - i * 9) * DAY;
      await db.run("INSERT INTO group_lessons (group_id, lesson_id, state, source, at) VALUES (?, ?, 'done', 'nobroadcast', ?) ON CONFLICT (group_id, lesson_id) DO UPDATE SET state = 'done', source = 'nobroadcast', at = excluded.at", [g.id, id, start]);
      await db.run('INSERT INTO class_meetings (id, room_code, group_id, lesson_id, started_at, ended_at, last_teacher_at) VALUES (?, ?, ?, ?, ?, ?, ?)', ['spm' + i, 'r-sp' + i, g.id, id, start, start + 80 * M, start + 80 * M]);
      await db.run('INSERT INTO attendance_marks (meeting_id, student_id, status, reason, at) VALUES (?, ?, ?, ?, ?)', ['spm' + i, here.id, 'present', null, start + M]);
    }

    // саппорт входит: видит только свою группу, кому нужно внимание — с причиной, телефоном ученика и родителя
    await call('POST', '/api/teacher/login', { login: 'sp-s', password: sup.password });
    assert.deepEqual((await call('GET', '/api/teacher/groups')).data.map((x) => x.id), [g.id], 'только своя группа');
    assert.equal((await call('GET', `/api/teacher/groups/${other.id}/analytics`)).status, 404, 'чужая — нет');
    let s = (await call('GET', '/api/teacher/support')).data;
    const item = s.attention.find((x) => x.studentId === miss.id);
    assert.ok(item, 'не ходит и не сдаёт — в списке: ' + JSON.stringify(s));
    assert.ok(item.reasons.some((x) => /пропущено 3 занятия подряд/.test(x)), item.reasons.join(' / '));
    assert.ok(item.reasons.some((x) => /не сдано домашнее задание/.test(x)), 'причина «не сдаёт ДЗ»: ' + item.reasons.join(' / '));
    assert.equal(item.group, 'Саппорт 1');
    assert.equal(item.parentPhone, '996700111222', 'саппорт связывается и с родителем');
    assert.match(item.texts.parent, /Гульнара/);
    assert.equal(item.contact, null);
    const card = (await call('GET', `/api/teacher/students/${miss.id}/report`)).data;
    assert.equal(card.student.pin, undefined, 'кода ученика саппорт не видит');
    // деньги и люди — не его: «Удержание» и раздел менеджера закрыты
    assert.equal((await call('GET', '/api/manager/retention')).status, 403);
    assert.equal((await call('GET', '/api/teacher/staff')).status, 403);

    // связался — отметка с именем и ролью; видно в его списке
    const c = await call('POST', `/api/teacher/students/${miss.id}/contact`, { note: 'Мама: болела, с понедельника придёт' });
    assert.equal(c.status, 200, JSON.stringify(c.data));
    assert.equal(c.data.contact.by, 'Саппорт Нурлан');
    assert.equal(c.data.contact.roleWord, 'саппорт');
    s = (await call('GET', '/api/teacher/support')).data;
    assert.equal(s.attention.find((x) => x.studentId === miss.id).contact.note, 'Мама: болела, с понедельника придёт');
    const stranger = (await db.get('SELECT id FROM students WHERE group_id = ?', [other.id])).id;
    assert.equal((await call('POST', `/api/teacher/students/${stranger}/contact`, {})).status, 404, 'ученику чужой группы — нет');
    await call('POST', '/api/teacher/logout');

    // менеджер видит, кто уже связался: в карточке и у сигнала «не ходит»
    await call('POST', '/api/teacher/login', { login: 'sp-m', password: mgr.password });
    const mc = (await call('GET', `/api/manager/students/${miss.id}`)).data;
    assert.equal(mc.contacts[0].by, 'Саппорт Нурлан');
    assert.equal(mc.support, 'Саппорт Нурлан');
    assert.ok(mc.grades && Array.isArray(mc.grades.lessons), 'оценки ученика в карточке менеджера');
    const sig = (await call('GET', '/api/manager/notices')).data.items.find((x) => x.kind === 'absent' && x.href.endsWith(miss.id));
    assert.ok(sig, 'сигнал «не ходит»');
    assert.equal(sig.contact.by, 'Саппорт Нурлан', 'у сигнала — кто уже связался');
    // менеджер тоже может отметить
    assert.equal((await call('POST', `/api/manager/students/${here.id}/contact`, { note: 'просто позвонил' })).data.contact.roleWord, 'менеджер');
    await call('POST', '/api/teacher/logout');

    // группа без саппорта: учитель видит то же внимание и тоже отмечает «связался»
    await call('POST', '/api/teacher/login', { password: 'secret' });
    await call('PUT', `/api/teacher/groups/${other.id}/teacher`, { teacherId: tch.id });
    await call('POST', '/api/teacher/logout');
    await call('POST', '/api/teacher/login', { login: 'sp-t', password: tch.password });
    assert.deepEqual((await call('GET', '/api/teacher/groups')).data.map((x) => x.id), [other.id]);
    const ost = (await db.get('SELECT id FROM students WHERE group_id = ?', [other.id])).id;
    assert.equal((await call('POST', `/api/teacher/students/${ost}/contact`, {})).data.contact.roleWord, 'учитель');
  } finally { server.close(); setWorkSince(Date.UTC(2026, 11, 22) - 6 * 3600_000); }
});
