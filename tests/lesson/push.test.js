// Уведомления на телефон (SPEC.md §7.28, сценарий «Уведомления» в docs/SCENARIOS.md): меньше значит лучше.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startServer } from './helpers.js';
import { getDb } from '../../server/db.js';
import * as push from '../../server/services/push.js';

const H = 3600e3, DAY = 24 * H;
// понедельник 30.11.2026, время в Бишкеке (UTC+6) → миллисекунды
const at = (day, hhmm) => { const [h, m] = hhmm.split(':').map(Number); return Date.UTC(2026, 10, 30 + day, h - 6, m); };
const base = (over = {}) => ({ name: 'Алина', prefs: { remind_at: '18:00', battles: 0, paused_until: null }, sent: [], lastActive: at(0, '09:00') - DAY,
  doneToday: false, lessonToday: false, firstWeek: false, battleWaiting: false, ...over });

test('уведомления: напоминание одно в день, в своё время, только если задание не сделано и не в день урока', () => {
  assert.equal(push.decide(base(), at(0, '17:59')), null, 'раньше выбранного времени — нет');
  const m = push.decide(base(), at(0, '18:05'));
  assert.equal(m.kind, 'daily');
  assert.ok(!m.body.includes('{name}') && !/потерял/i.test(m.body), m.body);
  assert.equal(push.decide(base({ sent: [{ kind: 'daily', text: m.text, at: at(0, '18:05') }] }), at(0, '19:00')), null, 'второй раз за день — нет');
  assert.equal(push.decide(base({ doneToday: true }), at(0, '18:05')), null, 'задание сделано — не напоминаем');
  assert.equal(push.decide(base({ lessonToday: true }), at(0, '18:05')), null, 'в день урока урок сам повод');
  assert.equal(push.decide(base({ prefs: { remind_at: null, battles: 0 } }), at(0, '18:05')), null, 'напоминание не включено');
  assert.equal(push.decide(base({ firstWeek: true }), at(0, '18:05')), null, 'ознакомительная неделя без напоминаний');
});

test('уведомления: тишина 21:00–08:00, не больше 4 в неделю, пауза, тексты не повторяются за неделю', () => {
  assert.equal(push.decide(base({ prefs: { remind_at: '08:00', battles: 1 }, battleWaiting: true }), at(0, '21:30')), null, 'ночью ничего');
  assert.equal(push.decide(base({ battleWaiting: true, prefs: { remind_at: null, battles: 1 } }), at(0, '07:59')), null);
  const four = [1, 2, 3, 4].map((d) => ({ kind: 'daily', text: push.TEXTS.daily[d], at: at(0, '18:00') - d * DAY }));
  assert.equal(push.decide(base({ sent: four }), at(0, '18:05')), null, 'четыре за неделю уже было');
  assert.equal(push.decide(base({ prefs: { remind_at: '18:00', battles: 0, paused_until: at(3, '00:00') } }), at(0, '18:05')), null, 'пауза на неделю');
  const used = push.TEXTS.daily.slice(0, 3).map((text, i) => ({ kind: 'daily', text, at: at(0, '18:00') - (i + 1) * DAY }));
  const m = push.decide(base({ sent: used }), at(0, '18:05'));
  assert.ok(m && !used.some((u) => u.text === m.text), 'текст этой недели не повторяется: ' + m?.text);
});

test('уведомления: молчит неделю — одно приглашение в неделю; молчит месяц — тишина; вызов на батл — если включил', () => {
  const inv = push.decide(base({ lastActive: at(0, '10:00') - 8 * DAY, prefs: { remind_at: null, battles: 0 } }), at(0, '12:00'));
  assert.equal(inv.kind, 'invite');
  assert.equal(push.decide(base({ lastActive: at(0, '10:00') - 8 * DAY, sent: [{ kind: 'invite', text: inv.text, at: at(0, '12:00') - 3 * DAY }] }), at(0, '12:00')), null);
  assert.equal(push.decide(base({ lastActive: at(0, '10:00') - 31 * DAY }), at(0, '18:05')), null, 'месяц без занятий — не надоедаем');
  assert.equal(push.decide(base({ battleWaiting: true, prefs: { remind_at: null, battles: 0 } }), at(0, '12:00')), null, 'вызовы не включены');
  const b = push.decide(base({ battleWaiting: true, prefs: { remind_at: null, battles: 1 } }), at(0, '12:00'));
  assert.equal(b.kind, 'battle');
  assert.equal(push.decide(base({ battleWaiting: true, prefs: { remind_at: null, battles: 1 }, sent: [{ kind: 'battle', text: b.text, at: at(0, '10:00') }] }), at(0, '12:00')), null, 'о батлах раз в день');
});

