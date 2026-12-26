// Подмена учителя (08.12, Кирилл: «Бывает заменяет. Надо продумать механику, чтобы это фиксировалось»; «подмену назначает менеджер
// с согласия учителя. Либо можно высветить учителям другим в уведомлениях, что нужно подменить учителя в такой-то группе»;
// «Уведомления тоже должны быть рабочими и полезными»). docs/TZ.md §3.2 п. 5, docs/SCENARIOS.md «Подмена учителя».
// И то, что нашла перепроверка 08.12: адреса трансляции урока открывали учителю чужие группы, «прочитано» было одно на всех.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startServer } from './helpers.js';
import { getDb } from '../../server/db.js';
import * as staff from '../../server/services/staff.js';
import * as live from '../../server/services/live.js';
import * as groups from '../../server/services/groups.js';
import { hhmm } from '../../server/services/attendance.js';

const M = 60_000, DAY = 86_400_000;
const EVERY_DAY = (t) => [1, 2, 3, 4, 5, 6, 7].map((d) => ({ d, t }));

// школа: владелец, два учителя со своими группами, менеджер. Возвращает входы и группы
async function school(call, k, gbAt = '12:00') {
  await call('POST', '/api/teacher/login', { password: 'secret' }); // владелец
  const a = await staff.create({ name: 'Азамат Учитель', login: 'azamat' + k, role: 'teacher' });
  const b = await staff.create({ name: 'Бекзат Учитель', login: 'bekzat' + k, role: 'teacher' });
  const c = await staff.create({ name: 'Чынара Учитель', login: 'chynara' + k, role: 'teacher' });
  const m = await staff.create({ name: 'Мээрим Менеджер', login: 'meerim' + k, role: 'manager' });
  const ga = (await call('POST', '/api/teacher/groups', { title: 'Группа Азамата' + k, position: 'js/14', students: 'Асанова Алина' })).data;
  const gb = (await call('POST', '/api/teacher/groups', { title: 'Группа Бекзата' + k, position: 'js/14', students: 'Беков Тимур' })).data;
  for (const [g, t, at] of [[ga, a, '12:00'], [gb, b, gbAt]]) {
    assert.equal((await call('PUT', `/api/teacher/groups/${g.id}/teacher`, { teacherId: t.id })).status, 200);
    assert.equal((await call('PUT', `/api/teacher/groups/${g.id}/schedule`, { schedule: EVERY_DAY(at) })).status, 200);
  }
  await call('POST', '/api/teacher/logout');
  const as = async (u) => { await call('POST', '/api/teacher/logout'); assert.equal((await call('POST', '/api/teacher/login', { login: u.login, password: u.password })).status, 200); };
  const owner = async () => { await call('POST', '/api/teacher/logout'); await call('POST', '/api/teacher/login', { password: 'secret' }); };
  return { a: { ...a, login: 'azamat' + k }, b: { ...b, login: 'bekzat' + k }, c: { ...c, login: 'chynara' + k }, m: { ...m, login: 'meerim' + k }, ga, gb, as, owner };
}

test('трансляция урока: учитель не видит ссылки и присутствие чужой группы; «Вернуть» у чужого занятия — 404', async () => {
  const { call, server } = await startServer();
  try {
    const s = await school(call, '-1');
    const roomB = await live.create('js/14', undefined, 'ready', s.gb.id);
    const roomA = await live.create('js/14', undefined, 'ready', s.ga.id);
    await s.as(s.a);
    const codes = (await call('GET', '/api/live/rooms?lesson=js/14')).data.map((r) => r.code);
    assert.ok(codes.includes(roomA.code), 'своя ссылка видна');
    assert.ok(!codes.includes(roomB.code), 'ссылки чужой группы в списке нет');
    for (const path of ['attendance', 'practice', 'questions', 'checkin-qr']) {
      assert.equal((await call('GET', `/api/live/${roomB.code}/${path}`)).status, 404, `чужая трансляция: ${path} — как будто её нет`);
    }
    assert.equal((await call('POST', `/api/live/${roomB.code}/stop`, {})).status, 404, 'чужую трансляцию не остановить');
    assert.equal((await call('GET', `/api/live/${roomA.code}/attendance`)).status, 200, 'своя открывается');
    assert.equal((await call('POST', '/api/live/create', { lesson: 'js/14', group: s.gb.id })).status, 404, 'ссылку для чужой группы не создать');
    assert.equal((await call('POST', `/api/teacher/groups/${s.gb.id}/sessions/${Date.now() + DAY}/restore`, {})).status, 404, '«Вернуть» у чужой группы — 404');
    await s.owner();
    assert.ok((await call('GET', '/api/live/rooms?lesson=js/14')).data.some((r) => r.code === roomB.code), 'владелец видит все');
  } finally { server.close(); }
});

