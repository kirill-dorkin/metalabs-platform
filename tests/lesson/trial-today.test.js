// «Сегодня» менеджера и запись по ссылке (24.11, docs/SCENARIOS.md «Пробный урок», docs/UX.md §5ц):
// человек сам записывается по ссылке /trial/ (занятия без внутренних данных; второй раз на будущее — нельзя) → у менеджера дело
// «подтвердить»; гость по QR на уроке — «на уроке», с временем прихода; урок кончился — «был с … до …» и дело «написать»;
// записанный и не пришедший — «предложить другое время»; пробный завтра — «напомнить». «Готово» убирает дело, «Вернуть» — возвращает.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startServer } from './helpers.js';
import * as att from '../../server/services/attendance.js';
import * as trials from '../../server/services/trials.js';
import { getDb } from '../../server/db.js';

const H = 3600_000, DAY = 24 * H;
const kinds = (r) => r.todo.map((x) => x.kind + ':' + x.fullName);

test('Сегодня менеджера: запись по ссылке → подтвердить; гость на уроке → был с… до…; написать после, не пришёл, напомнить', async () => {
  const { call: owner, server } = await startServer();
  try {
    await owner('POST', '/api/teacher/login', { password: 'secret' });
    const g = (await owner('POST', '/api/teacher/groups', { title: 'Пробная 16', students: 'Асанова Алина', position: 'js/14' })).data;
    await owner('PUT', `/api/teacher/groups/${g.id}/schedule`, { schedule: [1, 2, 3, 4, 5, 6, 7].map((d) => ({ d, t: '19:00' })) });

    // ссылка для записи: занятия без названия группы, преподавателя и числа записанных
    const pub = (await owner('GET', '/api/trial/slots')).data;
    assert.ok(pub.length >= 6);
    assert.deepEqual(Object.keys(pub[0]).sort(), ['at', 'key', 'title']);
    assert.ok(!JSON.stringify(pub).includes('Пробная 16') && !JSON.stringify(pub).includes(g.id), 'название и номер группы наружу не отдаём');
    assert.match(pub[0].title, /JavaScript/);
    // ошибки — у поля
    assert.equal((await owner('POST', '/api/trial', { slot: pub[2].key, fullName: 'аааа', phone: '0700 555 111' })).data.field, 'fullName');
    assert.equal((await owner('POST', '/api/trial', { slot: pub[2].key, fullName: 'Иванова Дана', phone: '12' })).data.field, 'phone');
    assert.equal((await owner('POST', '/api/trial', { slot: 'x|1', fullName: 'Иванова Дана', phone: '0700 555 111' })).data.field, 'slot');
    const self = (await owner('POST', '/api/trial', { slot: pub[2].key, fullName: 'иванова дана', phone: '0700 555 111' })).data;
    assert.deepEqual([self.ok, self.fullName, self.at], [true, 'Иванова Дана', pub[2].at]);
    const again = await owner('POST', '/api/trial', { slot: pub[3].key, fullName: 'Иванова Дана', phone: '+996 700 555 111' });
    assert.equal(again.status, 409, 'уже записан на будущее — вторую запись не создаём');
    assert.match(again.data.error, /уже записаны/);

    const slots = (await trials.slots()).filter((s) => s.groupId === g.id);
    const s = slots[0];
    // записан менеджером за 2 дня — накануне и в день урока «напомнить»; записан сегодня — не нужно (приглашение только что ушло)
    const early = await trials.create({ fullName: 'Беков Тимур', phone: '0700 111 222', groupId: g.id, at: s.at }, 'root', s.at - 2 * DAY);
    assert.equal(early.self, false);
    assert.ok(early.confirmedAt, 'записанный менеджером — уже подтверждён');
    const came = await trials.create({ fullName: 'Сыдыков Айбек', phone: '0700 123 456', groupId: g.id, at: s.at }, 'root', s.at - 2 * DAY + H);
    assert.deepEqual(kinds(await trials.today(s.at - 2 * DAY + 2 * H)).filter((k) => k.startsWith('remind')), [], 'записан сегодня — без «напомнить»');
    let r = await trials.today(s.at - 12 * H);
    assert.deepEqual(kinds(r), ['confirm:Иванова Дана', 'remind:Беков Тимур', 'remind:Сыдыков Айбек']);
    assert.ok(!kinds(await trials.today(s.at + 10 * 60_000)).some((k) => k.startsWith('remind')), 'урок уже начался — напоминать поздно');
    await trials.mark(early.id, 'remind');
    assert.deepEqual(kinds(await trials.today(s.at - 12 * H)).filter((k) => k.startsWith('remind')), ['remind:Сыдыков Айбек'], '«Готово» — дело ушло');
    await trials.mark(early.id, 'remind', false);
    assert.equal(kinds(await trials.today(s.at - 12 * H)).filter((k) => k.startsWith('remind')).length, 2, '«Вернуть» — дело снова в списке');
    await trials.mark(early.id, 'remind');
    await trials.mark(came.id, 'remind');
    await assert.rejects(trials.mark(came.id, 'drop'), /Неизвестное дело/);

    // урок: по QR «Для гостей» пришли записанный и гость без записи; пока урок идёт — «на уроке», дел «написать» нет
    const code = (await owner('POST', '/api/live/create', { lesson: 'js/14', group: g.id })).data.code;
    await owner('POST', `/api/live/${code}/go`, { state: { slide: 0 } });
    const db = await getDb();
    const m = await db.get('SELECT * FROM class_meetings WHERE room_code = ?', [code]);
    await att.guest(code, { device: 'g1', name: 'Сыдыков Айбек', contact: '+996 700 123 456', qr: true });
    await att.guest(code, { device: 'g2', name: 'Орлова Мира', contact: '0555 987 654', qr: true });
    await att.guest(code, { device: 'g3', name: 'Садыков Улан', contact: '', notMe: true }); // вошёл «Я гость» без телефона
    const t0 = s.at - 5 * 60_000;
    await db.run('UPDATE class_meetings SET started_at = ?, last_teacher_at = ? WHERE id = ?', [t0, t0, m.id]);
    for (const d of ['g1', 'g2', 'g3']) await att.beat(code, { device: d, visible: true }, '10.0.0.5', Date.now());
    await db.run('UPDATE attendance SET first_seen = ?, last_seen = ?, online_ms = ? WHERE meeting_id = ?', [s.at - 2 * 60_000, s.at + 30 * 60_000, 32 * 60_000, m.id]);
    r = await trials.today(s.at + 31 * 60_000);
    const live = r.today.find((x) => x.type === 'walkin');
    assert.deepEqual([live.fullName, live.live, live.minutes, live.from], ['Орлова Мира', true, 32, s.at - 2 * 60_000], 'гость без записи — на уроке, с временем прихода');
    const mine = r.today.find((x) => x.id === came.id);
    assert.deepEqual([mine.state, mine.visit.live], ['came', true], 'записанный — пришёл, сейчас на уроке');
    assert.deepEqual(r.today.map((x) => x.fullName).sort(), ['Беков Тимур', 'Орлова Мира', 'Садыков Улан', 'Сыдыков Айбек'], 'гость без телефона тоже виден — кто был');
    assert.ok(!kinds(r).some((k) => /^(walkin|after)/.test(k)), 'пока на уроке — писать рано');

    // урок кончился: «был с … до …», дела — написать гостю и пришедшему, предложить время не пришедшему
    await db.run('UPDATE class_meetings SET ended_at = ?, end_reason = ? WHERE id = ?', [s.at + 80 * 60_000, 'stop', m.id]);
    await db.run('UPDATE attendance SET last_seen = ?, online_ms = ? WHERE meeting_id = ?', [s.at + 70 * 60_000, 72 * 60_000, m.id]);
    r = await trials.today(s.at + 2 * H);
    const was = r.today.find((x) => x.id === came.id);
    assert.deepEqual([was.visit.live, was.visit.from, was.visit.to, was.visit.minutes], [false, s.at - 2 * 60_000, s.at + 70 * 60_000, 72]);
    assert.deepEqual(kinds(r), ['confirm:Иванова Дана', 'walkin:Орлова Мира', 'after:Сыдыков Айбек', 'missed:Беков Тимур'], 'гостю без телефона написать некуда — дела нет');
    const guestId = r.todo.find((x) => x.kind === 'walkin').id;
    await trials.markGuest(guestId, true, s.at + 2 * H);
    await trials.mark(came.id, 'follow');
    await trials.mark(early.id, 'follow');
    await trials.mark((await trials.list()).trials.find((x) => x.fullName === 'Иванова Дана').id, 'confirm');
    assert.deepEqual(kinds(await trials.today(s.at + 2 * H)), [], 'всё сделано — дел нет');
    await assert.rejects(trials.markGuest('nope'), /не найден/);

    // перенёс не пришедшего на другое время — снова «напомнить» и «написать после»
    const moved = await trials.move(early.id, { groupId: g.id, at: slots[3].at }, s.at + 2 * H);
    assert.deepEqual([moved.remindedAt, moved.followedAt], [null, null]);

    // менеджер делает то же через кабинет: «Сегодня» и «Готово»
    const td = (await owner('GET', '/api/manager/today')).data;
    assert.ok(Array.isArray(td.todo) && Array.isArray(td.today));
    assert.equal((await owner('POST', `/api/manager/trials/${came.id}/mark`, { kind: 'follow', on: false })).status, 200);
    assert.equal((await owner('POST', `/api/manager/guests/${guestId}/mark`, {})).status, 200);
    assert.equal((await owner('POST', '/api/manager/trials/nope/mark', { kind: 'follow' })).status, 404);
  } finally { server.close(); }
});
