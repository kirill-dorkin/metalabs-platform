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
import { withScenes, sceneOf, levelsOf, marksAt, real, MOVES } from '../../engine/kit/explain.js';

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
  assert.deepEqual(d.meta.end.items, [['Вода для чая', 'Зелёный чай заваривают водой 80 градусов']], 'в итоге главные навыки; часть навыка отдельной строкой не идёт');
  assert.equal(d.meta.end.next, 'Чай #2. Заваривание', 'назван следующий урок по карте курса');
  const kinds = d.slides.map((x) => (x.cover ? 'cover' : x.end ? 'end' : x.slide.type));
  assert.deepEqual(kinds, ['cover', 'stage', 'stage', 'quiz', 'stage', 'stage', 'indent', 'points', 'theory', 'theory', 'task', 'task', 'end'], 'обложка → объяснение → тест → перерыв → практика → итог');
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
