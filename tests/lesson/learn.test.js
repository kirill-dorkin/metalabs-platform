// Учёба по движку-конструктору через сервер (docs/ENGINE-TZ.md, docs/ENGINE-API.md): тренировка на сегодня, ответ, навыки,
// карта курса, рейтинг недели; планы урока, тестирования и урока повторения для учителя.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startServer, BANK } from './helpers.js';
import { getDb } from '../../server/db.js';
import { compile } from '../../engine/kit/pack.js';
import * as learn from '../../server/services/learn.js';

const DAY = 864e5;
// Учебный пакет: три урока JavaScript; навыки и вопросы урока 14 те же, что в учебном банке тестов (helpers.js)
function testPack() {
  const c = (id, skill, text = 'Вопрос ' + id) => ({ id, skill, type: 'choice', text, options: ['верно', 'неверно', 'иногда'], correct: 0, explain: 'Объяснение ' + id });
  const scene = (id, skill, role = 'model', must = true, minutes = 6) => ({ id, skills: [skill], role, type: 'theory', minutes, must, title: 'Экран ' + id });
  const lesson = (n, title, skills, scenes, items) => ({ id: 'js/' + n, name: 'JavaScript #' + n, title, legacy: true, skills, scenes, items, practice: [{ id: 'solo', step: 'solo', minutes: 30, title: 'Сам' }] });
  const { pack, issues } = compile({
    course: {
      id: 'fullstack', title: 'Учебный курс', lesson: { minutes: 90, test: 10, break: 10, practiceMin: 30 }, week: 3, total: 5,
      memory: { days: [7, 21, 63, 189] }, daily: { minutes: 10 }, tracks: [{ id: 'js', name: 'JavaScript' }], blocks: [{ n: 2, title: 'JavaScript', tracks: ['js'] }],
      roadmap: ['js/13..15', 'exam t1', 'review t1'], exams: { t1: { title: 'Тестирование 1. JavaScript', lessons: ['js/13..15'] } },
    },
    skills: [
      { id: 'js/13:copy', title: 'Копии массивов', kind: 'rule', legacy: true },
      { id: 'js/14:find', title: 'querySelector', kind: 'rule', legacy: true },
      { id: 'js/14:all', title: 'querySelectorAll', kind: 'rule', legacy: true },
      { id: 'js/15:change', title: 'Изменение страницы', kind: 'rule', needs: ['js/14:find'], legacy: true },
    ],
    lessons: [
      lesson(13, 'Копии', ['js/13:copy'], [scene('copy', 'js/13:copy')], [c('c1', 'js/13:copy'), c('c2', 'js/13:copy')]),
      lesson(14, 'DOM: поиск', ['js/14:find', 'js/14:all'], [scene('find', 'js/14:find'), scene('all', 'js/14:all')],
        [{ ...c('q1', 'js/14:find'), scene: 'find' }, c('f2', 'js/14:find'), c('q2', 'js/14:all'), c('q3', 'js/14:all')]),
      lesson(15, 'DOM: изменение', ['js/15:change'], [scene('change', 'js/15:change')], [c('h1', 'js/15:change'), c('h2', 'js/15:change')]),
    ],
  });
  assert.ok(pack, JSON.stringify(issues.filter((i) => i.level === 'error')));
  return pack;
}

async function setup(call, students = 'Асанова Алина\nБеков Тимур') {
  learn._setPack(testPack());
  await call('POST', '/api/teacher/login', { password: 'secret' });
  const g = (await call('POST', '/api/teacher/groups', { title: 'Учёба-' + Math.random().toString(36).slice(2, 6), position: 'js/15', students })).data; // место группы: следующий урок 15, уроки до него пройдены
  const link = (await call('POST', `/api/teacher/students/${g.students[0].id}/report-link`, {})).data;
  return { g, token: link.token, me: g.students[0] };
}
const stu = { cookie: '' }; // ученик: без входа сотрудника

test('тренировка: на сегодня новые навыки пройденных уроков; ответов в данных для ученика нет', async () => {
  const { call, server } = await startServer();
  try {
    const { token } = await setup(call);
    const r = await call('GET', `/api/me/${token}/learn`, undefined, stu);
    assert.equal(r.status, 200);
    const d = r.data;
    assert.deepEqual(d.summary, { total: 3, confirmed: 0, due: 0, soon: 0, levels: { new: 3 } });
    assert.equal(d.today.items.length, 3);
    assert.equal(d.today.done, false);
    const find = d.today.items.find((i) => i.skill === 'js/14:find');
    assert.equal(find.why, 'нужно к следующему уроку', 'навык нужен уроку 15, который у группы следующий: он идёт первым');
    assert.equal(d.today.items[0].skill, 'js/14:find');
    assert.equal(find.skillTitle, 'querySelector');
    assert.equal(find.options.length, 3);
    const raw = JSON.stringify(d);
    assert.ok(!raw.includes('"correct"') && !raw.includes('Объяснение'), 'верный ответ и объяснение до ответа не уходят');
    assert.ok(!d.today.items.some((i) => i.skill === 'js/15:change'), 'урок 15 группа ещё не проходила');
    assert.equal(d.course.dailyMinutes, 10);
    assert.deepEqual(d.game.earned, []);
    assert.equal(d.game.rating.on, false, 'в группе меньше 4 участников с баллами: рейтинга нет');
  } finally { server.close(); }
});

