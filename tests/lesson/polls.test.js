// Голосование с устройств (SPEC.md, модуль 3): таймер, порог 80% присутствующих, «нет ответа» = неверно, совет по результату,
// повторное голосование, гости не голосуют, ответ первого круга — в освоение навыка.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startServer } from './helpers.js';
import * as att from '../../server/services/attendance.js';
import * as polls from '../../server/services/polls.js';
import { getDb } from '../../server/db.js';
const uniqName = (i) => { const L = 'абвгдежзиклмнопрстуфхцчшэюя'; return 'Тест' + L[i % L.length] + L[Math.floor(i / L.length) % L.length] + 'ов Ученик'; }; // ФИО без цифр — цифры из имён отбрасываются

const SCHOOL = '77.88.1.10';

test('голосование: 80% присутствующих, таймер, «нет ответа», совет, повторное голосование, освоение', async () => {
  const { call, server } = await startServer();
  try {
    await call('POST', '/api/teacher/login', { password: 'secret' });
    const names = ['Асанова Алина', 'Беков Тимур', 'Иванова Айпери', 'Касымов Эрлан', 'Ли Анна'];
    const g = (await call('POST', '/api/teacher/groups', { title: 'Голос 15', students: names.join('\n'), position: 'js/14' })).data;
    const code = (await call('POST', '/api/live/create', { lesson: 'js/14', group: g.id })).data.code;
    await call('POST', `/api/live/${code}/go`, { state: { slide: 0 } }, { 'x-real-ip': SCHOOL });
    const db = await getDb();
    const m = await db.get('SELECT * FROM class_meetings WHERE room_code = ?', [code]);
    const t0 = Number(m.started_at);
    // все 5 на уроке (страница открыта); гость тоже
    for (const [k, s] of g.students.entries()) await att.beat(code, { device: 'd' + k, pin: s.pin, visible: true }, SCHOOL, t0 + 1000);
    await call('POST', `/api/live/${code}/guest`, { device: 'guest', name: 'Усенов Данияр' });
    await att.beat(code, { device: 'guest', visible: true }, SCHOOL, t0 + 1000);

    // слайд 2: правильный — 0, навык js/14:find
    let v = await polls.start(code, { slide: 2, correct: 0, skill: 'js/14:find', seconds: 60 }, t0 + 2000);
    assert.equal(v.open, true); assert.equal(v.expected, 5, 'гость не в счёт');
    const ans = (k, c, at) => polls.answer(code, { device: 'd' + k, slide: 2, choice: c }, at);
    await ans(0, 1, t0 + 3000); await ans(0, 0, t0 + 4000); // передумала — засчитан последний
    await ans(1, 0, t0 + 5000); await ans(2, 2, t0 + 6000);
    assert.equal((await polls.answer(code, { device: 'guest', slide: 2, choice: 0 }, t0 + 6000)).guest, true, 'гость голосует (24.12), но ответ не записан');
    // 3 из 5 (60%), голос гостя не в счёт — закрыть нельзя ни до таймера, ни после
    await assert.rejects(polls.close(code, { slide: 2 }, t0 + 30_000), /нужно не меньше 80%/);
    await assert.rejects(polls.close(code, { slide: 2 }, t0 + 70_000), /нужно не меньше 80%/);
    // страницы открыты — «я здесь» раз в 30 секунд
    const alive = async (at) => { for (const k of [0, 1, 2, 3, 4]) await att.beat(code, { device: 'd' + k, visible: true }, SCHOOL, at); };
    await alive(t0 + 31_000); await alive(t0 + 61_000);
    // +15 секунд — можно (не больше 2 минут сверх таймера)
    v = await polls.extend(code, 2, t0 + 70_000);
    assert.ok(v.endsAt > t0 + 62_000);
    await ans(3, 3, t0 + 75_000); // 4 из 5 = 80%
    v = await polls.status(code, 2, t0 + 90_000);
    assert.equal(v.answered, 4); assert.equal(v.canClose, true);
    v = await polls.close(code, { slide: 2 }, t0 + 90_000);
    assert.equal(v.closed, true); assert.equal(v.closeReason, 'time');
    assert.equal(v.noAnswer, 1, 'Ли Анна на уроке, но не ответила — «нет ответа»');
    assert.deepEqual(v.dist, { 0: 2, 2: 1, 3: 1 });
    assert.equal(v.right, 2); assert.equal(v.rate, 40); assert.equal(v.advice, 'discuss', '30–70% — обсудить в парах и переголосовать');
    await assert.rejects(ans(4, 0, t0 + 91_000), /закрыто/);
    // повторное голосование — не идёт в освоение
    v = await polls.start(code, { slide: 2, correct: 0, skill: 'js/14:find', round: 2 }, t0 + 120_000);
    assert.equal(v.round, 2);
    for (const k of [0, 1, 2, 3, 4]) await ans(k, 0, t0 + 125_000);
    v = await polls.close(code, { slide: 2 }, t0 + 126_000);
    assert.equal(v.closeReason, 'all'); assert.equal(v.rate, 100); assert.equal(v.advice, 'done');
    await alive(t0 + 91_000); await alive(t0 + 121_000);
    // «закрыть без 80%»: другой слайд, никто не ответил
    await polls.start(code, { slide: 5, correct: 1, seconds: 60 }, t0 + 130_000);
    v = await polls.close(code, { slide: 5, force: true }, t0 + 131_000);
    assert.equal(v.closeReason, 'force'); assert.equal(v.noAnswer, 5);
    // вернулись на слайд / перезагрузили пульт — закрытое не открывается заново
    v = await polls.start(code, { slide: 5, correct: 1, seconds: 60 }, t0 + 140_000);
    assert.equal(v.closed, true); assert.equal(v.open, false);
    // освоение навыка: первый круг — сильное подтверждение (Асанова верно, Иванова неверно, Ли — нет ответа = неверно)
    const sk = (await call('GET', `/api/teacher/groups/${g.id}/skills`)).data.skills.find((s) => s.id === 'js/14:find');
    const st = Object.fromEntries(g.students.map((s) => [s.lastName, s.id]));
    assert.equal(sk.students[st['Асанова']], 'intro');
    assert.equal(sk.students[st['Иванова']], 'weak');
    assert.equal(sk.students[st['Ли']], 'weak');
    // через API: ученик видит свой ответ
    const mine = (await call('GET', `/api/live/${code}/poll/mine?device=d0&slide=2`)).data;
    assert.deepEqual(mine['1'], { choice: 0, correct: true });
  } finally { server.close(); }
});

