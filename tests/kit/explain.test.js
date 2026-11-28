// Урок из списка навыков (docs/ENGINE-TZ.md, раздел 4.5; Кирилл 26.11: «надо, чтобы был список навыков, которые за урок мы
// изучим, затем движок сам слайды составляет для объяснения»). У навыка есть карточка объяснения из ходов; урок это список
// навыков; сцены презентации собирает движок. Сценарий: методист пишет навыки и перечисляет их в уроке, презентация готова.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mini } from './fixture.js';
import { compile } from '../../engine/kit/pack.js';
import { check, errorsOf, sceneLimits } from '../../engine/kit/check.js';
import { lessonPlan, lessonTest } from '../../engine/kit/plan.js';
import { deck } from '../../engine/kit/deck.js';
import { withScenes, sceneOf, coreOf, levelsOf, marksAt, real, MOVES } from '../../engine/kit/explain.js';
import { bridges } from '../../engine/kit/adapt.js';
import { states } from '../../engine/kit/memory.js';

const ALIAS = { лист: 'li', список: 'ul', чай: 'p' };
const ask = (question) => ({ move: 'ask', min: 1, title: 'Проверим', question, choices: ['да', 'нет', 'иногда'], correct: 0, explain: 'Потому что да.' });
// тот же мини-курс про чай, но первый урок задан только списком навыков: сцен в файле урока нет
function byCards() {
  const s = mini();
  const [water, pot] = s.skills;
  Object.assign(water, {
    about: 'какой она должна быть', gist: 'Зелёный чай заваривают водой 80 градусов',
    explain: [
      { move: 'why', min: 1.5, title: 'Кипяток *портит* зелёный чай', frames: [{ label: 'Кипяток', page: 'Горько' }, { label: '80 градусов', page: 'Вкусно', say: 'Вода остыла: чай не горчит.' }], sum: 'Какой водой заваривать?' },
      { move: 'parts', min: 2, title: 'Из чего состоит *запись*', frames: [{ code: '<чай>зелёный</чай>' }, { mark: ['<чай>'], name: 'начало', say: 'Здесь чай начинается.' }, { mark: ['</чай>'], name: 'конец', say: 'Здесь заканчивается.' }], sum: true },
      ask('Какой водой заваривают зелёный чай?'),
    ],
  });
  Object.assign(pot, {
    of: 'tea.water', gist: 'Заварник берут по числу гостей',
    explain: [
      { move: 'show', min: 2, title: 'Собираем по шагам', view: 'boxes', frames: [{ code: '<список>\n</список>', say: 'Пустой список.' }, { code: '<список>\n  <лист>улун</лист>\n</список>', mark: [['<лист>улун</лист>', 'внутри']], say: 'Лист внутри списка.' }] },
      { move: 'versus', min: 2, title: 'Верно и *ошибка*', frames: [{ label: 'Верно', code: '<список><лист>улун</лист></список>' }, { label: 'Ошибка', code: '<список><лист>улун</список></лист>', bad: true, say: 'Закрыли не по порядку.' }] },
      { move: 'indent', min: 2, title: 'Расставьте отступы', code: '<список>\n  <лист>улун</лист>\n</список>' },
      { move: 'cards', min: 1.5, title: 'Что учесть', cards: [['Объём', 'по числу гостей'], ['Материал', 'глина держит тепло']] },
    ],
  });
  const first = s.lessons[0];
  delete first.scenes;
  first.alias = ALIAS;
  first.cover = { over: 'Первое занятие', sub: 'Сегодня про воду и заварник.', aim: 'Понять принцип.' };
  return s;
}

test('урок из списка навыков: сцены собраны из карточек объяснения, по порядку навыков урока', () => {
  const { pack, issues } = compile(byCards());
  assert.deepEqual(errorsOf(issues), []);
  const L = pack.lessons['tea/01'];
  assert.deepEqual(L.scenes.map((s) => [s.id, s.role, s.type, s.minutes, s.must]), [
    ['tea.water:1', 'hook', 'stage', 1.5, true], ['tea.water:2', 'model', 'stage', 2, true], ['tea.water:3', 'check', 'quiz', 1, true],
    ['tea.pot:1', 'demo', 'stage', 2, true], ['tea.pot:2', 'model', 'stage', 2, true], ['tea.pot:3', 'check', 'indent', 2, true], ['tea.pot:4', 'model', 'points', 1.5, true],
  ]);
  assert.ok(L.scenes.every((s) => s.section === 'Вода для чая'), 'на слайдах части навыка стоит название главного навыка: «Заварник» записан частью «Воды для чая»');
  assert.deepEqual(L.scenes.map((s) => s.tag), ['Зачем', 'Новое понятие', 'Проверка', 'По шагам', 'Не путать', 'Практика', 'Главное'], 'подпись над заголовком говорит, что это за ход');
  const [why, parts, quiz, show] = L.scenes;
  assert.equal(why.title, 'Кипяток <em>портит</em> зелёный чай', 'слово в звёздочках выделено цветом');
  assert.deepEqual([why.mode, why.view, why.steps, why.sum], ['tabs', 'page', 2, 'Какой водой заваривать?']);
  assert.deepEqual([parts.mode, parts.view, parts.steps, parts.sum, parts.term], ['parts', 'none', 3, 'Зелёный чай заваривают водой 80 градусов', 'Вода для чая'], '«sum: true» ставит под объяснением суть навыка');
  assert.deepEqual([quiz.question, quiz.choices.length, quiz.correct], ['Какой водой заваривают зелёный чай?', 3, 0]);
  assert.deepEqual([show.mode, show.view, show.alias], ['steps', 'boxes', ALIAS], 'учебная запись русскими словами переводится в настоящие теги');
  assert.equal(pack.skills['tea.pot'].of, 'tea.water');
  assert.equal(pack.skills['tea.water'].gist, 'Зелёный чай заваривают водой 80 градусов');
  // у урока со своими сценами ничего не меняется
  assert.deepEqual(pack.lessons['tea/02'].scenes.map((s) => s.id), ['brew', 'brew-check']);
  // план урока считает собранные сцены как обычные: 12 минут объяснения, практике достаётся остальное
  const plan = lessonPlan(pack, 'tea/01');
  assert.equal(plan.presentation.minutes, 12);
  assert.equal(plan.timeline.parts[3].minutes, 58);
});

