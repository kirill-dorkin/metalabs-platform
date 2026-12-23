// Тестирования, уроки повторения, подстройка под группу, ачивки и рейтинг недели (docs/ENGINE-TZ.md, разделы 8–11).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { mini, mini2 } from './fixture.js';
import { compile } from '../../engine/kit/pack.js';
import { examFrame, examPlan, speedCheck, itemStats, flaggedOf } from '../../engine/kit/exam.js';
import { reviewPlan, askMinutes } from '../../engine/kit/review.js';
import { bridges, groupPace, startStep } from '../../engine/kit/adapt.js';
import { achievements, streaks, weekGoal, weekStart, weekScore, rating } from '../../engine/kit/game.js';
import { reviewDeck } from '../../engine/kit/review.js';
import { states } from '../../engine/kit/memory.js';
import { build } from '../../engine/kit/cli.mjs';

const DAY = 864e5, T0 = Date.UTC(2026, 10, 2, 6); // понедельник 2 ноября, полдень в Бишкеке
const { pack } = compile(mini());
const { pack: pack2 } = compile(mini2());
const full = (await build(path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'courses', 'fullstack'))).pack;
const ans = (skill, day, ok = true, how = 'pick', more = {}) => ({ skill, at: T0 + day * DAY, ok, how, ...more });

// ───────── тестирования
test('тестирование помещается в урок: вопросы 50 минут, перерыв 10, код 30; расчётное время с запасом в полтора раза', () => {
  const f = examFrame(pack.lesson);
  assert.deepEqual([f.questions, f.break, f.code], [50, 10, 30]);
  assert.equal(Math.round(f.norm.questions * 10) / 10, 33.3);
  assert.equal(f.norm.code, 20);
});

test('тестирование: вопросы из каждой темы, от простого к сложному; без банка берутся упражнения уроков', () => {
  const p = examPlan(pack, 't1');
  assert.deepEqual(p.parts.map((x) => x.kind), ['questions', 'break', 'code']);
  assert.equal(p.parts[0].items.length, 6);
  assert.equal(p.parts[0].minutes, 4.5);
  assert.deepEqual(p.parts[0].items.slice(-2), ['tea/02#b1', 'tea/02#b2'], 'сначала «узнал», потом «собрал», в конце «написал»');
  assert.deepEqual(p.blueprint.map((b) => [b.topic, b.again]), [['tea/01', false], ['tea/02', false]]);
  assert.ok(p.why.some((w) => w.includes('Задач на код по этим урокам в банке мало')));
  assert.equal(examPlan(pack, 'нет'), null);
});

test('сборное тестирование: новое целиком, из старого только неосвоенные темы', () => {
  const count = (p, topic) => p.parts[0].items.filter((id) => id.startsWith(topic + '#')).length;
  const unknown = examPlan(pack2, 't2');
  assert.equal(count(unknown, 'tea/03'), 3, 'новое целиком');
  assert.ok(count(unknown, 'tea/01') && count(unknown, 'tea/02'), 'итогов группы нет: старое берётся всё');
  const strong = examPlan(pack2, 't2', { results: { 'tea/01': 0.9, 'tea/02': 0.85 } });
  assert.deepEqual(strong.parts[0].items.map((id) => id.split('#')[0]), ['tea/03', 'tea/03', 'tea/03'], 'группа всё сдала: старое не повторяем');
  const weak = examPlan(pack2, 't2', { results: { 'tea/01': 0.9, 'tea/02': 0.4 } });
  assert.equal(count(weak, 'tea/01'), 0);
  assert.equal(count(weak, 'tea/02'), 2);
  assert.ok(weak.why.some((w) => w.includes('меньше 80%: Заваривание') && w.includes('Освоенные не повторяем: Вода и заварник')));
});

test('сборное тестирование: времени мало → каждой неосвоенной старой теме по вопросу, потом новое', () => {
  const p = examPlan(pack2, 't2', { norm: { questions: 2, code: 20 }, results: { 'tea/01': 0.9, 'tea/02': 0.4 } });
  assert.deepEqual(p.parts[0].items.map((id) => id.split('#')[0]).sort(), ['tea/02', 'tea/03', 'tea/03']);
  assert.equal(p.parts[0].minutes, 2);
});

