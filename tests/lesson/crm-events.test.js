// Приём событий CRM по ТЗ «Коды студентов, доступ и напоминания об оплате» (21.12): пример с Асель из §5 и проверки §8 —
// продажа без предоплаты, phone = null, регистр кода, отмена всех платежей, повтор, перезапуск после ошибки, старые напоминания при первом подключении
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import './helpers.js';
import { getDb } from '../../server/db.js';
import * as crm from '../../server/services/crm-events.js';

const A = (o) => ({ code: 'aB3xZ9', name: 'Асель', phone: null, ...o });
const SEQ = [
  A({ id: 42, type: 'student.prepayment', at: '2026-12-02T09:15:00.000Z', status: 'prepayment', reason: null }),
  A({ id: 63, type: 'student.prepayment.blocked', at: '2026-12-12T04:00:00.000Z', status: 'blocked', reason: 'prepayment_unpaid' }),
  A({ id: 75, type: 'student.sale', at: '2026-12-13T08:30:00.000Z', status: 'paid', reason: null }),
  A({ id: 76, type: 'student.unblocked', at: '2026-12-13T08:30:00.000Z', status: 'paid', reason: null }),
  A({ id: 87, type: 'payment.reminder', at: '2027-01-12T04:10:00.000Z', kind: 'before', days: 3, text: 'Асель, до 15.01.2027 нужно внести 10 000 сом.', payment: { title: 'Месяц 2', amount: 10000, due: '2027-01-15' } }),
  A({ id: 94, type: 'payment.overdue', at: '2027-01-17T04:10:00.000Z', kind: 'overdue', days: 2, text: 'Асель, оплата за второй месяц просрочена на 2 дня.', payment: { title: 'Месяц 2', amount: 10000, due: '2027-01-15' } }),
  A({ id: 112, type: 'student.sale.blocked', at: '2027-01-29T04:00:00.000Z', status: 'blocked', reason: 'payment_overdue' }),
];
const chan = (ev) => (ev.type.startsWith('payment.') ? 'payments' : 'students');
const reset = async () => { const db = await getDb(); for (const t of ['crm_codes', 'crm_events', 'crm_cursor']) await db.run(`DELETE FROM ${t}`); };

test('пример Асель из ТЗ §5: блокировка держится до unblocked, напоминания не меняют доступ, позиции 112 и 94, повтор ничего не меняет', async () => {
  await reset();
  const steps = {};
  for (const ev of SEQ) { await crm.apply(chan(ev), ev.type, ev); steps[ev.id] = await crm.codeState('aB3xZ9'); }
  assert.equal(steps[63].blocked, true);
  assert.deepEqual([steps[75].stage, steps[75].blocked], ['paid', true]); // продажа не снимает блокировку
  assert.equal(steps[76].blocked, false);
  assert.equal(steps[94].blocked, false); // напоминания доступ не меняют
  assert.deepEqual(steps[112], { code: 'aB3xZ9', name: 'Асель', stage: 'paid', blocked: true, reason: 'payment_overdue' });
  assert.equal(await crm.cursor('students'), 112);
  assert.equal(await crm.cursor('payments'), 94);
  const stored = async () => (await (await getDb()).get("SELECT COUNT(*) AS n FROM crm_events WHERE channel = 'payments'")).n;
  assert.equal(Number(await stored()), 2, 'события 87 и 94 — две записи напоминаний');
  assert.deepEqual((await crm.reminders()).map((r) => r.id), [94], 'менеджер видит по взносу только последнее: просрочку, а не прежнее «через 3 дня»');
  // повтор всей последовательности: ни одно событие не применяется второй раз
  for (const ev of SEQ) assert.equal(await crm.apply(chan(ev), ev.type, ev), false);
  assert.equal(Number(await stored()), 2);
  assert.deepEqual(await crm.codeState('aB3xZ9'), steps[112]);
});

