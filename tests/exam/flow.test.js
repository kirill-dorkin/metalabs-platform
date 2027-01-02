import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { correctAnswer } from './helpers.js';

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'mlp-'));
// тесты не трогают настоящие базы и не ведут себя как сайт на Vercel (сборка на Vercel запускает тесты)
for (const k of ['VERCEL', 'DATABASE_URL', 'EXAM_SOURCE_DATABASE_URL', 'ABLY_API_KEY']) delete process.env[k];
process.env.SQLITE_PATH = path.join(tmp, 'test.sqlite');
process.env.TEACHER_PASSWORD = 'secret-pass';
delete process.env.DATABASE_URL;

const { createPlatform } = await import('../../server/app.js');
const { getDb } = await import('../../server/db.js');

let server, base, cookie = '';

before(async () => {
  server = createPlatform().listen(0);
  await new Promise((r) => server.once('listening', r));
  base = `http://127.0.0.1:${server.address().port}`;
});
after(() => { server.close(); fs.rmSync(tmp, { recursive: true, force: true }); });

async function call(method, url, body, { token, raw } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (cookie) headers.Cookie = cookie;
  if (token) headers['X-Attempt-Token'] = token;
  const res = await fetch(base + url, { method, headers, body: body ? JSON.stringify(body) : undefined });
  const sc = res.headers.get('set-cookie');
  if (sc && sc.startsWith('ml_teacher=') && !sc.includes('Max-Age=0')) cookie = sc.split(';')[0];
  if (raw) return res;
  const data = await res.json().catch(() => null);
  return { status: res.status, data };
}

async function layoutOf(token) {
  const db = await getDb();
  const a = await db.get('SELECT layout FROM exam_attempts WHERE token = ?', [token]);
  return JSON.parse(a.layout);
}