test('вопросы «на проверке» в новые варианты не идут', () => {
  const p = examPlan(pack, 't1', { flagged: ['tea/01#w1'] });
  assert.ok(!p.parts[0].items.includes('tea/01#w1'));
  assert.equal(p.parts[0].items.length, 5);
  assert.ok(p.why.some((w) => w.includes('на проверке у методиста: 1')));
});

test('не хватило времени: до последнего вопроса дошли меньше 80% → следующее тестирование короче', () => {
  const norm = { questions: 30, code: 20 };
  assert.deepEqual(speedCheck({ reached: 0.85, answered: 1 }, norm), { ok: true, norm });
  const s = speedCheck({ reached: 0.6, answered: 0.8 }, norm);
  assert.equal(s.ok, false);
  assert.deepEqual(s.norm, { questions: 24, code: 20 });
});

test('разбор вопросов: слишком трудный и «сломанный» помечаются при 30 ответах и больше', () => {
  const rows = [];
  for (let s = 0; s < 40; s++) {
    const strong = s < 20;
    for (let k = 0; k < 6; k++) rows.push({ student: 's' + s, item: 'base' + k, ok: strong }); // общий итог: первые 20 сильные
    rows.push({ student: 's' + s, item: 'good', ok: strong });
    rows.push({ student: 's' + s, item: 'hard', ok: s < 6 });
    rows.push({ student: 's' + s, item: 'broken', ok: !strong });
    if (s < 10) rows.push({ student: 's' + s, item: 'rare', ok: false });
  }
  const st = itemStats(rows);
  assert.equal(st.good.flag, null);
  assert.equal(st.good.d, 1);
  assert.deepEqual([st.hard.p, st.hard.flag], [0.15, 'hard']);
  assert.equal(st.broken.flag, 'broken');
  assert.equal(st.rare.flag, null, 'ответов мало: по ним вопрос не судим');
  assert.deepEqual(flaggedOf(st).sort(), ['broken', 'hard']);
});

// 26.11 «всё с одного источника»: тестирование спрашивает только то, чему учили всех
test('тестирование: вопросы на дополнительный навык и на навык следующих уроков в состав не идут, остаются в запасе', () => {
  const p2 = structuredClone(pack), extra = p2.items['tea/02#b1'].skill;
  p2.skills[extra].extra = true; // навык стал дополнительным: группа могла его не проходить
  const mine = Object.values(p2.items).filter((it) => it.skill === extra).map((it) => it.id);
  const plan = examPlan(p2, 't1');
  assert.ok(mine.length && !plan.parts[0].items.some((id) => mine.includes(id)), 'вопросов на дополнительный навык в тестировании нет');
  assert.deepEqual(plan.left.map((x) => x.id).sort(), [...mine].sort(), 'они названы: остались в запасе');
  assert.ok(plan.left.every((x) => x.skills.includes(extra)));
  assert.ok(plan.why.some((w) => w.startsWith('В тестирование идут только обязательные навыки пройденных уроков. В запасе остались вопросы')));
  assert.deepEqual(examPlan(pack, 't1').left, [], 'пока все навыки обязательные, в запасе ничего не остаётся');
  // настоящий курс: у вопроса банка навык курса; задача с критерием на навык, которого быстрая группа не проходила (27.11: textarea
  // теперь урок второго месяца HTML&CSS #23), в первое тестирование не идёт
  assert.deepEqual(full.pool.find((e) => e.id === 'html:t01-tag').skills, ['html.tag']);
  assert.equal(full.pool.filter((e) => !e.skills).length, 0, 'все вопросы и задачи банков привязаны к навыкам');
  const t1 = examPlan(full, 't1');
  assert.deepEqual(t1.left.filter((x) => x.kind === 'task').map((x) => x.id), ['html:p6-form']);
  assert.deepEqual(t1.left.find((x) => x.id === 'html:p6-form').skills, ['html.textarea']);
});

