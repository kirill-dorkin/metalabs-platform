// Состояние группы с одного взгляда (22.11, docs/UX.md §5у): у каждой строки — оценка цветом и словом
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { presenceState, testsState, paceState, careState } from '../../web/app/group-state.js';

test('«Ходят»: ниже порога настроек — плохо; до 90% — присмотреться (пропуск каждого 10-го — хроническое отсутствие); иначе хорошо', () => {
  assert.equal(presenceState(null, 75).state, 'none');
  assert.equal(presenceState(70, 75).state, 'bad');
  assert.equal(presenceState(75, 75).state, 'warn');
  assert.equal(presenceState(89, 75).state, 'warn');
  assert.equal(presenceState(90, 75).state, 'ok');
  assert.ok(presenceState(70, 75).word.length, 'есть слово, не только цвет');
});

test('«Учатся»: тест сдают меньше 60% — плохо, меньше 80% — присмотреться', () => {
  assert.equal(testsState(null).state, 'none');
  assert.equal(testsState(59).state, 'bad');
  assert.equal(testsState(60).state, 'warn');
  assert.equal(testsState(79).state, 'warn');
  assert.equal(testsState(80).state, 'ok');
});

test('«По программе»: фактический темп медленнее расписания больше чем на четверть — присмотреться', () => {
  assert.equal(paceState({ perWeek: 3, planned: 3, basis: 'fact' }).state, 'ok');
  assert.equal(paceState({ perWeek: 2, planned: 3, basis: 'fact' }).state, 'warn');
  assert.equal(paceState({ perWeek: 3, planned: 3, basis: 'schedule' }).state, 'ok', 'данных мало — по расписанию, не оцениваем');
  assert.equal(paceState({ perWeek: 0, planned: null, basis: 'fact' }).state, 'none');
});

test('«Внимание»: кто-то есть — плохо, никого — хорошо', () => {
  assert.equal(careState(0).state, 'ok');
  assert.equal(careState(2).state, 'bad');
});