test('презентация урока из навыков: на обложке список главных навыков, в итоге их суть, порядок по формуле урока', () => {
  const { pack } = compile(byCards());
  const d = deck(pack, 'tea/01');
  assert.equal(d.from, null, 'старой презентации у урока нет: слайды целиком от движка');
  assert.deepEqual(d.meta.cover, { kit: true, over: 'Первое занятие', sub: 'Сегодня про воду и заварник.', aim: 'Понять принцип.', skills: [['Вода для чая', 'какой она должна быть']] });
  assert.deepEqual(d.meta.end.items.map(([t, g]) => [t, g]), [['Вода для чая', 'Зелёный чай заваривают водой 80 градусов']], 'в итоге главные навыки; часть навыка отдельной строкой не идёт');
  assert.equal(d.meta.end.next, 'Чай #2. Заваривание', 'назван следующий урок по карте курса');
  const kinds = d.slides.map((x) => (x.cover ? 'cover' : x.end ? 'end' : x.slide.type));
  assert.deepEqual(kinds, ['cover', 'stage', 'stage', 'quiz', 'stage', 'stage', 'indent', 'points', 'task', 'task', 'task', 'end'], 'обложка → объяснение → тест → практика → итог (перерыв кнопкой)');
  // 26.11 (Кирилл: «перерыв… учитель сам мог выбирать и ставить по своему усмотрению, а не через фиксированный слайд»): слайда перерыва нет
  assert.ok(!d.slides.some((x) => x.slide && x.slide.type === 'rest'), 'перерыв включают кнопкой, отдельного слайда нет');
  assert.deepEqual(d.slides[8].slide.go, ['Открыть тест урока', '/me/#/train/tea/01'], 'у слайда теста явная кнопка перехода: режим урока в кабинете ученика');
  assert.ok(d.slides.every((x) => !x.slide || (!('skills' in x.slide) && !('role' in x.slide) && !('must' in x.slide))), 'служебные поля движка на слайд не попадают');
});

test('проверка карточки объяснения: ошибки названы по-русски и с адресом', () => {
  const texts = (change) => { const s = byCards(); change(s); return errorsOf(check(s)).map((i) => `${i.where}: ${i.text}`).join('\n'); };
  const step = (s, skill, k) => s.skills.find((x) => x.id === skill).explain[k];
  assert.match(texts((s) => { step(s, 'tea.water', 0).move = 'dance'; }), /навык tea\.water · ход 1: move: неизвестный ход «dance»/);
  assert.match(texts((s) => { delete step(s, 'tea.water', 1).min; }), /навык tea\.water · ход 2: min: сколько минут/);
  assert.match(texts((s) => { delete s.skills[0].gist; }), /навык tea\.water: нет сути навыка одним предложением \(gist\)/);
  assert.match(texts((s) => { step(s, 'tea.water', 2).correct = 7; }), /ход 3: верный ответ \(correct\) не указывает на существующий вариант/);
  assert.match(texts((s) => { step(s, 'tea.water', 1).frames[1].mark = ['<кофе>']; }), /ход 2: кадр 2: пометка \(mark\) не найдена в коде/);
  assert.match(texts((s) => { step(s, 'tea.pot', 0).frames[1].code = '<список>\n  <лист>улун\n</список>'; }), /навык tea\.pot · ход 1: кадр 2: в коде не закрыт тег/, 'пример кода проверяет машина');
  assert.match(texts((s) => { step(s, 'tea.pot', 1).frames[1].code = '<список><лист>улун</лист></список>'; }), /ход 2: кадр 2: кадр помечен как ошибка, а теги в нём закрыты верно/);
  assert.match(texts((s) => { step(s, 'tea.pot', 1).frames[0].label = ''; }), /ход 2: переключатель: нужно не меньше двух кадров, у каждого подпись/);
  assert.match(texts((s) => { step(s, 'tea.pot', 0).frames[0].say = ''; }), /ход 1: по шагам: нужно не меньше двух кадров, у каждого фраза учителя/);
  assert.match(texts((s) => { step(s, 'tea.water', 1).frames.pop(); }), /ход 2: по частям: первый кадр без выбора, дальше не меньше двух частей/);
  assert.match(texts((s) => { step(s, 'tea.pot', 2).code = '<список>\n<лист>улун</лист>\n</список>'; }), /ход 3: отступы в коде не совпадают с вложенностью: должны быть уровни 0, 1, 0/);
  assert.match(texts((s) => { step(s, 'tea.pot', 3).cards = [['Одна']]; }), /ход 4: cards: нужно не меньше двух карточек/);
  // правило презентации действует и на собранный урок: три объясняющих экрана подряд без действия учеников это ошибка
  assert.match(texts((s) => { const e = s.skills[1].explain; [e[2], e[3]] = [e[3], e[2]]; }), /объясняющих экранов подряд больше двух \(tea\.pot:1, tea\.pot:2, tea\.pot:3\)/);
  assert.match(texts((s) => { s.skills[1].of = 'tea.nothing'; }), /навык tea\.pot: of: главного навыка «tea\.nothing» нет в этом уроке/);
  assert.match(texts((s) => { s.skills[1].of = 'tea.brew'; }), /навык tea\.pot: of: главного навыка «tea\.brew» нет в этом уроке/, 'часть и главный навык изучаются в одном уроке');
  assert.match(texts((s) => { s.skills[0].of = 'tea.pot'; }), /of: «tea\.(pot|water)» сам записан частью другого навыка/, 'частей у части не бывает');
  // у навыка нет ни карточки, ни своей сцены в уроке
  assert.match(texts((s) => { delete s.skills[1].explain; }), /tea\/01 · навык tea\.pot: нет обязательной сцены с объяснением/);
  // предупреждение, а не ошибка: объяснение без действия учеников
  const s = byCards();
  s.skills[0].explain.pop();
  assert.ok(check(s).some((i) => i.level === 'warn' && /навык tea\.water/.test(i.where) && /нет действия учеников/.test(i.text)));
});

