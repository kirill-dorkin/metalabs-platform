// Кабинет ученика (23.11, docs/TZ.md часть 2): по личной ссылке — следующий урок, мои уроки (повторить, запись, тест, ДЗ), сдать ДЗ, «Не смогу быть»
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startServer, takeTest } from './helpers.js';
import { getDb } from '../../server/db.js';
import { hhmm } from '../../server/services/attendance.js';

async function setup(call) {
  await call('POST', '/api/teacher/login', { password: 'secret' });
  const g = (await call('POST', '/api/teacher/groups', { title: 'Кабинет-' + Math.random().toString(36).slice(2, 6), position: 'js/14', students: 'Асанова Алина\nБеков Тимур' })).data;
  // пары каждый день в это же время + 3 часа — следующий урок всегда впереди
  await call('PUT', `/api/teacher/groups/${g.id}/schedule`, { schedule: [1, 2, 3, 4, 5, 6, 7].map((d) => ({ d, t: hhmm(Date.now() + 3 * 3600_000) })) });
  const db = await getDb();
  await db.run('UPDATE group_lessons SET at = ? WHERE group_id = ?', [Date.now() - 10 * 864e5, g.id]);
  const room = (await call('POST', '/api/live/create', { lesson: 'js/14', group: g.id })).data;
  const st = Date.now() - 26 * 3600_000;
  await db.run('INSERT INTO class_meetings (id, room_code, group_id, lesson_id, started_at, ended_at, last_teacher_at) VALUES (?, ?, ?, ?, ?, ?, ?)', ['cab-' + g.id, room.code, g.id, 'js/14', st, st + 80 * 60_000, st + 80 * 60_000]);
  await call('POST', `/api/teacher/groups/${g.id}/lessons/js/14/recording`, { part: 1, url: 'https://youtu.be/AAAAAAAAAAA' });
  const link = (await call('POST', `/api/teacher/students/${g.students[0].id}/report-link`, {})).data;
  await call('POST', '/api/teacher/logout');
  return { g, token: link.token, room };
}

test('кабинет: следующий урок по плану, пройденный урок — повторить, запись, тест, ДЗ; профиль', async () => {
  const { call, server } = await startServer();
  try {
    const { g, token } = await setup(call);
    const r = await call('GET', `/api/me/${token}/cabinet`, undefined, { cookie: '' });
    assert.equal(r.status, 200);
    const c = r.data;
    assert.equal(c.student.name, 'Асанова Алина'); assert.equal(c.student.group, g.title);
    assert.equal(c.next.lessonId, 'js/15', 'следующий — по программе');
    assert.ok(c.next.at > Date.now(), 'время — по плану занятий');
    const l = c.lessons.find((x) => x.lessonId === 'js/14');
    assert.ok(l, 'пройденный урок в «Моих уроках»');
    assert.match(l.repeat, /^\/js\/14\/\?live=/, 'повторить — ссылка урока в режиме «сам»');
    assert.deepEqual(l.recording, ['https://www.youtube.com/watch?v=AAAAAAAAAAA']);
    assert.match(l.test, /^\/quiz\/\?lesson=js\/14&g=.*&me=1$/, 'тест — ссылка');
    assert.equal(typeof l.homework.total, 'number', 'ДЗ — шаги');
    assert.equal(l.homework.done, 0);
    // «как прошёл урок» приходит этим же ответом: кабинету хватает одного запроса (24.11, docs/UX.md §5щ)
    assert.ok(Array.isArray(l.signals) && 'polls' in l, 'у урока — вопросы на уроке и вывод');
    assert.equal((await call('GET', '/api/me/not-a-token-at-all-xxxx/cabinet')).status, 404);
  } finally { server.close(); }
});

