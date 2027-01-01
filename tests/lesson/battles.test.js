// Батлы учеников (SPEC.md §7.28, сценарий «Дуэль за сутки» в docs/SCENARIOS.md): вызов однокласснику, каждый играет сам,
// результат соперника виден только после своей игры, побеждает больше верных, время только при равенстве; честность: ответа
// в данных до ответа нет, время считает сервер; ограничения: первая неделя без дуэлей, одна пара раз в день, сутки на игру.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startServer } from './helpers.js';
import { compile } from '../../engine/kit/pack.js';
import * as learn from '../../server/services/learn.js';
import * as battles from '../../server/services/battles.js';
import { getDb } from '../../server/db.js';

const H = 3600e3;
function testPack() {
  const c = (id, skill) => ({ id, skill, type: 'choice', text: 'Вопрос ' + id, options: ['верно', 'неверно', 'иногда'], correct: 0, explain: 'Объяснение ' + id });
  const scene = (id, skill) => ({ id, skills: [skill], role: 'model', type: 'theory', minutes: 6, must: true, title: 'Экран ' + id });
  const lesson = (n, skills) => ({ id: 'js/' + n, name: 'JavaScript #' + n, title: 'Урок ' + n, legacy: true, skills,
    scenes: skills.map((s) => scene(s.split(':')[1], s)), items: skills.flatMap((s) => [c(s.replace(/\W/g, '') + 'a', s), c(s.replace(/\W/g, '') + 'b', s)]),
    practice: [{ id: 'solo', step: 'solo', minutes: 30, title: 'Сам' }] });
  const ids = [13, 14, 15, 16, 17];
  const skills = ids.flatMap((n) => [`js/${n}:a`, `js/${n}:b`]);
  const { pack, issues } = compile({
    course: {
      id: 'fullstack', title: 'Учебный курс', lesson: { minutes: 90, test: 10, break: 10, practiceMin: 30 }, week: 3, total: 5,
      memory: { days: [7, 21, 63, 189] }, daily: { minutes: 10 }, tracks: [{ id: 'js', name: 'JavaScript' }], blocks: [{ n: 2, title: 'JavaScript', tracks: ['js'] }],
      roadmap: ['js/13..17'],
    },
    skills: skills.map((id) => ({ id, title: 'Навык ' + id, kind: 'rule', legacy: true })),
    lessons: ids.map((n) => lesson(n, [`js/${n}:a`, `js/${n}:b`])),
  });
  assert.ok(pack, JSON.stringify(issues.filter((i) => i.level === 'error')));
  return pack;
}

async function setup(call, position = 'js/17') {
  learn._setPack(testPack());
  await call('POST', '/api/teacher/login', { password: 'secret' });
  const g = (await call('POST', '/api/teacher/groups', { title: 'Батлы-' + Math.random().toString(36).slice(2, 6), position, students: 'Асанова Алина\nБеков Тимур\nКасымова Айгерим' })).data;
  const tok = async (s) => (await call('POST', `/api/teacher/students/${s.id}/report-link`, {})).data.token;
  return { g, alina: await tok(g.students[0]), timur: await tok(g.students[1]), ids: g.students.map((s) => s.id) };
}
const stu = { cookie: '' };

async function playAll(token, duelId, rightCount, start, step = 4000) {
  let r = await battles.play(token, duelId, start), t = start, n = 0;
  while (r.question) {
    t += step;
    const ans = n < rightCount ? 'верно' : 'неверно';
    r = await battles.answer(token, duelId, { item: r.question.item.id, answer: ans }, t);
    n++;
  }
  return r;
}

