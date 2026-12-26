// Зачем пришёл и почему ушёл (29.11, Кирилл: «обязательно в начале спрашивать, почему выбрали направление и почему именно MetaLabs.
// А в конце, если ушёл раньше, почему, обязательно узнавать в LMS»). Сценарий: ученик заполняет анкету → перестаёт ходить →
// преподаватель убирает его из группы, называя причину → ученик открывает свой кабинет и отвечает сам → сводка на «Учениках».
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startServer } from './helpers.js';
import { checkEnroll, checkLeave } from '../../web/app/validate.js';

const OK = { lastName: 'Курманов', firstName: 'Дөөлөтбек', middleName: 'Асанович', mode: 'class', birth: '01.02.2005', phone: '+996 704 932 742', consent: true };

test('правила: цель одна, «почему MetaLabs» — хотя бы один ответ, «Другое» — со словами', () => {
  const now = new Date('2026-11-29T12:00:00Z');
  const e = checkEnroll(OK, { now }).errors;
  assert.ok(e.aim && e.chose, 'без цели и без «почему» — ошибки');
  assert.ok(checkEnroll({ ...OK, aim: 'job', chose: ['other'] }, { now }).errors.chose, '«Другое» без слов');
  assert.ok(checkEnroll({ ...OK, aim: 'boss', chose: ['program'] }, { now }).errors.aim, 'чужой код цели');
  const v = checkEnroll({ ...OK, aim: 'switch', chose: ['program', 'program', 'hack', 'other'], choseNote: '  брат  учился ' }, { now });
  assert.deepEqual(v.errors, {});
  assert.deepEqual([v.value.aim, v.value.chose, v.value.choseNote], ['switch', ['program', 'other'], 'брат учился']);
  assert.equal(checkLeave({ reason: 'silent' }).error, '', 'преподаватель: «не выходит на связь» можно');
  assert.ok(checkLeave({ reason: 'silent' }, { self: true }).error, 'ученик о себе так не скажет');
  assert.ok(checkLeave({ reason: 'other', note: ' ' }).error, '«Другое» без слов');
  assert.ok(checkLeave({}).error, 'без причины');
});