test('Full Stack: все семь тестирований помещаются в урок и вдвое короче прежних', () => {
  for (const id of Object.keys(full.exams)) {
    const p = examPlan(full, id);
    assert.ok(p.parts[0].minutes <= 50 / 1.5, id + ': вопросы');
    assert.ok(p.parts[2].minutes <= 20, id + ': код');
    assert.ok(p.parts[0].items.length >= 20, id);
    assert.ok(p.parts[2].items.length >= 1, id + ': есть задача на код');
    assert.equal(new Set([...p.parts[0].items, ...p.parts[2].items]).size, p.parts[0].items.length + p.parts[2].items.length, id + ': задания не повторяются');
  }
  const t1 = examPlan(full, 't1');
  assert.ok(t1.parts[0].items.length <= 40 && t1.parts[2].items.length === 2, 'HTML&CSS: было 72 вопроса и 6 задач на 120 минут');
  // тема банка «JS 12–13» лежит на границе: её вопросы идут в четвёртое тестирование, когда пройдены оба урока
  assert.ok(!examPlan(full, 't3').blueprint.some((b) => b.topic === 'js:j08'));
  assert.ok(examPlan(full, 't4').blueprint.some((b) => b.topic === 'js:j08'));
  // второе: Git целиком; сильной группе HTML не повторяем
  const all = Object.fromEntries(full.pool.filter((x) => x.bank === 'html').map((x) => [x.topic, 0.9]));
  const t2 = examPlan(full, 't2', { results: all });
  assert.ok(t2.blueprint.every((b) => !b.again));
  assert.equal(t2.parts[0].items.length, full.pool.filter((x) => x.bank === 'git' && x.kind === 'question' && !x.reserve).length);
});

// ───────── урок повторения
const withExtra = () => {
  const s = mini();
  const c = (id, skill) => ({ id, skill, type: 'choice', text: 'Вопрос ' + id, options: ['да', 'нет', 'иногда'], correct: 0, explain: 'Потому что да.' });
  s.lessons[0].items.push(c('w3', 'tea.water'), c('p3', 'tea.pot'));
  return compile(s).pack;
};

test('урок повторения: слабые навыки от самого слабого; вопрос с ошибками → экраны урока → новый вопрос', () => {
  const p = withExtra();
  assert.equal(askMinutes(p), 4, 'минуты вопроса на экране: медиана вопросов-сцен самого курса');
  const r = reviewPlan(p, 't1', {
    results: { 'tea.water': { n: 10, ok: 3 }, 'tea.pot': { n: 10, ok: 9 }, 'tea.brew': { n: 10, ok: 6 } },
    items: { 'tea/01#w2': { n: 10, ok: 1 }, 'tea/01#w1': { n: 10, ok: 5 } },
    students: { u1: ['tea.brew'], u2: [] },
  });
  assert.deepEqual(r.presentation.blocks.map((b) => [b.skill, b.percent]), [['tea.water', 30], ['tea.brew', 60]]);
  const water = r.presentation.blocks[0];
  // 28.11 (уровень TypeScript #1): вопрос до, тема урока, действие класса из того же урока; второй вопрос, только если своего действия нет
  assert.deepEqual(water.scenes.map((s) => s.kind + ':' + (s.item || s.scene)), ['item:tea/01#w2', 'scene:water', 'scene:water-check'], 'первым вопрос, где ошибались чаще всего, потом тема и действие из урока');
  assert.equal(water.minutes, 14, 'слайд с процентом 1 + вопрос 4 + тема 6 + действие 3');
  assert.deepEqual(r.test.items, ['tea/01#w1', 'tea/02#b1'], 'в тесте другие вопросы, не те, что были на экране: по одному на каждый навык');
  assert.deepEqual(r.practice.personal, { u1: ['tea/02#b2'], u2: [] }, 'практика личная: по ошибкам ученика');
  assert.equal(r.timeline.ok, true);
  assert.equal(r.reserve, null);
  assert.ok(!r.presentation.blocks.some((b) => b.skill === 'tea.pot'), 'сданное на 90% не повторяем');
});