// 28.11 (Кирилл: «Тогда они будут знать, как готовиться и у них будет тренажер»; SPEC.md §7.25), 28.11 днём (Кирилл: «Сделай что бы
// тест с тренажером и вопросами с урока были единой системой»; SPEC.md §7.26): за 3 урока до тестирования тренажёр говорит, что
// в нём будет, и даёт режим подготовки на тех же вопросах, из которых тестирование собирается: по одному на тему, слабые первыми
test('тренажёр: подготовка к тестированию — режим тренажёра на вопросах тестирования, слабые темы первыми; написали — подготовки нет', async () => {
  const { call, server } = await startServer();
  try {
    const { g, token } = await setup(call);
    const d = (await call('GET', `/api/me/${token}/learn`, undefined, stu)).data;
    assert.deepEqual([d.testing.id, d.testing.left, d.testing.questions, d.testing.tasks, d.testing.minutes], ['t1', 1, 30, 2, 80], 'до тестирования один урок');
    assert.deepEqual([d.testing.skills, d.testing.ready], [3, 0], 'темы тестирования по пройденным урокам: 3 навыка, готовых пока нет');
    // режим подготовки: вопросы пройденных уроков тестирования (урок 15 ещё не пройден), по одному на тему
    const p = (await call('GET', `/api/me/${token}/learn?testing=1`, undefined, stu)).data;
    assert.deepEqual([p.prep.id, p.prep.skills, p.prep.ready], ['t1', 3, 0]);
    assert.deepEqual([...new Set(p.today.items.map((i) => i.id.split('#')[0]))].sort(), ['js/13', 'js/14'], 'только пройденные уроки тестирования');
    assert.equal(new Set(p.today.items.map((i) => i.skill)).size, p.today.items.length, 'по одному вопросу на тему: темы вперемешку');
    assert.ok(!JSON.stringify(p).includes('"correct"'), 'верного ответа до ответа нет');
    // ответ идёт в тот же навык, что тест урока и тренировка; тема с ошибкой уходит в конец порции, с другим вопросом (02.01: сразу же она съедала всю порцию)
    const it = p.today.items.find((i) => i.skill === 'js/14:find');
    const r = (await call('POST', `/api/me/${token}/learn/answer`, { item: it.id, answer: 'неверно', testing: 1 }, stu)).data;
    assert.equal(r.ok, false);
    assert.equal(r.prep.id, 't1');
    assert.equal(r.today.items.at(-1).skill, 'js/14:find', 'тема с ошибкой в конце порции');
    assert.notEqual(r.today.items.at(-1).id, it.id, 'другой вопрос той же темы');
    assert.equal(r.today.items.length, Math.min(9, p.today.items.length), 'порция идёт до конца: ответил — вопросов на один меньше');
    assert.equal((await call('POST', `/api/me/${token}/learn/answer`, { item: 'js/15#h1', answer: 'верно', testing: 1 }, stu)).status, 403, 'урок 15 не пройден');
    assert.equal((await call('GET', `/api/me/${token}/learn?lesson=js/14`, undefined, stu)).data.testing, undefined, 'в режиме урока подготовки нет');
    assert.deepEqual((await call('GET', `/api/me/${token}/cabinet`, undefined, stu)).data.testing, { title: 'Тестирование 1. JavaScript', left: 1 }, 'на главной кабинета — дело «Подготовиться»');
    const db = await getDb();
    await db.run("INSERT INTO exam_sessions (id, title, code, status, duration_min, roster, created_at, block, variants, group_id, roster_frozen, open_until) VALUES (?, ?, ?, 'closed', 80, '[]', ?, 't1', 0, ?, 1, NULL)",
      ['kit-written', 'Тестирование написано', '900001', Date.now(), g.id]);
    assert.equal((await call('GET', `/api/me/${token}/learn`, undefined, stu)).data.testing, null, 'тестирование написано: подготовки нет');
    assert.equal((await call('GET', `/api/me/${token}/learn?testing=1`, undefined, stu)).status, 404, 'и режима подготовки нет');
    assert.equal((await call('GET', `/api/me/${token}/cabinet`, undefined, stu)).data.testing, null, 'и дела на главной нет');
  } finally { server.close(); }
});

// 02.01: итог дня показывал очки и ачивки до тренировки; «все навыки подтверждены» при неподтверждённых; «Верно» и рядом «не получается»;
// десять верных в подготовке не двигали счётчик тем: выбором ответа большинство навыков не подтвердить
test('конец порции: ачивки вместе с последним ответом; попытки на сегодня кончились, и «Навыки» в тренажёр не зовут; верный ответ не «не получается»', async () => {
  const { call, server } = await startServer();
  try {
    const { token } = await setup(call);
    const P = testPack();
    P.skills['js/14:all'].proof = 'build'; // подтверждается только сборкой, а упражнения у него с выбором
    learn._setPack(P);
    const post = async (item, answer, more = {}) => (await call('POST', `/api/me/${token}/learn/answer`, { item, answer, ...more }, stu)).data;
    const learnOf = async (q = '') => (await call('GET', `/api/me/${token}/learn${q}`, undefined, stu)).data;
    assert.equal((await learnOf('/skills')).open, true);
    await post('js/14#q2', 'неверно', { testing: 1 });
    assert.equal((await learnOf()).testing.ready, 0);
    const up = await post('js/14#q3', 'верно', { testing: 1 });
    assert.deepEqual([up.skill.confirmed, up.skill.label, up.prep.ready], [false, 'уже лучше', 1]);
    assert.equal(up.game, undefined, 'счёт не кончен: лишнего не присылаем');
    assert.equal((await learnOf()).testing.ready, 1, 'карточка подготовки считает так же');
    await post('js/14#q2', 'неверно');
    await post('js/13#c1', 'верно');
    const last = await post('js/14#f2', 'верно');
    assert.deepEqual([last.today.items.length, last.summary.confirmed, last.summary.due], [0, 2, 1]);
    assert.deepEqual(last.game.earned, (await learnOf()).game.earned);
    assert.ok(last.game.earned.length > 0);
    assert.equal((await learnOf('/skills')).open, false, 'навык ждёт завтра: сегодня упражнений больше нет');
  } finally { server.close(); }
});

