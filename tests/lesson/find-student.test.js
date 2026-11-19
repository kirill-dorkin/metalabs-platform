// Поиск ученика в шапке кабинета: по части ФИО в любом порядке, по «е/ё», по номеру ученика или родителя
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { findStudents } from '../../web/app/find-student.js';

const groups = [
  { id: 'g15', title: 'Группа 15', students: [
    { id: 'a', fullName: 'Асанова Алина Бакытовна', phone: '996555111222', parentPhone: '996700333444' },
    { id: 'b', fullName: 'Беков Тимур', phone: '', parentPhone: '' },
    { id: 'x', fullName: 'Архивов Старый', archived: true },
  ] },
  { id: 'g16', title: 'Группа 16', students: [{ id: 'c', fullName: 'Семёнов Пётр', phone: '', parentPhone: '' }] },
];
const ids = (q) => findStudents(groups, q).map((r) => r.student.id);

test('часть фамилии и имени, в любом порядке', () => {
  assert.deepEqual(ids('асан'), ['a']);
  assert.deepEqual(ids('алина асан'), ['a']);
  assert.deepEqual(ids('тим'), ['b']);
});
test('«е» находит «ё», регистр не важен', () => assert.deepEqual(ids('СЕМЕНОВ петр'), ['c']));
test('номер ученика или родителя', () => {
  assert.deepEqual(ids('555 111'), ['a']); // как пишут номер — с пробелами
  assert.deepEqual(ids('+996 700 333'), ['a']); // номер родителя
  assert.deepEqual(ids('999'), []);
});
test('архивные не показываются, пустой запрос — пусто, группа известна', () => {
  assert.deepEqual(ids('архив'), []);
  assert.deepEqual(ids('  '), []);
  assert.equal(findStudents(groups, 'семен')[0].group.title, 'Группа 16');
});