test('полный сценарий: учитель, ученики, таймер, отчёты', async () => {
  // Вход учителя
  assert.equal((await call('GET', '/api/teacher/sessions')).status, 401);
  assert.equal((await call('POST', '/api/teacher/login', { password: 'nope' })).status, 401);
  assert.equal((await call('POST', '/api/teacher/login', { password: 'secret-pass' })).status, 200);

  const roster = 'Асанова Алина Бакытовна\nСёмин Пётр Ильич\nТокоев Нурлан Маратович\nОтсутствующий Иван Иванович';
  const { data: s } = await call('POST', '/api/teacher/sessions', { title: 'FS-16 тест', durationMin: 120, roster });
  assert.match(s.code, /^\d{6}$/);
  assert.equal(s.roster.length, 4);

  // Ошибки входа
  assert.equal((await call('POST', '/api/exam/join', { code: '000000', lastName: 'А', firstName: 'Б', confirm: true })).status, 404);
  assert.equal((await call('POST', '/api/exam/join', { code: s.code, lastName: 'Асанова', firstName: 'Алина', confirm: false })).status, 400);
  assert.equal((await call('POST', '/api/exam/join', { code: s.code, lastName: '1', firstName: 'Алина', confirm: true })).status, 400);

  // Ученик A — идеальные ответы
  const A = (await call('POST', '/api/exam/join', { code: s.code, lastName: 'асанова', firstName: 'алина', middleName: 'бакытовна', confirm: true, device: 'dev-a' })).data.token;
  let st = (await call('GET', '/api/exam/state', null, { token: A })).data;
  assert.equal(st.status, 'ready');
  assert.equal(st.fullName, 'Асанова Алина Бакытовна');
  st = (await call('POST', '/api/exam/start', {}, { token: A })).data;
  assert.equal(st.status, 'in_progress');
  assert.ok(st.deadlineAt - st.startedAt === 120 * 60_000);
  const json = JSON.stringify(st);
  assert.ok(!json.includes('"correct"') && !json.includes('"accept"') && !json.includes('solution'), 'ответы не утекают');
  const la = await layoutOf(A);
  const answersA = Object.fromEntries(la.items.map((e) => [e.id, correctAnswer(e)]));
  assert.equal((await call('PUT', '/api/exam/answers', { answers: answersA, rev: 5 }, { token: A })).status, 200);
  // устаревшая ревизия не перетирает
  assert.equal((await call('PUT', '/api/exam/answers', { answers: {}, rev: 3 }, { token: A })).data.stale, true);
  await call('POST', '/api/exam/event', { type: 'away' }, { token: A });
  const back1 = (await call('POST', '/api/exam/event', { type: 'back', ms: 999999 }, { token: A })).data;
  assert.equal(back1.blurCount, 1);
  assert.ok(back1.blurMs < 5000, 'время меряет сервер, а не клиент');
  // быстрая перезагрузка страницы — не уход
  await call('POST', '/api/exam/event', { type: 'leave' }, { token: A });
  const back2 = (await call('POST', '/api/exam/event', { type: 'back' }, { token: A })).data;
  assert.equal(back2.blurCount, 1);
  // закрыл вкладку и вернулся через 30 секунд — уход засчитан
  await call('POST', '/api/exam/event', { type: 'leave' }, { token: A });
  const dbx = await getDb();
  const rowA = await dbx.get('SELECT events FROM exam_attempts WHERE token = ?', [A]);
  const evs = JSON.parse(rowA.events); evs[evs.length - 1].t -= 30_000;
  await dbx.run('UPDATE exam_attempts SET events = ? WHERE token = ?', [JSON.stringify(evs), A]);
  const back3 = (await call('POST', '/api/exam/event', { type: 'back' }, { token: A })).data;
  assert.equal(back3.blurCount, 2);
  assert.ok(back3.blurMs >= 30_000);
  const stA = (await call('GET', '/api/exam/state', null, { token: A })).data;
  assert.equal(stA.blurCount, 2);
  st = (await call('POST', '/api/exam/finish', {}, { token: A })).data;
  assert.equal(st.status, 'submitted');
  assert.equal(st.finishReason, 'student');
  // повторно сдать нельзя
  assert.equal((await call('POST', '/api/exam/join', { code: s.code, lastName: 'Асанова', firstName: 'Алина', middleName: 'Бакытовна', confirm: true, device: 'dev-x' })).status, 409);
  assert.equal((await call('PUT', '/api/exam/answers', { answers: {}, rev: 99 }, { token: A })).status, 409);

  // Ученик B — «е» вместо «ё», без отчества → привязка к списку; половина ответов
  const B = (await call('POST', '/api/exam/join', { code: s.code, lastName: 'Семин', firstName: 'Петр', confirm: true, device: 'dev-b' })).data.token;
  await call('POST', '/api/exam/start', {}, { token: B });
  // вход с другого устройства блокируется, после разрешения учителя — пускает
  assert.equal((await call('POST', '/api/exam/join', { code: s.code, lastName: 'Семин', firstName: 'Петр', confirm: true, device: 'dev-b2' })).status, 409);
  const lb = await layoutOf(B);
  const answersB = Object.fromEntries(lb.items.filter((_, i) => i % 2 === 0).map((e) => [e.id, correctAnswer(e)]));
  await call('PUT', '/api/exam/answers', { answers: answersB, rev: 10 }, { token: B });
  await call('POST', '/api/exam/finish', {}, { token: B });

  // Ученик C — время вышло
  const C = (await call('POST', '/api/exam/join', { code: s.code, lastName: 'Токоев', firstName: 'Нурлан', middleName: 'Маратович', confirm: true, device: 'dev-c' })).data.token;
  await call('POST', '/api/exam/start', {}, { token: C });
  const lc = await layoutOf(C);
  await call('PUT', '/api/exam/answers', { answers: { [lc.items[0].id]: correctAnswer(lc.items[0]) }, rev: 1 }, { token: C });
  const db = await getDb();
  await db.run('UPDATE exam_attempts SET deadline_at = ? WHERE token = ?', [Date.now() - 60_000, C]);
  assert.equal((await call('PUT', '/api/exam/answers', { answers: {}, rev: 2 }, { token: C })).status, 409);
  st = (await call('GET', '/api/exam/state', null, { token: C })).data;
  assert.equal(st.status, 'submitted');
  assert.equal(st.finishReason, 'timeout');

  // Ученик D — нет в списке; E — вошёл и не начал
  const D = (await call('POST', '/api/exam/join', { code: s.code, lastName: 'Посторонний', firstName: 'Олег', confirm: true, device: 'dev-d' })).data.token;
  await call('POST', '/api/exam/start', {}, { token: D });

  // Мониторинг
  const mon = (await call('GET', `/api/teacher/sessions/${s.id}`)).data;
  assert.equal(mon.attempts.length, 4);
  const aRow = mon.attempts.find((x) => x.fullName.startsWith('Асанова'));
  assert.equal(aRow.percent, 100);
  assert.equal(aRow.blurCount, 2);
  const dRow = mon.attempts.find((x) => x.fullName.startsWith('Посторонний'));
  assert.equal(dRow.rosterName, null);

  // Закрываем вход — новые не входят
  await call('PATCH', `/api/teacher/sessions/${s.id}`, { status: 'closed' });
  assert.equal((await call('POST', '/api/exam/join', { code: s.code, lastName: 'Новый', firstName: 'Ученик', confirm: true })).status, 403);

  // Ручная оценка практики
  const detail = (await call('GET', `/api/teacher/exam-attempts/${mon.attempts.find((x) => x.fullName.startsWith('Семин')).id}`)).data;
  const code = detail.items.find((x) => x.type === 'code');
  assert.ok(code.solution);
  await call('POST', `/api/teacher/exam-attempts/${detail.attempt.id}/override`, { itemId: code.id, points: 7, comment: 'частично верно' });
  const detail2 = (await call('GET', `/api/teacher/exam-attempts/${detail.attempt.id}`)).data;
  assert.equal(detail2.items.find((x) => x.id === code.id).grade.points, 7);

  // Завершить у всех
  const fin = (await call('POST', `/api/teacher/sessions/${s.id}/finish-all`)).data;
  assert.equal(fin.finished, 1);

  // Статистика
  const stats = (await call('GET', `/api/teacher/sessions/${s.id}/stats`)).data;
  assert.equal(stats.finishedCount, 4);
  assert.equal(stats.rosterCount, 4);
  assert.equal(stats.absentCount, 1);
  assert.equal(stats.absent[0].name, 'Отсутствующий Иван Иванович');
  assert.equal(stats.unmatched.length, 1);
  assert.equal(stats.topicStats.length, 12); // по умолчанию — тест HTML&CSS: 12 тем
  assert.ok(stats.conclusions.length >= 2);
  assert.equal(stats.students[0].percent, 100);

  // PDF и CSV
  const pdf = await call('GET', `/api/teacher/sessions/${s.id}/report.pdf`, null, { raw: true });
  assert.equal(pdf.headers.get('content-type'), 'application/pdf');
  const buf = Buffer.from(await pdf.arrayBuffer());
  assert.equal(buf.subarray(0, 4).toString(), '%PDF');
  assert.ok(buf.length > 15000);
  if (process.env.SAVE_REPORT) fs.writeFileSync(process.env.SAVE_REPORT, buf);
  const csvBuf = Buffer.from(await (await call('GET', `/api/teacher/sessions/${s.id}/export.csv`, null, { raw: true })).arrayBuffer());
  assert.deepEqual([...csvBuf.subarray(0, 3)], [0xef, 0xbb, 0xbf], 'UTF-8 BOM для Excel');
  const csv = csvBuf.toString('utf8');
  assert.ok(csv.includes('Отсутствующий Иван Иванович;да;не сдавал'));
  assert.ok(csv.includes('Асанова Алина Бакытовна'));

  // Разбор ошибок: результаты не меняются
  const dbr = await getDb();
  const before = await dbr.get('SELECT result, percent, answers, overrides FROM exam_attempts WHERE token = ?', [A]);
  const joinA = { code: s.code, lastName: 'Асанова', firstName: 'Алина', middleName: 'Бакытовна', confirm: true, device: 'dev-other' };
  const closed = await call('POST', '/api/exam/join', joinA);
  assert.equal(closed.status, 409);
  assert.match(closed.data.error, /Разбор ошибок станет доступен/);
  await call('PATCH', `/api/teacher/sessions/${s.id}`, { reviewOpen: true, reviewAnswers: true });
  const opened = (await call('POST', '/api/exam/join', joinA)).data;
  assert.equal(opened.review, true);
  const rv = (await call('GET', '/api/exam/state', null, { token: opened.token })).data;
  assert.equal(rv.status, 'submitted');
  assert.equal(rv.review.items.length, la.items.length);
  assert.equal(rv.review.percent, 100);
  assert.ok(rv.review.items.some((x) => x.options && x.options.some((o) => o.correct)));
  // попытки что-то изменить отклоняются
  assert.equal((await call('PUT', '/api/exam/answers', { answers: {}, rev: Date.now() }, { token: opened.token })).status, 409);
  await call('POST', '/api/exam/finish', {}, { token: opened.token });
  await call('POST', '/api/exam/start', {}, { token: opened.token });
  await call('POST', '/api/exam/event', { type: 'away' }, { token: opened.token });
  const after = await dbr.get('SELECT result, percent, answers, overrides FROM exam_attempts WHERE token = ?', [A]);
  assert.deepEqual(after, before, 'результат, ответы и оценки не изменились');
  // без правильных ответов
  await call('PATCH', `/api/teacher/sessions/${s.id}`, { reviewAnswers: false });
  const rv2 = (await call('GET', '/api/exam/state', null, { token: opened.token })).data;
  assert.ok(rv2.review.items.every((x) => !x.expected && !(x.options || []).some((o) => o.correct) && !x.solution));
  await call('PATCH', `/api/teacher/sessions/${s.id}`, { reviewOpen: false });
  assert.equal((await call('GET', '/api/exam/state', null, { token: opened.token })).data.review, undefined);

  // Без входа учителя отчёт недоступен
  cookie = '';
  assert.equal((await call('GET', `/api/teacher/sessions/${s.id}/report.pdf`, null, { raw: true })).status, 401);
});

