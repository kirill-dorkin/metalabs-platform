import { test } from 'node:test';
import assert from 'node:assert/strict';
import b1 from '../../engine/banks/b1/index.js';
import * as engine from '../../engine/exam.js';
import { runPractice } from '../../engine/practice.js';
import { correctAnswer } from './helpers.js';
import { StyleSheet, parseCss, specificity } from '../../engine/graders/css.js';
import { parseDocument, nestingErrors } from '../../engine/graders/html.js';

// Банк блока 1 и движок, привязанный к нему
const { questions: QUESTIONS, practice: PRACTICE, solutions: SOLUTIONS, topics: TOPICS, itemById: ITEM_BY_ID } = b1;
const { gradeQuestion } = engine;
const buildLayout = (seed) => engine.buildLayout(b1, seed);
const gradeAttempt = (...args) => engine.gradeAttempt(b1, ...args);
const publicItem = (...args) => engine.publicItem(b1, ...args);
const bankStats = () => engine.bankStats(b1);

test('банк: уникальные id, все темы покрыты, корректные ответы', () => {
  const ids = new Set();
  for (const q of [...QUESTIONS, ...PRACTICE]) {
    assert.ok(!ids.has(q.id), `дубликат ${q.id}`);
    ids.add(q.id);
    assert.ok(TOPICS.some((t) => t.id === q.topic), `тема ${q.topic}`);
    if (q.type === 'single') assert.ok(q.correct >= 0 && q.correct < q.options.length, q.id);
    if (q.type === 'multi') assert.ok(q.correct.every((c) => c < q.options.length) && q.correct.length >= 1, q.id);
    if (q.type === 'single' || q.type === 'multi') assert.equal(new Set(q.options.map((o) => o.replace(/\s+/g, ' ').trim())).size, q.options.length, `повтор варианта ${q.id}`); // как на экране: пробелы подряд сжаты
  }
  for (const t of TOPICS) {
    const n = QUESTIONS.filter((q) => q.topic === t.id && !q.reserve).length;
    assert.ok(n >= 4, `мало вопросов по теме ${t.id}: ${n}`);
  }
  const st = bankStats();
  assert.ok(st.minutes >= 105 && st.minutes <= 135, `оценка времени ${st.minutes}`);
});

test('эталоны практики проходят все критерии, пустой ответ — 0', () => {
  for (const p of PRACTICE) {
    const r = runPractice(p, SOLUTIONS[p.id]);
    assert.deepEqual(r.results.filter((x) => !x.ok).map((x) => x.id), [], p.id);
    assert.equal(runPractice(p, '').results.filter((x) => x.ok).length, 0, p.id);
  }
});

test('идеальная попытка = 100%, пустая = 0%', () => {
  const layout = buildLayout('perfect');
  const answers = Object.fromEntries(layout.items.map((e) => [e.id, correctAnswer(e)]));
  const r = gradeAttempt(layout, answers);
  assert.equal(r.percent, 100);
  assert.equal(r.answered, layout.items.length);
  for (const t of Object.values(r.byTopic)) assert.equal(t.percent, 100);
  assert.equal(gradeAttempt(layout, {}).total, 0);
});

test('раскладка: от простого к сложному, без утечки ответов', () => {
  const layout = buildLayout('x1');
  const levels = layout.items.map((e) => ITEM_BY_ID[e.id].level);
  assert.deepEqual(levels, [...levels].sort((a, b) => a - b));
  const pub = JSON.stringify(layout.items.map((e, i) => publicItem(e, i)));
  assert.ok(!pub.includes('"correct"') && !pub.includes('"accept"') && !pub.includes('"pairs"') && !pub.includes('solution'));
  assert.notDeepEqual(buildLayout('x1').items.map((e) => e.id), buildLayout('x2').items.map((e) => e.id));
});

test('multi: лишние варианты штрафуются, угадывание «всё подряд» = 0', () => {
  const q = QUESTIONS.find((x) => x.id === 't02-head');
  const entry = { id: q.id, perm: q.options.map((_, i) => i) };
  assert.equal(gradeQuestion(q, entry, [0, 1, 2]).points, 2);
  assert.equal(gradeQuestion(q, entry, [0, 1, 2, 3, 4, 5]).points, 0);
  assert.ok(gradeQuestion(q, entry, [0, 1]).points > 1);
});

test('order: случайный/обратный порядок не даёт баллов', () => {
  const q = QUESTIONS.find((x) => x.id === 't14-cycle');
  const entry = { id: q.id, perm: [0, 1, 2, 3] };
  assert.equal(gradeQuestion(q, entry, [3, 2, 1, 0]).points, 0);
  assert.equal(gradeQuestion(q, entry, [0, 1, 2, 3]).points, 2);
  assert.ok(gradeQuestion(q, entry, [1, 0, 2, 3]).points > 0);
});

test('text: нормализация ответа', () => {
  const q = QUESTIONS.find((x) => x.id === 't10-repeat');
  const e = { id: q.id };
  for (const v of ['repeat(3, 1fr)', 'REPEAT( 3 ,1fr );', 'grid-template-columns: repeat(3,1fr);']) assert.equal(gradeQuestion(q, e, v).status, 'correct', v);
  const n = QUESTIONS.find((x) => x.id === 't07-content-box');
  assert.equal(gradeQuestion(n, { id: n.id }, '370px').status, 'correct');
  assert.equal(gradeQuestion(n, { id: n.id }, '320').status, 'wrong');
});