test('кабинет: «Не смогу быть» на следующий урок — учитель видит причину', async () => {
  const { call, server } = await startServer();
  try {
    const { g, token } = await setup(call);
    const r = await call('POST', `/api/me/${token}/excuse`, { reason: 'Заболел', device: 'cab-dev-1' }, { cookie: '' });
    assert.equal(r.status, 200, JSON.stringify(r.data));
    const db = await getDb();
    const ex = await db.get('SELECT reason, student_id FROM attendance_excuses WHERE student_id = ?', [g.students[0].id]);
    assert.equal(ex.reason, 'Заболел');
    assert.equal((await call('POST', `/api/me/${token}/excuse`, { reason: '', device: 'cab-dev-1' }, { cookie: '' })).status, 400, 'без причины — нельзя');
    assert.match((await call('POST', `/api/me/${token}/excuse`, { reason: 'ДР', device: 'cab-dev-1' }, { cookie: '' })).data.error, /слишком короткая/, '02.01: поле заполнено, сказано, что не так');
  } finally { server.close(); }
});

test('кабинет: сдать ДЗ — автопроверка, попытка записана за учеником', async () => {
  const { call, server } = await startServer();
  try {
    const { g, token } = await setup(call);
    // 22.12: домашнее задание — после теста урока на все верные ответы (SPEC.md §7.35)
    assert.equal((await call('POST', `/api/me/${token}/practice/js/14/homework`, { files: { 'script.js': 'x' } }, { cookie: '' })).status, 403, 'до теста ДЗ не проверяется');
    await takeTest(call, token, 3);
    const r = await call('POST', `/api/me/${token}/practice/js/14/homework`, { files: { 'script.js': 'console.log(1)', 'index.html': '<script src="script.js"></script>' } }, { cookie: '' });
    assert.equal(r.status, 200, JSON.stringify(r.data));
    assert.ok(Array.isArray(r.data.steps), 'шаги проверки');
    const db = await getDb();
    const a = await db.get("SELECT student_id FROM practice_attempts WHERE lesson_id = 'js/14' AND part = 'homework' ORDER BY at DESC LIMIT 1");
    assert.equal(a.student_id, g.students[0].id, 'попытка — за этим учеником');
    // страница урока: у урока — все виды практики, что у него есть (совместная, самостоятельная, домашняя), каждый сдаётся тем же путём
    const parts = (await call('GET', `/api/me/${token}/cabinet`, undefined, { cookie: '' })).data.lessons.find((l) => l.lessonId === 'js/14').parts;
    assert.ok(parts.some((p) => p.part === 'homework') && parts.every((p) => ['joint', 'solo', 'homework'].includes(p.part) && p.total > 0 && typeof p.done === 'number' && p.task.endsWith('p=' + p.part)), 'виды практики урока: ' + JSON.stringify(parts));
    // другой вид практики сервер принимает тем же адресом; сразу после проверки домашней — просит подождать 30 с (пауза между проверками одного ученика)
    for (const p of parts.filter((x) => x.part !== 'homework')) {
      const r2 = await call('POST', `/api/me/${token}/practice/js/14/${p.part}`, { files: { 'script.js': 'console.log(1)', 'index.html': '<script src="script.js"></script>' } }, { cookie: '' });
      assert.ok(r2.status === 200 || r2.data.reason === 'wait', p.part + ': ' + JSON.stringify(r2.data));
    }
  } finally { server.close(); }
});