test('продажа без предоплаты, phone = null, регистр кода, отмена всех платежей', async () => {
  await reset();
  await crm.apply('students', 'student.sale', { id: 5, type: 'student.sale', at: '2026-12-01T00:00:00Z', code: 'Qw7Er4', name: 'Бек', phone: null, status: 'paid', reason: null });
  assert.equal((await crm.codeState('Qw7Er4')).stage, 'paid');
  assert.equal(await crm.codeState('QW7ER4'), null); // другой регистр — другой код
  assert.equal(await crm.codeState('qw7er4'), null);
  await crm.apply('students', 'student.sale.blocked', { id: 6, type: 'student.sale.blocked', at: '2026-12-02T00:00:00Z', code: 'Qw7Er4', name: 'Бек', phone: '+996555000000', status: 'blocked', reason: 'payment_cancelled' });
  assert.deepEqual(await crm.codeState('Qw7Er4'), { code: 'Qw7Er4', name: 'Бек', stage: 'paid', blocked: true, reason: 'payment_cancelled' });
});

test('плохое событие отклоняется и позицию не двигает', async () => {
  await reset();
  await crm.apply('students', SEQ[0].type, SEQ[0]);
  await assert.rejects(crm.apply('students', 'student.sale', { ...SEQ[2], type: 'student.sale.blocked' }), /type/);
  await assert.rejects(crm.apply('students', 'student.sale', { ...SEQ[2], code: 'aB3x' }), /code/);
  await assert.rejects(crm.apply('payments', 'payment.reminder', { ...SEQ[4], days: -1 }), /days/);
  assert.equal(await crm.cursor('students'), 42);
});

// Поддельный сокет: отдаёт ready и события, как сервер CRM
function fakeIo(script) {
  const seen = [];
  const connect = (url, opts) => {
    const ch = url.split('/').pop();
    seen.push({ ch, auth: { ...opts.auth } });
    const s = new EventEmitter();
    let any;
    s.onAny = (fn) => { any = fn; };
    s.disconnect = () => {};
    s.connect = () => setTimeout(() => {
      const { since, events } = script(ch, opts.auth.since);
      s.emit('ready', { since });
      for (const ev of events) { any?.(ev.type, ev); }
    }, 5);
    return s;
  };
  return { connect, seen };
}

test('первое подключение: students с позиции 0, payments с конца — старые напоминания не принимаются; дальше — с сохранённой позиции', async () => {
  await reset();
  process.env.STUDENT_EVENTS_TOKEN = 'x'.repeat(40);
  const hist = { students: SEQ.filter((e) => chan(e) === 'students'), payments: SEQ.filter((e) => chan(e) === 'payments'), groups: [] };
  const io = fakeIo((ch, since) => ({
    since: ch === 'payments' && since == null ? 94 : since ?? 0,
    // payments без since — сервер начинает с конца истории: старые напоминания не приходят
    events: ch === 'payments' && since == null ? [] : hist[ch].filter((e) => e.id > (since ?? 0)),
  }));
  const r = await crm.sync({ connect: io.connect, force: true });
  assert.deepEqual(io.seen.map((x) => [x.ch, x.auth.since]).sort(), [['groups', 0], ['payments', undefined], ['students', 0]]); // группы (24.12) тоже с начала
  assert.ok(r.channels.every((c) => !c.error));
  assert.equal(await crm.cursor('students'), 112);
  assert.equal(await crm.cursor('payments'), 94);
  assert.equal((await crm.reminders()).length, 0); // старые напоминания не пришли и не ушли
  assert.equal((await crm.codeState('aB3xZ9')).blocked, true);
  // второе подключение — с сохранённых позиций
  const io2 = fakeIo((ch, since) => ({ since, events: [] }));
  await crm.sync({ connect: io2.connect, force: true });
  assert.deepEqual(io2.seen.map((x) => [x.ch, x.auth.since]).sort(), [['groups', 0], ['payments', 94], ['students', 112]]);
  delete process.env.STUDENT_EVENTS_TOKEN;
});