test('слов на экране: у хода по шагам считается самый длинный кадр, а не все сразу', () => {
  const long = 'слово '.repeat(30).trim();
  const one = sceneOf({ id: 'a', title: 'А', gist: 'суть' }, { move: 'show', min: 1, title: 'Тема', frames: [{ code: 'x', say: long }, { say: long }, { say: long }] }, 0);
  assert.deepEqual(sceneLimits(one), [], 'на экране одновременно один кадр: 31 слово');
  const big = sceneOf({ id: 'a', title: 'А', gist: 'суть' }, { move: 'show', min: 1, title: 'Тема', frames: [{ code: 'x', say: long + ' ' + long + ' ' + long }, { say: 'коротко' }] }, 0);
  assert.match(sceneLimits(big)[0][1], /91 слов на экране \(предел 70\)/);
});

test('навык, которому учит задание с подсказками, не требует сцены и не попадает в тест урока до практики', () => {
  const s = byCards();
  s.skills.push({ id: 'tea.cup', title: 'Чашка', can: 'Прогревает чашку перед чаем', kind: 'do', proof: 'build', needs: [] });
  s.lessons[0].skills.push('tea.cup');
  s.lessons[0].items.push({ id: 'c1', skill: 'tea.cup', type: 'order', text: 'Соберите порядок', lines: ['Налить кипяток', 'Подождать', 'Вылить'], explain: 'Сначала греем.' },
    { id: 'c2', skill: 'tea.cup', type: 'choice', text: 'Зачем греть чашку?', options: ['чай не остынет', 'так красивее', 'так принято'], correct: 0, explain: 'Тёплая чашка не забирает тепло.' });
  assert.match(errorsOf(check(s)).map((i) => i.text).join('\n'), /нет обязательной сцены с объяснением/, 'пока навыка нет ни в презентации, ни в задании с подсказками, это ошибка');
  s.lessons[0].practice[0] = { id: 'guided', step: 'guided', minutes: 15, title: 'По шагам', skills: ['tea.cup'], steps: ['Налейте кипяток в чашку', 'Подождите минуту', 'Вылейте воду'], check: 'Чашка тёплая' };
  const { pack, issues } = compile(s);
  assert.deepEqual(errorsOf(issues), []);
  const t = lessonTest(pack, pack.lessons['tea/01'], { minutes: 10 });
  assert.ok(t.items.length && !t.items.some((id) => pack.items[id].skill === 'tea.cup'), 'тест идёт до практики: навык, которому учит практика, в него не входит');
  assert.ok(!t.later.includes('tea.cup'));
});

test('учебная запись: перевод в настоящие теги, уровни вложенности и пометки', () => {
  assert.equal(real('<список>\n  <лист>улун</лист>\n</список>', ALIAS), '<ul>\n  <li>улун</li>\n</ul>');
  assert.equal(real('<неизвестно>x</неизвестно>', ALIAS), '<span>x</span>', 'слово не из словаря считается обычным парным тегом');
  assert.equal(real('<p>x</p>', ALIAS), '<p>x</p>');
  assert.deepEqual(levelsOf('<секция>\n<блок>\n<текст>Привет</текст>\n</блок>\n</секция>', { секция: 'section', блок: 'div', текст: 'p' }), [0, 1, 2, 1, 0]);
  assert.deepEqual(levelsOf('<ul>\n<li>чай</li>\n<li>\n<img>\n</li>\n</ul>'), [0, 1, 1, 2, 1, 0], 'одиночный тег уровень не меняет');
  assert.deepEqual(marksAt('<p>a</p><p>b</p>', ['<p>', ['<p>', 'второй']]), [[0, 3, ''], [8, 11, 'второй']], 'следующая пометка ищется после предыдущей');
  assert.equal(marksAt('<p>a</p>', ['<h1>']), null);
  assert.deepEqual(Object.keys(MOVES), ['why', 'show', 'parts', 'versus', 'cards', 'ask', 'indent']);
  assert.equal(withScenes(mini()).lessons[0].scenes.length, 7, 'урок со своими сценами не трогаем');
});

