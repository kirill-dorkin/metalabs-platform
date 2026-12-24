// Гость на уроке группы (24.12, Кирилл): «Надо, что бы он имел все возможности обычных студентов на занятии, но не являлся частью группы
// и его ответы и скорость печати например ни на что не влияла, в том числе на статистику. И должна быть проверка по wifi».
// Сценарий docs/SCENARIOS.md «Гость на уроке группы»: в классе гость голосует, печатает, отвечает в батле, спрашивает, проходит тест урока,
// а в статистике его нет; гость не в Wi-Fi класса без «Впустить» урок не открывает, после «Впустить» он как в классе.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startServer } from './helpers.js';
import * as att from '../../server/services/attendance.js';
import * as polls from '../../server/services/polls.js';
import * as lesson from '../../server/services/lesson.js';
import { getDb } from '../../server/db.js';

const SCHOOL = '77.88.1.10', HOME = '93.1.1.1';

test('гость в классе: голосует, печатает, спрашивает, проходит тест, а в статистике его нет; не в Wi-Fi класса — только после «Впустить»', async () => {
  const { call, server } = await startServer();
  try {
    await call('POST', '/api/teacher/login', { password: 'secret' });
    const g = (await call('POST', '/api/teacher/groups', { title: 'Гость 24', students: 'Асанова Алина\nБеков Тимур', position: 'js/14' })).data;
    const code = (await call('POST', '/api/live/create', { lesson: 'js/14', group: g.id })).data.code;
    await call('POST', `/api/live/${code}/go`, { state: { slide: 0 } }, { 'x-real-ip': SCHOOL });
    const db = await getDb();
    const m = await db.get('SELECT * FROM class_meetings WHERE room_code = ?', [code]);
    const t0 = Date.now();
    const ip = (x) => ({ 'x-real-ip': x });
    for (const [k, s] of g.students.entries()) await att.beat(code, { device: 'd' + k, pin: s.pin, visible: true }, SCHOOL, t0);

    // 1. гость пришёл в класс: Wi-Fi класса — урок открыт сразу
    assert.equal((await call('POST', `/api/live/${code}/guest`, { device: 'g-class', name: 'Усенов Данияр' })).status, 200);
    let r = await call('POST', `/api/live/${code}/beat`, { device: 'g-class', visible: true }, ip(SCHOOL));
    assert.equal(r.data.tracking, true); assert.equal(r.data.guest, true); assert.ok(!r.data.locked);

    // голосует: ответ принят, но не в «ответили N из M» и не в распределении
    await polls.start(code, { slide: 2, correct: 0, skill: 'js/14:find', seconds: 60 });
    await polls.answer(code, { device: 'd0', slide: 2, choice: 0 });
    const gv = await call('POST', `/api/live/${code}/poll/answer`, { device: 'g-class', slide: 2, choice: 1 });
    assert.equal(gv.status, 200); assert.equal(gv.data.guest, true);
    const st = await polls.status(code, 2, Date.now(), { peek: true });
    assert.equal(st.expected, 2, 'ждут ответа только ученики'); assert.equal(st.answered, 1, 'голос гостя не в счёт');
    assert.deepEqual(st.liveDist, { 0: 1 }, 'в распределении класса гостя нет');
    assert.equal(Number((await db.get('SELECT COUNT(*) AS n FROM poll_answers WHERE meeting_id = ?', [m.id])).n), 1);

    // печатает: скорость видит, но не записана и не на доске класса
    const ty = await call('POST', `/api/live/${code}/typing`, { device: 'g-class', item: 0, of: 100, chars: 100, errors: 2, ms: 60_000, run: 'r1', done: 1, code: 'x' });
    assert.equal(ty.status, 200); assert.equal(ty.data.cpm, 100);
    assert.equal((await call('POST', `/api/live/${code}/typing/live`, { device: 'g-class', item: 0, of: 100, chars: 50, errors: 0, ms: 30_000, run: 'r1' })).status, 200);
    assert.equal(Number((await db.get('SELECT COUNT(*) AS n FROM typing_results')).n), 0, 'скорость гостя не записана');
    assert.equal((await call('GET', `/api/live/${code}/typing/board?item=0&run=r1`)).data.students.length, 2, 'на доске только ученики');

    // спрашивает: вопрос в очереди с пометкой «гость»
    assert.equal((await call('POST', `/api/live/${code}/question`, { device: 'g-class', text: 'а зачем return?' })).status, 200);
    assert.equal((await call('GET', `/api/live/${code}/questions`)).data.items[0].name, 'Усенов Данияр (гость)');

    // тест урока: проходит без кода, попытка без группы и не в результатах урока
    const info = await lesson.testInfo('js/14', code, 'g-class');
    assert.deepEqual(info.me, { name: 'Усенов Данияр', guest: true });
    const qa = await call('POST', '/api/lesson/start', { lessonId: 'js/14', device: 'g-class', g: code });
    assert.equal(qa.status, 200, JSON.stringify(qa.data));
    const row = await db.get('SELECT group_id, student_id, name_key FROM quiz_attempts WHERE token = ?', [qa.data.token]);
    assert.equal(row.group_id, null); assert.equal(row.student_id, null); assert.match(row.name_key, /^guest:/);

    // 2. гость дома (не в Wi-Fi класса): урок закрыт, действия не принимаются, пока учитель не впустит
    await call('POST', `/api/live/${code}/guest`, { device: 'g-home', name: 'Касымов Эрлан' });
    r = await call('POST', `/api/live/${code}/beat`, { device: 'g-home', visible: true }, ip(HOME));
    assert.equal(r.data.locked, true); assert.equal(r.data.tracking, false); assert.equal(r.data.asked, null);
    assert.equal((await call('POST', `/api/live/${code}/poll/answer`, { device: 'g-home', slide: 2, choice: 0 })).status, 403, 'без впуска не голосует');
    assert.equal((await call('POST', `/api/live/${code}/question`, { device: 'g-home' }, ip(HOME))).status, 403, 'без впуска не спрашивает');
    assert.equal((await call('POST', `/api/live/${code}/guest/knock`, { device: 'd0' }, ip(HOME))).status, 400, 'просит только гость');
    assert.equal((await call('POST', `/api/live/${code}/guest/knock`, { device: 'g-home' }, ip(HOME))).data.asked, 'wait');
    assert.equal((await call('POST', `/api/live/${code}/beat`, { device: 'g-home', visible: true }, ip(HOME))).data.asked, 'wait');
    // учитель на экране урока: «Гость хочет посмотреть урок» — «Нет», потом снова просьба — «Впустить»
    let k = (await call('GET', `/api/live/${code}/questions`)).data.knocks;
    assert.equal(k.length, 1); assert.equal(k[0].name, 'Касымов Эрлан');
    assert.equal((await call('POST', `/api/live/${code}/guest/let`, { guestId: k[0].guestId, let: false })).status, 200);
    r = await call('POST', `/api/live/${code}/beat`, { device: 'g-home', visible: true }, ip(HOME));
    assert.equal(r.data.locked, true); assert.equal(r.data.asked, 'no');
    await call('POST', `/api/live/${code}/guest/knock`, { device: 'g-home' }, ip(HOME));
    k = (await call('GET', `/api/live/${code}/questions`)).data.knocks;
    assert.equal((await call('POST', `/api/live/${code}/guest/let`, { guestId: k[0].guestId })).status, 200);
    assert.equal((await call('GET', `/api/live/${code}/questions`)).data.knocks.length, 0, 'просьба ушла из очереди');
    r = await call('POST', `/api/live/${code}/beat`, { device: 'g-home', visible: true }, ip(HOME));
    assert.equal(r.data.tracking, true); assert.equal(r.data.guest, true); assert.ok(!r.data.locked);
    assert.equal((await call('POST', `/api/live/${code}/poll/answer`, { device: 'g-home', slide: 2, choice: 0 })).data.guest, true, 'впущен — голосует');
    // впускать может только учитель этой ссылки
    const anon = (await startServer()); // отдельный клиент без входа
    try { assert.equal((await anon.call('POST', `/api/live/${code}/guest/let`, { guestId: k[0].guestId })).status, 401); } finally { anon.server.close(); }

    // «Я ученик этой группы» / «не вы?» у гостя: устройство больше не гость, урок спросит вход заново
    assert.equal((await call('POST', `/api/live/${code}/forget`, { device: 'g-home' })).status, 200);
    assert.equal((await call('GET', `/api/live/${code}/who?device=g-home`)).data.me, null);

    // 3. итог занятия: гости отдельно, в посещаемости группы и журнале только ученики
    const list = (await call('GET', `/api/teacher/lessons/js/14/attendance?group=${g.id}`)).data;
    assert.equal(list[0].totals.roster, 2); assert.equal(list[0].guests.length, 2);
    assert.equal(list[0].students.filter((x) => x.inRoster).length, 2);
  } finally { server.close(); }
});