// 02.01 (проход учеником): вход закрыт, а свой тест или разбор ученику нужен; учитель завершил тест, а страница ученика не знала
test('вход закрыт: разбор и разрешённый второй телефон по тому же коду; завершил учитель: страница узнаёт; цикл без конца назван по-русски', async () => {
  await call('POST', '/api/teacher/login', { password: 'secret-pass' });
  const s = (await call('POST', '/api/teacher/sessions', { title: 'Закрытый вход', durationMin: 60, block: 'js' })).data;
  const who = { code: s.code, lastName: 'Беков', firstName: 'Тимур', confirm: true };
  const check = async (device) => (await call('POST', '/api/exam/check-code', { code: s.code, device })).data;
  const a = (await call('POST', '/api/exam/join', { ...who, device: 'one' })).data.token;
  const st = (await call('POST', '/api/exam/start', {}, { token: a })).data, task = st.items.find((q) => q.runnable);
  assert.equal(st.callName, 'Тимур', 'обращение по имени, как в кабинете (02.01)');
  assert.equal((await call('POST', '/api/exam/run', { itemId: task.id, code: 'while (true) {}' }, { token: a })).data.error, 'Код выполнялся слишком долго (возможно, бесконечный цикл).');
  assert.equal((await call('POST', '/api/exam/event', { type: 'ping' }, { token: a })).data.finished, undefined);
  await call('PATCH', `/api/teacher/sessions/${s.id}`, { status: 'closed' });
  assert.deepEqual([(await check('two')).open, (await check('two')).back, (await check('one')).back], [false, false, true], 'чужому телефону вход закрыт, своему нет');
  const id = (await (await getDb()).get('SELECT id FROM exam_attempts WHERE token = ?', [a])).id;
  await call('POST', `/api/teacher/exam-attempts/${id}/allow-relogin`, {});
  assert.deepEqual([(await check('two')).back, (await check('two')).review], [true, false], 'учитель разрешил другое устройство: там продолжится тест');
  const b = (await call('POST', '/api/exam/join', { ...who, device: 'two' })).data.token;
  assert.ok(b);
  await call('POST', `/api/teacher/sessions/${s.id}/finish-all`);
  assert.equal((await call('POST', '/api/exam/event', { type: 'ping' }, { token: b })).data.finished, true);
  assert.equal((await check('two')).back, false);
  await call('PATCH', `/api/teacher/sessions/${s.id}`, { reviewOpen: true });
  const back = await check('three');
  assert.deepEqual([back.back, back.review], [true, true], 'разбор открыт, и вход говорит, что это разбор, а не тест (02.01)');
  assert.equal((await call('POST', '/api/exam/join', { ...who, device: 'three' })).data.review, true);
});