// ───────── 25.11 навык как атом (Кирилл: «нужно, чтобы это не статичная презентация хорошо сделанная была, а были конкретные
// навыки атомарные и презентацию собрал движок»). В навыке лежит всё своё: паспорт, объяснение и упражнения. Урок это список
// навыков и задания практики. Сценарий: методист пишет навык один раз и называет его в уроке; всё остальное собирает движок.
function atoms() {
  const s = byCards();
  const [water, pot, brew] = s.skills;
  const mine = (lesson, skill) => lesson.items.filter((i) => i.skill === skill.id).map(({ skill: _, ...it }) => it);
  water.items = mine(s.lessons[0], water);
  pot.items = mine(s.lessons[0], pot);
  brew.items = mine(s.lessons[1], brew);
  // «Заварник» и «Заваривание» самостоятельные понятия со своими карточками; у «Заварника» опорным назван второй ход
  delete pot.of;
  Object.assign(pot, { about: 'какой взять' });
  pot.explain[1].core = true;
  pot.explain.push(ask('Какой заварник взять на двоих?'));
  Object.assign(brew, {
    about: 'в каком порядке', gist: 'Сначала вода, потом заварник, потом чай',
    explain: [
      { move: 'parts', min: 3, title: 'Три *шага*', frames: [{ code: '<чай>улун</чай>' }, { mark: ['<чай>'], name: 'вода', say: 'Сначала греем воду.' }, { mark: ['</чай>'], name: 'чай', say: 'В конце заливаем чай.' }], sum: true },
      ask('С чего начинают заваривание?'),
    ],
  });
  s.lessons = s.lessons.map(({ scenes, items, alias, ...l }) => l); // в уроке остались название, список навыков и практика
  s.course.alias = ALIAS; // словарь учебной записи общий на курс: навык работает в любом уроке, куда его поставят
  return s;
}
const T0 = Date.UTC(2026, 10, 2, 6), DAY = 864e5;
// группа из 10 учеников: know из них ответили про заварник верно, остальные неверно
const group = (pack, know) => Array.from({ length: 10 }, (_, i) => states(pack, [{ skill: 'tea.pot', at: T0, ok: i < know, how: 'pick' }], T0 + DAY));
const slide = (d, n) => d.slides[n].slide;

