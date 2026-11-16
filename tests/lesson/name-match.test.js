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

test('урок: очные ученики вписали имя не так, как в списке, — в классе, а не «не был»', async () => {
  const { call, server } = await startServer();
  try {
    await call('POST', '/api/teacher/login', { password: 'secret' });
    const g = (await call('POST', '/api/teacher/groups', { title: 'Группа 16', students: 'Асанова Алина Бакытовна\nБеков Тимур Эркинович\nОсмонов Бакыт', position: 'js/14' })).data;
    await call('POST', `/api/teacher/groups/${g.id}/invites`, { list: 'Алина +996 704 932 742' }); // анкета не у всех — вход по имени
    const code = (await call('POST', '/api/live/create', { lesson: 'js/14', group: g.id })).data.code;
    await call('POST', `/api/live/${code}/go`, { state: { slide: 0 } });
    const t0 = Date.now();
    for (let t = 0; t <= 20 * MIN; t += 30_000) {
      if (t % MIN === 0) await att.teacherSeen(code, '10.0.0.1', t0 + t);
      await att.beat(code, { device: 'd-as', name: 'Алина Асанова', visible: true }, '10.0.0.1', t0 + t);
      await att.beat(code, { device: 'd-bek', name: 'беков тмур', visible: true }, '10.0.0.1', t0 + t);
    }
    const [m] = await att.lessonMeetings('js/14', g.id, t0 + 20 * MIN);
    const by = Object.fromEntries(m.students.map((s) => [s.name, s]));
    assert.equal(by['Асанова Алина Бакытовна'].status, 'present', JSON.stringify(m.students));
    assert.equal(by['Асанова Алина Бакытовна'].place, 'class');
    assert.equal(by['Беков Тимур Эркинович'].status, 'present');
    assert.equal(by['Беков Тимур Эркинович'].place, 'class');
    assert.equal(by['Осмонов Бакыт'].status, 'absent');
    assert.equal(m.students.filter((s) => !s.inRoster).length, 0, 'без лишних строк «нет в списке группы»');
    assert.equal(m.totals.absent, 1);
    assert.equal(m.totals.inClass, 2);
  } finally { server.close(); }
});

test('отметки, записанные до исправления (без привязки к ученику), тоже засчитываются ученику из списка', async () => {
  const { call, server } = await startServer();
  try {
    await call('POST', '/api/teacher/login', { password: 'secret' });
    const g = (await call('POST', '/api/teacher/groups', { title: 'Группа 17', students: 'Асанова Алина Бакытовна\nОсмонов Бакыт', position: 'js/14' })).data;
    await call('POST', `/api/teacher/groups/${g.id}/invites`, { list: 'Алина +996 704 932 742' });
    const code = (await call('POST', '/api/live/create', { lesson: 'js/14', group: g.id })).data.code;
    await call('POST', `/api/live/${code}/go`, { state: { slide: 0 } });
    const t0 = Date.now();
    for (let t = 0; t <= 10 * MIN; t += 30_000) {
      if (t % MIN === 0) await att.teacherSeen(code, '10.0.0.1', t0 + t);
      await att.beat(code, { device: 'd-as', name: 'Алина Асанова', visible: true }, '10.0.0.1', t0 + t);
    }
    // как в базе после урока 16.11: строка по вписанному имени, без ученика
    const { getDb } = await import('../../server/db.js');
    const db = await getDb();
    await db.run("UPDATE attendance SET student_id = NULL, name_key = 'алина асанова' WHERE full_name = 'Алина Асанова'");
    const [m] = await att.lessonMeetings('js/14', g.id, t0 + 10 * MIN);
    const as = m.students.find((s) => s.name === 'Асанова Алина Бакытовна');
    assert.equal(as.status, 'present', JSON.stringify(m.students));
    assert.equal(m.students.filter((s) => !s.inRoster).length, 0);
  } finally { server.close(); }
});