// 02.01 (общий компьютер): «выйти» посреди теста меняет номер устройства, и тот же ученик за тем же компьютером упирался в «открыт на другом устройстве»
test('вышел посреди теста и вошёл снова в том же браузере: тест продолжается, ответы на месте; чужому ключ не помогает', async () => {
  await call('POST', '/api/teacher/login', { password: 'secret-pass' });
  const s = (await call('POST', '/api/teacher/sessions', { title: 'Вышел и вернулся', durationMin: 60, block: 'js' })).data;
  const who = { code: s.code, lastName: 'Садыров', firstName: 'Марат', confirm: true }, join = (x) => call('POST', '/api/exam/join', { ...who, ...x });
  const a = (await join({ device: 'pc' })).data.token;
  const st = (await call('POST', '/api/exam/start', {}, { token: a })).data, q = st.items.find((x) => x.type === 'single');
  await call('PUT', '/api/exam/answers', { answers: { [q.id]: 1 }, rev: Date.now() }, { token: a });
  assert.equal((await join({ device: 'pc-new' })).status, 409, 'без ключа этого браузера: только с разрешения преподавателя');
  const other = (await join({ lastName: 'Иманова', firstName: 'Сезим', device: 'pc-new', had: [a] })).data.token;
  assert.ok(other && other !== a, 'другой ученик за этим компьютером получает свой тест');
  await call('PATCH', `/api/teacher/sessions/${s.id}`, { status: 'closed' });
  assert.equal((await call('POST', '/api/exam/check-code', { code: s.code, device: 'pc-new2' })).data.back, false);
  assert.equal((await call('POST', '/api/exam/check-code', { code: s.code, device: 'pc-new2', had: [a] })).data.back, true, 'вход закрыт, а свой тест идёт');
  assert.equal((await join({ device: 'pc-new2', had: ['чужой', a] })).data.token, a);
  assert.equal((await call('GET', '/api/exam/state', null, { token: a })).data.answers[q.id], 1);
  // учитель перевёл тест на другой телефон: старый ключ тест назад не забирает
  const id = (await (await getDb()).get('SELECT id FROM exam_attempts WHERE token = ?', [a])).id;
  await call('POST', `/api/teacher/exam-attempts/${id}/allow-relogin`, {});
  assert.notEqual((await join({ device: 'phone' })).data.token, a);
  assert.equal((await join({ device: 'pc-new2', had: [a] })).status, 409);
});