test('дуэль за сутки: вызов, каждый играет сам, результат соперника после своей игры, побеждает больше верных', async () => {
  const { call, server } = await startServer();
  try {
    const { alina, timur, ids } = await setup(call);
    const now = Date.now();
    const home = (await call('GET', `/api/me/${alina}/battles`, undefined, stu)).data;
    assert.equal(home.open, true);
    assert.equal(home.opponents.length, 2, 'одноклассники без самой Алины');
    assert.ok(home.opponents.every((o) => /^[А-Я][а-я]+ [А-Я]\.$/.test(o.name)), 'имя и первая буква фамилии: ' + home.opponents.map((o) => o.name));

    const ch = await call('POST', `/api/me/${alina}/battles`, { opponent: ids[1] }, stu);
    assert.equal(ch.status, 200, JSON.stringify(ch.data));
    const id = ch.data.id;
    assert.equal((await call('POST', `/api/me/${alina}/battles`, { opponent: ids[1] }, stu)).status, 409, 'с тем же одноклассником второй раз за день нельзя');

    // честность: вопрос приходит без правильного ответа; ответ не на текущий вопрос не принимается
    const q = (await call('POST', `/api/me/${alina}/battles/${id}/play`, {}, stu)).data.question;
    assert.equal(q.n, 1); assert.equal(q.of, battles.QUESTIONS);
    assert.equal(JSON.stringify(q).includes('correct'), false, 'в вопросе нет правильного ответа');
    assert.ok((await learn.pack()).items[q.item.id], 'вопрос из пакета курса');
    assert.equal((await call('POST', `/api/me/${alina}/battles/${id}/answer`, { item: 'чужой', answer: 'верно' }, stu)).status, 409);

    // Алина: 4 верных из 5; результат Тимура не виден, пока он не сыграл
    const a = await playAll(alina, id, 4, now);
    assert.equal(a.duel.me.right, 4);
    // время по часам сервера от показа вопроса; первый вопрос показан раньше (запрос выше), и повторное открытие часы не сбросило
    assert.ok(a.duel.me.ms <= 5 * 4000 && a.duel.me.ms > 5 * 4000 - 2000, 'время ' + a.duel.me.ms);
    assert.equal(a.duel.them, null, 'соперник ещё не играл');
    assert.equal(a.duel.result, null);
    // Тимур: видит вызов, его результат до своей игры скрыт; играет быстрее, но верных 3 — побеждает Алина (спокойный режим)
    const inc = await battles.incoming(timur, now + H);
    assert.deepEqual(inc.map((x) => x.opponent.name), ['Алина А.'], 'колокольчик Тимура: вызов от Алины');
    assert.deepEqual(await battles.incoming(alina, now + H), [], 'у Алины вызовов ей нет');
    const th = await battles.home(timur, now + H);
    assert.equal(th.toPlay.length, 1);
    assert.equal(th.toPlay[0].them?.right, undefined, 'счёт Алины Тимуру не виден до его игры');
    const t = await playAll(timur, id, 3, now + H, 1000);
    assert.equal(t.duel.result, 'loss');
    assert.deepEqual(await battles.incoming(timur, now + H), [], 'сыграл — вызов из колокольчика ушёл');
    assert.deepEqual(t.duel.them, { right: 4, ms: a.duel.me.ms });
    const ah = await battles.home(alina, now + 2 * H);
    assert.equal(ah.done[0].result, 'win');
    // 02.12: на том же экране свой счёт за 7 дней и рейтинг недели группы (в группе меньше четырёх с баллами: рейтинга ещё нет)
    assert.deepEqual(ah.week, { played: 1, wins: 1 });
    assert.deepEqual((await battles.home(timur, now + 2 * H)).week, { played: 1, wins: 0 });
    assert.equal(typeof ah.rating.on, 'boolean', 'рейтинг недели приходит вместе с батлами');
    // в карточке ученика у преподавателя: сыгранные батлы и доля верных
    const card = await battles.ofStudent(await getDb(), ids[0], now + 2 * H);
    assert.deepEqual({ duels: card.duels, right: card.right, suspicious: card.suspicious }, { duels: 1, right: 80, suspicious: 0 });
    const report = (await call('GET', `/api/teacher/students/${ids[0]}/report`)).data;
    assert.equal(report.app?.duels, 1, 'отчёт ученика для преподавателя: ' + JSON.stringify(report.app));
    // ответы батла идут в навыки, как упражнения тренировки
    const mine = (await learn.answersOf([ids[0]])).get(ids[0]);
    assert.equal(mine.filter((x) => x.item).length, battles.QUESTIONS);
  } finally { server.close(); }
});

test('дуэль: при равных верных побеждает быстрее; не сыграл за сутки — батл сгорает без проигрыша', async () => {
  const { call, server } = await startServer();
  try {
    const { alina, timur, ids } = await setup(call);
    const now = Date.now();
    const { id } = await battles.challenge(alina, ids[1], now);
    await playAll(alina, id, 5, now, 6000);
    const t = await playAll(timur, id, 5, now + H, 2000);
    assert.equal(t.duel.result, 'win', 'верных поровну, Тимур быстрее');

    const late = await battles.challenge(alina, ids[2], now + 30 * H);
    await assert.rejects(battles.play(alina, late.id, now + 56 * H), /вышло/);
    const h = await battles.home(alina, now + 56 * H);
    assert.equal(h.done.find((d) => d.id === late.id)?.status, 'expired');
    assert.equal(h.done.find((d) => d.id === late.id)?.result, null, 'сгоревший батл не проигрыш');
  } finally { server.close(); }
});

