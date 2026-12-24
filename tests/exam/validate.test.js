import { test } from 'node:test';
import assert from 'node:assert/strict';
import { nameError, cleanNameInput, rosterErrors, titleError, durationError, pointsError } from '../../web/app/validate.js';

test('ФИО: нормальные имена проходят', () => {
  for (const n of ['Асанова', 'Ли', 'Ким', 'Мамытов', 'Тынчтыкбек', 'Римский-Корсаков', 'Жанызак уулу', 'Үмүт', 'Өмүрбеков', "Д'Артаньян", 'Нгуен', 'Мкртчян', 'Ё']) {
    if (n === 'Ё') continue;
    assert.equal(nameError(n, { label: 'имя' }), '', n);
  }
  assert.match(nameError('Nguyen', { label: 'имя' }), /русск/, '16.11: только по-русски');
});

test('ФИО: мусор отсекается', () => {
  assert.match(nameError('887', { label: 'фамилию' }), /цифр/);
  assert.match(nameError('Лтль', { label: 'имя' }), /опечатку/);
  assert.match(nameError('Аaсанова', { label: 'имя' }), /латинские/); // латинская a
  assert.match(nameError('Иввванов', { label: 'имя' }), /три одинаковые/);
  assert.match(nameError('А', { label: 'имя' }), /минимум 2/);
  assert.match(nameError('', { label: 'фамилию' }), /Введите фамилию/);
  assert.equal(nameError('', { label: 'отчество', required: false }), '');
  assert.match(nameError('Иван!', { label: 'имя' }), /Только буквы/);
});

test('ввод: цифры и символы вырезаются', () => {
  assert.equal(cleanNameInput('Ива8н$ов'), 'Иванов');
  assert.equal(cleanNameInput('  -Анна--Мария  '), 'Анна-Мария ');
});

test('список группы, название, минуты, баллы', () => {
  assert.equal(rosterErrors('Асанова Алина Бакытовна\nИванов Пётр').length, 0);
  const bad = rosterErrors('Асанова\nИванов 777\n\nОк Норм');
  assert.deepEqual(bad.map((b) => b.n), [1, 2]);
  assert.ok(titleError('ab'));
  assert.equal(titleError('FS-16'), '');
  assert.ok(durationError('5'));
  assert.ok(durationError('abc'));
  assert.equal(durationError('120'), '');
  assert.ok(pointsError('11', 10));
  assert.ok(pointsError('-1', 10));
  assert.equal(pointsError('7,5', 10), '');
});

// 25.12: номер, сохранённый с плюсом («+996555123456»), показывался как «++996555123456»
test('formatPhone: номер с плюсом и без показывается одинаково, без двойного плюса', async () => {
  const { formatPhone } = await import('../../web/app/validate.js');
  assert.equal(formatPhone('+996555123456'), '+996 555 123 456');
  assert.equal(formatPhone('996555123456'), '+996 555 123 456');
  assert.equal(formatPhone(''), '');
});