// 02.01 (третья волна): старая вкладка слала весь свой набор с номером по часам телефона и стирала ответы новой; «вернулся», потерянный без связи, делал уходом всю работу
test('две вкладки одного теста: вливается только изменённое, опоздавший запрос ничего не меняет, одновременные не теряются', async () => {
  await call('POST', '/api/teacher/login', { password: 'secret-pass' });
  const s = (await call('POST', '/api/teacher/sessions', { title: 'Две вкладки', durationMin: 60, block: 'js' })).data;
  const t = (await call('POST', '/api/exam/join', { code: s.code, lastName: 'Вкладкина', firstName: 'Айжан', confirm: true, device: 'tabs' })).data.token;
  const st = (await call('POST', '/api/exam/start', {}, { token: t })).data, [a, b, c, d] = st.items.filter((x) => x.type === 'single').map((x) => x.id);
  const put = (answers, rev) => call('PUT', '/api/exam/answers', { answers, rev, patch: true }, { token: t }).then((r) => r.data);
  const saved = async () => (await call('GET', '/api/exam/state', null, { token: t })).data.answers;
  assert.equal(st.code, s.code, 'страница знает код: сменился ученик, и она спросит, кто проходит');
  await put({ a: 1, [a]: 1 }, 1); await put({ [b]: 2 }, 2);
  assert.deepEqual(await saved(), { [a]: 1, [b]: 2 });
  const late = await put({ [a]: 3 }, 1);
  assert.ok(late.stale && late.rev === 2); assert.deepEqual(late.answers, { [a]: 1, [b]: 2 }, 'опоздавший получает то, что сохранено');
  await Promise.all([put({ [c]: 1 }, 3), put({ [c]: 1, [d]: 0 }, 4)]);
  assert.deepEqual(await saved(), { [a]: 1, [b]: 2, [c]: 1, [d]: 0 });
  await call('POST', '/api/exam/finish', { answers: { [a]: 2 }, rev: 5, patch: true }, { token: t });
  const row = await (await getDb()).get('SELECT answers FROM exam_attempts WHERE token = ?', [t]);
  assert.deepEqual(JSON.parse(row.answers), { [a]: 2, [b]: 2, [c]: 1, [d]: 0 }, '«Завершить» из старой вкладки тоже только добавляет');
});

