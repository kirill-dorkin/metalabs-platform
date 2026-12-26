// Поиск ученика в шапке кабинета: по части ФИО в любом порядке, по «е/ё», по номеру ученика или родителя
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { findStudents, filterStudents } from '../../web/app/find-student.js';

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
// 26.12: менеджер ищет и ушедших
test('left: вместе с ушедшими', () => assert.deepEqual(findStudents(groups, 'архив', { left: true }).map((r) => r.student.id), ['x']));
// 26.12, Кирилл: «ученики 15 группы и только те, что ходят оффлайн»; порядок по возрасту
test('общий список: группа, формат, порядок по возрасту', () => {
  const g15 = { id: 'g15' }, g16 = { id: 'g16' };
  const rows = [
    { student: { id: 'a', mode: 'class', birthDate: '2008-05-01' }, group: g15 },
    { student: { id: 'b', mode: 'class', birthDate: '' }, group: g15 },
    { student: { id: 'c', mode: 'online', birthDate: '2010-01-01' }, group: g15 },
    { student: { id: 'd', mode: 'class', birthDate: '2005-01-01' }, group: g16 },
    { student: { id: 'e', mode: 'class', birthDate: '2009-01-01' }, group: g15 },
  ];
  const of = (f) => filterStudents(rows, f).map((x) => x.student.id).join('');
  assert.equal(of(), 'abcde');
  assert.equal(of({ group: 'g15', mode: 'class' }), 'abe');
  assert.equal(of({ sort: 'young' }), 'ceadb', 'младшие сверху, без даты рождения в конце');
  assert.equal(of({ sort: 'old' }), 'daecb');
  assert.equal(of(), 'abcde', 'исходный порядок не испорчен');
});
// 26.12: оплата и вход из CRM в том же списке
test('общий список: оплата и «ещё не входили»', () => {
  const g = { id: 'g' }, rows = [['a', { stage: 'paid', login: 'x' }], ['b', { stage: 'paid', blocked: true }], ['c', { stage: 'prepayment' }], ['d', null]].map(([id, crm]) => ({ student: { id, crm }, group: g }));
  const of = (f) => filterStudents(rows, f).map((x) => x.student.id).join('');
  assert.equal(of({ pay: 'paid' }), 'a', 'доступ закрыт — не «оплачено»');
  assert.equal(of({ pay: 'blocked' }), 'b');
  assert.equal(of({ login: 'no' }), 'bc', 'кого нет в CRM, про того вход неизвестен');
});