test('колокольчик: каждому своё «прочитано»; опоздание чужой группы учителю не приходит', async () => {
  const { call, server } = await startServer();
  try {
    const s = await school(call, '-2');
    // Бекзат дважды опоздал (как в notices.test.js): пара в полдень по Бишкеку 3 и 2 дня назад
    const now = Date.now(), H6 = 6 * 3600_000, base = Math.floor((now - 3 * DAY + H6) / DAY) * DAY - H6 + 12 * 3600_000;
    const db = await getDb();
    const meet = (id, start) => db.run('INSERT INTO class_meetings (id, room_code, group_id, lesson_id, started_at, ended_at, last_teacher_at) VALUES (?, ?, ?, ?, ?, ?, ?)', [id, 'r-' + id, s.gb.id, 'js/13', start, start + 80 * M, start + 80 * M]);
    await meet('lateb1', base + 25 * M);
    await meet('lateb2', base + DAY + 26 * M);
    assert.equal(hhmm(base), '12:00');
    await s.as(s.b);
    let n = (await call('GET', '/api/teacher/notices')).data;
    assert.equal(n.items.filter((x) => x.kind === 'late').length, 1, 'своё опоздание учитель видит');
    await call('POST', '/api/teacher/notices/read', {});
    assert.equal((await call('GET', '/api/teacher/notices')).data.unread, 0, 'Бекзат прочитал');
    await s.as(s.a);
    n = (await call('GET', '/api/teacher/notices')).data;
    assert.equal(n.items.filter((x) => x.kind === 'late').length, 0, 'опоздание чужой группы Азамату не приходит');
    assert.ok(n.unread > 0, 'Бекзат открыл колокольчик, а у Азамата новое осталось новым');
    await s.owner();
    n = (await call('GET', '/api/teacher/notices')).data;
    assert.equal(n.items.filter((x) => x.kind === 'late').length, 1, 'владелец видит опоздания всех');
    assert.ok(n.unread > 0, 'у владельца своё «прочитано»');
  } finally { server.close(); }
});