test('урок повторения: не поместилось то, что не сдало больше половины группы → нужен резервный урок', () => {
  const r = reviewPlan(withExtra(), 't1', { results: { 'tea.water': { n: 10, ok: 3 }, 'tea.brew': { n: 10, ok: 2 } }, pace: 3 });
  assert.deepEqual(r.presentation.blocks.map((b) => b.skill), ['tea.water']);
  assert.deepEqual(r.later.map((b) => b.skill), ['tea.brew']);
  assert.deepEqual(r.reserve.skills, ['tea.brew']);
  assert.ok(r.why.some((w) => w.includes('Нужен резервный урок')));
  const fine = reviewPlan(withExtra(), 't1', { results: { 'tea.water': { n: 10, ok: 9 } } });
  assert.deepEqual(fine.presentation.blocks, []);
  assert.ok(fine.why[0].includes('повторять нечего'));
});

// ───────── подстройка под группу
// группа из 10 учеников: know из них ответили про заварник верно, остальные неверно
const group = (know, total = 10) => Array.from({ length: total }, (_, i) => states(pack, [ans('tea.pot', 0, i < know), ans('tea.water', 0)], T0 + DAY));

test('темп группы: по последним 4 урокам; меньше 3 уроков это «данных мало»', () => {
  assert.equal(groupPace([1.2, 1.4]), 1);
  assert.equal(groupPace([1.1, 1.2, 1.3]), 1.2);
  assert.equal(groupPace([2, 1.1, 1.2, 1.3, 1.4]), 1.25);
});

test('подстройка: предпосылку знают меньше 30% → в начало урока объяснение заново; 30–70% → вопрос с обсуждением; больше 70% → ничего', () => {
  const low = bridges(pack, 'tea/02', { students: group(2) });
  assert.deepEqual(low.before.map((s) => s.id), ['bridge:tea/01:pot', 'bridge:tea/01:pot-demo']);
  assert.ok(low.before.every((s) => s.must && s.role === 'recall'));
  assert.ok(low.why[0].includes('знают 20% группы'));
  const mid = bridges(pack, 'tea/02', { students: group(5) });
  assert.deepEqual(mid.before.map((s) => [s.id, s.discuss]), [['ask:tea/01#p1', true]]);
  assert.deepEqual(bridges(pack, 'tea/02', { students: group(8) }).before, []);
  assert.deepEqual(bridges(pack, 'tea/02', { students: [] }).before, [], 'данных о группе нет: ничего не добавляем');
  assert.deepEqual(bridges(pack, 'tea/02', { students: [{}, {}, {}] }).before, [], 'по навыку в группе нет ни одного ответа: «не знают» утверждать нельзя');
  // доля считается среди тех, кого спрашивали: один ответил верно, двое не отвечали → 100%, а не 33%
  assert.deepEqual(bridges(pack, 'tea/02', { students: [states(pack, [ans('tea.pot', 0)], T0 + DAY), {}, {}] }).before, []);
  // знает часть группы, а времени на вопрос нет: группа готова, навык уходит в тренировку
  const tight = bridges(pack, 'tea/02', { students: group(5), pace: 3.9 });
  assert.deepEqual([tight.before, tight.notReady], [[], []]);
  assert.ok(tight.why[0].includes('первым пойдёт в тренировку'));
});

test('подстройка: «мостик» не вытесняет обязательные сцены урока; не поместился → группа не готова', () => {
  const r = bridges(pack, 'tea/02', { students: group(2), pace: 3 });
  assert.deepEqual(r.before, []);
  assert.deepEqual(r.notReady, [{ skill: 'tea.pot', title: 'Заварник', know: 20 }]);
  assert.ok(r.why.some((w) => w.includes('Группа не готова к уроку')));
});

test('подстройка: у урока без записанных предпосылок берутся навыки прошлых уроков, где у группы ошибки или истёк срок', () => {
  const s = mini();
  s.skills[1].needs = []; // так у старых уроков: от чего зависят навыки, не записано
  const old = compile(s).pack;
  const st = Array.from({ length: 10 }, () => states(old, [ans('tea.brew', 0, false, 'write')], T0 + DAY));
  const r = bridges(old, 'tea/01', { students: st, taught: ['tea/02'] });
  assert.equal(r.before[0].skills[0], 'tea.brew');
  // 25.11 предпосылки записаны: «мостик» строится только к ним. Навык, от которого сегодняшние не зависят, в начало урока не ставится
  assert.deepEqual(bridges(pack, 'tea/01', { students: st, taught: ['tea/02'] }).before, []);
});