test('второй экран: распределение до закрытия, кто не ответил; ответ только с устройства', async () => {
  const { call, server } = await startServer();
  try {
    await call('POST', '/api/teacher/login', { password: 'secret' });
    const g = (await call('POST', '/api/teacher/groups', { title: 'Второй экран 15', students: 'Асанова Алина\nБеков Тимур', position: 'js/14' })).data;
    const code = (await call('POST', '/api/live/create', { lesson: 'js/14', group: g.id })).data.code;
    await call('POST', `/api/live/${code}/go`, { state: { slide: 0 } }, { 'x-real-ip': SCHOOL });
    await att.beat(code, { device: 'd0', pin: g.students[0].pin, visible: true }, SCHOOL);
    await call('POST', `/api/live/${code}/poll/start`, { slide: 2, correct: 1, seconds: 60 });
    await call('POST', `/api/live/${code}/poll/answer`, { device: 'd0', slide: 2, choice: 0 });
    let v = (await call('GET', `/api/live/${code}/poll?slide=2`)).data;
    assert.equal(v.liveDist, undefined, 'на общем экране распределения нет');
    v = (await call('GET', `/api/live/${code}/poll?slide=2&peek=1`)).data;
    assert.deepEqual(v.liveDist, { 0: 1 }); assert.equal(v.correct, 1);
    const bekov = v.students.find((s) => s.name.startsWith('Беков'));
    assert.equal(bekov.choice, null); assert.equal(bekov.present, false);
    assert.equal((await call('POST', `/api/live/${code}/poll/answer-for`, { studentId: bekov.id, slide: 2, choice: 1 })).status, 404, 'ответ за ученика не ставится — только с устройства');
  } finally { server.close(); }
});