test('сценарий: анкета с целью → ушёл → причина преподавателя → ответ ученика в кабинете → сводка', async () => {
  const { call, server } = await startServer();
  const base = `http://localhost:${server.address().port}`;
  const pub = async (method, path, body) => { const r = await fetch(base + path, { method, headers: body ? { 'Content-Type': 'application/json' } : {}, body: body ? JSON.stringify(body) : undefined }); return { status: r.status, data: await r.json() }; };
  try {
    await call('POST', '/api/teacher/login', { password: 'secret' });
    const g = (await call('POST', '/api/teacher/groups', { title: 'Зачем и почему', students: '', position: 'js/14' })).data;
    const inv = (await call('POST', `/api/teacher/groups/${g.id}/invites`, { list: 'Даулет +996 704 932 742' })).data.invites;
    const tok = inv[0].token;

    // анкета без новых вопросов не принимается; с ними — ответы сохранены и видны по той же ссылке
    const bad = await pub('POST', `/api/anketa/${tok}`, { ...OK, device: 'ph-1' });
    assert.equal(bad.status, 400); assert.ok(bad.data.errors.aim && bad.data.errors.chose);
    const done = await pub('POST', `/api/anketa/${tok}`, { ...OK, aim: 'job', chose: ['program', 'other'], choseNote: 'брат учился', device: 'ph-1' });
    assert.equal(done.status, 200, JSON.stringify(done.data));
    assert.deepEqual([done.data.data.aim, done.data.data.chose, done.data.data.choseNote], ['job', ['program', 'other'], 'брат учился']);
    const st = (await call('GET', `/api/teacher/groups/${g.id}/students`)).data.students[0];
    assert.equal(st.aim, 'job');
    assert.match((await call('GET', `/api/teacher/groups/${g.id}/anketa.csv`)).data, /"Трудоустройство";"Программа обучения, Другое: брат учился"/);

    // убрать из группы — только с причиной; «Вернуть» — причины больше нет
    assert.equal((await call('PATCH', `/api/teacher/students/${st.id}`, { archived: true })).status, 400, 'без причины не убрать');
    assert.equal((await call('PATCH', `/api/teacher/students/${st.id}`, { archived: true, leftReason: 'other' })).status, 400, '«Другое» без слов');
    assert.equal((await call('PATCH', `/api/teacher/students/${st.id}`, { archived: true, leftReason: 'silent' })).status, 200);
    let card = (await call('GET', `/api/teacher/students/${st.id}/report`)).data.student;
    assert.equal(card.archived, true); assert.equal(card.leftReason, 'silent'); assert.ok(card.leftAt);
    assert.equal((await call('PATCH', `/api/teacher/students/${st.id}`, { archived: false })).status, 400, 'вернуть тоже только с причиной (27.12)');
    assert.equal((await call('PATCH', `/api/teacher/students/${st.id}`, { archived: false, backReason: 'changed' })).status, 200);
    assert.equal((await call('GET', `/api/teacher/students/${st.id}/report`)).data.student.leftReason, '', 'вернули — причины нет');
    await call('PATCH', `/api/teacher/students/${st.id}`, { archived: true, leftReason: 'silent' });
    // убранного можно поправить: узнали настоящую причину
    assert.equal((await call('PATCH', `/api/teacher/students/${st.id}`, { leftReason: 'time', leftNote: 'Новая работа' })).status, 200);
    card = (await call('GET', `/api/teacher/students/${st.id}/report`)).data.student;
    assert.deepEqual([card.leftReason, card.leftNote], ['time', 'Новая работа']);

    // ученик открывает свой кабинет: сначала вопрос «почему»; ответ один раз; учащемуся вопрос не задаётся
    const k = (await call('POST', `/api/teacher/students/${st.id}/report-link`, { renew: false })).data.token;
    assert.deepEqual((await pub('GET', `/api/me/${k}/cabinet`)).data.left, { answered: false });
    assert.equal((await pub('POST', `/api/me/${k}/exit`, { reason: 'silent' })).status, 400, 'причина только из списка ученика');
    assert.equal((await pub('POST', `/api/me/${k}/exit`, { reason: 'money', note: 'Подорожало' })).status, 200);
    assert.equal((await pub('POST', `/api/me/${k}/exit`, { reason: 'hard' })).status, 200, 'повторно — без ошибки, ответ прежний');
    assert.deepEqual((await pub('GET', `/api/me/${k}/cabinet`)).data.left, { answered: true });
    card = (await call('GET', `/api/teacher/students/${st.id}/report`)).data.student;
    assert.deepEqual([card.exitReason, card.exitNote], ['money', 'Подорожало']);
    // вернулся и ушёл снова (27.12): спрашиваем об этом уходе, а не считаем, что уже ответил
    const db = await (await import('../../server/db.js')).getDb();
    await db.run('UPDATE students SET left_at = ? WHERE id = ?', [Date.now() + 1000, st.id]);
    assert.deepEqual((await pub('GET', `/api/me/${k}/cabinet`)).data.left, { answered: false });
    await db.run('UPDATE students SET left_at = ? WHERE id = ?', [Date.now() - 1000, st.id]);
    const other = (await call('POST', '/api/teacher/groups', { title: 'Учатся', students: 'Беков Тимур', position: 'js/14' })).data.students[0];
    const k2 = (await call('POST', `/api/teacher/students/${other.id}/report-link`, { renew: false })).data.token;
    assert.equal((await pub('GET', `/api/me/${k2}/cabinet`)).data.left, null);
    assert.equal((await pub('POST', `/api/me/${k2}/exit`, { reason: 'money' })).status, 409, 'учащийся — не ушедший');

    // сводка: счёт по ответам и слова, свежие сверху
    const f = (await call('GET', '/api/teacher/feedback')).data;
    assert.equal(f.aim.job, 1); assert.equal(f.chose.program, 1); assert.equal(f.chose.other, 1);
    assert.equal(f.left.time, 1); assert.equal(f.exit.money, 1); assert.equal(f.asked, 1);
    assert.deepEqual(f.words.map((w) => w.kind), ['exit', 'left', 'chose']);
  } finally { server.close(); }
});