test('время вне теста: событие, которое ждало связи, считается по своему времени; запоздалое «закрыл» не превращает работу в уход', async () => {
  await call('POST', '/api/teacher/login', { password: 'secret-pass' });
  const s = (await call('POST', '/api/teacher/sessions', { title: 'Вне теста', durationMin: 60, block: 'js' })).data, db = await getDb();
  const t = (await call('POST', '/api/exam/join', { code: s.code, lastName: 'Уходова', firstName: 'Айжан', confirm: true, device: 'away' })).data.token;
  await call('POST', '/api/exam/start', {}, { token: t });
  const ev = (x) => call('POST', '/api/exam/event', x, { token: t }).then((r) => r.data), min = 60_000;
  const open = (type) => db.run('UPDATE exam_attempts SET started_at = ?, events = ? WHERE token = ?', [Date.now() - 30 * min, JSON.stringify([{ t: Date.now() - 20 * min, type }]), t]);
  await open('away');
  const r = await ev({ type: 'back', ago: 19 * min });
  assert.ok(Math.abs(r.blurMs - min) < 3000, 'минута, а не двадцать: ' + r.blurMs);
  await open('leave');
  await ev({ type: 'ping' }); assert.equal((await ev({ type: 'back' })).blurCount, 1, 'обычный ping уход не закрывает');
  await open('leave');
  await ev({ type: 'ping', here: true });
  const z = await ev({ type: 'back' });
  assert.deepEqual([z.blurCount, z.blurMs], [1, z.blurMs]); assert.ok(z.blurMs < 21 * min + 3000, 'двадцать минут второй раз не прибавлены');
});

test('разбор вопроса на пары: у каждой пары свой знак, у неверной подписана верная; ответы закрыты — знаков нет', async () => {
  const { examBank } = await import('../../engine/banks/index.js');
  await call('POST', '/api/teacher/login', { password: 'secret-pass' });
  const s = (await call('POST', '/api/teacher/sessions', { title: 'Пары', durationMin: 60, block: 'html' })).data;
  const t = (await call('POST', '/api/exam/join', { code: s.code, lastName: 'Парова', firstName: 'Айжан', confirm: true, device: 'pairs' })).data.token;
  await call('POST', '/api/exam/start', {}, { token: t });
  const bank = examBank('html'), e = (await layoutOf(t)).items.find((x) => bank.itemById[x.id].type === 'match'), q = bank.itemById[e.id];
  const right = correctAnswer(e, bank), wrong = (right[1] + 1) % e.perm.length;
  await call('POST', '/api/exam/finish', { answers: { [e.id]: { ...right, 1: wrong } }, rev: 1, patch: true }, { token: t });
  const pairs = async (x) => { await call('PATCH', `/api/teacher/sessions/${s.id}`, { reviewOpen: true, ...x }); return (await call('GET', '/api/exam/state', null, { token: t })).data.review.items.find((i) => i.id === e.id).pairs; };
  const shown = await pairs({ reviewAnswers: true });
  assert.deepEqual(shown.map((p) => p.ok), e.rows.map((_, i) => i !== 1));
  assert.deepEqual([shown[1].left, shown[1].right, shown[0].right], [...q.pairs[e.rows[1]], null]); assert.notEqual(shown[1].given, shown[1].right);
  assert.ok((await pairs({ reviewAnswers: false })).every((p) => p.ok === null && p.right === null), 'ответы не выданы');
});
