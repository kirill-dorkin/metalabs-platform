// Несколько копий сервера на Vercel (27.12): вторая копия помнит прежнее, а две копии сразу делают одно дело дважды.
// Вторая копия здесь — второй импорт того же файла (?copy=2): база общая, память своя. Одновременные запросы — Promise.all
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { EventEmitter } from 'node:events';
import './helpers.js';
import { getDb } from '../../server/db.js';
import * as groups from '../../server/services/groups.js';
import * as attendance from '../../server/services/attendance.js';
import * as live from '../../server/services/live.js';
import * as staff from '../../server/services/staff.js';
import * as crm from '../../server/services/crm-events.js';

const groupsB = await import('../../server/services/groups.js?copy=2');
const staffB = await import('../../server/services/staff.js?copy=2');
const CRM_ID = '11111111-2222-4333-8444-555555555555';
const DEV = 'dev-obschiy-noutbuk';

test('ученика поставили в группу через одну копию: вторая узнаёт его телефон сразу, а не через полминуты', async () => {
  let g = await groups.create({ title: 'Копии 1', students: 'Асанов Айбек' });
  await groupsB.find(g.id, { cached: true }); // вторая копия запомнила группу без новенького
  g = await groups.addStudents(g.id, { students: 'Новенькая Алина' });
  const st = g.students.find((x) => x.lastName === 'Новенькая');
  await groups.bindDevice(st.id, g.id, 'dev-alina'); // вошла в кабинет, телефон запомнен
  const old = await groupsB.find(g.id, { cached: true });
  assert.equal((await groupsB.identify(old, { device: 'dev-alina' }, '1.1.1.1')).id, st.id);
  // новый код из карточки: вторая копия принимает его сразу
  g = await groups.addStudents(g.id, { students: 'Третий Бек' });
  const third = g.students.find((x) => x.lastName === 'Третий');
  const stale = { ...old, students: old.students.filter((x) => x.id !== third.id) };
  assert.equal((await groupsB.identify(stale, { device: 'dev-bek', pin: third.pin }, '1.1.1.1')).id, third.id);
});

test('на общем ноутбуке вошёл другой ученик: вторая копия не пишет его ответы и время прежнему', async () => {
  const g = await groups.create({ title: 'Копии 2', students: 'Первый Айбек\nВторая Алина' });
  const [a, b] = ['Первый', 'Вторая'].map((l) => g.students.find((x) => x.lastName === l));
  await groups.bindDevice(a.id, g.id, DEV);
  assert.equal((await groupsB.identify(g, { device: DEV }, '1.1.1.1')).id, a.id);
  await groups.bindDevice(b.id, g.id, DEV);
  assert.equal((await groupsB.identify(g, { device: DEV }, '1.1.1.1')).id, b.id);
  await groups.unbind(g, DEV); // «Не вы?»
  await assert.rejects(groupsB.identify(g, { device: DEV }, '1.1.1.1'), { status: 401 });
});

test('кабинет открыт в двух вкладках сразу: телефон запоминается без ошибки сервера', async () => {
  const g = await groups.create({ title: 'Копии 3', students: 'Вкладкин Айбек' });
  const id = g.students[0].id;
  await Promise.all([groups.bindDevice(id, g.id, DEV), groupsB.bindDevice(id, g.id, DEV)]);
  assert.equal((await (await getDb()).all('SELECT * FROM student_devices WHERE student_id = ?', [id])).length, 1);
});

test('ноутбук учителя проснулся и прислал два сигнала сразу: пауза вычитается один раз, занятие не теряет минуты', async () => {
  const g = await groups.create({ title: 'Копии 4', students: 'Соня Айбек' });
  const { code } = await live.create('js/14', undefined, 'ready', g.id);
  const t0 = Date.now(), min = 60_000;
  await attendance.teacherStart(code, '1.1.1.1', t0);
  await attendance.teacherSeen(code, '1.1.1.1', t0 + 4 * min);
  const wake = t0 + 34 * min; // тишина 30 минут
  const [x, y] = await Promise.all([attendance.teacherSeen(code, '1.1.1.1', wake), attendance.teacherSeen(code, '1.1.1.1', wake + 50)]);
  assert.equal(x, y);
  const m = await (await getDb()).get('SELECT paused_ms FROM class_meetings WHERE id = ?', [x]);
  assert.ok(Math.abs(Number(m.paused_ms) - 30 * min) < 1000, `пауза ${Number(m.paused_ms) / min} мин вместо 30`);
});

test('учителю сменили пароль: вход с новым паролем работает на всех копиях сразу', async () => {
  const { id, password: first } = await staff.create({ name: 'Учитель Копий', role: 'teacher', login: 'kopii' });
  const was = (await staff.check('kopii', first)).uid;
  assert.ok(await staffB.active(was)); // вторая копия помнит прежний пароль
  const { password } = await staff.resetPassword(id);
  assert.equal((await staffB.active((await staff.check('kopii', password)).uid))?.id, id);
  assert.equal(await staffB.active(was), null, 'прежний вход закрыт');
});