test('навык как атом: упражнения лежат в навыке; перенесли навык в другой урок → оба урока пересобрались целиком', () => {
  const { pack, issues } = compile(atoms());
  assert.deepEqual(errorsOf(issues), []);
  const first = pack.lessons['tea/01'];
  assert.deepEqual(first.items, ['tea/01#w1', 'tea/01#w2', 'tea/01#p1', 'tea/01#p2'], 'упражнения навыков пришли в урок в порядке его навыков');
  assert.equal(pack.items['tea/01#p1'].skill, 'tea.pot', 'у упражнения записан навык, в котором оно лежит');
  const d1 = deck(pack, 'tea/01');
  assert.deepEqual(d1.meta.cover.skills.map((x) => x[0]), ['Вода для чая', 'Заварник']);
  assert.deepEqual(d1.meta.end.items.map((x) => x[0]), ['Вода для чая', 'Заварник']);
  assert.deepEqual(d1.meta.plan, { parts: [{ kind: 'presentation', minutes: 13 }, { kind: 'test', minutes: 10 }, { kind: 'break', minutes: 10 }, { kind: 'practice', minutes: 57 }], why: [], skills: 2, heads: 2, built: true },
    '«Состав урока»: расклад 90 минут и сколько в уроке понятий и навыков');
  assert.deepEqual(new Set(d1.plan.test.items.map((id) => pack.items[id].skill)), new Set(['tea.water', 'tea.pot']), 'тест урока: упражнения обоих навыков');
  assert.deepEqual(d1.slides.filter((x) => x.atom).map((x) => x.atom), ['Вода для чая', 'Вода для чая', 'Вода для чая', 'Заварник', 'Заварник', 'Заварник', 'Заварник', 'Заварник'], '«Состав урока» идёт по навыкам: у каждого свои слайды');
  // навык, которому учит задание по шагам: слайдов у него нет, в «Составе урока» он назван отдельно
  const hand = atoms();
  hand.skills.push({ id: 'tea.cup', title: 'Чашка', can: 'Прогревает чашку перед чаем', kind: 'do', proof: 'build', needs: [], items: [
    { id: 'c1', type: 'order', text: 'Соберите порядок', lines: ['Налить кипяток', 'Подождать', 'Вылить'], explain: 'Сначала греем.' },
    { id: 'c2', type: 'choice', text: 'Зачем греть чашку?', options: ['чай не остынет', 'так красивее', 'так принято'], correct: 0, explain: 'Тёплая чашка не забирает тепло.' }] });
  hand.lessons[0].skills.push('tea.cup');
  hand.lessons[0].practice[0] = { id: 'guided', step: 'guided', minutes: 15, title: 'По шагам', skills: ['tea.cup'], steps: ['Налейте кипяток в чашку', 'Подождите минуту', 'Вылейте воду'], check: 'Чашка тёплая' };
  const byHand = compile(hand);
  assert.deepEqual(errorsOf(byHand.issues), []);
  assert.deepEqual([deck(byHand.pack, 'tea/01').meta.plan.skills, deck(byHand.pack, 'tea/01').meta.plan.byHand], [3, ['Чашка']]);

  // методист переносит «Заварник» во второй урок: меняются две строки со списками навыков, больше ничего
  const s = atoms();
  s.lessons[0].skills = ['tea.water'];
  s.lessons[1].skills = ['tea.pot', 'tea.brew'];
  const moved = compile(s);
  assert.deepEqual(errorsOf(moved.issues), []);
  const a = deck(moved.pack, 'tea/01'), b = deck(moved.pack, 'tea/02');
  assert.deepEqual(a.plan.presentation.scenes.map((x) => x.id), ['tea.water:1', 'tea.water:2', 'tea.water:3'], 'в первом уроке остались слайды одного навыка');
  assert.deepEqual([a.meta.cover.skills.map((x) => x[0]), a.meta.end.items.map((x) => x[0]), a.meta.plan.parts[0].minutes], [['Вода для чая'], ['Вода для чая'], 4.5]);
  assert.ok(a.plan.test.items.length && a.plan.test.items.every((id) => moved.pack.items[id].skill === 'tea.water'), 'тест первого урока: только про воду');
  assert.deepEqual(b.plan.presentation.scenes.map((x) => x.id.split(':')[0]), ['tea.pot', 'tea.pot', 'tea.pot', 'tea.pot', 'tea.pot', 'tea.brew', 'tea.brew'], 'слайды «Заварника» ушли во второй урок вместе с навыком');
  assert.deepEqual(b.meta.cover.skills.map((x) => x[0]), ['Заварник', 'Заваривание']);
  assert.deepEqual(moved.pack.lessons['tea/02'].items, ['tea/02#p1', 'tea/02#p2', 'tea/02#b1', 'tea/02#b2'], 'упражнения переехали вместе с навыком');
  assert.equal(b.meta.plan.parts[0].minutes, 12.5);

  // порядок навыков в списке урока движок сверяет с зависимостями: навык нельзя объяснять раньше того, на чём он стоит
  const wrong = atoms();
  wrong.lessons[0].skills = ['tea.pot', 'tea.water'];
  assert.match(errorsOf(check(wrong)).map((i) => `${i.where}: ${i.text}`).join('\n'), /навык tea\.pot: предпосылка «tea\.water» изучается позже/);
});

test('опорный ход навыка: названный автором, иначе первый ход с сутью навыка, иначе первый объясняющий', () => {
  const [water, pot, brew] = atoms().skills;
  assert.equal(coreOf(pot), 1, 'автор назвал опорным ход «не путать»');
  assert.equal(coreOf(water), 1, 'ход «по частям» показывает суть навыка (sum: true)');
  assert.equal(coreOf(brew), 0);
  assert.equal(coreOf({ explain: [ask('Вопрос?')] }), -1, 'у навыка только вопрос: опоры нет');
  const scenes = compile(atoms()).pack.lessons['tea/01'].scenes;
  assert.deepEqual(scenes.filter((x) => x.core).map((x) => x.id), ['tea.water:2', 'tea.pot:2'], 'опорный слайд у навыка один');
});

test('повторение из карточки: группа не знает навык прошлого урока → в начало урока встают его опорный слайд и вопрос; знает половина → вопрос с обсуждением', () => {
  const { pack } = compile(atoms());
  // меньше 30%: объяснить заново. Из карточки берутся не все пять слайдов навыка, а опорный и вопрос классу
  const low = bridges(pack, 'tea/02', { students: group(pack, 2) });
  assert.deepEqual(low.before.map((x) => [x.id, x.minutes, x.role, x.must]), [['bridge:tea/01:tea.pot:2', 2, 'recall', true], ['bridge:tea/01:tea.pot:5', 1, 'recall', true]]);
  const d = deck(pack, 'tea/02', { before: low.before, why: low.why, group: 'Группа 1' });
  assert.deepEqual([slide(d, 1).type, slide(d, 1).tag, slide(d, 1).section, slide(d, 1).minutes], ['stage', 'Вспомнить', 'Заварник', 2], 'слайд из карточки навыка с пометкой «Вспомнить»');
  assert.deepEqual(d.slides.slice(1, 5).map((x) => x.atom), ['Заварник', 'Заварник', 'Заваривание', 'Заваривание'], 'у слайда подписан навык, из карточки которого он собран');
  assert.deepEqual([slide(d, 2).type, slide(d, 2).tag, slide(d, 2).question], ['quiz', 'Вспомнить', 'Какой заварник взять на двоих?']);
  assert.equal(slide(d, 3).section, 'Заваривание', 'дальше идёт сам урок');
  assert.ok(!('from' in slide(d, 1)) && !('core' in slide(d, 1)), 'служебные поля движка на слайд не попадают');
  assert.deepEqual([d.meta.plan.group, d.meta.plan.parts.map((p) => p.minutes)], ['Группа 1', [7, 10, 10, 63]], 'объяснение выросло на 3 минуты повторения');
  assert.match(d.meta.plan.why[0], /«Заварник» знают 20% группы: в начало урока поставлено объяснение заново/);
  // 30–70%: тот же вопрос из карточки, но с обсуждением в парах
  const mid = bridges(pack, 'tea/02', { students: group(pack, 5) });
  assert.deepEqual(mid.before.map((x) => [x.id, x.discuss]), [['bridge:tea/01:tea.pot:5', true]]);
  const dm = deck(pack, 'tea/02', { before: mid.before, why: mid.why });
  assert.deepEqual([slide(dm, 1).type, slide(dm, 1).tag], ['quiz', 'Вспомнить: обсудите в парах']);
  // больше 70%: ничего не добавляется
  assert.deepEqual(bridges(pack, 'tea/02', { students: group(pack, 8) }).before, []);
  assert.equal(slide(deck(pack, 'tea/02'), 1).section, 'Заваривание');
});