test('второй экран: присутствие на идущем занятии', async () => {
  const { call, server } = await startServer();
  try {
    await call('POST', '/api/teacher/login', { password: 'secret' });
    const g = (await call('POST', '/api/teacher/groups', { title: 'Присутствие 15', students: 'Асанова Алина\nБеков Тимур', position: 'js/14' })).data;
    const code = (await call('POST', '/api/live/create', { lesson: 'js/14', group: g.id })).data.code;
    assert.equal((await call('GET', `/api/live/${code}/attendance`)).data.live, false, 'урок не идёт');
    await call('POST', `/api/live/${code}/go`, { state: { slide: 0 } }, { 'x-real-ip': SCHOOL });
    await att.beat(code, { device: 'd0', pin: g.students[0].pin, visible: true }, SCHOOL);
    const a = (await call('GET', `/api/live/${code}/attendance`)).data;
    assert.equal(a.live, true);
    assert.equal(a.totals.roster, 2);
    assert.ok(a.students.some((s) => s.name.startsWith('Асанова') && s.status !== 'absent'), JSON.stringify(a.students));
  } finally { server.close(); }
});

test('класс за одним адресом: 50 сигналов «я здесь» и голосов за минуту — без отказа «слишком много попыток»', async () => {
  const { call, server } = await startServer();
  try {
    await call('POST', '/api/teacher/login', { password: 'secret' });
    const g = (await call('POST', '/api/teacher/groups', { title: 'Класс 25', students: Array.from({ length: 25 }, (_, i) => uniqName(i)).join('\n'), position: 'js/14' })).data;
    const code = (await call('POST', '/api/live/create', { lesson: 'js/14', group: g.id })).data.code;
    await call('POST', `/api/live/${code}/go`, { state: { slide: 0 } }, { 'x-real-ip': SCHOOL });
    assert.equal(g.students.length, 25);
    let refused = 0;
    for (let round = 0; round < 2; round++) for (const [k, s] of g.students.entries()) {
      const r = await call('POST', `/api/live/${code}/beat`, { device: 'c' + k, pin: round ? undefined : s.pin, visible: true }, { 'x-real-ip': SCHOOL });
      if (r.status === 429) refused++;
    }
    assert.equal(refused, 0, 'сигналы класса не отбрасываются');
  } finally { server.close(); }
});

// 15.11 (проход урока): в группе без списка ученик голосовал «как гость» — ответ не принимался, «ответили 0 из 0»
test('голосование в группе без списка: ученики, вписавшие фамилию и имя, голосуют и считаются', async () => {
  const { call, server } = await startServer();
  try {
    await call('POST', '/api/teacher/login', { password: 'secret' });
    const g = (await call('POST', '/api/teacher/groups', { title: 'Голос без списка', students: '', position: 'js/14' })).data;
    const code = (await call('POST', '/api/live/create', { lesson: 'js/14', group: g.id })).data.code;
    await call('POST', `/api/live/${code}/go`, { state: { slide: 0 } }, { 'x-real-ip': SCHOOL });
    const now = Date.now();
    await att.beat(code, { device: 'a', name: 'Асанова Алина', visible: true }, SCHOOL, now);
    await att.beat(code, { device: 'b', name: 'Беков Тимур', visible: true }, '95.1.2.3', now); // онлайн тоже голосует
    let v = await polls.start(code, { slide: 2, correct: 1, seconds: 60 }, now + 1000);
    assert.equal(v.expected, 2, 'оба на уроке — в счёт');
    assert.equal((await polls.answer(code, { device: 'a', slide: 2, choice: 1 }, now + 2000)).choice, 1);
    await polls.answer(code, { device: 'b', slide: 2, choice: 0 }, now + 3000);
    await assert.rejects(polls.answer(code, { device: 'чужое', slide: 2, choice: 0 }, now + 3000), /гости на занятии/, 'не отметившееся устройство — не голосует');
    v = await polls.status(code, 2, now + 4000, { peek: true });
    assert.equal(v.answered, 2); assert.equal(v.canClose, true);
    assert.deepEqual(v.students.map((s) => [s.name, s.choice]).sort(), [['Асанова Алина', 1], ['Беков Тимур', 0]], 'второй экран — по именам');
    assert.deepEqual(await polls.mine(code, { device: 'a', slide: 2 }, now + 4000), { 1: { choice: 1, correct: true } }, 'после перезагрузки ученик видит свой ответ');
    v = await polls.close(code, { slide: 2 }, now + 5000);
    assert.equal(v.right, 1); assert.equal(v.rate, 50);
  } finally { server.close(); }
});