test('практика: кто верно ответил по всем навыкам урока, начинает сам; остальные с подсказками', () => {
  assert.equal(startStep(pack, 'tea/01', states(pack, [ans('tea.water', 0), ans('tea.pot', 0)], T0)), 'solo');
  assert.equal(startStep(pack, 'tea/01', states(pack, [ans('tea.water', 0), ans('tea.pot', 0, false)], T0)), 'guided');
  assert.equal(startStep(pack, 'tea/01', {}), 'guided');
});

// ───────── ачивки и рейтинг
// 30.11 (SPEC.md §7.28): цель недели «4 дня из 7», 3 дня можно пропустить без потерь; недели подряд с выполненной целью
test('неделя занятий: 4 дня из 7, пропуски не обнуляют; недели подряд; текущая неделя не сгорает до конца', () => {
  // 23.11 понедельник: прошлая неделя 4 дня (цель есть), эта неделя (30.11–06.12): пн, ср
  const days = ['2026-11-23', '2026-11-24', '2026-11-26', '2026-11-29', '2026-11-30', '2026-12-02'];
  const w = weekGoal(days, '2026-12-02');
  assert.deepEqual(w.days, [true, false, true, false, false, false, false], 'с понедельника по воскресенье');
  assert.equal(w.done, 2); assert.equal(w.goal, 4);
  assert.equal(w.weeks, 1, 'прошлая неделя с целью; эта ещё идёт и не обнуляет');
  assert.equal(weekGoal([...days, '2026-12-03', '2026-12-06'], '2026-12-06').weeks, 2, 'цель этой недели выполнена: две недели подряд');
  assert.equal(weekGoal(days, '2026-12-08').weeks, 0, 'прошлая неделя (2 дня) без цели: счёт с нуля, без «вы потеряли»');
  assert.deepEqual(weekGoal([], '2026-11-30'), { goal: 4, done: 0, days: [false, false, false, false, false, false, false], weeks: 0 });
});

test('дни подряд: самая длинная серия и серия на сегодня (сегодняшний день ещё не сгорел)', () => {
  const days = ['2026-11-01', '2026-11-02', '2026-11-03', '2026-11-05'];
  assert.deepEqual(streaks(days, '2026-11-05'), { best: 3, now: 1 });
  assert.deepEqual(streaks(days, '2026-11-06'), { best: 3, now: 1 });
  assert.deepEqual(streaks(days, '2026-11-07'), { best: 3, now: 0 });
  assert.deepEqual(streaks([], '2026-11-07'), { best: 0, now: 0 });
});

test('ачивки: за события учёбы; заработанная не отбирается, когда сроки истекают', () => {
  const answers = [ans('tea.water', 0), ans('tea.pot', 0, false), ans('tea.pot', 1), ans('tea.brew', 1, true, 'write')];
  const ids = (now) => achievements(pack, { answers, exams: [{ id: 't1', at: T0 + 2 * DAY }], now }).earned.map((a) => a.id);
  assert.deepEqual(ids(T0 + 3 * DAY).sort(), ['block:1', 'comeback', 'exam-ready:t1', 'first-step', 'own-code']);
  const later = ids(T0 + 60 * DAY);
  for (const id of ['first-step', 'comeback', 'own-code', 'block:1', 'exam-ready:t1']) assert.ok(later.includes(id), id + ' остаётся');
  assert.ok(later.includes('keeper'), 'неделя от первого подтверждения прошла без провалов (ошибка была до первого подтверждения навыка)');
  assert.deepEqual(achievements(pack, { answers: [], now: T0 }).earned, []);
  assert.equal(achievements(pack, { answers, now: T0 }).catalog.length, 12);
});

