// «Система тупая» (15.11, вкладка «Успеваемость» группы 15): нужно внимание — 26, уроки пройдены — 0%, присутствие — «—», темп 0,5.
// Причины: (1) ученик был на уроке по фамилии и имени (анкета ещё не заполнена), а в список попал позже — по анкете:
// занятия и тесты не засчитывались; (2) ученику, пришедшему в группу позже, засчитывались долги за уроки до него;
// (3) темп делился на 4 недели, хотя платформой пользуются меньше недели, расписание не учитывалось.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startServer } from './helpers.js';
import * as att from '../../server/services/attendance.js';
import { getDb } from '../../server/db.js';

const MIN = 60_000, DAY = 864e5;

async function passTest(call, lessonId, code, device, fullName) {
  const s = (await call('POST', '/api/lesson/start', { lessonId, g: code, device, fullName })).data;
  assert.ok(s.token, lessonId + ' ' + JSON.stringify(s));
  const q = (await call('GET', '/api/lesson/state', undefined, { 'x-attempt-token': s.token })).data;
  const bank = (await call('GET', `/api/teacher/lessons/${lessonId}/bank`)).data.questions;
  for (const qq of q.questions) {
    const b = bank.find((x) => x.id === qq.id), good = b.correct.map((k) => b.options[k]);
    await call('PUT', '/api/lesson/answer', { id: qq.id, choice: qq.options.map((o, k) => [o, k]).filter(([o]) => good.includes(o)).map(([, k]) => k) }, { 'x-attempt-token': s.token });
  }
  await call('POST', '/api/lesson/finish', undefined, { 'x-attempt-token': s.token });
}

test('аналитика группы: был на уроке по имени до анкеты — занятие и тест его; пришедший позже — без долгов за прошлое; темп — по расписанию', async () => {
  const { call, server } = await startServer();
  try {
    await call('POST', '/api/teacher/login', { password: 'secret' });
    const g = (await call('POST', '/api/teacher/groups', { title: 'Умная 15', students: 'Беков Тимур Эркинович', position: 'js/14' })).data;
    await call('PUT', `/api/teacher/groups/${g.id}/schedule`, { schedule: [{ d: 2, t: '19:00' }, { d: 4, t: '19:00' }, { d: 6, t: '19:00' }] });
    await call('POST', `/api/teacher/groups/${g.id}/invites`, { list: 'Алина +996 704 932 742' }); // анкета не у всех — переходный режим
    const bek = g.students[0];
    // Асанова без кода (анкету ещё не заполнила) — на уроках гостем (16.11: имени вместо кода больше нет)
    let asGuest = false;
    for (const lesson of ['js/14', 'js/15']) {
      const code = (await call('POST', '/api/live/create', { lesson, group: g.id })).data.code;
      await call('POST', `/api/live/${code}/go`, { state: { slide: 0 } });
      if (!asGuest) { assert.equal((await call('POST', `/api/live/${code}/guest`, { device: 'd-as', name: 'Асанова Алина' })).status, 200); asGuest = true; }
      const t0 = Date.now();
      for (let t = 0; t <= 40 * MIN; t += 30_000) {
        if (t % MIN === 0) await att.teacherSeen(code, '10.0.0.1', t0 + t);
        await att.beat(code, { device: 'd-bek', pin: bek.pin, visible: true }, '10.0.0.1', t0 + t);
        await att.beat(code, { device: 'd-as', visible: true }, '10.0.0.1', t0 + t); // гость
      }
      await att.teacherStop(code, t0 + 40 * MIN);
      if (lesson === 'js/14') await passTest(call, lesson, code, 'd-as', 'Асанова Алина'); // в тестовом банке тест есть у js/14
    }
    // всё это было 3 дня назад; Беков — в списке с самого начала
    const db = await getDb(), sh = 3 * DAY;
    await db.run('UPDATE class_meetings SET started_at = started_at - ?, last_teacher_at = last_teacher_at - ?, ended_at = ended_at - ? WHERE group_id = ?', [sh, sh, sh, g.id]);
    await db.run('UPDATE attendance SET first_seen = first_seen - ?, last_seen = last_seen - ? WHERE meeting_id IN (SELECT id FROM class_meetings WHERE group_id = ?)', [sh, sh, g.id]);
    await db.run('UPDATE quiz_attempts SET created_at = created_at - ? WHERE group_id = ?', [sh, g.id]);
    await db.run('UPDATE students SET created_at = created_at - ? WHERE group_id = ?', [sh + DAY, g.id]);
    await db.run('UPDATE study_groups SET program_at = program_at - ?, created_at = created_at - ? WHERE id = ?', [sh + DAY, sh + DAY, g.id]);
    await db.run('UPDATE group_lessons SET at = at - ? WHERE group_id = ?', [sh + DAY, g.id]);
    // сегодня: Асанова заполнила анкету (с отчеством), Иванову вписали — на тех уроках её не было в группе
    await call('POST', `/api/teacher/groups/${g.id}/students`, { students: 'Асанова Алина Бакытовна\nИванова Айпери Нурлановна' });
    // преподаватель: гость Асанова — «Это ученик…» → её уроки гостем засчитаны ей
    const gs = (await call('GET', `/api/teacher/groups/${g.id}/guests`)).data;
    const asaSt = (await call('GET', `/api/teacher/groups/${g.id}`)).data.group.students.find((x) => x.fullName.startsWith('Асанова'));
    assert.equal((await call('POST', `/api/teacher/guests/${gs[0].id}/link`, { studentId: asaSt.id })).status, 200);

    const a = (await call('GET', `/api/teacher/groups/${g.id}/analytics`)).data;
    assert.equal(a.attendance.meetings.length, 2);
    assert.equal(a.attendance.meetings[0].expected, 2, 'ждали Бекова и Асанову (она была по имени), Иванову — нет');
    assert.equal(a.attendance.meetings[0].here, 2);
    assert.equal(a.attendance.presence, 100);
    assert.equal(a.tests.lessons.length, 1);
    assert.equal(a.tests.lessons[0].passed, 1, 'тест Асановой «по имени» засчитан ей');
    assert.equal(a.tests.lessons[0].total, 2, 'Иванова в этот урок ещё не училась');
    assert.equal(a.tests.passRate, 50);
    const names = a.attention.map((x) => x.name);
    assert.ok(!names.includes('Иванова Айпери Нурлановна'), 'Иванова пришла позже — долгов нет: ' + names);
    assert.ok(!names.includes('Асанова Алина Бакытовна'), names.join(', '));
    // темп: данных платформы меньше 2 недель — по расписанию (3 пары в неделю), прогноз — по парам расписания
    assert.equal(a.pace.basis, 'schedule');
    assert.equal(a.pace.perWeek, 3);
    assert.ok(a.forecast.date && a.forecast.date - Date.now() < (a.forecast.left / 3 + 1) * 7 * DAY, 'закончим по расписанию, а не через полгода');

    // страница ученика: занятия и тесты «по имени» — у Асановой
    const asa = (await call('GET', `/api/teacher/groups/${g.id}`)).data.group.students.find((s) => s.lastName === 'Асанова');
    const rep = (await call('GET', `/api/teacher/students/${asa.id}/report`)).data;
    assert.equal(rep.attendance.summary.present, 2, JSON.stringify(rep.attendance.summary));
    assert.equal(rep.passed, 1);
  } finally { server.close(); }
});
