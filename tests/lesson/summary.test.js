// Сводка «ученик на уроке» и личная страница ученика и родителя (запрос преподавателя 15.11):
// присутствие + голосования + «сам» + практика + тест одной строкой с выводом; по ссылке — только этот ученик, без кодов и телефонов.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startServer } from './helpers.js';
import * as att from '../../server/services/attendance.js';
import * as polls from '../../server/services/polls.js';
import { lessonPlan } from '../../server/services/pace.js';
import { getDb } from '../../server/db.js';

const SCHOOL = '77.88.1.10';

test('сводка урока: был и всё хорошо / ошибался на вопросах / не был, но прошёл урок сам; личная ссылка — только свои данные', async () => {
  const { call, server } = await startServer();
  const base = `http://localhost:${server.address().port}`;
  try {
    await call('POST', '/api/teacher/login', { password: 'secret' });
    const g = (await call('POST', '/api/teacher/groups', { title: 'Сводка 15', students: 'Асанова Алина\nБеков Тимур\nИванова Айпери', position: 'js/14' })).data;
    const by = Object.fromEntries(g.students.map((s, k) => [s.lastName, { s, dev: 'sd' + k }]));
    const code = (await call('POST', '/api/live/create', { lesson: 'js/14', group: g.id })).data.code;
    await call('POST', `/api/live/${code}/go`, { state: { slide: 0 } }, { 'x-real-ip': SCHOOL });
    const db = await getDb();
    const m = await db.get('SELECT * FROM class_meetings WHERE room_code = ?', [code]);
    const t0 = Number(m.started_at);
    // Асанова и Беков на уроке, Иванова — нет
    for (const who of ['Асанова', 'Беков']) await att.beat(code, { device: by[who].dev, pin: by[who].s.pin, visible: true }, SCHOOL, t0 + 1000);
    const q = lessonPlan('js/14').slides.find((x) => x.type === 'quiz').i;
    await polls.start(code, { slide: q, correct: 0, seconds: 60 }, t0 + 2000);
    await polls.answer(code, { device: by['Асанова'].dev, slide: q, choice: 0 }, t0 + 5000);
    await polls.answer(code, { device: by['Беков'].dev, slide: q, choice: 2 }, t0 + 6000);
    await polls.close(code, { slide: q, force: true }, t0 + 20_000);
    // «сам» и практика — у Асановой
    await db.run('INSERT INTO self_answers (id, room_code, student_id, lesson_id, slide, kind, item, text, at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)', ['sa1', code, by['Асанова'].s.id, 'js/14', 3, 'guess', '', 'мой вариант', t0 + 30_000]);
    await db.run(`INSERT INTO practice_attempts (id, who, group_id, meeting_id, student_id, lesson_id, part, done, total, ok_steps, first_bad, notes, files_hash, at) VALUES ('pa1', ?, ?, ?, ?, 'js/14', 'joint', 5, 5, '[]', NULL, 0, 'h', ?)`, ['s:' + by['Асанова'].s.id, g.id, m.id, by['Асанова'].s.id, t0 + 40_000]);
    await call('POST', `/api/live/${code}/stop`, {});
    await db.run('UPDATE class_meetings SET started_at = started_at - 1200000 WHERE id = ?', [m.id]); await db.run('UPDATE attendance SET first_seen = first_seen - 1200000 WHERE meeting_id = ?', [m.id]); // урок шёл 20 минут: короче 15 не занятие (27.12)
    // тест после урока: Асанова и Иванова (не была — прошла сама) — на 100%
    for (const who of ['Асанова', 'Иванова']) {
      await call('POST', `/api/live/${code}/beat`, { device: by[who].dev, pin: by[who].s.pin, visible: true }); // устройство узнаёт ученика
      const t = (await call('POST', '/api/lesson/start', { lessonId: 'js/14', g: code, device: by[who].dev })).data.token;
      const s = (await call('GET', '/api/lesson/state', undefined, { 'x-attempt-token': t })).data;
      const pick = { q1: 'null', q2: 'NodeList' };
      for (const qq of s.questions) {
        const choice = qq.id === 'q3' ? ['forEach', 'length'].map((x) => qq.options.indexOf(x)) : [qq.options.indexOf(pick[qq.id])];
        await call('PUT', '/api/lesson/answer', { id: qq.id, choice }, { 'x-attempt-token': t });
      }
      await call('POST', '/api/lesson/finish', undefined, { 'x-attempt-token': t });
    }

    const sum = (await call('GET', `/api/teacher/lessons/js/14/summary?group=${g.id}`)).data;
    const row = (who) => sum.rows.find((r) => r.id === by[who].s.id);
    const A = row('Асанова'), B = row('Беков'), I = row('Иванова');
    assert.equal(A.att.status !== 'absent', true); assert.equal(A.polls.right, 1); assert.equal(A.self.count, 1); assert.equal(A.practice.joint.done, 5); assert.equal(A.test.passed, true);
    assert.equal(A.signals[0].text, 'всё хорошо');
    assert.ok(B.signals.some((x) => /на вопросах урока верно 0 из 1/.test(x.text)), 'Беков ошибся на вопросе');
    assert.ok(B.signals.some((x) => /тест после урока не проходил/.test(x.text)));
    assert.equal(I.att.status, 'absent'); assert.ok(I.signals.some((x) => x.text === 'не был, но прошёл урок сам'));
    assert.equal(sum.rows[sum.rows.length - 1].id, A.id, 'сначала те, кому нужно внимание');

    // страница ученика: все уроки — та же сводка
    const rep = (await call('GET', `/api/teacher/students/${by['Асанова'].s.id}/report`)).data;
    assert.equal(rep.byLesson[0].lessonId, 'js/14'); assert.equal(rep.byLesson[0].test.passed, true); assert.equal(rep.byLesson[0].polls.right, 1);

    // личная ссылка: создаётся, открывается без входа, только свои данные
    const link = (await call('POST', `/api/teacher/students/${by['Асанова'].s.id}/report-link`, {})).data;
    assert.match(link.path, /^\/me\/\?k=[A-Za-z0-9_-]{22}$/);
    const k = link.path.split('k=')[1];
    const me = await (await fetch(`${base}/api/me/${k}`)).json();
    assert.equal(me.name, 'Асанова Алина'); assert.equal(me.lessons.length, 1); assert.equal(me.lessons[0].test.passed, true);
    assert.equal(me.lessons[0].answers[0].path, 'A');
    const raw = JSON.stringify(me);
    for (const bad of ['Беков', 'Иванова', by['Асанова'].s.pin, SCHOOL, 'evidence', 'phone']) assert.ok(!raw.includes(bad), 'лишнего нет: ' + bad);
    // та же ссылка при повторном запросе; «новая» — старая перестаёт работать
    assert.equal((await call('POST', `/api/teacher/students/${by['Асанова'].s.id}/report-link`, {})).data.path, link.path);
    await call('POST', `/api/teacher/students/${by['Асанова'].s.id}/report-link`, { renew: true });
    assert.equal((await fetch(`${base}/api/me/${k}`)).status, 404);
    assert.equal((await fetch(`${base}/api/me/AAAAAAAAAAAAAAAAAAAAAA`)).status, 404);
    // «новая ссылка» закрывает все входы ученика (24.11, docs/UX.md §5ю): его устройства забыты — потерянный телефон не получит новую ссылку ни на уроке, ни на странице входа
    assert.equal((await call('GET', `/api/live/${code}/poll/my?device=${by['Асанова'].dev}`)).data.reportPath || '', '', 'после новой ссылки устройство не узнаётся');
    // ученик снова вводит код на уроке — и узнаёт свою (уже новую) ссылку из «Моих ответов»
    await call('POST', `/api/live/${code}/beat`, { device: by['Асанова'].dev, pin: by['Асанова'].s.pin, visible: true });
    const my = (await call('GET', `/api/live/${code}/poll/my?device=${by['Асанова'].dev}`)).data;
    assert.match(my.reportPath || '', /^\/me\/\?k=/);
    assert.notEqual(my.reportPath, link.path, 'ссылка уже новая');
  } finally { server.close(); }
});