// Дни подряд (docs/UX.md §5а2, docs/SCENARIOS.md «Главная ученика: дни подряд и путь к цели»)
test('кабинет: дни подряд — второй вход за день не считается, следующий день плюс один, один пропущенный день не обнуляет, два обнуляют; просмотр преподавателем не считается', async () => {
  const { call, server } = await startServer();
  try {
    const { token } = await setup(call);
    const { cabinet } = await import('../../server/services/cabinet.js');
    // полдень по Бишкеку (06:00 по Гринвичу), а не «сейчас»: в 23:59 «второй вход через минуту» был уже следующим днём (GitHub, 02.12)
    const DAY = 864e5, t0 = Math.floor(Date.now() / DAY) * DAY + 6 * 3600e3;
    const days = async (now, opts) => (await cabinet(token, now, opts)).streak;
    assert.equal((await call('GET', `/api/me/${token}/cabinet?look=1`, undefined, { cookie: '' })).data.streak, 0, 'преподаватель посмотрел кабинет (адрес с look=1): счёт ученика не начался');
    assert.equal((await (await getDb()).get('SELECT visit_day FROM students WHERE report_token = ?', [token])).visit_day, null, 'просмотр ничего не записал');
    assert.equal(await days(t0), 1, 'первый вход');
    assert.equal(await days(t0 + 60_000), 1, 'второй вход в тот же день');
    assert.equal(await days(t0 + DAY), 2, 'на следующий день');
    assert.equal(await days(t0 + 2 * DAY, { visit: false }), 2, 'просмотр на третий день показывает живой счёт, но не продлевает его');
    assert.equal(await days(t0 + 2 * DAY), 3, 'сам ученик на третий день');
    assert.equal(await days(t0 + 4 * DAY), 4, 'пропустил один день (уроки идут через день): счёт продолжается');
    assert.equal(await days(t0 + 6 * DAY, { visit: false }), 4, 'просмотр через день после входа: счёт ещё жив');
    assert.equal(await days(t0 + 7 * DAY), 1, 'пропустил два дня подряд: счёт заново');
    assert.equal(await days(t0 + 10 * DAY, { visit: false }), 0, 'просмотр спустя дни: счёт оборван, показывать нечего');
  } finally { server.close(); }
});