test('CSS-движок: специфичность, порядок, @media, шорткаты', () => {
  const doc = parseDocument('<div class="a" id="x"><p class="t">Hi</p></div>');
  const sheet = new StyleSheet('#x { color: red } .a { color: blue } div { color: green } .t{margin:1px 2px} .t{margin-left:9px} @media (min-width: 760px){ .a{ color: pink !important } }');
  const div = doc.querySelector('div');
  assert.equal(sheet.get(div, 'color', 390), 'red');
  assert.equal(sheet.get(div, 'color', 1200), 'pink');
  assert.equal(sheet.get(doc.querySelector('p'), 'margin-left'), '9px');
  assert.equal(sheet.get(doc.querySelector('p'), 'margin-top'), '1px');
  assert.ok(specificity('#a .b p') > specificity('.a .b p'));
  assert.equal(parseCss('a { color: red;  ').errors.length, 1);
});

// HTML&CSS #22 (28.11): автопроверка практики видит кадры анимации и раскрывает шорткат animation в любом порядке слов.
// Ошибка новичка: имя в animation не совпадает с @keyframes — анимации нет, а раньше проверка этого не замечала
test('CSS-движок: @keyframes и шорткат animation', () => {
  const doc = parseDocument('<h1>Берег</h1><a class="book">Бронь</a>');
  const sheet = new StyleSheet('@keyframes Rise { from { opacity: 0; transform: translateY(20px) } to { opacity: 1; transform: none } } @keyframes pulse { 50% { transform: scale(1.1) } } h1 { animation: rise 1s } .book { animation: 2s pulse infinite alternate ease-in-out }');
  assert.equal(sheet.frames('rise'), 'from (opacity, transform) · to (opacity, transform)');
  assert.equal(sheet.frames('pulse'), '50% (transform)');
  assert.equal(sheet.frames('rice'), '—', 'опечатка в имени: кадров нет');
  const h1 = doc.querySelector('h1'), a = doc.querySelector('a');
  assert.deepEqual(['name', 'duration', 'iteration-count'].map((k) => sheet.get(h1, 'animation-' + k)), ['rise', '1s', '1']);
  assert.deepEqual(['name', 'duration', 'iteration-count', 'direction'].map((k) => sheet.get(a, 'animation-' + k)), ['pulse', '2s', 'infinite', 'alternate']);
  assert.deepEqual(sheet.errors, []);
});

test('HTML: проверка вложенности', () => {
  assert.equal(nestingErrors('<ul><li>a</li></ul><p>x <span>y</span></p>').length, 0);
  assert.ok(nestingErrors('<div><p>x</div></p>').length > 0);
  assert.ok(nestingErrors('<section><div>x</section>').length > 0);
  assert.equal(nestingErrors('<img src="a.png" alt="a"><br><input name="x">').length, 0);
});

test('практика: типичные ошибки ловятся', () => {
  const card = PRACTICE.find((p) => p.id === 'p2-card');
  const r = runPractice(card, '.card { width: 320px; padding: 24px; border: 1px #ccc; }\nh3 { font-size: 24px; }');
  const ok = Object.fromEntries(r.results.map((x) => [x.id, x.ok]));
  assert.equal(ok.width, true);
  assert.equal(ok.border, false); // нет стиля линии
  assert.equal(ok.classes, false); // через тег
  const form = PRACTICE.find((p) => p.id === 'p6-form');
  const f = runPractice(form, '<form><label for="e">Email</label><input id="mail" name="email" type="email" required><button type="button">Go</button></form>');
  const fo = Object.fromEntries(f.results.map((x) => [x.id, x.ok]));
  assert.equal(fo.email, true);
  assert.equal(fo.submit, false);
  assert.equal(fo.labels, false);
});

test('навыки: у каждого вопроса и критерия практики есть навык из каталога', async () => {
  const { SKILLS, QUESTION_SKILLS, CHECK_SKILLS } = await import('../../engine/banks/b1/skills.js');
  for (const q of QUESTIONS) for (const s of [].concat(QUESTION_SKILLS[q.id] || [])) assert.ok(SKILLS[s], `${q.id} → ${s}`);
  for (const q of QUESTIONS) assert.ok(QUESTION_SKILLS[q.id], `нет навыка у ${q.id}`);
  for (const p of PRACTICE) for (const c of p.checks) assert.ok(SKILLS[CHECK_SKILLS[`${p.id}:${c.id}`]], `нет навыка у ${p.id}:${c.id}`);
  const layout = buildLayout('skills');
  const r = gradeAttempt(layout, {});
  assert.ok(Object.keys(r.bySkill).length >= 45);
  for (const v of Object.values(r.bySkill)) assert.equal(v.percent, 0);
});

// 27.12: верный короткий ответ в кавычках, с точкой или с «$ » не принимался
test('короткий ответ: запись не важна, содержание важно', async () => {
  const { gradeQuestion } = await import('../../engine/exam.js');
  const pts = (q, a) => gradeQuestion({ id: 'x', topic: 't', level: 1, type: 'text', ...q }, {}, a).points > 0;
  for (const a of ['git status', '$ git status', 'git status.', '"git status"', '`git  status`;']) assert.equal(pts({ accept: ['git status'] }, a), true, a);
  for (const a of ['git', 'git stat', 'status git', '"', '.']) assert.equal(pts({ accept: ['git status'] }, a), false, a);
  for (const a of ["'712'", '712.', '«712»']) assert.equal(pts({ accept: ['712'] }, a), true, a);
  for (const a of ['370', '370 px', '370 пикселей', '370px.']) assert.equal(pts({ accept: ['370'], numeric: true }, a), true, a);
  for (const a of ['37', '3700', '0.5']) assert.equal(pts({ accept: ['370'], numeric: true }, a), false, a);
  assert.equal(pts({ accept: ['0.30'], numeric: true }, '0,30'), true);
});
