// Ученик из CRM пользуется платформой с первого дня (25.12, Кирилл: «Надо, что бы уже ученики полноценно могли использовать платформу»).
// Сценарий: docs/SCENARIOS.md «Ученик из CRM в первый день». Каждая проверка — место, где ученик застревал
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { startServer } from './helpers.js';
import { getDb } from '../../server/db.js';
import { hhmm } from '../../server/services/attendance.js';
import * as accounts from '../../server/services/accounts.js';
import * as crm from '../../server/services/crm-events.js';
import { callName, shortName } from '../../server/services/groups.js';
import { phoneDigits } from '../../web/app/validate.js';

const sale = (id, code, name, phone) => ({ id, type: 'student.sale', at: '2026-12-25T09:00:00Z', code, name, phone, status: 'paid', reason: null });
const daily = [1, 2, 3, 4, 5, 6, 7].map((d) => ({ d, t: hhmm(Date.now() + 3 * 3600_000) }));

test('обращение по имени: CRM пишет имя первым, список группы — фамилию', () => {
  for (const [full, name, short] of [['Бермет Асанова', 'Бермет', 'Бермет А.'], ['Асанова Бермет', 'Бермет', 'Бермет А.'], ['Асанова Бермет Бакытовна', 'Бермет', 'Бермет А.'],
    ['Нурбек уулу Азамат', 'Азамат', 'Азамат Н.'], ['Азамат Нурбек уулу', 'Азамат', 'Азамат Н.'], ['Ким Анна', 'Анна', 'Анна К.'], ['Ким Яков', 'Яков', 'Яков К.'], ['Эмир', 'Эмир', 'Эмир'], ['', '', '']]) {
    assert.equal(callName(full), name, full); assert.equal(shortName(full), short, full);
  }
});

test('оплатили только что: вход по телефону сам забирает ученика из CRM; номера нет — сказано прямо', async () => {
  const was = process.env.STUDENT_EVENTS_TOKEN;
  process.env.STUDENT_EVENTS_TOKEN = 't'.repeat(40);
  const { server } = await startServer();
  try {
    // поддельная CRM: в /students ждёт одно новое событие
    let opened = 0;
    const connect = (url) => {
      const s = new EventEmitter();
      let any;
      s.onAny = (fn) => { any = fn; };
      s.disconnect = () => {};
      s.connect = () => { opened++; setTimeout(() => { s.emit('ready', { since: 0 }); if (/students$/.test(url)) any?.('student.sale', sale(99701, 'Rd1Aa1', 'Бермет Асанова', '+996 555 701 001')); }, 5); return s; };
      return s;
    };
    const { a } = await accounts.login({ login: '0555701001', password: '0000' }, '1.1.1.1', Date.now(), { connect });
    assert.ok(a && opened, 'вошёл, хотя до входа CRM не забирали');
    await assert.rejects(accounts.login({ login: '0555701999', password: '0000' }, '1.1.1.1', Date.now(), { connect }), (e) => e.status === 401 && /нет в списке учеников/.test(e.message));
    // 26.12 (урок 25.12: ученик 40 минут подбирал пароль): номера нет — так и сказать при любом пароле, а не «пароль не подошёл».
    // Перебор номеров это не облегчает: с паролем 0000 ответ тот же с 24.12. Верный номер, неверный пароль — по-прежнему «не подошли»
    await assert.rejects(accounts.login({ login: '0555701999', password: 'moi-parol-1' }, '1.1.1.2', Date.now(), { connect }), (e) => e.status === 401 && /нет в списке учеников/.test(e.message));
    await assert.rejects(accounts.login({ login: '0555701001', password: 'ne-tot-1' }, '1.1.1.3', Date.now(), { connect }), (e) => e.status === 401 && /не подошли/.test(e.message));
    // номер в CRM, аккаунта ещё нет (ни разу не входил), пароль свой вместо 0000 — не «номера нет», а «не подошли» с подсказкой про 0000
    await (await import('../../server/services/crm-events.js')).apply('students', 'student.sale', sale(99702, 'Rd1Aa2', 'Айбек Осмонов', '+996 555 701 002'));
    await assert.rejects(accounts.login({ login: '0555701002', password: 'svoi-parol-1' }, '1.1.1.4', Date.now(), { connect }), (e) => e.status === 401 && /не подошли/.test(e.message) && /0000/.test(e.message));
    for (const x of ['+996 0555 701 001', '00996555701001']) assert.equal(phoneDigits(x), '996555701001', x); // 26.12: полный номер вместо последних 9 цифр
  } finally { if (was === undefined) delete process.env.STUDENT_EVENTS_TOKEN; else process.env.STUDENT_EVENTS_TOKEN = was; server.close(); }
});

test('кабинет: группа без места в программе видит время занятия, а идущий эфир — любой, и у совместной группы', async () => {
  const { call, server } = await startServer();
  try {
    await call('POST', '/api/teacher/login', { password: 'secret' });
    const db = await getDb();
    const mk = async (title, students) => (await call('POST', '/api/teacher/groups', { title, students, position: 'js/14' })).data;
    const g = await mk('Готов-1', 'Асанова Алина'), p = await mk('Готов-2', 'Беков Тимур');
    assert.equal((await call('PUT', `/api/teacher/groups/${g.id}/schedule`, { schedule: daily })).status, 200);
    await db.run('UPDATE study_groups SET program_at = NULL WHERE id = ?', [g.id]); // как группа, только что пришедшая из CRM
    const j = await call('PATCH', `/api/manager/groups/${g.id}`, { jointWith: p.id });
    assert.equal(j.data.jointWith, p.id, JSON.stringify(j.data));
    const { token } = (await call('POST', `/api/teacher/students/${g.students[0].id}/report-link`, {})).data;
    const cab = async () => (await call('GET', `/api/me/${token}/cabinet`)).data;
    let c = await cab();
    assert.equal(c.next, null);
    assert.ok(c.soonAt > Date.now(), 'время ближайшего занятия известно и без темы');
    // учитель ведёт общий урок по ссылке группы-партнёра
    const room = (await call('POST', '/api/live/create', { lesson: 'js/14', group: p.id })).data;
    assert.equal((await call('POST', `/api/live/${room.code}/go`, { state: { slide: 0 } })).status, 200);
    c = await cab();
    assert.deepEqual([c.next.live, c.next.lessonId, c.next.path], [true, 'js/14', `/js/14/?live=${room.code}`], '«Подключиться к уроку»');
    // учитель закрыл ноутбук, не закончив: через 5 минут молчания это уже не эфир
    await db.run('UPDATE live_rooms SET updated_at = ? WHERE code = ?', [Date.now() - 6 * 60_000, room.code]);
    await db.run('UPDATE class_meetings SET last_teacher_at = ? WHERE room_code = ?', [Date.now() - 6 * 60_000, room.code]);
    assert.equal((await cab()).next, null);
  } finally { server.close(); }
});