test('подмена: менеджер просит Чынару подменить Азамата, она соглашается — группа открыта ей на день занятия, всё записано', async () => {
  const { call, server } = await startServer();
  try {
    const s = await school(call, '-3');
    // учитель не назначает подмену
    await s.as(s.a);
    assert.equal((await call('GET', '/api/manager/subs')).status, 403, 'учитель не видит раздел подмен');
    await s.as(s.m);
    const board = (await call('GET', '/api/manager/subs')).data;
    const sess = board.sessions.find((x) => x.groupId === s.ga.id);
    assert.ok(sess, 'занятия группы Азамата видны менеджеру');
    assert.equal(sess.teacher.name, 'Азамат Учитель');
    assert.ok(board.teachers.some((t) => t.id === s.c.id), 'Чынару можно выбрать');
    assert.equal((await call('POST', '/api/manager/subs', { groupId: s.ga.id, slot: sess.slot, teacherId: s.a.id })).status, 400, 'нельзя просить учителя этой же группы');
    assert.equal((await call('POST', '/api/manager/subs', { groupId: s.ga.id, slot: sess.slot + 7 * M, teacherId: s.c.id })).status, 404, 'пары нет в расписании');
    const sub = (await call('POST', '/api/manager/subs', { groupId: s.ga.id, slot: sess.slot, teacherId: s.c.id })).data;
    assert.equal(sub.status, 'asked');
    assert.equal((await call('POST', '/api/manager/subs', { groupId: s.ga.id, slot: sess.slot, teacherId: s.b.id })).status, 409, 'вторая просьба на то же занятие — нельзя');

    // Бекзата не просили: в колокольчике у него ничего, ответить за Чынару он не может
    await s.as(s.b);
    assert.ok(!(await call('GET', '/api/teacher/notices')).data.items.some((x) => x.kind === 'sub'), 'Бекзату просьба не пришла');
    assert.equal((await call('POST', `/api/teacher/subs/${sub.id}`, { answer: 'yes' })).status, 404, 'чужую просьбу не принять');

    // Чынара: просьба в колокольчике с кнопками; пока не ответила — не уходит из числа новых
    await s.as(s.c);
    let n = (await call('GET', '/api/teacher/notices')).data;
    const card = n.items.find((x) => x.kind === 'sub');
    assert.ok(card, 'просьба пришла');
    assert.match(card.text, /Группа Азамата/); assert.match(card.text, /Учитель группы: Азамат Учитель/);
    assert.deepEqual([card.sub.status, card.sub.canAnswer, card.sub.open], ['asked', true, false]);
    await call('POST', '/api/teacher/notices/read', {});
    assert.equal((await call('GET', '/api/teacher/notices')).data.unread, 1, 'открыла колокольчик, но не ответила — просьба остаётся новой');
    assert.ok(!(await call('GET', '/api/teacher/groups')).data.some((g) => g.id === s.ga.id), 'до согласия группа закрыта');
    const yes = await call('POST', `/api/teacher/subs/${sub.id}`, { answer: 'yes' });
    assert.equal(yes.status, 200); assert.equal(yes.data.status, 'accepted');
    assert.equal((await call('GET', '/api/teacher/notices')).data.unread, 0, 'ответила — новых нет');
    assert.equal((await call('POST', `/api/teacher/subs/${sub.id}`, { answer: 'no' })).status, 409, 'ответ уже дан');

    // доступ: на день занятия группа Азамата у Чынары есть, трансляция её урока тоже
    const db = await getDb();
    const row = await db.get('SELECT * FROM substitutions WHERE id = ?', [sub.id]);
    const today = (await call('GET', '/api/teacher/groups')).data.some((g) => g.id === s.ga.id);
    const room = await live.create('js/14', undefined, 'ready', s.ga.id);
    const sameDay = Date.now() >= Number(row.until_at) - DAY;
    if (sameDay) {
      assert.ok(today, 'в день занятия группа открыта подменяющему');
      assert.equal((await call('GET', `/api/live/${room.code}/attendance`)).status, 200, 'и трансляция её урока');
    } else assert.ok(!today, 'занятие не сегодня — группа откроется в его день, не раньше');
    // окно доступа — ровно день занятия по Бишкеку, что бы ни показывали часы при запуске теста (пара в 12:00 → конец дня через 12 часов)
    assert.equal(Number(row.until_at) - Number(row.at), 12 * 3600_000, 'конец дня занятия — полночь по Бишкеку');
    const open = async (t) => (await groups.idsOfTeacher(s.c.id, t)).includes(s.ga.id);
    assert.equal(await open(Number(row.at)), true, 'во время занятия — открыта');
    assert.equal(await open(Number(row.until_at) - M), true, 'до конца того дня — открыта');
    assert.equal(await open(Number(row.until_at) - DAY - M), false, 'накануне — ещё закрыта');
    assert.equal(await open(Number(row.until_at) + 1), false, 'на следующий день — закрыта');
    // день занятия прошёл — доступ закрылся сам
    await db.run('UPDATE substitutions SET until_at = ? WHERE id = ?', [Date.now() - 1, sub.id]);
    assert.ok(!(await call('GET', '/api/teacher/groups')).data.some((g) => g.id === s.ga.id), 'после дня занятия — снова чужая');
    assert.equal((await call('GET', `/api/live/${room.code}/attendance`)).status, 404);
    await db.run('UPDATE substitutions SET until_at = ? WHERE id = ?', [row.until_at, sub.id]);

    // менеджеру и Азамату пришло, кто ведёт; в журнале кто, кого, кто попросил, когда согласилась
    await s.as(s.m);
    n = (await call('GET', '/api/manager/notices')).data;
    assert.ok(n.items.some((x) => x.title === 'Согласие на подмену' && /Чынара Учитель/.test(x.text)), 'менеджеру — ответ');
    const j = (await call('GET', '/api/manager/subs')).data;
    const rec = j.sessions.find((x) => x.groupId === s.ga.id && x.slot === sess.slot).sub;
    assert.deepEqual([rec.status, rec.teacher.name, rec.askedBy, rec.fromTeacher.name], ['accepted', 'Чынара Учитель', 'Мээрим Менеджер', 'Азамат Учитель']);
    assert.ok(rec.answeredAt > 0);
    await s.as(s.a);
    assert.ok((await call('GET', '/api/teacher/notices')).data.items.some((x) => x.kind === 'sub-info' && /Чынара/.test(x.text)), 'Азамат знает, кто его подменит');
  } finally { server.close(); }
});

