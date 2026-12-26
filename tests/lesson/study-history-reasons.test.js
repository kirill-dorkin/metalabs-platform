// История ученика: что было криво и причины (26.12, Кирилл: «Криво работает, проверить надо всё, что меняет историю ученика
// ( + попросили добавить обязательным указание причин переводов и так далее а так же подумать как то может аналитику простую
// и понятную намутить для менеджеров )»). Сценарий: docs/SCENARIOS.md «Менеджер ведёт историю обучения ученика»
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startServer, managerGroup } from './helpers.js';
import { getDb } from '../../server/db.js';
import * as groups from '../../server/services/groups.js';
import * as merges from '../../server/services/merge.js';
import * as crm from '../../server/services/crm-events.js';

function client(base) {
  let cookie = '';
  return async (method, path, body) => {
    const r = await fetch(base + path, { method, headers: { ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}), ...(cookie ? { cookie } : {}) }, body: body !== undefined ? JSON.stringify(body) : undefined });
    const set = r.headers.get('set-cookie');
    if (set) cookie = set.split(';')[0];
    return { status: r.status, data: await r.json().catch(() => null) };
  };
}
const sale = (id, code, name) => ({ id, type: 'student.sale', at: '2026-12-24T10:00:00Z', code, name, phone: null, status: 'paid', reason: null });
const ev = (id, type, g) => ({ id, type, at: '2026-12-24T11:00:00Z', source: 'crm', requestId: null,
  group: { revision: 1, course: 'JS', startsOn: '2026-12-01', endsOn: null, note: '', archived: false, mentorId: null, mentor: null, supportId: null, support: null, studentCodes: [], ...g } });

test('перевод, возврат и повторное обучение — только с причиной; названия групп в истории — какими были; объединение и сводка переводов', async () => {
  const { call: owner, server } = await startServer();
  const mgr = client(`http://localhost:${server.address().port}`);
  try {
    await owner('POST', '/api/teacher/login', { password: 'secret' });
    const acc = (await owner('POST', '/api/teacher/staff', { name: 'Иван', login: 'r-m', role: 'manager' })).data;
    await mgr('POST', '/api/teacher/login', { login: 'r-m', password: acc.password });
    const a = (await managerGroup(mgr, { title: 'Fullstack-15', position: 'html/01', students: 'Асанова Алина\nБеков Тимур' })).data;
    const b = (await managerGroup(mgr, { title: 'Fullstack-16', position: 'html/01' })).data;
    const c = (await managerGroup(mgr, { title: 'Fullstack-14', position: 'html/01' })).data;
    const roster = (await mgr('GET', `/api/manager/groups/${a.id}`)).data.students;
    const [alina, timur] = ['Асанова Алина', 'Беков Тимур'].map((n) => roster.find((s) => s.fullName === n).id);
    const hist = async (id) => (await mgr('GET', `/api/manager/students/${id}`)).data.history;

    // перевод: без причины и «Другое» без слов — нельзя
    assert.equal((await mgr('POST', `/api/manager/students/${alina}/move`, { groupId: b.id })).status, 400, 'без причины');
    assert.equal((await mgr('POST', `/api/manager/students/${alina}/move`, { groupId: b.id, reason: 'other' })).status, 400, '«Другое» без пояснения');
    assert.equal((await mgr('POST', `/api/manager/students/${alina}/move`, { groupId: b.id, reason: 'time' })).status, 200);
    assert.equal((await mgr('POST', `/api/manager/students/${alina}/move`, { groupId: c.id, reason: 'mistake', note: 'хотела в 14' })).status, 200);
    let h = await hist(alina);
    assert.deepEqual(h.map((e) => [e.kind, e.fromTitle, e.toTitle, e.reason, e.note, e.by]),
      [['move', 'Fullstack-16', 'Fullstack-14', 'mistake', 'хотела в 14', 'Иван'], ['move', 'Fullstack-15', 'Fullstack-16', 'time', '', 'Иван']]);

    // группу переименовали (CRM, «Связать с прежней группой»): в истории название, какое было при переводе
    await groups.update(b.id, { title: 'Fullstack-16 вечер' });
    h = await hist(alina);
    assert.equal(h[1].toTitle, 'Fullstack-16', 'название на момент перевода');

    // возврат: без причины — нельзя; «отменить» сразу после «пропал» — причина «убран(а) по ошибке»
    assert.equal((await mgr('PATCH', `/api/manager/students/${timur}`, { archived: true, leftReason: 'silent' })).status, 200);
    assert.equal((await mgr('PATCH', `/api/manager/students/${timur}`, { archived: false })).status, 400, 'возврат без причины');
    assert.equal((await mgr('PATCH', `/api/manager/students/${timur}`, { archived: false, backReason: 'mistake' })).status, 200);
    assert.deepEqual((await hist(timur)).map((e) => [e.kind, e.reason]), [['return', 'mistake'], ['lost', 'silent']]);

    // повторное обучение: без причины — нельзя
    assert.equal((await mgr('POST', `/api/manager/students/${timur}/restudy`, { groupId: b.id })).status, 400, 'без причины');
    const re = await mgr('POST', `/api/manager/students/${timur}/restudy`, { groupId: b.id, reason: 'gaps' });
    assert.equal(re.status, 200);
    assert.deepEqual([(await hist(re.data.id))[0].kind, (await hist(re.data.id))[0].reason], ['restudy', 'gaps']);

    // объединение групп: в истории ученика перевод с причиной «Группы объединены», а не перевод без причины
    const d = (await managerGroup(mgr, { title: 'Fullstack-13', position: 'html/01', students: 'Кимов Олег' })).data;
    const oleg = (await mgr('GET', `/api/manager/groups/${d.id}`)).data.students[0].id;
    await merges.merge(c.id, d.id);
    h = await hist(oleg);
    assert.deepEqual(h.map((e) => [e.kind, e.reason, e.fromTitle, e.toTitle]), [['move', 'merge', 'Fullstack-13', 'Fullstack-14']], 'одна строка, не две');

    // сводка в «Удержании»: переводы за три месяца по причинам; объединение групп — не перевод ученика
    const moves = (await mgr('GET', '/api/manager/retention')).data.moves;
    assert.deepEqual(moves.list.map((x) => x.reason).sort(), ['mistake', 'time']);
    assert.equal(moves.list.find((x) => x.reason === 'mistake').name, 'Асанова Алина');
  } finally { server.close(); }
});