test('повторение без слайда: объяснение навыка лежит в старой презентации другого урока → время оставлено, причина названа', () => {
  const { pack } = compile(mini());
  pack.lessons['tea/01'].scenes.forEach((x, i) => { x.at = i + 1; }); // так записан урок по старой презентации: сцена это номер её слайда
  const low = bridges(pack, 'tea/02', { students: group(pack, 2) });
  const d = deck(pack, 'tea/02', { before: low.before, why: low.why });
  assert.deepEqual(d.plan.presentation.scenes.map((x) => x.id), ['bridge:tea/01:pot', 'bridge:tea/01:pot-demo', 'brew', 'brew-check'], 'в плане повторение есть: 14 минут на него оставлено');
  assert.deepEqual(d.slides.slice(1, 3).map((x) => x.slide.tag), ['brew', 'brew-check'], 'чужой слайд в презентацию не перенести: её слайды начинаются с урока');
  assert.match(d.meta.plan.why.at(-1), /Слайда для повторения нет: «Заварник»\. .*Повторите у доски/);
});

test('учитель сократил объяснение: понятие, которое не успеть, уходит с обложки, из теста урока и из итога', () => {
  const { pack } = compile(atoms());
  const d = deck(pack, 'tea/01', { budget: 5 });
  assert.deepEqual(d.plan.presentation.scenes.map((x) => x.id), ['tea.water:1', 'tea.water:2', 'tea.water:3']);
  assert.deepEqual([d.meta.cover.skills.map((x) => x[0]), d.meta.end.items.map((x) => x[0])], [['Вода для чая'], ['Вода для чая']], 'на обложке и в итоге только то, что сегодня объяснят');
  assert.ok(d.plan.test.items.length && d.plan.test.items.every((id) => pack.items[id].skill === 'tea.water'), 'в тесте урока нет вопросов про то, что не объясняли');
  assert.deepEqual([d.meta.plan.heads, d.meta.plan.skills, d.meta.plan.parts.map((p) => p.minutes)], [1, 1, [4.5, 10, 10, 65.5]]);
  assert.match(d.meta.plan.why[0], /Не успеть: Заварник\. Это уйдёт в «продолжим на следующем уроке»/);
});

// ───────── 25.11 всё по навыкам (Кирилл о практике первого урока: «Как мы будем на первом уроке писать код, если мы ничего для
// этого не выучили… Надо, чтобы всё было по навыкам и это проверялось. Нельзя „Откройте её в VS Code“, пока мы не скачали его.
// Нельзя „перепишите <meta charset>“, потому что мы каркас не изучили и вообще мы теги ещё не проходили»).
// Сценарий: методист пишет задание практики. Сборка не пропускает шаг, который опирается на невыученное.
function byHands() {
  const s = atoms();
  // чем делают задания: телефон есть у всех, а чайником сначала надо научиться пользоваться
  s.course.tools = { phone: { title: 'Тренажёр на телефоне' }, kettle: { title: 'Чайник', skill: 'tea.kettle' } };
  const q = (id, text) => ({ id, type: 'choice', text, options: ['да', 'нет', 'иногда'], correct: 0, explain: 'Потому что да.' });
  const build = (id) => ({ id, type: 'order', text: 'Соберите порядок', lines: ['Сначала', 'Потом', 'В конце'], explain: 'По порядку.' });
  s.skills.push(
    { id: 'tea.kettle', title: 'Включить чайник', can: 'Наливает воду и включает чайник', kind: 'do', proof: 'build', needs: [], items: [build('h1'), q('h2', 'Сколько воды налить?')] },
    { id: 'tea.cup', title: 'Чашка', can: 'Прогревает чашку кипятком перед чаем', kind: 'do', proof: 'build', needs: ['tea.kettle'], items: [build('c1'), q('c2', 'Зачем греть чашку?')] },
  );
  s.skills[1].tags = ['ul', 'li']; // «Заварник» вводит два настоящих тега: до него их писать нельзя
  s.lessons[0].skills.push('tea.kettle', 'tea.cup');
  s.lessons[0].practice = [
    { id: 'guided', step: 'guided', tool: 'kettle', minutes: 15, title: 'По шагам: греем чашку', steps: [
      { do: 'Налейте воду и включите чайник', skill: 'tea.kettle' },
      { do: 'Налейте кипяток в чашку и вылейте через минуту', skill: 'tea.cup' },
    ] },
    { id: 'solo', step: 'solo', tool: 'phone', minutes: 15, title: 'Сам: тренажёр', skills: ['tea.water', 'tea.pot'] },
  ];
  s.lessons[1].practice = [{ id: 'solo', step: 'solo', tool: 'kettle', minutes: 30, title: 'Свой рецепт', steps: [{ do: 'Заварите чай по шагам урока', skill: 'tea.brew' }] }];
  return s;
}
const problems = (change) => { const s = byHands(); change(s); return errorsOf(check(s)).map((i) => `${i.where}: ${i.text}`).join('\n'); };
const task = (s, n = 0, lesson = 0) => s.lessons[lesson].practice[n];