test('ошибка на событии останавливает канал; после исправления чтение продолжается с последней сохранённой позиции', async () => {
  await reset();
  process.env.STUDENT_EVENTS_TOKEN = 'x'.repeat(40);
  const st = SEQ.filter((e) => chan(e) === 'students');
  const broken = st.map((e) => (e.id === 75 ? { ...e, code: '??' } : e));
  const io = fakeIo((ch, since) => ({ since: since ?? 0, events: ch === 'students' ? broken.filter((e) => e.id > (since ?? 0)) : [] }));
  const r = await crm.sync({ connect: io.connect, force: true });
  assert.match(r.channels.find((c) => c.channel === 'students').error, /code/);
  assert.equal(await crm.cursor('students'), 63); // 76 и 112 не обработаны, позиция не прыгнула за ошибку
  const io2 = fakeIo((ch, since) => ({ since: since ?? 0, events: ch === 'students' ? st.filter((e) => e.id > since) : [] }));
  await crm.sync({ connect: io2.connect, force: true });
  assert.equal(await crm.cursor('students'), 112);
  assert.equal((await crm.codeState('aB3xZ9')).reason, 'payment_overdue');
  delete process.env.STUDENT_EVENTS_TOKEN;
});

test('без токена на сервере приём выключен; не чаще раза в минуту', async () => {
  delete process.env.STUDENT_EVENTS_TOKEN;
  assert.deepEqual(await crm.sync(), { off: true });
  process.env.STUDENT_EVENTS_TOKEN = 'x'.repeat(40);
  const io = fakeIo((ch, since) => ({ since: since ?? 0, events: [] }));
  const t = 1_900_000_000_000;
  assert.ok((await crm.sync({ connect: io.connect, now: t })).channels);
  assert.deepEqual(await crm.sync({ connect: io.connect, now: t + 1000 }), { skipped: true });
  assert.ok((await crm.sync({ connect: io.connect, now: t + crm.EVERY_MS + 1 })).channels);
  delete process.env.STUDENT_EVENTS_TOKEN;
});

test('/api/health показывает связь с CRM без кодов и имён', async () => {
  const { startServer } = await import('./helpers.js');
  const { call, server } = await startServer();
  try {
    delete process.env.STUDENT_EVENTS_TOKEN;
    await reset();
    await crm.apply('students', SEQ[0].type, SEQ[0]);
    const h = (await call('GET', '/api/health')).data;
    assert.deepEqual(h.crm, { on: false, students: 42, payments: null });
    assert.deepEqual((await call('GET', '/api/health?crm=1')).data.crm.sync, { off: true });
    assert.ok(!JSON.stringify(h).includes('aB3xZ9') && !JSON.stringify(h).includes('Асель'));
  } finally { server.close(); }
});

test('после долгого перерыва: старые напоминания менеджер не видит, сигналы о старых событиях не создаются, доступ применяется', async () => {
  await reset();
  const db = await getDb();
  await db.run('DELETE FROM notices');
  const DAY = 86_400_000, now = Date.now(), iso = (t) => new Date(t).toISOString();
  const pay = { title: 'Месяц 3', amount: 5000, due: '2026-11-01' };
  await crm.apply('payments', 'payment.overdue', A({ id: 300, type: 'payment.overdue', at: iso(now - 10 * DAY), kind: 'overdue', days: 9, text: 'старое', payment: pay }));
  await crm.apply('students', 'student.sale.blocked', A({ id: 301, type: 'student.sale.blocked', at: iso(now - 10 * DAY), status: 'blocked', reason: 'payment_overdue' }));
  assert.equal((await crm.codeState('aB3xZ9')).blocked, true, 'доступ применяется всегда');
  assert.equal(Number((await db.get('SELECT COUNT(*) AS n FROM notices')).n), 0, 'о событиях десятидневной давности сигналов нет');
  assert.equal((await crm.reminders()).length, 1, 'напоминание 10-дневной давности ещё в пределах 14 дней');
  assert.equal((await crm.reminders({ now: now + 15 * DAY })).length, 0, 'через 14 дней оно уже не показывается');
  await crm.apply('students', 'student.unblocked', A({ id: 302, type: 'student.unblocked', at: iso(now), status: 'paid', reason: null }));
  await crm.apply('students', 'student.sale.blocked', A({ id: 303, type: 'student.sale.blocked', at: iso(now), status: 'blocked', reason: 'payment_cancelled' }));
  assert.equal(Number((await db.get("SELECT COUNT(*) AS n FROM notices WHERE kind = 'pay'")).n), 1, 'свежая блокировка — сигнал');
});
