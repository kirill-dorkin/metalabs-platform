// 16.11, урок: «минимум 2 человека были очно, вписывали свои имена, сидели на том же Wi-Fi — отметились как „не был“».
// Причина: в переходном режиме (анкета не у всех) вписанное имя привязывалось к ученику из списка, только если
// первые два слова совпадали буква в букву и в том же порядке. «Алина Асанова» при «Асанова Алина Бакытовна» в списке,
// опечатка, лишний пробел-дефис — и у ученика из списка «не был», а его отметка — отдельной строкой «нет в списке группы»
// (на втором экране преподавателя такие строки не показываются вовсе).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startServer } from './helpers.js';
import * as att from '../../server/services/attendance.js';
import { matchName, studentFor } from '../../server/services/groups.js';

const MIN = 60_000;

test('вписанное имя находит ученика из списка: другой порядок слов, опечатка, ё/е, отчество', () => {
  const list = [
    { id: 'a', fullName: 'Асанова Алина Бакытовна' },
    { id: 'b', fullName: 'Беков Тимур Эркинович' },
    { id: 'c', fullName: 'Королёв Артём' },
    { id: 'd', fullName: 'Иванов Иван Петрович' },
    { id: 'e', fullName: 'Иванова Айпери' },
  ];
  const id = (n) => matchName(list, n)?.id || null;
  assert.equal(id('Асанова Алина'), 'a');
  assert.equal(id('Алина Асанова'), 'a', 'имя, потом фамилия');
  assert.equal(id('алина  асанова бакытовна'), 'a');
  assert.equal(id('Беков Тмур'), 'b', 'одна буква пропущена');
  assert.equal(id('Тимур Бекав'), 'b', 'опечатка и другой порядок');
  assert.equal(id('Королев Артем'), 'c', 'е вместо ё');
  assert.equal(id('Иванов Иван'), 'd');
  assert.equal(id('Иванова Айпери'), 'e', 'Иванова — не Иванов');
  // не угадываем: другой человек, одно слово, два подходящих ученика
  assert.equal(id('Петров Алина'), null);
  assert.equal(id('Алина'), null);
  assert.equal(matchName([...list, { id: 'f', fullName: 'Беков Тимур Асанович' }], 'Беков Тимур'), null, 'двое с таким именем — не выбираем');
  // тест урока, пройденный по вписанному имени, — тоже ученику из списка
  const g = { students: list.map((s) => ({ ...s, key: s.fullName.toLowerCase().replace(/ё/g, 'е').split(' ').slice(0, 2).join(' ') })) };
  assert.equal(studentFor(g, null, 'алина асанова')?.id, 'a');
});

test('отметки урока 16.11 по вписанному имени (до входа «код или гость») засчитываются ученику из списка, а не «не был»', async () => {
  const { call, server } = await startServer();
  try {
    await call('POST', '/api/teacher/login', { password: 'secret' });
    const g = (await call('POST', '/api/teacher/groups', { title: 'Группа 16', students: 'Асанова Алина Бакытовна\nБеков Тимур Эркинович\nОсмонов Бакыт', position: 'js/14' })).data;
    const code = (await call('POST', '/api/live/create', { lesson: 'js/14', group: g.id })).data.code;
    await call('POST', `/api/live/${code}/go`, { state: { slide: 0 } });
    const t0 = Date.now();
    await att.teacherSeen(code, '10.0.0.1', t0);
    // как в базе после урока 16.11: строки по вписанным именам, без ученика, из сети класса
    const { getDb } = await import('../../server/db.js');
    const db = await getDb();
    const m0 = await db.get('SELECT id FROM class_meetings WHERE room_code = ?', [code]);
    for (const [key, name] of [['алина асанова', 'Алина Асанова'], ['беков тмур', 'Беков Тмур']])
      await db.run(`INSERT INTO attendance (meeting_id, name_key, full_name, device, first_seen, last_seen, online_ms, visible_ms, gaps, class_beats, online_beats, student_id, guest_id)
        VALUES (?, ?, ?, 'd', ?, ?, ?, ?, 0, 40, 0, NULL, NULL)`, [m0.id, key, name, t0, t0 + 20 * MIN, 20 * MIN, 20 * MIN]);
    const [m] = await att.lessonMeetings('js/14', g.id, t0 + 20 * MIN);
    const by = Object.fromEntries(m.students.map((s) => [s.name, s]));
    assert.equal(by['Асанова Алина Бакытовна'].status, 'present', JSON.stringify(m.students));
    assert.equal(by['Асанова Алина Бакытовна'].place, 'class');
    assert.equal(by['Беков Тимур Эркинович'].status, 'present');
    assert.equal(by['Осмонов Бакыт'].status, 'absent');
    assert.equal(m.students.filter((s) => !s.inRoster).length, 0, 'без лишних строк «нет в списке группы»');
    assert.equal(m.totals.absent, 1);
  } finally { server.close(); }
});