// 02.01: у того, кто читал объяснение, время следующего вопроса уже шло, и при равных верных батл был проигран
test('дуэль: чтение объяснения не в счёт, время идёт с «Дальше»; старая страница без «Дальше» считается как раньше', async () => {
  const { call, server } = await startServer();
  try {
    const { alina, timur, ids } = await setup(call), now = Date.now();
    const { id } = await battles.challenge(alina, ids[1], now);
    let r = await battles.play(alina, id, now), t = now;
    while (r.question) {
      r = await battles.answer(alina, id, { item: r.question.item.id, answer: 'верно' }, t += 2000);
      if (r.question) { t += 60_000; await battles.play(alina, id, t); await battles.play(alina, id, t + 500); } // минуту читает, потом «Дальше»; повторное открытие часы не сбрасывает
    }
    assert.equal(r.duel.me.ms, 5 * 2000);
    assert.equal((await playAll(timur, id, 5, now + H, 3000)).duel.me.ms, 5 * 3000);
    assert.equal((await battles.home(alina, now + 2 * H)).done[0].result, 'win');
  } finally { server.close(); }
});
test('дуэль: начали вовремя, доиграли после срока: итог один и тот же у обоих и в списке', async () => {
  const { call, server } = await startServer();
  try {
    const { alina, timur, ids } = await setup(call), now = Date.now();
    const { id } = await battles.challenge(alina, ids[1], now);
    await playAll(alina, id, 4, now); await battles.play(timur, id, now + 23 * H);
    assert.equal((await playAll(timur, id, 5, now + 25 * H)).duel.result, 'win');
    for (const [who, res] of [[timur, 'win'], [alina, 'loss']]) { const [d] = (await battles.home(who, now + 26 * H)).done; assert.deepEqual([d.status, d.result], ['done', res]); }
  } finally { server.close(); }
});
test('дуэль: отказ виден тому, кто вызвал, вместе со своим счётом; отклонённый не «вышло время»', async () => {
  const { call, server } = await startServer();
  try {
    const { alina, timur, ids } = await setup(call), now = Date.now();
    const { id } = await battles.challenge(alina, ids[1], now);
    await playAll(alina, id, 4, now); await battles.decline(timur, id, now + H);
    const [d] = (await battles.home(alina, now + H)).done;
    assert.deepEqual([d.status, d.me.right, d.result], ['declined', 4, null]);
    assert.deepEqual((await battles.home(timur, now + H)).done, [], 'у отказавшегося следа нет');
    await assert.rejects(battles.play(timur, id, now + H), /отклонён/);
  } finally { server.close(); }
});
test('дуэль: соперник с тремя вызовами за день не свободен, причина без имени в неверном падеже', async () => {
  const { call, server } = await startServer();
  try {
    const { alina, ids } = await setup(call), now = Date.now(), db = await getDb();
    const g = (await db.get('SELECT group_id FROM students WHERE id = ?', [ids[1]])).group_id;
    for (let k = 0; k < battles.MAX_RECEIVED; k++) await db.run('INSERT INTO battle_duels (id, group_id, a_id, b_id, items, status, created_at, expires_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)', ['full' + k + ids[1], g, ids[2], ids[1], '[]', 'declined', now, now + 1]);
    assert.equal((await battles.home(alina, now)).opponents.find((o) => o.id === ids[1]).free, false);
    await assert.rejects(battles.challenge(alina, ids[1], now), /Этого соперника сегодня уже вызвали 3 раза/);
  } finally { server.close(); }
});

test('батлы: в первую неделю курса дуэлей нет; вызвать можно только одноклассника', async () => {
  const { call, server } = await startServer();
  try {
    const early = await setup(call, 'js/15'); // пройдено 2 урока
    const h = (await call('GET', `/api/me/${early.alina}/battles`, undefined, stu)).data;
    assert.equal(h.open, false);
    assert.match(h.why, /после первой недели/);
    assert.equal((await call('POST', `/api/me/${early.alina}/battles`, { opponent: early.ids[1] }, stu)).status, 409);

    const g = await setup(call);
    assert.equal((await call('POST', `/api/me/${g.alina}/battles`, { opponent: early.ids[1] }, stu)).status, 400, 'ученик другой группы');
  } finally { server.close(); }
});

// 02.01: соперник с закрытым доступом в кабинет не войдёт, и вызов пропадал впустую
test('доступ закрыт из CRM: в соперниках этого ученика нет, вызвать его нельзя', async () => {
  const { call, server } = await startServer();
  try {
    const { alina, ids } = await setup(call), db = await getDb();
    await db.run("INSERT INTO crm_codes (code, name, phone, stage, blocked, reason, updated_at) VALUES ('Bt1', 'Беков Тимур', NULL, 'paid', 1, 'payment_overdue', ?)", [Date.now()]);
    await db.run("INSERT INTO student_accounts (id, name, email, pass_hash, token, crm_code, student_id, created_at) VALUES ('bt1', 'Беков Тимур', 'bt1@x.test', 'x', 'tok-bt1xxxxxxxxxxxxxxxxxxxx', 'Bt1', ?, ?)", [ids[1], Date.now()]);
    const home = (await call('GET', `/api/me/${alina}/battles`, undefined, stu)).data;
    assert.deepEqual(home.opponents.map((o) => o.id), [ids[2]]);
    const r = await call('POST', `/api/me/${alina}/battles`, { opponent: ids[1] }, stu);
    assert.equal(r.status, 409); assert.match(r.data.error, /не может ответить/);
  } finally { server.close(); }
});
