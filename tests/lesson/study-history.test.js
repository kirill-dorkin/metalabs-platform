// История обучения (24.12, Кирилл: «История обучения ученика должна быть… перевод, повторное обучение, заморозка ( с причинами
// и со сроком ), отчисленный и пропавший»). Сценарий: docs/SCENARIOS.md «Менеджер ведёт историю обучения ученика»
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startServer, managerGroup } from './helpers.js';
import { getDb } from '../../server/db.js';
import { CRM } from '../../server/services/history.js';
import * as merges from '../../server/services/merge.js';
import { groupRetention } from '../../server/services/retention.js';

const DAY = 864e5;
function client(base) {
  let cookie = '';
  return async (method, path, body) => {
    const r = await fetch(base + path, { method, headers: { ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}), ...(cookie ? { cookie } : {}) }, body: body !== undefined ? JSON.stringify(body) : undefined });
    const set = r.headers.get('set-cookie');
    if (set) cookie = set.split(';')[0];
    return { status: r.status, data: await r.json().catch(() => null) };
  };
}

test('менеджер: перевод, заморозка со сроком, срок вышел, разморозка, пропал, отчислен, повторное обучение — всё в ленте карточки', async () => {
  const { call: owner, server } = await startServer();
  const mgr = client(`http://localhost:${server.address().port}`);
  try {
    await owner('POST', '/api/teacher/login', { password: 'secret' });
    const acc = (await owner('POST', '/api/teacher/staff', { name: 'Айгерим', login: 'h-m', role: 'manager' })).data;
    await mgr('POST', '/api/teacher/login', { login: 'h-m', password: acc.password });
    const a = (await managerGroup(mgr, { title: 'Группа 40', position: 'html/01', students: 'Асанова Алина\nБеков Тимур\nКимов Олег' })).data;
    const b = (await managerGroup(mgr, { title: 'Группа 41', position: 'html/01' })).data;
    const c = (await managerGroup(mgr, { title: 'Группа 42', position: 'html/01' })).data;
    const roster = (await mgr('GET', `/api/manager/groups/${a.id}`)).data.students;
    const [alina, timur, oleg] = ['Асанова Алина', 'Беков Тимур', 'Кимов Олег'].map((n) => roster.find((s) => s.fullName === n).id);
    const card = async (id) => (await mgr('GET', `/api/manager/students/${id}`)).data;

    // перевод: кто и откуда-куда
    assert.equal((await mgr('POST', `/api/manager/students/${alina}/move`, { groupId: b.id, reason: 'time' })).status, 200);
    let h = (await card(alina)).history;
    assert.deepEqual([h[0].kind, h[0].fromTitle, h[0].toTitle, h[0].by], ['move', 'Группа 40', 'Группа 41', 'Айгерим']);

    // заморозка: без срока и без причины — нельзя; со сроком — в ленте причина и дата
    assert.equal((await mgr('POST', `/api/manager/students/${alina}/freeze`, { why: 'health' })).status, 400, 'срок обязателен');
    assert.equal((await mgr('POST', `/api/manager/students/${alina}/freeze`, { until: Date.now() + 5 * DAY })).status, 400, 'причина обязательна');
    assert.equal((await mgr('POST', `/api/manager/students/${alina}/freeze`, { why: 'health', until: Date.now() - DAY })).status, 400, 'дата в прошлом');
    const until = Date.now() + 10 * DAY;
    assert.equal((await mgr('POST', `/api/manager/students/${alina}/freeze`, { why: 'health', note: 'операция', until })).status, 200);
    const fc = await card(alina);
    assert.equal(fc.student.archived, true);
    assert.equal(fc.student.leftReason, 'freeze', 'для удержания учителя — та же заморозка (retention.js)');
    assert.deepEqual([fc.history[0].kind, fc.history[0].reason, fc.history[0].note, fc.history[0].until], ['freeze', 'health', 'операция', until]);
    assert.equal((await mgr('GET', '/api/manager/people')).data.frozenOver.length, 0, 'срок ещё не вышел');

    // срок вышел (как будто прошло 11 дней): ученик сам не возвращается, менеджеру — список «Срок заморозки вышел»
    await (await getDb()).run("UPDATE study_events SET until = ? WHERE student_id = ? AND kind = 'freeze'", [Date.now() - DAY, alina]);
    const over = (await mgr('GET', '/api/manager/people')).data.frozenOver;
    assert.deepEqual(over.map((x) => x.id), [alina]);
    assert.equal((await card(alina)).student.archived, true, 'сам не разморожен');
    // новый срок прямо из заморозки — новой строкой; потом разморозка
    assert.equal((await mgr('POST', `/api/manager/students/${alina}/freeze`, { why: 'family', until: Date.now() + 3 * DAY })).status, 200);
    assert.equal((await mgr('GET', '/api/manager/people')).data.frozenOver.length, 0, 'продлили — сигнала нет');
    assert.equal((await mgr('PATCH', `/api/manager/students/${alina}`, { archived: false, backReason: 'freeze' })).status, 200);
    h = (await card(alina)).history;
    assert.deepEqual(h.map((e) => e.kind), ['unfreeze', 'freeze', 'freeze', 'move']);

    // пропал и отчислен; вернули
    assert.equal((await mgr('PATCH', `/api/manager/students/${timur}`, { archived: true, leftReason: 'silent' })).status, 200);
    assert.equal((await mgr('PATCH', `/api/manager/students/${oleg}`, { archived: true, leftReason: 'money', leftNote: 'дорого' })).status, 200);
    assert.equal((await mgr('PATCH', `/api/manager/students/${oleg}`, { archived: false, backReason: 'paid' })).status, 200);
    assert.deepEqual((await card(timur)).history.map((e) => e.kind), ['lost']);
    assert.deepEqual((await card(oleg)).history.map((e) => [e.kind, e.reason]), [['return', 'paid'], ['expel', 'money']]);

    // перевод из CRM: в ленте «CRM»
    await merges.moveStudent(oleg, b.id, Date.now(), CRM);
    assert.equal((await card(oleg)).history[0].role, 'crm');

    // повторное обучение: новая запись в новой группе, прежняя — в архиве «закончил курс»; аккаунт переходит; лента общая
    const db = await getDb();
    await db.run("INSERT INTO student_accounts (id, email, name, pass_hash, token, student_id, created_at) VALUES ('acc1', 'alina', 'Асанова Алина', 'x', 'tok1', ?, ?)", [alina, Date.now()]);
    assert.equal((await mgr('POST', `/api/manager/students/${alina}/restudy`, { groupId: b.id, reason: 'repeat' })).status, 400, 'та же группа — нет');
    const re = await mgr('POST', `/api/manager/students/${alina}/restudy`, { groupId: c.id, reason: 'repeat' });
    assert.equal(re.status, 200, JSON.stringify(re.data));
    assert.notEqual(re.data.id, alina);
    const old = await card(alina), now = await card(re.data.id);
    assert.deepEqual([old.student.archived, old.student.leftReason], [true, 'done']);
    assert.deepEqual([now.student.archived, now.group.title], [false, 'Группа 42']);
    assert.equal((await db.get("SELECT student_id FROM student_accounts WHERE id = 'acc1'")).student_id, re.data.id, 'кабинет ученика — на новой записи');
    assert.deepEqual(now.history.map((e) => e.kind), ['restudy', 'unfreeze', 'freeze', 'freeze', 'move'], 'прежняя история видна и в новой карточке');
    assert.deepEqual(old.history.map((e) => e.kind), now.history.map((e) => e.kind));
  } finally { server.close(); }
});

test('удержание: закончивший курс (повторное обучение) — в пользу учителя, как заморозка; цифры оплаты прежние', () => {
  const start = Date.UTC(2026, 0, 1), now = Date.UTC(2026, 5, 1);
  const p = (id, leftReason) => ({ id, fullName: id, joinedAt: start, from: null, leftAt: leftReason ? start + 100 * 864e5 : null, leftReason: leftReason || '', movedOutAt: null });
  const r = groupRetention(start, [p('a'), p('b', 'done'), p('c', 'freeze'), p('d', 'money')], now);
  assert.equal(r.kept, 3);
  assert.deepEqual(r.people.map((x) => x.status), ['in', 'done', 'frozen', 'left']);
  assert.equal(r.pay, 50000);
});
