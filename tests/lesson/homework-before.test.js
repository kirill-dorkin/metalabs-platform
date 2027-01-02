// 01.01: домашние переделали под новую программу (docs/PRACTICE.md), а у учеников уже скачаны прежние. Прежнее задание проверяется
// прежней проверкой: сделал всё по своему файлу, значит сделал всё
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import { grade, available, versionOf } from '../../server/services/practice.js';

const before = JSON.parse(fs.readFileSync('engine/homework-before.json', 'utf8'));
const WAS = '22e6b42aa'; // последний коммит до переделки
const show = (f) => execFileSync('git', ['show', `${WAS}:${f}`], { encoding: 'utf8' });
const has = (() => { try { show('package.json'); return true; } catch { return false; } })();

test('версию домашнего узнаём по названиям шагов в файле ученика', () => {
  const now = { steps: [{ n: 1, title: 'А' }, { n: 2, title: 'Б' }] }, old = { steps: [{ n: 1, title: 'В' }, { n: 2, title: 'Б' }] };
  assert.equal(versionOf(now, old, { 'script.js': '// ── ШАГ 1 · В ──\n// ── ШАГ 2 · Б ──' }), 'before');
  assert.equal(versionOf(now, old, { 'script.js': '// ── ШАГ 1 · А ──' }), 'now');
  assert.equal(versionOf(now, old, { 'script.js': 'let a = 1;' }), 'both', 'комментарии стёрты');
  assert.ok(!Object.keys(available('js/05')).some((p) => p.includes(':')), 'прежняя версия наружу не видна');
});

test('решение по прежнему файлу js/05 получает все шаги, по новому тоже', { skip: !(has && before.practice?.['js/05']) && 'история git недоступна' }, async () => {
  const old = show('course/js/05/materials/homework/script.js') + '\n' + show('course/js/05/teacher/homework-solution.js');
  const a = await grade('js/05', 'homework', { 'script.js': old, 'index.html': show('course/js/05/materials/homework/index.html') });
  assert.equal(a.done, a.total, JSON.stringify(a.first));
  assert.equal(a.total, before.practice['js/05'].steps.filter((s) => s.checked).length);
  const b = await grade('js/05', 'homework', { 'script.js': fs.readFileSync('course/js/05/materials/homework/script.js', 'utf8') + '\n' + fs.readFileSync('course/js/05/teacher/homework-solution.js', 'utf8') });
  assert.equal(b.done, b.total, JSON.stringify(b.first));
  const c = await grade('js/05', 'homework', { 'script.js': show('course/js/05/teacher/homework-solution.js') });
  assert.equal(c.done, c.total, 'комментарии стёрты: берём лучшую из двух проверок');
  // 02.01: у js/14 и js/15 данные страницы в двух версиях разные, а песочница отдавала второй проверке вывод первой: 7 из 9
  for (const id of ['js/14', 'js/15']) {
    const d = await grade(id, 'homework', { 'script.js': show(`course/${id}/teacher/homework-solution.js`) });
    assert.equal(d.done, d.total, id + JSON.stringify(d.first));
  }
});