test('всё по навыкам: шаг практики нельзя делать инструментом, которым ещё не научили пользоваться', () => {
  assert.deepEqual(errorsOf(check(byHands())), [], 'сначала шаг, который учит включать чайник, потом шаг с кипятком: так можно');
  // как было в первом уроке: «Откройте её в VS Code», а VS Code ещё не скачали
  assert.match(problems((s) => { task(s).steps.shift(); }), /tea\/01 · задание guided · шаг 1: шаг делают в «Чайник», а навык «Включить чайник» ещё не выучен: сначала шаг, который ему учит/);
  // во втором уроке чайник уже освоен: задание в нём проходит без шага про чайник
  assert.equal(problems((s) => { task(s, 0, 1).steps = [{ do: 'Заварите чай', skill: 'tea.brew' }]; }), '');
  assert.match(problems((s) => { task(s).tool = 'лопата'; }), /задание guided: tool: чем ученик делает задание \(phone, kettle\)/);
  assert.match(problems((s) => { delete task(s, 1).tool; }), /задание solo: tool: чем ученик делает задание/);
});

test('всё по навыкам: шаг опирается только на то, чему уже учили; учить новому может только задание с подсказками', () => {
  assert.match(problems((s) => { task(s).steps.push({ do: 'Заварите чай', skill: 'tea.brew' }); }), /шаг 3: опирается на навык «Заваривание», а он изучается позже \(tea\/02\)/);
  assert.match(problems((s) => { task(s).steps.reverse(); }), /шаг 1: учит навыку «Чашка», а он стоит на «Включить чайник»: этому ещё не учили/);
  assert.match(problems((s) => { task(s).step = 'solo'; task(s, 1).step = 'home'; }), /шаг 1: навыку «Включить чайник» ещё не учили: слайдов объяснения у него нет, а учить новому может только задание с подсказками/);
  assert.match(problems((s) => { task(s).steps[0] = 'Включите чайник'; }), /задание guided · шаг 1: у шага не назван навык: \{ "do": "что сделать", "skill": "навык" \}/);
  assert.match(problems((s) => { task(s).steps[1].skill = 'tea.nothing'; }), /шаг 2: навыка «tea\.nothing» нет среди навыков/);
  assert.match(problems((s) => { task(s, 1).skills = ['tea.cup']; task(s).steps.pop(); }), /задание solo: навык «Чашка» к этому заданию ещё не выучен/);
  // навыки шагов движок знает сам: навык, которому учит задание с подсказками, слайдов не требует и в тест урока до практики не входит
  const { pack } = compile(byHands());
  assert.deepEqual(pack.lessons['tea/01'].practice[0].skills, ['tea.kettle', 'tea.cup']);
  assert.ok(!lessonTest(pack, pack.lessons['tea/01'], { minutes: 10 }).items.some((id) => ['tea.kettle', 'tea.cup'].includes(pack.items[id].skill)));
  assert.deepEqual(deck(pack, 'tea/01').meta.plan.byHand, ['Включить чайник', 'Чашка']);
});