test('подмена: «нужна подмена» всем — берёт первый, у остальных «уже взял»; отказ и отмена видны менеджеру', async () => {
  const { call, server } = await startServer();
  try {
    const s = await school(call, '-4', '15:00'); // у Бекзата другое время: занятый подмену взять не может (27.12)
    await s.as(s.m);
    const sessions = (await call('GET', '/api/manager/subs')).data.sessions.filter((x) => x.groupId === s.ga.id);
    const open = (await call('POST', '/api/manager/subs', { groupId: s.ga.id, slot: sessions[0].slot })).data;
    assert.equal(open.status, 'asked'); assert.equal(open.askedTo, null, 'без имени — всем');
    // Азамату (это его группа) клич не приходит; Бекзату и Чынаре — с кнопкой «Беру»
    await s.as(s.a);
    assert.ok(!(await call('GET', '/api/teacher/notices')).data.items.some((x) => x.kind === 'sub'), 'своему учителю клич не приходит');
    await s.as(s.b);
    const cardB = (await call('GET', '/api/teacher/notices')).data.items.find((x) => x.kind === 'sub');
    assert.deepEqual([cardB.sub.open, cardB.sub.canAnswer], [true, true]);
    assert.equal((await call('POST', `/api/teacher/subs/${open.id}`, { answer: 'yes' })).data.status, 'accepted');
    await s.as(s.c);
    const cardC = (await call('GET', '/api/teacher/notices')).data.items.find((x) => x.kind === 'sub');
    assert.deepEqual([cardC.sub.status, cardC.sub.canAnswer, cardC.sub.by], ['accepted', false, 'Бекзат Учитель'], 'у Чынары: уже взял Бекзат');
    const late = await call('POST', `/api/teacher/subs/${open.id}`, { answer: 'yes' });
    assert.equal(late.status, 409); assert.match(late.data.error, /Бекзат/);

    // адресная просьба на следующее занятие: Чынара не может → менеджер видит отказ и может попросить другого
    await s.as(s.m);
    const ask = (await call('POST', '/api/manager/subs', { groupId: s.ga.id, slot: sessions[1].slot, teacherId: s.c.id })).data;
    await s.as(s.c);
    assert.equal((await call('POST', `/api/teacher/subs/${ask.id}`, { answer: 'no' })).data.status, 'declined');
    await s.as(s.m);
    assert.ok((await call('GET', '/api/manager/notices')).data.items.some((x) => /не может/.test(x.title + x.text)), 'менеджеру — отказ');
    assert.equal((await call('POST', '/api/manager/subs', { groupId: s.ga.id, slot: sessions[1].slot, teacherId: s.b.id })).status, 200, 'после отказа можно просить другого');
    // отмена: Бекзат уже согласился на первое занятие — менеджер отменил, Бекзату пришло, доступа нет
    assert.equal((await call('POST', `/api/manager/subs/${open.id}/cancel`, {})).status, 200);
    await s.as(s.b);
    const items = (await call('GET', '/api/teacher/notices')).data.items;
    assert.ok(items.some((x) => x.kind === 'sub-info' && /отменил/.test(x.title + x.text)), 'подменяющему — что отменили');
    assert.equal((await getDb().then((db) => db.get('SELECT status FROM substitutions WHERE id = ?', [open.id]))).status, 'cancelled', 'отмена записана, строка не удалена');
    assert.ok(!(await call('GET', '/api/teacher/groups')).data.some((g) => g.id === s.ga.id), 'после отмены группа закрыта');
  } finally { server.close(); }
});

