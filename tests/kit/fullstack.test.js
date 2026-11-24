// Курс Full Stack в стандарте движка: 86 старых уроков подключены через мост, карта из 105 уроков, семь тестирований на своих местах.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build, report } from '../../engine/kit/cli.mjs';
import { errorsOf } from '../../engine/kit/check.js';
import { roadmap } from '../../engine/kit/roadmap.js';
import { lessonPlan } from '../../engine/kit/plan.js';
import { view } from '../../engine/kit/items.js';
import { topicLessons } from '../../engine/kit/legacy.mjs';

const DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'courses', 'fullstack');
const { src, pack, issues } = await build(DIR);

test('Full Stack: пакет собирается без ошибок, все 86 уроков на месте', () => {
  assert.deepEqual(errorsOf(issues).map((e) => e.where + ': ' + e.text), []);
  assert.equal(Object.keys(pack.lessons).length, 86);
  assert.ok(Object.keys(pack.skills).length >= 398);
  assert.ok(Object.keys(pack.items).length >= 641);
});

test('Full Stack: карта из 105 уроков, тестирования там, где просил Кирилл', () => {
  const map = roadmap(pack);
  assert.equal(map.length, 105);
  const at = (kind, exam) => map.find((p) => p.kind === kind && p.exam === exam).n;
  // после 13 уроков HTML&CSS; второе через 5 уроков («примерно через неделю» при 3 уроках в неделю)
  assert.equal(at('exam', 't1'), 14);
  assert.equal(at('exam', 't2'), 20);
  assert.equal(at('exam', 't2') - at('exam', 't1'), 6, 'между тестированиями 1 и 2: повторение и 4 урока Git');
  // JavaScript: после первых 12 уроков и после вторых 12
  assert.equal(map[at('exam', 't3') - 2].lesson, 'js/12');
  assert.equal(map[at('exam', 't4') - 2].lesson, 'js/24');
  // пятое после 6 уроков TypeScript («примерно через две недели» после четвёртого)
  assert.equal(at('exam', 't5') - at('exam', 't4'), 8);
  assert.equal(map[at('exam', 't6') - 2].lesson, 'react/18');
  assert.equal(map[at('exam', 't7') - 2].lesson, 'nest/16');
  for (const id of Object.keys(pack.exams)) assert.equal(at('review', id), at('exam', id) + 1, 'сразу после тестирования идёт урок повторения');
  assert.deepEqual(map.slice(100).map((p) => p.kind), Array(5).fill('reserve'));
  assert.equal(map[104].week, 35, '105 уроков по 3 в неделю это 35 недель');
});

test('мост: имена навыков и упражнений старых уроков постоянные (по ним уже записаны ответы учеников)', () => {
  assert.equal(pack.skills['html/01:element'].title, 'Тег и элемент');
  assert.equal(pack.skills['html/01:element'].lesson, 'html/01');
  assert.equal(pack.items['html/01#parts'].skill, 'html/01:element');
  assert.equal(pack.items['html/01#void'].type, 'multi');
  assert.equal(pack.lessons['html/01'].name, 'HTML&CSS #1');
  assert.equal(pack.lessons['git/02'].name, 'Git #2');
  assert.deepEqual(pack.lessons['html/01'].practice.map((p) => p.step), ['guided', 'solo', 'home']);
});

test('мост: слайды стали сценами с ролями; закрепление и итог дополнительные, объяснение обязательное', () => {
  const sc = Object.fromEntries(pack.lessons['html/01'].scenes.map((s) => [s.id, s]));
  assert.equal(sc['разминка'].role, 'recall');
  assert.equal(sc['тег'].role, 'model');
  assert.equal(sc['тег'].must, true);
  assert.deepEqual(sc['тег'].skills, ['html/01:element'], 'слайд привязан к навыку через вопрос теста, который на него ссылается');
  assert.deepEqual(sc['вложенность'].skills, ['html/01:nesting']);
  assert.equal(sc['стопка тегов'].role, 'demo');
  assert.equal(sc['отладка'].role, 'fix');
  assert.equal(sc['отладка'].must, false);
  assert.equal(sc['игра'].must, false, 'закрепление теперь в тесте и тренировке');
  assert.equal(sc['шпаргалка 1/2'].role, 'sum');
  assert.ok(!('вместе' in sc), 'практика это не сцена презентации');
  // повторяющиеся метки слайдов получают номер, имена сцен не совпадают
  for (const l of Object.values(pack.lessons)) assert.equal(new Set(l.scenes.map((s) => s.id)).size, l.scenes.length, l.id);
});

test('каждый из 86 уроков раскладывается на 90 минут: практика не меньше 30', () => {
  const over = [];
  for (const id of Object.keys(pack.lessons)) {
    const p = lessonPlan(pack, id);
    assert.equal(p.timeline.ok, true, id);
    assert.ok(p.presentation.minutes <= 40, id);
    assert.equal(p.timeline.parts.reduce((a, x) => a + x.minutes, 0), 90, id);
    assert.ok(p.test.items.length > 0 || !pack.lessons[id].items.length, id + ': тест урока не пустой');
    assert.ok(p.test.minutes <= 10, id);
    if (p.presentation.over) { over.push(id); assert.ok(p.why.some((w) => w.includes('не помещается')), id + ': причина названа'); }
  }
  // те же уроки называет отчёт методиста
  assert.deepEqual(over.sort(), report(src).filter((r) => r.over).map((r) => r.id).sort());
  assert.ok(over.includes('js/12'), 'JavaScript #12 перегружен: это видно в плане');
});

test('в данных для ученика нет ответов ни у одного из упражнений курса', () => {
  for (const it of Object.values(pack.items)) {
    const v = view(it, 'k');
    assert.ok(!('correct' in v) && !('explain' in v), it.id);
    assert.equal(v.options.length, it.options.length, it.id);
  }
});

test('запас заданий для тестирований: темы банков привязаны к урокам карты', () => {
  assert.deepEqual(topicLessons('JS 12–13'), ['js/12', 'js/13']);
  assert.deepEqual(topicLessons('React 8, 17–18'), ['react/08', 'react/17', 'react/18']);
  assert.deepEqual(topicLessons(5, 'html'), ['html/05']);
  assert.ok(pack.pool.length > 300);
  for (const p of pack.pool) {
    assert.ok(p.lessons.length, p.id);
    for (const l of p.lessons) assert.ok(pack.lessons[l], `${p.id}: урока ${l} нет в пакете`);
    assert.ok(p.minutes > 0, p.id);
  }
  assert.ok(!pack.pool.some((p) => p.bank === 'b1' || p.bank === 'b2'), 'старые общие банки в новые тестирования не идут');
});