// CRM: группа и ученики пришли, а класс входит первый раз все вместе
function fakeCrm(byChannel) {
  let sessions = 0;
  const connect = (url, opts) => {
    const ch = url.split('/').pop(), s = new EventEmitter();
    if (ch === 'groups') sessions++;
    s.onAny = (fn) => { s.any = fn; };
    s.disconnect = () => {};
    s.connect = () => setTimeout(() => {
      s.emit('ready', { since: 0 });
      for (const ev of byChannel[ch] || []) if (ev.id > (opts.auth.since ?? 0)) s.any?.(ev.type, ev);
    }, 5);
    return s;
  };
  return { connect, count: () => sessions };
}
test('двое входят первый раз одновременно: группа из CRM и ученики в ней не задваиваются', async () => {
  process.env.STUDENT_EVENTS_TOKEN = 'x'.repeat(40);
  // настоящая база отвечает по сети: между «прочитал» и «записал» успевает вклиниться другая копия
  const net = await getDb(), fast = { get: net.get, all: net.all, run: net.run };
  for (const k of Object.keys(fast)) net[k] = async (...a) => { await new Promise((ok) => setTimeout(ok, 2)); return fast[k](...a); };
  try {
    const at = new Date().toISOString();
    const io = fakeCrm({
      students: ['aaaaa1', 'aaaaa2'].map((code, i) => ({ id: 10 + i, type: 'student.sale', at, code, name: ['Входов Айбек', 'Входова Алина'][i], phone: null, status: 'paid', reason: null })),
      groups: [{ id: 5, type: 'group.created', at, group: { id: CRM_ID, name: 'Копии CRM', revision: 1, archived: false, mentorId: null, supportId: null, startsOn: null, studentCodes: ['aaaaa1', 'aaaaa2'] } }],
    });
    const r = await Promise.all([crm.sync({ connect: io.connect, force: true }), crm.sync({ connect: io.connect, force: true })]);
    const db = await getDb();
    assert.equal((await db.all("SELECT id FROM study_groups WHERE crm_id = ?", [CRM_ID])).length, 1, 'группа одна');
    assert.deepEqual((await db.all("SELECT full_name FROM students WHERE full_name LIKE 'Входов%' ORDER BY full_name")).map((x) => x.full_name), ['Входов Айбек', 'Входова Алина']);
    for (const c of r.flatMap((x) => x.channels || [])) assert.equal(c.error, null, c.channel);
    assert.ok(await crm.codeState('aaaaa2'));
    assert.equal(io.count(), 1, 'второй дождался первого, а не открыл свой сеанс');
    // следующий вход после конца сеанса CRM снова спрашивает
    await crm.sync({ connect: io.connect, force: true });
    assert.equal(io.count(), 2);
  } finally { Object.assign(net, fast); delete process.env.STUDENT_EVENTS_TOKEN; }
});

test('итоговый тест: «вернулся» уходит на сервер только после «ушёл», иначе весь остаток теста считается уходом', async () => {
  const src = fs.readFileSync(new URL('../../web/exam/test.js', import.meta.url), 'utf8');
  const fn = /function setupAwayTracking\(\) \{[\s\S]*?\n\}/.exec(src)[0];
  const on = {}, log = [];
  let off = 0;
  const api = (path, { body }) => new Promise((ok, no) => { log.push('→' + body.type); setTimeout(() => { if (off-- > 0) return no(Object.assign(new Error('нет связи'), { network: true })); log.push('✓' + body.type); ok({}); }, 10); });
  const target = { addEventListener: (n, f) => { on[n] = f; } };
  const doc = { ...target, hidden: false, hasFocus: () => true };
  new Function('api', 'token', 'S', 'renderAway', 'toast', 'fmtAway', 'window', 'document', 'active', 'reopen', 'setTimeout', fn + '\nsetupAwayTracking();')(api, 't', { awayCount: 0, queued: 0 }, () => {}, () => {}, String, target, doc, () => true, () => {}, (f) => setTimeout(f, 5));
  await new Promise((ok) => setTimeout(ok, 30));
  log.length = 0;
  doc.hidden = true; on.visibilitychange();
  doc.hidden = false; on.visibilitychange();
  await new Promise((ok) => setTimeout(ok, 60));
  assert.deepEqual(log, ['→away', '✓away', '→back', '✓back']);
  // 02.01: связи нет, «вернулся» повторяется, пока не дойдёт, и порядок тот же
  log.length = 0; off = 2;
  doc.hidden = true; on.visibilitychange();
  doc.hidden = false; on.visibilitychange();
  await new Promise((ok) => setTimeout(ok, 150));
  assert.deepEqual(log, ['→away', '→away', '→away', '✓away', '→back', '✓back']);
  // страница закрывается: ждать нечего, сигнал уходит сразу
  log.length = 0;
  on.pagehide();
  assert.deepEqual(log, ['→leave']);
});