test('ответ: ошибка → «не получается» и объяснение; повтор в тот же день не подтверждает; другое упражнение подтверждает', async () => {
  const { call, server } = await startServer();
  try {
    const { token, me } = await setup(call);
    const post = (item, answer) => call('POST', `/api/me/${token}/learn/answer`, { item, answer }, stu);
    const bad = (await post('js/14#q1', 'неверно')).data;
    assert.equal(bad.ok, false);
    assert.equal(bad.right, 'верно');
    assert.equal(bad.explain, 'Объяснение q1');
    assert.deepEqual([bad.skill.level, bad.skill.label, bad.skill.confirmed], ['weak', 'не получается', false]);
    assert.equal(bad.today.items[0].skill, 'js/14:find');
    assert.equal(bad.today.items[0].why, 'не получается');
    assert.equal(bad.today.items[0].id, 'js/14#f2', 'следующим даётся другое упражнение того же навыка');
    assert.match(bad.where.path, /^\/js\/14\/\?live=[a-z0-9]+#find$/, 'ссылка на экран урока, где это объясняли');

    const again = (await post('js/14#q1', 'верно')).data;
    assert.equal(again.ok, true);
    assert.equal(again.retry, true);
    assert.equal(again.skill.level, 'weak', 'повтор того же упражнения в тот же день: память на ответ, а не навык');

    const other = (await post('js/14#f2', 'верно')).data;
    assert.equal(other.retry, false);
    assert.deepEqual([other.skill.level, other.skill.confirmed], ['intro', true]);
    assert.ok(other.skill.validUntil > Date.now() + 6 * DAY, 'навык годен 7 дней');
    assert.equal(other.summary.confirmed, 1);
    assert.ok(!other.today.items.some((i) => i.skill === 'js/14:find'), 'подтверждённый навык из сегодняшней очереди ушёл');

    const db = await getDb();
    const rows = await db.all('SELECT item_id, ok, retry, how FROM kit_answers WHERE student_id = ? ORDER BY at, retry', [me.id]); // база общая на файл: только этот ученик
    assert.deepEqual(rows.map((x) => [x.item_id, Number(x.ok), Number(x.retry), x.how]), [['js/14#q1', 0, 0, 'pick'], ['js/14#q1', 1, 1, 'pick'], ['js/14#f2', 1, 0, 'pick']]);
    const home = (await call('GET', `/api/me/${token}/learn`, undefined, stu)).data;
    assert.deepEqual(home.game.earned.map((a) => a.id).sort(), ['comeback', 'first-step'], 'ачивки: первый шаг и исправленная ошибка');
  } finally { server.close(); }
});

test('ответ: чужое и незнакомое упражнение сервер не принимает', async () => {
  const { call, server } = await startServer();
  try {
    const { token } = await setup(call);
    const count = async () => (await (await getDb()).all('SELECT id FROM kit_answers')).length;
    const was = await count(); // база в памяти общая для тестов файла
    assert.equal((await call('POST', `/api/me/${token}/learn/answer`, { item: 'js/99#x', answer: 'верно' }, stu)).status, 404);
    const early = await call('POST', `/api/me/${token}/learn/answer`, { item: 'js/15#h1', answer: 'верно' }, stu);
    assert.equal(early.status, 403, 'урок, который группа ещё не проходила');
    assert.equal((await call('GET', '/api/me/' + 'z'.repeat(22) + '/learn', undefined, stu)).status, 404, 'чужая или выдуманная ссылка');
    assert.equal(await count(), was, 'отклонённый ответ не записывается');
  } finally { server.close(); }
});

test('навыки: тест урока и тренировка считаются вместе; срок истёк → «пора подтвердить», цифра прогресса уменьшается', async () => {
  const { call, server } = await startServer();
  try {
    const { token, me } = await setup(call);
    const db = await getDb();
    // тест урока 14 девять дней назад: всё верно (как его записывает страница теста)
    const at = Date.now() - 9 * DAY;
    await db.run("INSERT INTO quiz_attempts (id, lesson_id, token, full_name, name_key, status, created_at, finished_at, layout, answers, result, student_id) VALUES ('qa1', 'js/14', 'tokqa1', 'x', 'x', 'done', ?, ?, '{}', '{}', ?, ?)",
      [at, at, JSON.stringify({ items: BANK.lessons[0].questions.map((q) => ({ id: q.id, correct: true })) }), me.id]);
    let d = (await call('GET', `/api/me/${token}/learn/skills`, undefined, stu)).data;
    assert.deepEqual(d.lessons.map((l) => l.id), ['js/14', 'js/13'], 'последний урок первым');
    const find = d.lessons[0].skills.find((s) => s.id === 'js/14:find');
    assert.deepEqual([find.level, find.confirmed, find.due], ['intro', false, true], 'подтверждён 9 дней назад при сроке 7: пора подтвердить');
    assert.equal(d.summary.confirmed, 0);
    assert.equal(d.summary.due, 2);
    assert.equal(d.levels.intro, 'знакомство');
    const home = (await call('GET', `/api/me/${token}/learn`, undefined, stu)).data;
    assert.ok(home.today.items.some((i) => i.why === 'пора подтвердить'));
    // подтвердил в тренировке: следующая ступень, срок 21 день
    const r = (await call('POST', `/api/me/${token}/learn/answer`, { item: 'js/14#f2', answer: 'верно' }, stu)).data;
    assert.deepEqual([r.skill.level, r.skill.confirmed], ['consolidating', true]);
    assert.ok(r.skill.validUntil > Date.now() + 20 * DAY);
    d = (await call('GET', `/api/me/${token}/learn/skills`, undefined, stu)).data;
    assert.equal(d.summary.confirmed, 1);
  } finally { server.close(); }
});

test('карта курса: все пункты по порядку и где сейчас группа', async () => {
  const { call, server } = await startServer();
  try {
    const { token } = await setup(call);
    const d = (await call('GET', `/api/me/${token}/learn/roadmap`, undefined, stu)).data;
    assert.equal(d.total, 5);
    assert.equal(d.here, 3);
    assert.deepEqual(d.points.map((p) => [p.kind, p.state]), [['lesson', 'done'], ['lesson', 'done'], ['lesson', 'next'], ['exam', 'ahead'], ['review', 'ahead']]);
    assert.equal(d.points[3].title, 'Тестирование 1. JavaScript');
    assert.equal(d.points[4].title, 'Повторение: JavaScript');
  } finally { server.close(); }
});

test('рейтинг недели: усилие за неделю внутри группы; ученик может отказаться', async () => {
  const { call, server } = await startServer();
  try {
    const { g, token, me } = await setup(call, 'Асанова Алина\nБеков Тимур\nВасильев Олег\nГришина Нина\nДжумаев Эрик');
    const db = await getDb();
    // у каждого своё число подтверждённых навыков за эту неделю: у Алины 1, у остальных от 1 до 3
    const put = (sid, item, skill, i) => db.run('INSERT INTO kit_answers (id, student_id, item_id, skill, ok, how, retry, at) VALUES (?, ?, ?, ?, 1, ?, 0, ?)', [sid + item, sid, item, skill, 'pick', Date.now() - i]);
    const ALL = [['js/14#q1', 'js/14:find'], ['js/14#q2', 'js/14:all'], ['js/13#c1', 'js/13:copy']];
    for (const [k, s] of g.students.entries()) for (const [j, [item, skill]] of ALL.slice(0, k === 0 ? 1 : Math.min(3, k)).entries()) await put(s.id, item, skill, k * 10 + j);
    const r = (await call('GET', `/api/me/${token}/learn`, undefined, stu)).data.game.rating;
    assert.equal(r.on, true);
    assert.equal(r.total, 5);
    assert.equal(r.top.length, 3);
    assert.equal(r.top[0].score, 3);
    assert.ok(r.place >= 4, 'у Алины один навык: она не в первой тройке');
    assert.ok(r.near.some((x) => x.me && x.name === 'Алина А.'), 'своё место с соседями; имя без полной фамилии');
    assert.ok(r.near.length <= 3, 'весь список ученику не показывается');
    assert.deepEqual((await call('POST', `/api/me/${token}/learn/rating`, { on: false }, stu)).data, { on: false });
    const { day, ...out } = (await call('GET', `/api/me/${token}/learn`, undefined, stu)).data.game.rating;
    assert.deepEqual(out, { on: false, out: true, score: 1 });
    assert.deepEqual([day.got, day.need, day.days.length], [1, 5, 7], 'практика дня видна и тому, кто отказался от места'); // 02.01.2027
    const other = (await call('POST', `/api/teacher/students/${g.students[1].id}/report-link`, {})).data.token;
    assert.equal((await call('GET', `/api/me/${other}/learn`, undefined, stu)).data.game.rating.total, 4, 'отказавшегося нет в списке у остальных');
    assert.equal(me.firstName, 'Алина');
  } finally { server.close(); }
});

test('приложение: те же данные по ключу устройства, без секрета в адресе', async () => {
  const { call, server } = await startServer();
  try {
    const { token } = await setup(call);
    const key = (await call('POST', '/api/app/v1/auth/student', { link: token, device: 'phone-1' }, stu)).data.token;
    const app = { authorization: 'Bearer ' + key, cookie: '' };
    const home = await call('GET', '/api/app/v1/me/learn', undefined, app);
    assert.equal(home.status, 200);
    assert.equal(home.data.today.items.length, 3);
    const a = await call('POST', '/api/app/v1/me/learn/answer', { item: 'js/14#q1', answer: 'верно' }, app);
    assert.equal(a.data.ok, true);
    assert.equal((await call('GET', '/api/app/v1/me/learn/skills', undefined, app)).data.summary.confirmed, 1);
    assert.equal((await call('GET', '/api/app/v1/me/learn/roadmap', undefined, app)).data.total, 5);
    assert.equal((await call('GET', '/api/app/v1/me/learn', undefined, { cookie: '' })).status, 401, 'без ключа устройства приложение не пускают');
  } finally { server.close(); }
});

test('учитель: план урока под группу: расклад 90 минут и «мостик», если группа не знает предпосылку', async () => {
  const { call, server } = await startServer();
  try {
    const { g, token } = await setup(call);
    // пока по навыку нет ни одного ответа, движок ничего не добавляет: данных нет
    assert.deepEqual((await call('GET', `/api/teacher/groups/${g.id}/kit/lesson/js/15`)).data.presentation.scenes.map((s) => s.id), ['change']);
    await call('POST', `/api/me/${token}/learn/answer`, { item: 'js/14#q1', answer: 'неверно' }, stu);
    await call('POST', '/api/teacher/login', { password: 'secret' });
    const r = await call('GET', `/api/teacher/groups/${g.id}/kit/lesson/js/15`);
    assert.equal(r.status, 200);
    const p = r.data;
    assert.deepEqual(p.timeline.parts.map((x) => x.kind), ['presentation', 'test', 'break', 'practice']);
    assert.equal(p.timeline.ok, true);
    assert.deepEqual(p.presentation.scenes.map((s) => s.id), ['bridge:js/14:find', 'change'], 'на вопрос по querySelector в группе ответили неверно, навык не подтвердил никто: объяснение поставлено в начало');
    assert.ok(p.why[0].includes('«querySelector» знают 0% группы'));
    assert.equal(p.timeline.parts[3].minutes, 58, 'практика: 90 − 12 − 10 − 10');
    assert.deepEqual(Object.values(p.start), ['guided', 'guided'], 'теста урока ещё не было: все начинают практику с подсказками');
    assert.deepEqual(p.test.items.sort(), ['js/15#h1', 'js/15#h2']);
    // учитель сократил презентацию: «мостик» и обязательное остаются, практики больше нормы
    assert.equal((await call('GET', `/api/teacher/groups/${g.id}/kit/lesson/js/15?budget=20`)).data.budget, 20);
    assert.equal((await call('GET', `/api/teacher/groups/${g.id}/kit/lesson/js/77`)).status, 404);
    await call('POST', '/api/teacher/logout');
    assert.equal((await call('GET', `/api/teacher/groups/${g.id}/kit/lesson/js/15`, undefined, stu)).status, 401, 'ученику планы учителя не отдаются');
  } finally { server.close(); }
});

test('учитель: состав тестирования и урок повторения по ответам группы', async () => {
  const { call, server } = await startServer();
  try {
    const { g, token } = await setup(call);
    for (const [item, answer] of [['js/14#q1', 'неверно'], ['js/14#q2', 'верно'], ['js/13#c1', 'неверно']]) await call('POST', `/api/me/${token}/learn/answer`, { item, answer }, stu);
    await call('POST', '/api/teacher/login', { password: 'secret' });
    const exam = (await call('GET', `/api/teacher/groups/${g.id}/kit/exam/t1`)).data;
    assert.deepEqual(exam.parts.map((x) => x.kind), ['questions', 'break', 'code']);
    assert.equal(exam.parts[0].items.length, 8);
    assert.equal((await call('GET', `/api/teacher/groups/${g.id}/kit/exam/t9`)).status, 404);
    const review = (await call('GET', `/api/teacher/groups/${g.id}/kit/review/t1`)).data;
    assert.deepEqual(review.presentation.blocks.map((b) => b.skill).sort(), ['js/13:copy', 'js/14:find'], 'в урок повторения идут навыки, где группа ошибалась');
    assert.ok(!review.presentation.blocks.some((b) => b.skill === 'js/14:all'), 'сданное не повторяем');
    assert.equal(review.presentation.blocks[0].scenes[0].kind, 'item');
    assert.ok(review.presentation.blocks.every((b) => b.scenes.some((s) => s.kind === 'scene')), 'у каждого навыка есть экран урока с объяснением');
    assert.equal(review.timeline.ok, true);
    assert.ok(Object.values(review.practice.personal).some((list) => list.length === 2), 'личная практика: по ошибкам ученика');
    // 26.11 презентация урока повторения: собрана движком из слабых навыков этой группы, показывается страницей /kit/?review=t1&g=группа
    const vm = await import('node:vm');
    const ctx = { window: {} };
    vm.runInNewContext((await call('GET', `/api/teacher/groups/${g.id}/kit/review-deck/t1.js`)).data, ctx, { timeout: 3000 });
    const L = JSON.parse(JSON.stringify(ctx.window.LESSON)); // объект создан в другой среде выполнения: для сравнения переводим в обычные данные
    assert.deepEqual([L.kit, L.slides[0].type, L.slides.at(-1).type, L.cover.over], [true, 'cover', 'end', 'Повторение']);
    assert.deepEqual(L.cover.skills.map((x) => x[1]).sort(), ['0% верных', '0% верных'], 'на обложке слабые навыки с процентом группы');
    assert.ok(L.slides.some((x) => x.type === 'points' && /0%<\/em> верных/.test(x.title)) && L.slides.some((x) => x.type === 'quiz'), 'у навыка слайд с процентом и вопрос');
    assert.equal((await call('GET', `/api/teacher/groups/${g.id}/kit/review-deck/t9.js`)).status, 404, 'нет такого тестирования: презентации нет, страница вернёт учителя в кабинет');
  } finally { server.close(); }
});

test('настоящий курс: старый тест HTML #1 даёт «знакомо», а подтверждает навык только написанный код; вводный урок идёт вместе с HTML #1', async () => {
  const { setBankForTests } = await import('../../engine/lessons.js');
  const { call, server } = await startServer();
  try {
    learn._setPack(null); // настоящий пакет курса: собирается из courses/fullstack
    const q = (id, skill) => ({ id, skill, type: 'single', text: 'Вопрос', options: ['да', 'нет'], correct: 0, explain: 'e' });
    setBankForTests({ slidesUrl: '', lessons: [...BANK.lessons, { id: 'html/01', track: 'html', n: 1, title: 'HTML&CSS #1. Принципы HTML', skills: { element: 'Тег и элемент', tools: 'Редактор' }, questions: [q('parts', 'element'), q('reload', 'tools')] }] });
    await call('POST', '/api/teacher/login', { password: 'secret' });
    const g = (await call('POST', '/api/teacher/groups', { title: 'Старт-' + Math.random().toString(36).slice(2, 6), position: 'html/02', students: 'Асанова Алина\nБеков Тимур' })).data;
    const token = (await call('POST', `/api/teacher/students/${g.students[0].id}/report-link`, {})).data.token;
    const at = Date.now() - 864e5;
    await (await getDb()).run("INSERT INTO quiz_attempts (id, lesson_id, token, full_name, name_key, status, created_at, finished_at, layout, answers, result, student_id) VALUES ('qh1', 'html/01', 'tokqh1', 'x', 'x', 'done', ?, ?, '{}', '{}', ?, ?)",
      [at, at, JSON.stringify({ items: [{ id: 'parts', correct: true }, { id: 'reload', correct: true }] }), g.students[0].id]);

    const sk = (await call('GET', `/api/me/${token}/learn/skills`, undefined, stu)).data;
    assert.deepEqual(sk.lessons.map((l) => l.id), ['html/01', 'start/02', 'start/01'], 'вводных занятий в программе групп ещё нет: они считаются пройденными вместе с HTML #1');
    assert.equal(sk.summary.total, 26, '26 атомарных навыков вместо 6 общих: 9 и 10 в двух вводных занятиях и 7 в HTML #1');
    const of = (id) => sk.lessons.flatMap((l) => l.skills).find((s) => s.id === id);
    assert.deepEqual([of('html.tag.close').level, of('html.tag.close').confirmed], ['seen', false], 'в тесте урока вариант выбран верно, но «закрывающий тег» подтверждается только написанным');
    assert.equal(of('start.cycle').level, 'seen', 'вопрос старого теста про сохранение отнесён к навыку «Правка, сохранить, обновить»');
    assert.equal(sk.lessons[2].skills.find((s) => s.id === 'html.tag.close').id, 'html.tag.close', 'закрывающий тег теперь навык первого урока: ответ старого теста HTML #1 засчитан ему');
    assert.equal(of('html.nesting').level, 'new');

    const home = (await call('GET', `/api/me/${token}/learn`, undefined, stu)).data;
    assert.ok(home.today.items.length >= 15 && home.today.minutes <= 10, 'дневная порция: не больше 10 минут');
    // 02.12: в порции не один вид упражнений. Прежде тест требовал три вида и изредка падал (27.11 и 02.12 на GitHub, не пускал
    // выкладку): порядок порции зависит от ученика и дня (engine/kit/queue.js, rng('today|' + seed)), а у ученика в тесте каждый раз
    // новый номер. Замер на 5000 учеников с этими тремя уроками: два вида в порции у 2%, три у 67%, четыре у 31%; одного вида не бывает
    const kinds = new Set(home.today.items.map((i) => i.type));
    assert.ok(kinds.size >= 2, 'в тренировке разные виды упражнений: ' + [...kinds].join(', '));
    // навыков в двух уроках больше, чем помещается в дневную порцию: закрывающий тег может стоять и в продолжении очереди
    const more = (await call('GET', `/api/me/${token}/learn?more=1`, undefined, stu)).data;
    const close = [...home.today.items, ...more.today.items].find((i) => i.skill === 'html.tag.close');
    assert.equal(close?.how, 'build', 'лестница: «узнал» уже есть, следующим даётся «собрал»');
    assert.ok(!JSON.stringify(home).includes('"accept"') && !JSON.stringify(home).includes('"fills"'), 'ответы не уходят');

    const wrote = (await call('POST', `/api/me/${token}/learn/answer`, { item: 'start/01#k1', answer: '</h1>' }, stu)).data;
    assert.equal(wrote.ok, true);
    assert.deepEqual([wrote.skill.level, wrote.skill.confirmed], ['intro', true], 'написал сам: навык подтверждён');
    const earned = (await call('GET', `/api/me/${token}/learn`, undefined, stu)).data.game.earned.map((a) => a.id);
    assert.ok(earned.includes('own-code'), 'ачивка «Свой код»');

    const map = (await call('GET', `/api/me/${token}/learn/roadmap`, undefined, stu)).data;
    assert.equal(map.total, 105); // 02.01: 88 основных, 7 итоговых тестов и 10 по выбору группы (SPEC.md §7.43)
    assert.deepEqual(map.points.slice(0, 4).map((p) => [p.lesson, p.state]), [['start/01', 'done'], ['start/02', 'done'], ['html/01', 'done'], ['html/02', 'next']]);

    const plan = (await call('GET', `/api/teacher/groups/${g.id}/kit/lesson/html/01`)).data;
    assert.deepEqual(plan.timeline.parts.map((p) => p.minutes), [33, 10, 47]); // 23.12: HTML #1 доработан, объяснение 33 минуты
    assert.equal(plan.presentation.scenes.filter((s) => s.must).length, 14, 'план настоящего урока: 14 обязательных сцен (28.11 по эталону TypeScript #1: разминки и вопрос после каждой темы; 23.12 пять тем, 33 минуты)');
    // первый урок: слайды собраны из навыков; упражнение «расставьте отступы» приходит строками без отступов и проверяется по уровням
    const first = (await call('GET', `/api/teacher/groups/${g.id}/kit/lesson/start/01`)).data;
    assert.deepEqual(first.timeline.parts.map((p) => p.minutes), [32.5, 10, 47.5]);
    assert.equal(first.presentation.scenes[0].id, 'html.tag:1');
    const shifted = (await call('POST', `/api/me/${token}/learn/answer`, { item: 'start/01#i2', answer: [0, 1, 1, 0] }, stu)).data;
    assert.deepEqual([shifted.ok, shifted.skill.title], [true, 'Табуляция']);
    const wrong = (await call('POST', `/api/me/${token}/learn/answer`, { item: 'start/01#i4', answer: [0, 0, 0, 0, 0] }, stu)).data;
    assert.deepEqual([wrong.ok, wrong.right.split('\n')[1]], [false, '  <p>'], 'после ошибки ученик видит код с верными отступами');
    assert.deepEqual(plan.notReady, []);
    // «Потренироваться ещё»: после ответа очередь идёт дальше, а не «Дневная порция готова» после каждого упражнения (27.12). В конце: неверный ответ добавляет повторение в план урока
    const next = (await call('POST', `/api/me/${token}/learn/answer`, { item: more.today.items.at(-1).id, answer: 'не знаю', more: 1 }, stu)).data;
    assert.ok(next.today.items.length >= more.today.items.length - 2, 'осталось ' + next.today.items.length + ' из ' + more.today.items.length);
  } finally { setBankForTests(BANK); learn._setPack(null); server.close(); }
});

test('презентация урока, собранная движком: преподавателю готовый урок, без входа ничего', async () => {
  const vm = await import('node:vm');
  const { call, server } = await startServer();
  try {
    learn._setPack(null); // настоящий пакет курса
    const anon = await call('GET', '/api/kit/deck/start/01.js', undefined, stu);
    assert.equal(anon.data, "location.replace('/teacher/');", 'без входа преподавателя слайды с ответами не отдаются');
    await call('POST', '/api/teacher/login', { password: 'secret' });
    const run = async (id, q = '') => { const ctx = { window: {} }; vm.runInNewContext((await call('GET', `/api/kit/deck/${id}.js${q}`)).data, ctx, { timeout: 3000 }); return ctx.window; };
    const start = (await run('start/01')).LESSON;
    assert.equal([start.track, start.n, start.kit, start.slides.length].join(' '), 'start 1 true 24'); // 26.11: перерыв не слайд, а кнопка
    assert.equal(start.slides[0].type, 'cover');
    assert.equal(start.slides.at(-1).type, 'end');
    assert.deepEqual([start.cover.kit, start.cover.skills.length, start.end.items.length], [true, 4, 4], 'на обложке и в итоге четыре понятия занятия');
    assert.deepEqual([start.slides[1].type, start.slides[1].tag, start.slides[1].section], ['stage', 'Зачем', 'Тег'], 'первый слайд объяснения собран из карточки навыка «Тег»');
    assert.deepEqual(Object.keys(start.views), [], 'старой презентации у первого урока нет: всё от движка');
    assert.ok(start.slides.every((s) => s.type), 'у каждого слайда есть вид');
    const html = (await run('html/01')).LESSON;
    assert.equal(html.slides.length, 21); // 23.12: пять тем вместо четырёх; 12.12: «Печатаем код» первым в практике; 26.11: перерыв не слайд, а кнопка; 28.11 по эталону TypeScript #1: две разминки, «без кода», вопрос после каждой темы, одна шпаргалка
    assert.equal(typeof html.views.stack, 'function', 'свои виды слайдов старой презентации доступны');
    assert.equal([...html.slides].filter((s) => s.section === 'Практика').map((s) => s.minutes).join(' + '), '9 + 23 + 15 + 0', 'проект урока, кофейня, визитка, домашнее: вместе 47 минут, как до проекта (01.01)');
    // занятие как нарезка темы: продолжить первый урок с табуляции
    const cont = (await run('start/01', '?from=html.indent')).LESSON;
    assert.deepEqual([[...cont.cover.skills].map((x) => x[0]).join(), /Продолжение темы/.test(cont.plan.why[0])], ['Табуляция', true]);
    // 25.11 явная кнопка перехода к тесту и код для камеры (Кирилл: «тест надо, чтобы прям явная кнопка для перехода на него была»)
    // 27.12 (Кирилл: «тест по уроку был не в презентации, а только для открытия дз»): слайда теста нет, код для камеры у практики
    const [practice] = [...start.slides].filter((s) => s.go && s.minutes);
    assert.ok(![...start.slides, ...html.slides].some((s) => s.tag === 'тест'), 'слайда теста в презентации нет');
    assert.deepEqual([[...practice.go], /^<svg/.test(practice.qr), practice.minutes], [['Открыть тренажёр', '/me/train/start/01'], true, 48]);
    const two = (await run('start/02')).LESSON, desk = [...two.slides].find((s) => s.title === 'По шагам: рабочее место'); // рабочее место ставят на втором занятии первой недели
    assert.deepEqual([[...two.cover.skills].map((x) => x[0]).join(), two.slides[1].tag, two.slides[1].section], ['Редактор кода,IDE,Каркас: html, head и body,Что лежит в head', 'Вспомнить', 'Вложенность'], 'ознакомительная неделя: занятие начинается с повторения основы');
    // 26.11 (Кирилл: «надо ссылку для скачки VS Code предоставить ученикам»): ссылка стоит в своём шаге, отдельной кнопки сбоку нет
    assert.deepEqual([desk.list[0], desk.go, [...desk.links].slice(0, 3).map((l) => l && [...l])], ['Скачайте Visual Studio Code с официального сайта и установите его', undefined, [['code.visualstudio.com', 'https://code.visualstudio.com/'], ['Материалы урока', '/html/01/materials/joint.zip'], null]], 'работа в редакторе начинается с его установки: у шага ссылка на сайт редактора, у следующего на материалы');
    assert.equal(html.cover.h1, 'Как браузер<br><span>читает HTML</span>', 'обложка готового урока осталась своей');
    // преподаватель сократил объяснение: движок пересобрал состав
    assert.ok((await run('html/02', '?budget=20')).LESSON.slides.length < (await run('html/02')).LESSON.slides.length);
    assert.equal((await run('html/99')).LESSON_ACCESS.missing, true);
    assert.equal((await call('GET', '/api/kit/deck/start/x.js')).data, 'window.LESSON_ACCESS = { denied: true, missing: true };');
  } finally { learn._setPack(null); server.close(); }
});

// 25.11 презентация под группу (docs/SCENARIOS.md): группа идёт на HTML #2, а понятие «Элемент» из первого урока не знает.
// Преподаватель открывает урок для этой группы: движок сам ставит в начало слайд из карточки навыка и вопрос, причина названа.
// 27.11 (Кирилл: «идея со вторым занятием фигня»): второго занятия нет; у урока HTML&CSS дополнительных навыков нет, пример на Git #4
test('навыки урока для преподавателя: обязательные, дополнительные и порог входа; дополнительный учитель ставит в занятие сам', async () => {
  const vm = await import('node:vm');
  const { call, server } = await startServer();
  try {
    learn._setPack(null); // настоящий пакет курса
    assert.equal((await call('GET', '/api/teacher/kit/lessons/git/04/skills')).status, 401, 'без входа преподавателя навыки урока не отдаются: в них ошибки новичков и состав программы');
    await call('POST', '/api/teacher/login', { password: 'secret' });
    const v = (await call('GET', '/api/teacher/kit/lessons/git/04/skills')).data;
    assert.deepEqual([v.id, v.core.length, v.extra.length, v.entry.length], ['git/04', 8, 2, 21]);
    assert.equal(v.core[0].trap, 'Оба правят одну страницу и тонут в конфликтах');
    assert.deepEqual([(await call('GET', '/api/teacher/kit/lessons/html/03/skills')).data.extra.length], [0], 'у урока HTML&CSS дополнительных нет: они стали уроками второго месяца');
    assert.equal((await call('GET', '/api/teacher/kit/lessons/html/99/skills')).status, 404);
    // 23.12: у Git #4 объяснение заняло все 40 минут, запас под дополнительный навык есть у React #17 (4 обязательных и 1 дополнительный)
    const plan = async (q) => { const ctx = { window: {} }; vm.runInNewContext((await call('GET', '/api/kit/deck/react/17.js' + q)).data, ctx, { timeout: 3000 }); return ctx.window.LESSON.plan; };
    assert.deepEqual([(await plan('')).skills, (await plan('?part=extra')).skills, (await plan('?part=all')).skills], [4, 4, 5], 'занятие из обязательных; второго занятия нет; весь урок со всеми дополнительными');
    // ученик группы, которой дополнительные не ставили: в «Моих навыках» их нет, и счёт «подтверждено N из M» их не считает
    const g = (await call('POST', '/api/teacher/groups', { title: 'Быстрая-' + Math.random().toString(36).slice(2, 6), position: 'js/01', students: 'Асанова Алина' })).data;
    const token = (await call('POST', `/api/teacher/students/${g.students[0].id}/report-link`, {})).data.token;
    const mine = (await call('GET', `/api/me/${token}/learn/skills`, undefined, stu)).data;
    const ids = mine.lessons.flatMap((l) => l.skills.map((s) => s.id));
    assert.ok(ids.includes('git.flow') && !ids.includes('git.issues') && !ids.includes('git.amend'));
    assert.equal(mine.summary.total, ids.length);
    // 26.11 учитель поставил группе дополнительный навык: выбор запомнен, ученики этой группы получают навык в тренажёре
    const url = `/api/teacher/groups/${g.id}/kit/extras/git/04`;
    assert.deepEqual((await call('GET', url)).data, { skills: [] });
    assert.equal((await call('PUT', url, { skills: ['git.flow'] })).status, 400, 'обязательный навык выбирать нечего: он в занятии всегда');
    assert.equal((await call('PUT', url, { skills: ['git.amend'] })).status, 400, 'навык другого урока не принимается');
    assert.deepEqual((await call('PUT', url, { skills: ['git.issues'] })).data, { skills: ['git.issues'] });
    assert.deepEqual((await call('GET', url)).data, { skills: ['git.issues'] });
    const after = (await call('GET', `/api/me/${token}/learn/skills`, undefined, stu)).data;
    const ids2 = after.lessons.flatMap((l) => l.skills.map((x) => x.id));
    assert.ok(ids2.includes('git.issues') && !ids2.includes('git.tag'), 'в «Моих навыках» появился только выбранный дополнительный навык');
    assert.equal(after.summary.total, ids.length + 1, 'счёт «подтверждено N из M» вырос на один навык');
    const other = (await call('POST', '/api/teacher/groups', { title: 'Соседняя-' + Math.random().toString(36).slice(2, 6), position: 'js/01', students: 'Беков Тимур' })).data;
    assert.deepEqual((await call('GET', `/api/teacher/groups/${other.id}/kit/extras/git/04`)).data, { skills: [] }, 'у другой группы выбор свой');
  } finally { learn._setPack(null); server.close(); }
});

test('презентация под группу: понятие прошлого урока группа не знает → в начале урока слайд из карточки навыка и вопрос, в «Составе урока» причина', async () => {
  const vm = await import('node:vm');
  const { call, server } = await startServer();
  try {
    learn._setPack(null); // настоящий пакет курса
    await call('POST', '/api/teacher/login', { password: 'secret' });
    const g = (await call('POST', '/api/teacher/groups', { title: 'Повторение-' + Math.random().toString(36).slice(2, 6), position: 'html/02', students: 'Асанова Алина\nБеков Тимур' })).data;
    const tokens = [];
    for (const st of g.students) tokens.push((await call('POST', `/api/teacher/students/${st.id}/report-link`, {})).data.token);
    const url = `/api/teacher/groups/${g.id}/kit/deck/html/02.js`;
    const run = async (path) => { const ctx = { window: {} }; vm.runInNewContext((await call('GET', path)).data, ctx, { timeout: 3000 }); return ctx.window; };
    const recall = (L) => [...L.slides].filter((x) => /^Вспомнить/.test(x.tag || '')); // копия: массив из другого контекста выполнения с обычным не сравнить

    // ответов учеников ещё нет. HTML #2 это первое занятие после ознакомительной недели: в группе могут быть новые люди,
    // поэтому основа повторяется всегда, по одному опорному слайду на навык. «Не знают» без данных движок не утверждает
    const plain = (await run(url)).LESSON;
    assert.equal(plain.plan.group, g.title);
    // 23.12: каркас HTML #2 объясняет сам (тема 1 «Скелет документа»), второй раз движок его не ставит
    assert.deepEqual(recall(plain).map((x) => [x.type, x.tag, x.section]), [['stage', 'Вспомнить', 'Элемент']]);
    assert.match(plain.plan.why[0], /Первое занятие после ознакомительной недели: в группе могут быть новые люди\. В начало поставлено повторение: «Элемент»\./);
    assert.equal(plain.plan.parts.reduce((a, p) => a + p.minutes, 0), 90);

    // оба ученика в тренировке ошиблись в вопросе «чем элемент отличается от тега»
    for (const t of tokens) assert.equal((await call('POST', `/api/me/${t}/learn/answer`, { item: 'start/01#el3', answer: 'не знаю' }, stu)).data.ok, false);
    await call('POST', '/api/teacher/login', { password: 'secret' });
    const L = (await run(url)).LESSON;
    assert.deepEqual(recall(L).map((x) => [x.type, x.tag, x.section]), [['stage', 'Вспомнить', 'Элемент'], ['quiz', 'Вспомнить', 'Элемент']], 'к опорному слайду «Элемента» добавлен его вопрос классу: сразу за ним');
    assert.deepEqual([L.slides[0].type, L.slides[1].tag, L.slides[2].tag], ['cover', 'Вспомнить', 'Вспомнить'], 'повторение стоит сразу после обложки, до нового материала');
    assert.equal(L.slides[1].title, '<em>Тег</em> и <em>элемент</em>: не одно и то же');
    assert.ok([...L.plan.why].some((w) => /«Элемент» знают 0% группы: в начало урока поставлено объяснение заново/.test(w)));
    assert.equal(L.plan.parts.reduce((a, p) => a + p.minutes, 0), 90, 'урок по-прежнему 90 минут');
    assert.ok(L.plan.parts[0].minutes <= 40 && L.plan.parts.at(-1).minutes >= 30, 'объяснение не больше 40 минут, практике не меньше 30');
    assert.ok(L.slides.length > plain.slides.length - 6 && typeof L.views === 'object', 'остальной урок на месте');
    // та же презентация без группы: знаний группы движок не знает
    assert.deepEqual(recall((await run('/api/kit/deck/html/02.js')).LESSON).map((x) => x.section), ['Элемент'], 'без группы: только повторение, которое ставится всегда');
    // один из двоих ответил верно на другое упражнение того же навыка: знает половина → только вопрос с обсуждением в парах
    assert.equal((await call('POST', `/api/me/${tokens[0]}/learn/answer`, { item: 'start/01#el2', answer: '<p>Привет</p>' }, stu)).data.ok, true);
    await call('POST', '/api/teacher/login', { password: 'secret' });
    const half = (await run(url)).LESSON;
    assert.deepEqual(recall(half).map((x) => [x.type, x.tag]), [['stage', 'Вспомнить'], ['quiz', 'Вспомнить: обсудите в парах']]);
    assert.ok([...half.plan.why].some((w) => /«Элемент» знают 50% группы: в начало поставлен вопрос с обсуждением в парах/.test(w)));
    assert.equal((await run(`/api/teacher/groups/${g.id}/kit/deck/html/99.js`)).LESSON_ACCESS.missing, true);
    assert.equal((await call('GET', '/api/teacher/groups/нет-такой/kit/deck/html/02.js')).status, 404);
    await call('POST', '/api/teacher/logout');
    assert.equal((await call('GET', url, undefined, stu)).status, 401, 'без входа преподавателя презентация группы не отдаётся');
  } finally { learn._setPack(null); server.close(); }
});

// 25.11 режим урока в тренажёре (docs/SCENARIOS.md). Новая группа на первом уроке: по коду со слайда «Тест» ученик открывает
// кабинет и проходит тест урока, после перерыва там же практика урока: сначала собрать код, потом написать.
// Группе урок ещё не отметили пройденным, а ученик уже работает: упражнения идущего урока сервер принимает.
test('режим урока: тест урока, после него практика урока по выученным навыкам; чужой и будущий урок не открывается', async () => {
  const { call, server } = await startServer();
  try {
    learn._setPack(null); // настоящий пакет курса
    await call('POST', '/api/teacher/login', { password: 'secret' });
    const g = (await call('POST', '/api/teacher/groups', { title: 'Новая-' + Math.random().toString(36).slice(2, 6), position: 'start/01', students: 'Асанова Алина\nБеков Тимур' })).data; // 27.11: «Старт» в программе групп, новая группа с него
    const token = (await call('POST', `/api/teacher/students/${g.students[0].id}/report-link`, {})).data.token;
    const api = `/api/me/${token}/learn`;
    // группа ничего не прошла: обычный тренажёр пуст, а режим первого урока открыт (он стоит в карте до её следующего урока)
    assert.equal((await call('GET', api, undefined, stu)).data.summary.total, 0);
    let d = (await call('GET', api + '?lesson=start/01', undefined, stu)).data;
    assert.deepEqual([d.lesson.id, d.lesson.name, d.lesson.stage, d.lesson.test.left === d.lesson.test.total], ['start/01', 'Старт #1', 'test', true]);
    assert.ok(d.lesson.test.total >= 9 && d.today.items.length === d.lesson.test.total, 'тест: не меньше одного упражнения на каждый из 9 навыков урока');
    assert.equal(new Set(d.today.items.map((i) => i.skill)).size, 9);
    assert.ok(d.today.items.every((i) => ['choice', 'multi', 'pairs', 'bug', 'order', 'gaps', 'indent'].includes(i.type)), 'в тесте быстрые виды: выбрать и собрать, писать код в тесте не нужно');
    assert.ok(!JSON.stringify(d).includes('"correct"') && !JSON.stringify(d).includes('"accept"'), 'ответов в данных для ученика нет');
    // урок на старой презентации и урок дальше следующего в этом режиме не открываются
    assert.equal((await call('GET', api + '?lesson=html/01', undefined, stu)).status, 404, 'у HTML #1 тест открывается по ссылке урока');
    assert.equal((await call('GET', api + '?lesson=js/77', undefined, stu)).status, 404);
    assert.equal((await call('POST', api + '/answer', { item: 'start/01#t3', answer: 'x' }, stu)).status, 403, 'вне режима урока упражнения непройденного урока не принимаются');

    // ученик отвечает на тест: первое упражнение неверно, остальные как попало (неверно): так видно повтор после теста
    const first = d.today.items[0], inTest = new Set(d.today.items.map((i) => i.id));
    const a1 = (await call('POST', api + '/answer', { item: first.id, answer: 'не знаю', lesson: 'start/01' }, stu)).data;
    assert.deepEqual([a1.ok, a1.lesson.stage, a1.lesson.test.left, a1.today.items.length], [false, 'test', d.lesson.test.total - 1, d.lesson.test.total - 1]);
    assert.ok(!a1.today.items.some((i) => i.id === first.id), 'упражнение теста задаётся один раз: первая попытка и идёт в навыки');
    let last = a1;
    for (const it of a1.today.items) last = (await call('POST', api + '/answer', { item: it.id, answer: 'не знаю', lesson: 'start/01' }, stu)).data;
    assert.deepEqual([last.lesson.stage, last.lesson.test.left, last.lesson.test.right], ['practice', 0, 0], 'тест отвечен: дальше практика урока');
    assert.equal(last.lesson.practice.total, 13, 'практика первого занятия: 13 упражнений «собрать», код не пишут');

    // практика: сначала повтор того, что не получилось в тесте, потом собрать, потом написать
    d = (await call('GET', api + '?lesson=start/01', undefined, stu)).data;
    const whys = d.today.items.map((i) => i.why);
    assert.deepEqual([...new Set(whys)], ['разберём ещё раз', 'собрать', 'ещё раз'], 'первое занятие: код не пишут, только собирают; повтор после ошибки назван мягко; в конце ещё раз то, что собирали в тесте с ошибкой');
    assert.ok(d.today.items.every((i) => i.type !== 'write'), 'на первом занятии код не пишут');
    const P = await learn.pack(), fresh = d.today.items.filter((i) => i.why === 'собрать');
    assert.ok(fresh.length && fresh.every((i) => ['order', 'gaps', 'indent'].includes(i.type) && !inTest.has(i.id)), 'собирают то, чего в тесте не было');
    assert.ok(d.today.items.filter((i) => i.why === 'ещё раз').every((i) => inTest.has(i.id)));
    const places = fresh.map((i) => P.lessons['start/01'].skills.indexOf(i.skill));
    assert.deepEqual(places, [...places].sort((x, y) => x - y), 'внутри ступени порядок навыков урока');
    assert.ok(d.today.items.filter((i) => i.type === 'write').every((i) => !/meta|VS Code/i.test(JSON.stringify(i))), 'в практике первого урока нет редактора и каркаса документа');
    // верный ответ убирает упражнение из набора; ошибка возвращает его в конец («ещё раз»), вторая ошибка откладывает на другой день
    const [one, two] = fresh.filter((i) => i.type === 'order');
    const ok = (await call('POST', api + '/answer', { item: one.id, answer: P.items[one.id].lines, lesson: 'start/01' }, stu)).data;
    assert.deepEqual([ok.ok, ok.lesson.practice.solved, ok.today.items.some((i) => i.id === one.id)], [true, 1, false]);
    const wrong = [...P.items[two.id].lines].reverse();
    const miss = (await call('POST', api + '/answer', { item: two.id, answer: wrong, lesson: 'start/01' }, stu)).data;
    const back = miss.today.items.findIndex((i) => i.id === two.id);
    assert.deepEqual([miss.ok, miss.today.items[back].why, back > miss.today.items.map((i) => i.why).lastIndexOf('написать')], [false, 'ещё раз', true], 'ошибка: упражнение вернётся в конце, после всех новых');
    const twice = (await call('POST', api + '/answer', { item: two.id, answer: wrong, lesson: 'start/01' }, stu)).data;
    assert.ok(!twice.today.items.some((i) => i.id === two.id), 'две ошибки за день: упражнение отложено, ученик не застревает');
    // ученик начал урок: его навыки сразу видны в «Навыках» и принимаются обычной тренировкой
    const sk = (await call('GET', api + '/skills', undefined, stu)).data;
    assert.deepEqual([sk.lessons.map((l) => l.id), sk.summary.total], [['start/01'], 9]);
    assert.equal((await call('POST', api + '/answer', { item: 'start/01#t3', answer: 'x' }, stu)).status, 200);
    // второй ученик группы теста не открывал: у него всё по-прежнему закрыто
    const other = (await call('POST', `/api/teacher/students/${g.students[1].id}/report-link`, {})).data.token;
    assert.equal((await call('GET', `/api/me/${other}/learn/skills`, undefined, stu)).data.summary.total, 0);
  } finally { learn._setPack(null); server.close(); }
});

// 30.11 (SPEC.md §7.28): цель недели «4 дня из 7» — день урока, на котором ученик был, тоже день занятий
test('неделя занятий: урок во вторник и тренировка в среду — два дня из четырёх', async () => {
  const { call, server } = await startServer();
  try {
    const { token, me } = await setup(call);
    const wed = Date.parse('2026-12-02T06:00:00Z'); // среда, 12:00 в Бишкеке
    await (await getDb()).run('INSERT INTO attendance (meeting_id, name_key, full_name, device, first_seen, last_seen, student_id) VALUES (?, ?, ?, ?, ?, ?, ?)',
      ['m-week-' + me.id, 'k-' + me.id, 'Асанова Алина', null, wed - DAY, wed - DAY, me.id]);
    const before = (await learn.home(token, {}, wed)).game.week;
    assert.deepEqual(before.days, [false, true, false, false, false, false, false], 'урок во вторник засчитан');
    const it = (await learn.home(token, {}, wed)).today.items[0];
    await learn.answer(token, { item: it.id, answer: it.options[0] }, wed);
    const w = (await learn.home(token, {}, wed)).game.week;
    assert.deepEqual(w.days, [false, true, true, false, false, false, false]);
    assert.deepEqual({ goal: w.goal, done: w.done, weeks: w.weeks }, { goal: 4, done: 2, weeks: 0 });
  } finally { server.close(); }
});