// 26.11 презентация урока повторения: её не было, учитель видел только список слабых навыков
test('урок повторения: презентация из слабых навыков группы: процент на обложке и на слайде навыка, вопросы с разбором, итог', () => {
  const plan = reviewPlan(pack, 't1', { results: { 'tea.pot': { n: 10, ok: 4 }, 'tea.water': { n: 10, ok: 9 } } });
  const d = reviewDeck(pack, plan);
  assert.deepEqual([d.slides[0], d.slides.at(-1)], [{ cover: true }, { end: true }]);
  assert.deepEqual(d.meta.cover.skills, [['Заварник', '40% верных']], 'на обложке слабые навыки и процент группы; сданный навык не повторяем');
  assert.equal(d.meta.cover.over, 'Повторение');
  const inner = d.slides.slice(1, -1).map((x) => x.slide);
  assert.equal(inner[0].type, 'points');
  assert.match(inner[0].title, /Заварник: <em>40%<\/em> верных/);
  assert.deepEqual(inner[0].cards.at(-1), ['У группы', '40% верных ответов']);
  assert.ok(inner.some((s) => s.type === 'quiz' && s.question && Number.isInteger(s.correct) && s.explain), 'есть вопрос с разбором');
  assert.deepEqual(d.meta.end.items, [['Заварник', 'Выбирает заварник по объёму']]);
  assert.equal(d.meta.plan.skills, 1);
});

// 26.11 ачивки под новую программу (Кирилл: «ачивки, если время останется, продумай»): docs/ENGINE-TZ.md раздел 11, SPEC.md 7.20
test('ачивки новой программы: этап, «сверх программы», «пробелы закрыты»; дополнительные навыки не мешают блоку и готовности', () => {
  const p = structuredClone(pack);
  p.skills['tea.brew'].extra = true; // дополнительный навык: быстрая группа его не проходит
  p.modules = [{ title: 'Вода и заварник', lessons: ['tea/01'], result: 'выбран заварник' }];
  const base = [ans('tea.water', 0), ans('tea.pot', 0)];
  const got = (answers, more = {}) => achievements(p, { answers, now: T0 + 3 * DAY, ...more }).earned;
  const ids = (answers, more) => got(answers, more).map((a) => a.id);
  // обязательные подтверждены: блок, этап и готовность к тестированию есть, хотя дополнительный навык не тронут
  assert.deepEqual(ids(base, { exams: [{ id: 't1', at: T0 + 2 * DAY }] }).sort(), ['block:1', 'exam-ready:t1', 'first-step', 'stage:1']);
  assert.equal(got(base).find((a) => a.id === 'stage:1').title, 'Этап пройден: Вода и заварник');
  // сверх программы: подтверждён дополнительный навык
  assert.ok(!ids(base).includes('beyond'));
  assert.ok(ids([...base, ans('tea.brew', 1, true, 'write')]).includes('beyond'));
  // тестирование: ошибка в навыке. Пока не исправил, ачивки нет; повтор в тот же день не считается; верный ответ позже: «Пробелы закрыты»
  const exam = [...base, ans('tea.pot', 1, false, 'pick', { exam: 't1' })];
  const fixedIn = (answers) => got(answers).find((a) => a.id === 'exam-fixed:t1');
  assert.equal(fixedIn(exam), undefined);
  assert.equal(fixedIn([...exam, { ...ans('tea.pot', 1, true, 'pick', { retry: true }), at: T0 + DAY + 1000 }]), undefined);
  assert.equal(fixedIn([...exam, ans('tea.pot', 2)]).title, 'Пробелы закрыты: Тестирование 1. Чай');
  // тестирование без ошибок: закрывать нечего
  assert.equal(fixedIn([...base, ans('tea.pot', 1, true, 'pick', { exam: 't1' })]), undefined);
});

test('ачивка «Готов к тестированию» не даётся, если к его началу навык не подтверждён', () => {
  const answers = [ans('tea.water', 0), ans('tea.pot', 0), ans('tea.brew', 5, true, 'write')];
  const got = achievements(pack, { answers, exams: [{ id: 't1', at: T0 + 2 * DAY }], now: T0 + 6 * DAY }).earned.map((a) => a.id);
  assert.ok(!got.includes('exam-ready:t1'));
});