test('уведомления: ключ устройства и настройки ученика; рассылка через Expo; забытый ключ удаляется; адрес рассылки закрыт', async () => {
  const { call, server } = await startServer();
  const was = process.env.CRON_SECRET;
  try {
    await call('POST', '/api/teacher/login', { password: 'secret' });
    const g = (await call('POST', '/api/teacher/groups', { title: 'Пуш-' + Math.random().toString(36).slice(2, 6), position: 'js/15', students: 'Асанова Алина' })).data;
    const token = (await call('POST', `/api/teacher/students/${g.students[0].id}/report-link`, {})).data.token;
    const stu = { cookie: '' };
    assert.equal((await call('POST', `/api/me/${token}/push`, { pushToken: 'чужое' }, stu)).status, 400);
    const pt = 'ExponentPushToken[abcdefghijklmnop]';
    assert.equal((await call('POST', `/api/me/${token}/push`, { pushToken: pt, platform: 'android' }, stu)).data.devices, 1);
    assert.equal((await call('PUT', `/api/me/${token}/push/prefs`, { remindAt: '23:00' }, stu)).status, 400, 'ночью напоминать нельзя');
    const p = (await call('PUT', `/api/me/${token}/push/prefs`, { remindAt: '18:00', battles: true }, stu)).data;
    assert.deepEqual({ remindAt: p.remindAt, battles: p.battles }, { remindAt: '18:00', battles: true });

    // ученик был на 3 уроках (не ознакомительная неделя), сегодня не занимался
    const db = await getDb();
    for (let i = 1; i <= 3; i++) await db.run('INSERT INTO attendance (meeting_id, name_key, full_name, first_seen, last_seen, student_id) VALUES (?, ?, ?, ?, ?, ?)', ['m-push-' + i + g.id, 'k', 'Асанова Алина', at(0, '10:00') - i * DAY, at(0, '10:00') - i * DAY, g.students[0].id]);
    const calls = [];
    const fake = async (url, opts) => { calls.push({ url, body: JSON.parse(opts.body) }); return { json: async () => ({ data: [{ status: 'error', details: { error: 'DeviceNotRegistered' } }] }) }; };
    const r = await push.run(at(0, '18:10'), fake);
    assert.equal(r.sent, 1);
    assert.equal(calls[0].url, 'https://exp.host/--/api/v2/push/send');
    assert.equal(calls[0].body[0].to, pt);
    assert.ok(!calls[0].body[0].body.includes('{name}'));
    assert.equal((await call('GET', `/api/me/${token}/push/prefs`, undefined, stu)).data.devices, 0, 'Expo сказал «устройство не найдено» — ключ забыт');
    assert.equal((await push.run(at(0, '18:40'), fake)).sent, 0, 'второй раз в тот же день — нет');

    delete process.env.CRON_SECRET;
    assert.equal((await call('GET', '/api/cron/push', undefined, stu)).status, 503, 'без CRON_SECRET рассылки нет');
    process.env.CRON_SECRET = 'cron-test-secret';
    assert.equal((await call('GET', '/api/cron/push', undefined, stu)).status, 401, 'без ключа рассылку не запустить');
  } finally { if (was === undefined) delete process.env.CRON_SECRET; else process.env.CRON_SECRET = was; server.close(); }
});

test('«Попросить удалить мои данные»: просьба приходит сотрудникам в «Дела», данные не удаляются', async () => {
  const { call, server } = await startServer();
  try {
    await call('POST', '/api/teacher/login', { password: 'secret' });
    const g = (await call('POST', '/api/teacher/groups', { title: 'Данные-' + Math.random().toString(36).slice(2, 6), position: 'js/15', students: 'Беков Тимур' })).data;
    const token = (await call('POST', `/api/teacher/students/${g.students[0].id}/report-link`, {})).data.token;
    assert.equal((await call('POST', `/api/me/${token}/data-request`, {}, { cookie: '' })).status, 200);
    assert.equal((await call('POST', `/api/me/${token}/data-request`, {}, { cookie: '' })).status, 200, 'повторная просьба не ломается');
    const todo = (await call('GET', '/api/teacher/todo')).data;
    const mine = todo.filter((x) => x.kind === 'data' && x.href.endsWith(g.students[0].id));
    assert.equal(mine.length, 1, 'одна просьба в «Делах»');
    assert.match(mine[0].text, /Беков Тимур просит удалить свои данные/);
    assert.equal(todo[0].kind, 'data', 'первой строкой: это просьба человека');
    assert.ok(await (await getDb()).get('SELECT id FROM students WHERE id = ?', [g.students[0].id]), 'ученик на месте: сервер сам ничего не удаляет');
  } finally { server.close(); }
});