test('CRM: «Связать с прежней группой» — в истории понятная строка, а не перевод в ту же группу; перевод мимо CRM — сразу отказ', async () => {
  const { call, server } = await startServer();
  try {
    await call('POST', '/api/teacher/login', { password: 'secret' });
    const db = await getDb();
    const old = (await call('POST', '/api/manager/groups', { title: 'Группа 15 вечер', position: 'js/10' })).data;
    const G = '66666666-7777-4888-8999-aaaaaaaaaaab';
    await crm.apply('students', 'student.sale', sale(9851, 'Hx1Aa1', 'Новикова Ая'));
    await crm.apply('groups', 'group.snapshot', ev(9852, 'group.snapshot', { id: G, name: 'Fullstack-15', studentCodes: ['Hx1Aa1'] }));
    await crm.seatAll();
    const neu = (await db.get('SELECT id FROM study_groups WHERE crm_id = ?', [G])).id;
    const aya = (await db.get("SELECT id FROM students WHERE full_name = 'Новикова Ая'")).id;
    assert.equal((await call('POST', `/api/manager/groups/${neu}/link`, { groupId: old.id })).status, 200);
    const h = (await call('GET', `/api/manager/students/${aya}`)).data.history;
    assert.deepEqual(h.map((e) => [e.kind, e.reason, e.fromTitle, e.toTitle]), [['move', 'link', 'Fullstack-15', 'Группа 15 вечер']]);

    // CRM держит Аю в Fullstack-15: перевод в LMS следующий обмен с CRM вернул бы обратно («туда-обратно» в истории). Переводят в CRM
    const other = (await call('POST', '/api/manager/groups', { title: 'Группа 99', position: 'js/10' })).data;
    const r = await call('POST', `/api/manager/students/${aya}/move`, { groupId: other.id, reason: 'time' });
    assert.equal(r.status, 409, JSON.stringify(r.data));
    assert.match(r.data.error, /CRM/);
    assert.equal((await crm.seatAll()).moved, 0);
  } finally { server.close(); }
});