test('ачивка «Неделя подряд»: по дням занятий и дням ответов', () => {
  const answers = Array.from({ length: 7 }, (_, i) => ans('tea.water', i));
  assert.ok(achievements(pack, { answers, now: T0 + 6 * DAY }).earned.some((a) => a.id === 'streak-7'));
  assert.ok(!achievements(pack, { answers: answers.slice(0, 6), now: T0 + 6 * DAY }).earned.some((a) => a.id === 'streak-7'));
});

test('рейтинг недели: считает усилие за эту неделю: разные навыки, подтверждённые нужным видом, и шаги практики', () => {
  assert.equal(new Date(weekStart(T0 + 2 * DAY) + 6 * 3600e3).toISOString(), '2026-11-02T00:00:00.000Z', 'неделя начинается в понедельник в полночь по Бишкеку');
  const answers = [
    ans('tea.water', -3), // прошлая неделя
    ans('tea.water', 0), ans('tea.water', 1), // один навык дважды: один балл
    ans('tea.pot', 1, false), ans('tea.pot', 1, true, 'pick', { retry: true }), // повтор после ошибки не считается
    ans('tea.brew', 2, true, 'build'), // слабее, чем требует навык
    ans('tea.brew', 2, true, 'make'), ans('tea.brew', 3, true, 'make'), // два шага практики
  ];
  assert.deepEqual(weekScore(pack, answers, { now: T0 + 4 * DAY }), { score: 3, skills: 1, steps: 2, at: T0 + 3 * DAY });
});

test('рейтинг недели: первые трое и своё место с соседями; отказ, мало участников, выключатель', () => {
  const rows = ['А', 'Б', 'В', 'Г', 'Д', 'Е'].map((name, i) => ({ id: 'u' + i, name, score: 10 - i, at: i }));
  const r = rating(rows, 'u4');
  assert.equal(r.place, 5);
  assert.equal(r.total, 6);
  assert.deepEqual(r.top.map((x) => x.name), ['А', 'Б', 'В']);
  assert.deepEqual(r.near.map((x) => [x.place, x.name, x.me]), [[4, 'Г', false], [5, 'Д', true], [6, 'Е', false]], 'весь список ученику не показывается: только соседи');
  assert.deepEqual(rating(rows, 'u0').near.map((x) => x.place), []);
  assert.deepEqual(rating(rows.map((x) => (x.id === 'u4' ? { ...x, out: true } : x)), 'u4'), { on: false, out: true });
  // 02.12: в группе из трёх рейтинг не появится никогда, а подсказка обещала «появится, когда наберут четверо»
  assert.deepEqual(rating(rows.slice(0, 3), 'u0'), { on: false, few: true, small: true }, 'в группе меньше четырёх: рейтинга не будет и при баллах у всех');
  assert.deepEqual(rating(rows.slice(0, 4).map((x, i) => (i === 3 ? { ...x, out: true } : x)), 'u0'), { on: false, few: true, small: true }, 'четверо, но один отказался: тоже не наберётся');
  assert.deepEqual(rating(rows.slice(0, 4).map((x, i) => (i === 3 ? { ...x, score: 0 } : x)), 'u0'), { on: false, few: true, small: false }, 'четверо в группе, у одного пока нет баллов: появится');
  assert.deepEqual(rating(rows, 'u4', { enabled: false }), { on: false, out: false });
  // равный счёт: выше тот, кто набрал раньше
  assert.deepEqual(rating([{ id: 'a', name: 'А', score: 5, at: 9 }, { id: 'b', name: 'Б', score: 5, at: 2 }, { id: 'c', name: 'В', score: 1, at: 1 }, { id: 'd', name: 'Г', score: 1, at: 3 }], 'a').top.map((x) => x.name), ['Б', 'А', 'В']);
  // ученик без баллов в списке не стоит и своего места не видит
  assert.equal(rating([...rows, { id: 'z', name: 'Я', score: 0 }], 'z').place, null);
});