// Путь к цели (docs/UX.md §5а2): кабинет получает блоки курса и ступень заработка каждого блока
test('кабинет: блоки курса для пути к цели — четыре блока по порядку, у каждого направления и счёт уроков; ступени заработка привязаны к блокам', async () => {
  const { call, server } = await startServer();
  try {
    const { token } = await setup(call);
    const c = (await call('GET', `/api/me/${token}/cabinet`, undefined, { cookie: '' })).data;
    assert.deepEqual(c.blocks.map((b) => [b.id, b.n, b.title]), [['b1', 1, 'Вёрстка и Git'], ['b2', 2, 'JavaScript и TypeScript'], ['b3', 3, 'React'], ['b4', 4, 'Node.js и NestJS']]);
    assert.deepEqual(c.blocks.map((b) => b.tracks), [['start', 'html', 'git'], ['js', 'ts'], ['react'], ['node', 'nest']], 'вводные «Старт» в счёте курса (27.11)');
    assert.equal(c.blocks.reduce((s, b) => s + b.total, 0), c.house.lessonsTotal, 'уроков в блоках столько же, сколько в курсе');
    assert.equal(c.blocks.reduce((s, b) => s + b.done, 0), c.house.lessonsDone, 'пройдено в блоках столько же, сколько у группы');
    // у главы «Пути» — картинка цели на конец блока: этап растёт от блока к блоку, к концу курса картинка готова
    const ends = c.blocks.map((b) => b.stageEnd);
    assert.ok(ends.every((n, i) => Number.isInteger(n) && n > (i ? ends[i - 1] : 2)) && ends.at(-1) === c.house.of, 'stageEnd по блокам: ' + ends.join(', '));
    assert.ok(c.blocks[0].done === c.blocks[0].total && c.blocks[1].done > 0 && c.blocks[1].done < c.blocks[1].total && c.blocks[2].done === 0, 'группа на JavaScript: первый блок пройден, второй идёт, третий впереди');
    assert.deepEqual(c.income.rungs.map((r) => r.block), ['b1', 'b2', 'b3', 'b4', null, null], 'первые четыре ступени — после блоков, две последние — после курса');
    assert.ok(c.lessons.every((l) => c.blocks.some((b) => b.tracks.includes(l.lessonId.split('/')[0]))), 'каждый урок относится к какому-то блоку');
    // «Расписание» на главной: ближайшие занятия группы по порядку, первое — оно же «следующий урок», дальше уроки идут по программе
    assert.ok(c.upcoming.length >= 2 && c.upcoming.length <= 4 && c.upcoming.every((x, i) => !i || x.at > c.upcoming[i - 1].at), 'ближайшие занятия по возрастанию времени');
    assert.deepEqual([c.upcoming[0].at, c.upcoming[0].lessonId], [c.next.at, c.next.lessonId], 'первое занятие — следующий урок');
    assert.deepEqual(c.upcoming.slice(0, 2).map((x) => x.name), ['JavaScript #15', 'JavaScript #16'], 'уроки занятий — по программе');
    // страница «Путь»: вся программа по порядку, у каждого урока название и отметка «пройден группой»
    assert.deepEqual(c.blocks.map((b) => b.lessons.length), c.blocks.map((b) => b.total), 'в блоке перечислены все его уроки');
    assert.deepEqual(c.blocks.map((b) => b.lessons.filter((l) => l.done).length), c.blocks.map((b) => b.done), 'пройденных уроков столько же, сколько в счёте блока');
    assert.deepEqual([c.blocks[0].lessons[0].id, c.blocks[1].lessons[0].name, c.blocks[3].lessons.at(-1).id.split('/')[0]], ['start/01', 'JavaScript #1', 'nest'], 'порядок программы: от вводного «Старт #1» до NestJS');
    assert.ok(c.blocks.every((b) => b.lessons.every((l) => l.title && !/^[A-Za-z&. ]+ #\d+\./.test(l.title))), 'у урока тема без повтора «JavaScript #14.»');
  } finally { server.close(); }
});

// 02.12, Кирилл по снимкам «Урок открывается по ссылке от преподавателя» и страницы урока: «чтобы автоматически код группы, всё как надо
// было… чтобы ученик мог спокойно сдать дз». Урок, пройденный до платформы (своих данных у ученика нет): презентация и тест с кодом группы,
// домашнее задание сдаётся, и страница урока видит, что сдано и какие шаги
// 22.12, проход глазами ученика: новичок в идущей группе видел уроки до своего прихода «Пройден» и «7 из 88 уроков пройдено».
// Уроки группы до его прихода — «до вас»: не его счёт; счёт группы (done) остаётся для места в программе и «Группа прошла …»
test('кабинет: новичок в идущей группе — уроки до его прихода «до вас», в его счёт «пройдено» не идут', async () => {
  const { call, server } = await startServer();
  try {
    const { g, token } = await setup(call);
    const db = await getDb(), DAY = 864e5;
    await db.run('UPDATE study_groups SET created_at = ? WHERE id = ?', [Date.now() - 20 * DAY, g.id]);
    await db.run('UPDATE students SET created_at = ? WHERE group_id = ?', [Date.now() - 20 * DAY, g.id]);
    await call('POST', '/api/teacher/login', { password: 'secret' });
    const added = (await call('POST', `/api/teacher/groups/${g.id}/students`, { students: 'Новиков Никита' })).data;
    const nik = added.students.find((s) => s.name === 'Новиков Никита' || /Новиков/.test(s.fullName || s.name || ''));
    const nikToken = (await call('POST', `/api/teacher/students/${nik.id}/report-link`, {})).data.token;
    const cab = async (t) => (await call('GET', `/api/me/${t}/cabinet`, undefined, { cookie: '' })).data;
    let c = await cab(nikToken);
    const all = c.blocks.flatMap((b) => b.lessons);
    assert.ok(c.house.lessonsDone > 0, 'группа уроки прошла');
    assert.equal(c.house.lessonsMine, 0, 'у новичка своих пройденных уроков нет');
    assert.ok(all.filter((l) => l.done).every((l) => l.before), 'все пройденные группой уроки — до него');
    assert.deepEqual(c.blocks.map((b) => b.mine), c.blocks.map(() => 0), 'и в счёте блоков');
    // урок, пройденный после его прихода, — его
    await call('POST', `/api/teacher/groups/${g.id}/program`, { done: 'js/15' });
    c = await cab(nikToken);
    assert.equal(c.house.lessonsMine, 1);
    assert.ok(!c.blocks.flatMap((b) => b.lessons).find((l) => l.id === 'js/15').before);
    // ученик, который в группе с начала: всё пройденное группой — его, кроме пропущенного урока (js/14), пока не сдан его тест (02.01)
    const a = await cab(token);
    assert.equal(a.house.lessonsMine, a.house.lessonsDone - 1);
    assert.ok(!a.blocks.flatMap((b) => b.lessons).some((l) => l.before));
  } finally { server.close(); }
});

test('кабинет: урок, пройденный до платформы, открывается с кодом группы; сданное домашнее задание видно на странице урока', async () => {
  const fs = await import('node:fs');
  const { call, server } = await startServer();
  try {
    await call('POST', '/api/teacher/login', { password: 'secret' });
    const g = (await call('POST', '/api/teacher/groups', { title: 'До платформы-' + Math.random().toString(36).slice(2, 6), position: 'html/09', students: 'Асанова Алина' })).data;
    const token = (await call('POST', `/api/teacher/students/${g.students[0].id}/report-link`, {})).data.token;
    const c = (await call('GET', `/api/me/${token}/cabinet`, undefined, { cookie: '' })).data;
    assert.equal(c.lessons.find((l) => l.lessonId === 'html/03'), undefined, 'своих данных по уроку у ученика нет: урок прошёл до платформы');
    const info = c.blocks.flatMap((b) => b.lessons).find((l) => l.id === 'html/03');
    assert.match(info.path, /^\/html\/03\/\?live=[a-z0-9]{4,12}$/, 'презентация с кодом группы, а не голый адрес урока');
    assert.match(info.test, /^\/quiz\/\?lesson=html\/03&g=[a-z0-9]{4,12}&me=1$/, 'тест урока с кодом группы (и ключом кабинета: без кода ученика)');
    assert.match(c.blocks.flatMap((b) => b.lessons).find((l) => l.id === 'html/12').path, /\/open\/html\/12$/, 'урок впереди: открыт для самостоятельного просмотра (21.12, все презентации открыты)');
    assert.deepEqual((await call('GET', `/api/me/${token}/practice/html/03`, undefined, { cookie: '' })).data, { parts: {} }, 'ещё ничего не сдано');
    const dir = 'course/html/03/teacher/homework-solution', files = Object.fromEntries(fs.readdirSync(dir).map((f) => [f, fs.readFileSync(`${dir}/${f}`, 'utf8')]));
    const r = await call('POST', `/api/me/${token}/practice/html/03/homework`, { files }, { cookie: '' });
    assert.equal(r.status, 200, 'домашнее задание урока до платформы принято');
    const got = (await call('GET', `/api/me/${token}/practice/html/03`, undefined, { cookie: '' })).data.parts.homework;
    assert.ok(got.done > 0 && got.done === got.total && got.okSteps.length === got.done, 'страница урока видит сданное: шаги и какие именно');
  } finally { server.close(); }
});

// 24.12, Кирилл: «у меня ученик зашел, но у него отображается 0 уроков пройдено, хотя он ууже 10 уурок по js». Новая база (23.12):
// группу завели вчера с местом в программе, учеников ставят сегодня. Уроков на платформе группа ещё не вела — ученик не новичок
test('кабинет: группа заведена с местом в программе и ещё не вела уроков на платформе — поставленный через сутки ученик видит пройденное группой', async () => {
  const { call, server } = await startServer();
  try {
    await call('POST', '/api/teacher/login', { password: 'secret' });
    const g = (await call('POST', '/api/manager/groups', { title: '15 группа', position: 'js/10' })).data;
    const db = await getDb(), DAY = 864e5;
    await db.run('UPDATE study_groups SET created_at = ? WHERE id = ?', [Date.now() - 2 * DAY, g.id]);
    await db.run('UPDATE group_lessons SET at = ? WHERE group_id = ?', [Date.now() - 2 * DAY, g.id]); // место в программе поставили при заведении
    const added = (await call('POST', `/api/teacher/groups/${g.id}/students`, { students: 'Асанов Бакыт' })).data;
    const st = added.students.find((s) => /Асанов/.test(s.fullName || s.name || ''));
    const token = (await call('POST', `/api/teacher/students/${st.id}/report-link`, {})).data.token;
    const c = (await call('GET', `/api/me/${token}/cabinet`, undefined, { cookie: '' })).data;
    assert.ok(c.house.lessonsDone >= 9, 'группа на 10-м уроке JS');
    assert.equal(c.house.lessonsMine, c.house.lessonsDone, 'не «0 уроков пройдено»');
  } finally { server.close(); }
});

// 02.01: помощники в роли учеников. «Путь» писал «Всё сделано», пока самостоятельное не сдано; пропущенный урок стоял в «пройдено»;
// отправленное «Не смогу быть» забывалось при переходе в другой раздел; «Записи нет» от учителя до ученика не доходило
test('кабинет: шаги урока как в «Заданиях», пропуск не «пройден», причина пропуска помнится, «записи нет» известна', async () => {
  const { call, server } = await startServer();
  try {
    const { g, token } = await setup(call);
    (await import('../../server/services/work.js')).setWorkSince(0);
    await (await getDb()).run('UPDATE students SET created_at = 1 WHERE group_id = ?', [g.id]);
    const get = async () => (await call('GET', `/api/me/${token}/cabinet`, undefined, { cookie: '' })).data;
    let c = await get(), l = c.lessons.find((x) => x.lessonId === 'js/14');
    assert.equal(l.att.status, 'absent');
    assert.equal(c.house.lessonsMine, c.house.lessonsDone - 1, 'пропущенный урок засчитается после теста');
    assert.equal(l.noRecording, undefined);
    assert.equal(c.next.excuse, undefined);
    const db = await getDb(), [st] = g.students;
    const pass = (id, percent) => db.run("INSERT INTO quiz_attempts (id, lesson_id, token, full_name, name_key, status, created_at, layout, answers, percent, result, student_id, group_id) VALUES (?, 'js/14', ?, 'x', 'x', 'done', ?, '[]', '{}', ?, '{\"items\":[]}', ?, ?)", [id + g.id, id + g.id, Date.now(), percent, st.id, g.id]);
    await pass('p75', 75);
    c = await get(); l = c.lessons.find((x) => x.lessonId === 'js/14');
    assert.deepEqual([l.steps.lesson, l.steps.test, l.steps.joint, l.steps.hw], [1, 0, 0, 0], 'домашнее закрыто, пока тест не на все верно: шаг «тест» остался');
    assert.equal(c.house.lessonsMine, c.house.lessonsDone, 'сдал тест: урок засчитан');
    await pass('p100', 100);
    l = (await get()).lessons.find((x) => x.lessonId === 'js/14');
    assert.deepEqual([l.steps.test, l.steps.joint], [1, 0], 'самостоятельное не сдано: «Всё сделано» рано');
    // причина
    await call('POST', `/api/me/${token}/excuse`, { reason: 'Заболел', device: 'cab-dev-9' }, { cookie: '' });
    assert.equal((await get()).next.excuse, 'Заболел');
    // запись
    await db.run("DELETE FROM lesson_recordings WHERE group_id = ?", [g.id]);
    await (await import('../../server/services/recordings.js')).markNone(g.id, 'js/14');
    assert.equal((await get()).lessons.find((x) => x.lessonId === 'js/14').noRecording, true);
  } finally { server.close(); }
});