// 26.12 (Кирилл, скриншот «Подмен»: Fullstack-14 и Fullstack-15 в 19:00 у одного учителя отдельными строками — «В подменах группы
// обьединённые вместе отображать»): один учитель в одно время ведёт две группы — это одно занятие. Одна строка, одна просьба,
// одно уведомление; согласился — берёт обе группы, отменили — отменяются обе
test('подмена: две группы одного учителя в одно время — одна строка, одна просьба на обе, согласие открывает обе', async () => {
  const { call, server } = await startServer();
  try {
    const s = await school(call, '-9');
    await s.owner();
    const g2 = (await call('POST', '/api/teacher/groups', { title: 'Вторая группа Азамата-9', position: 'js/14', students: 'Касымова Айпери' })).data;
    assert.equal((await call('PUT', `/api/teacher/groups/${g2.id}/teacher`, { teacherId: s.a.id })).status, 200);
    assert.equal((await call('PUT', `/api/teacher/groups/${g2.id}/schedule`, { schedule: EVERY_DAY('12:00') })).status, 200);
    await s.as(s.m);
    const board = (await call('GET', '/api/manager/subs')).data;
    const at0 = board.sessions.find((y) => y.groups.some((g) => g.id === s.ga.id)).at, first = board.sessions.filter((x) => x.at === at0);
    const mine = first.filter((x) => x.teacher?.id === s.a.id);
    assert.equal(mine.length, 1, 'у Азамата в это время одна строка, а не две: ' + JSON.stringify(mine.map((x) => x.group)));
    assert.deepEqual(mine[0].groups.map((g) => g.id).sort(), [s.ga.id, g2.id].sort(), 'в строке обе группы');
    assert.match(mine[0].group, /Группа Азамата-9/); assert.match(mine[0].group, /Вторая группа Азамата-9/);
    assert.ok(first.some((x) => x.groupId === s.gb.id && x.groups.length === 1), 'группа другого учителя в то же время — своей строкой');
    const sub = (await call('POST', '/api/manager/subs', { groupId: mine[0].groupId, slot: mine[0].slot, teacherId: s.c.id })).data;
    const db = await getDb();
    assert.equal((await db.all("SELECT group_id FROM substitutions WHERE status = 'asked' AND at = ? AND group_id IN (?, ?)", [mine[0].at, s.ga.id, g2.id])).length, 2, 'просьба на обе группы');
    assert.equal((await call('POST', '/api/manager/subs', { groupId: g2.id, slot: mine[0].slot, teacherId: s.b.id })).status, 409, 'вторая группа уже в просьбе');
    await s.as(s.c);
    const cards = (await call('GET', '/api/teacher/notices')).data.items.filter((x) => x.kind === 'sub');
    assert.equal(cards.length, 1, 'Чынаре одно уведомление на обе группы');
    assert.match(cards[0].text, /Группа Азамата-9/); assert.match(cards[0].text, /Вторая группа Азамата-9/);
    assert.equal((await call('POST', `/api/teacher/subs/${sub.id}`, { answer: 'yes' })).status, 200);
    assert.deepEqual((await db.all('SELECT status, teacher_id FROM substitutions WHERE at = ? AND group_id IN (?, ?)', [mine[0].at, s.ga.id, g2.id])).map((r) => [r.status, r.teacher_id]),
      [['accepted', s.c.id], ['accepted', s.c.id]], 'согласие — на обе группы');
    await s.as(s.m);
    const after = (await call('GET', '/api/manager/subs')).data.sessions.find((x) => x.groupId === mine[0].groupId && x.slot === mine[0].slot);
    assert.equal(after.sub.status, 'accepted');
    assert.equal((await call('POST', `/api/manager/subs/${sub.id}/cancel`, {})).status, 200);
    assert.deepEqual((await db.all('SELECT status FROM substitutions WHERE at = ? AND group_id IN (?, ?)', [mine[0].at, s.ga.id, g2.id])).map((r) => r.status), ['cancelled', 'cancelled'], 'отмена — обеих');
  } finally { server.close(); }
});