test('всё по навыкам: тег можно писать только после навыка, который его вводит', () => {
  // как было в первом уроке: «перепишите <meta charset>», а каркас документа ещё не проходили
  assert.match(problems((s) => { task(s).steps[1].do = 'Первой строкой перепишите: <meta charset="utf-8">'; }), /шаг 2: тег <meta> ещё не введён ни одним навыком этого и прошлых уроков/);
  assert.equal(problems((s) => { task(s).steps[1].do = 'Запишите рецепт списком: <ul> и <li>, как на слайде. Учебная запись <лист> тоже годится'; }), '', 'теги навыка этого урока и слова учебной записи можно');
  // упражнение: незнакомый тег в коде
  assert.match(problems((s) => { s.skills[0].items[0].code = '<table><tr><td>чай</td></tr></table>'; }), /tea\/01 · упражнение w1: тег <table> ещё не введён/);
  // 28.11: нарочно неверный вариант бывает выдуманным тегом (<phone> вместо tel:) — его нет ни в одном навыке курса, замечания нет;
  // настоящий тег курса, который ещё не прошли, в неверном варианте — замечание, как и раньше
  const decoy = (wrong, later) => problems((s) => {
    if (later) { s.skills.push({ id: 'tea.table', title: 'Стол', can: 'Накрывает стол', kind: 'fact', needs: [], tags: ['table'] }); s.lessons[1].skills.push('tea.table'); }
    Object.assign(s.skills[0].items[0], { type: 'choice', options: ['<p>чай</p>', wrong], correct: 0 });
  });
  assert.doesNotMatch(decoy('<blink>чай</blink>'), /тег <blink>/, 'выдуманный тег в неверном варианте');
  assert.match(decoy('<table>чай</table>', true), /упражнение w1: тег <table> ещё не введён/, 'настоящий тег курса, ещё не пройденный');
  // язык блока (tracks[].lang): в блоке TypeScript запись <Product> это тип, а не тег, если у упражнения нет своего "lang"
  const typed = (lang) => problems((s) => { s.course.tracks = [{ id: 'tea', name: 'Чай', ...(lang ? { lang } : {}) }]; delete s.skills[0].items[0].lang; s.skills[0].items[0].code = 'const list: Array<Product> = []'; });
  assert.match(typed(), /тег <product> ещё не введён/);
  assert.doesNotMatch(typed('ts'), /тег <product>/);
  // «напишите код»: тег, который ученик должен написать сам, либо показан в задании, либо относится к навыку упражнения
  const write = (text, accept) => ({ id: 'wr', type: 'write', lang: 'html', text, accept: [accept], reject: ['чай'], explain: 'Так.' });
  assert.match(problems((s) => { s.skills[0].items.push(write('Напишите пункт списка: улун', '<li>улун</li>')); }), /упражнение wr: ученик должен написать тег <li>, а он не показан в задании и не относится к навыку «Вода для чая»: назовите тег в тексте задания/);
  assert.equal(problems((s) => { s.skills[0].items.push(write('Напишите пункт списка тегом <li>: улун', '<li>улун</li>')); }), '');
  assert.equal(problems((s) => { s.skills[1].items.push(write('Напишите пункт списка: улун', '<li>улун</li>')); }), '', 'тег вводит сам навык упражнения');
  // во втором уроке теги первого уже известны
  assert.equal(problems((s) => { s.skills[2].items[0].lines = ['<ul>', '<li>улун</li>', '</ul>']; }), '');
});

test('всё по навыкам: слайд показывает только теги, которые уже ввели к этому слайду', () => {
  // «Вода для чая» идёт раньше «Заварника», а показывает его настоящий тег
  assert.match(problems((s) => { s.skills[0].explain[1].frames[0].code = '<ul>зелёный</ul>'; s.skills[0].explain[1].frames[1].mark = ['<ul>']; s.skills[0].explain[1].frames[2].mark = ['</ul>']; }),
    /tea\/01 · сцена tea\.water:2: на слайде тег <ul>, а его ещё не ввели: навык с этим тегом объясняется позже/);
  assert.equal(problems((s) => { s.skills[1].explain[4].question = 'Чем закрыть <ul>?'; }), '', 'навык показывает свои теги');
  assert.equal(problems((s) => { s.skills[2].explain[1].question = 'Что лежит внутри <ul>?'; }), '', 'следующий урок показывает теги прошлого');
});

// 25.11 термин (Кирилл: «надо, чтобы методист „термин“ мог добавлять»). Тег проверяется весь; слово проверяется, если его записали
// термином у навыка, который его вводит. Сценарий из жизни: «Сохраните: Ctrl+S» в шаге до навыка, где это объясняют.
test('всё по навыкам: слово-термин можно использовать только после навыка, который его вводит', () => {
  const terms = (change) => problems((s) => { s.skills.find((x) => x.id === 'tea.kettle').terms = ['чайник', 'Ctrl+S']; s.skills[2].terms = ['настаива']; change(s); });
  assert.equal(terms(() => {}), '', 'слово своего урока в шагах и упражнениях можно: к практике его уже ввели');
  // слово из следующего урока в шаге этого
  assert.match(terms((s) => { task(s).steps[1].do = 'Налейте кипяток и дайте чаю настаиваться'; }), /tea\/01 · задание guided · шаг 2: слово «настаива…» ещё не ввели: его вводит навык «Заваривание» \(tea\/02\)/);
  assert.match(terms((s) => { s.skills[0].items[0].text = 'Сколько настаивают чай?'; }), /tea\/01 · упражнение w1: слово «настаива…» ещё не ввели/);
  // на слайде: «Воду для чая» объясняют раньше, чем вводят слово «чайник» (его вводит навык, которому учит практика)
  assert.match(terms((s) => { s.skills[0].explain[0].frames[1].say = 'Выключили чайник: вода остыла.'; }), /tea\/01 · сцена tea\.water:1: на слайде слово «чайник…», а его ещё не ввели/);
  // слово ищется с начала слова и без учёта регистра; внутри другого слова не находится
  assert.equal(terms((s) => { s.skills[0].items[0].text = 'Что значит «перенастаивать» и «CTRL+SHIFT»?'; }), '');
  assert.match(terms((s) => { task(s).steps[0].do = 'Нажмите ctrl+s'; s.skills.find((x) => x.id === 'tea.kettle').terms = ['чайник']; s.skills[2].terms = ['Ctrl+S']; }), /слово «Ctrl\+S…» ещё не ввели/);
  assert.match(problems((s) => { s.skills[0].terms = 'вода'; }), /навык tea\.water: terms: слова, которые вводит навык, списком/);
});
