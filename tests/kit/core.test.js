// Ядро движка-конструктора (docs/ENGINE-TZ.md): стандарт, карта курса, расклад урока, упражнения, проверка пакета.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mini } from './fixture.js';
import { check, errorsOf } from '../../engine/kit/check.js';
import { compile } from '../../engine/kit/pack.js';
import { frame, timeline, fit, replan, lessonTest, lessonPlan, explainRuns } from '../../engine/kit/plan.js';
import { expand, points, classDays, roadmap } from '../../engine/kit/roadmap.js';
import { view, grade, shape, prove, normCode, htmlBalanced, givenOf, lengthCue } from '../../engine/kit/items.js';

const errs = (src) => errorsOf(check(src)).map((e) => e.where + ': ' + e.text);
const has = (list, part) => assert.ok(list.some((t) => t.includes(part)), `нет ошибки «${part}» среди:\n  ${list.join('\n  ') || '(ошибок нет)'}`);

test('пакет: учебный мини-курс проходит проверку и собирается', () => {
  assert.deepEqual(errs(mini()), []);
  const { pack } = compile(mini());
  assert.equal(pack.roadmap.length, 5);
  assert.deepEqual(pack.roadmap.map((p) => p.kind), ['lesson', 'lesson', 'exam', 'review', 'reserve']);
  assert.equal(pack.skills['tea.brew'].proof, 'write', 'навык «делать руками» подтверждается только написанным');
  assert.equal(pack.skills['tea.water'].lesson, 'tea/01');
  assert.equal(pack.items['tea/02#b1'].how, 'build');
  assert.equal(pack.items['tea/02#b1'].minutes, 1);
  assert.deepEqual(pack.exams.t1.lessons, ['tea/01', 'tea/02']);
});

test('урок 90 минут: на презентацию остаётся 90 − 10 − 10 − 30 = 40, практике достаётся всё оставшееся', () => {
  const L = mini().course.lesson;
  assert.equal(frame(L).presentationMax, 40);
  const t = timeline(L, 34);
  assert.deepEqual(t.parts.map((p) => [p.kind, p.minutes]), [['presentation', 34], ['test', 10], ['break', 10], ['practice', 36]]);
  assert.equal(t.ok, true);
  const bad = timeline(L, 45);
  assert.equal(bad.ok, false);
  assert.equal(bad.short, 5, 'при презентации 45 минут практике не хватает 5 минут до нормы');
});

test('презентация: обязательные сцены всегда, дополнительные по порядку ролей, пока есть время', () => {
  const scenes = mini().lessons[0].scenes; // обязательных 20 мин, дополнительных: hook 2, check 3 и 4; итог (sum) идёт после практики
  const all = fit(scenes, { budget: 40 });
  assert.equal(all.minutes, 29);
  assert.deepEqual(all.dropped, []);
  assert.deepEqual(all.scenes.map((s) => s.id), scenes.filter((s) => s.role !== 'sum').map((s) => s.id), 'порядок урока сохраняется; итог в минуты объяснения не входит');
  const tight = fit(scenes, { budget: 27 });
  assert.deepEqual(tight.dropped, ['hook'], 'сначала остаются действия учеников (check), вопрос-зацепка уходит первым');
  assert.equal(tight.minutes, 27);
  assert.equal(tight.over, 0);
});

test('презентация: обязательное не помещается → видно, на сколько минут и какие навыки не успеть', () => {
  const scenes = mini().lessons[0].scenes;
  const r = fit(scenes, { budget: 15 });
  assert.equal(r.over, 5);
  assert.deepEqual(r.scenes.map((s) => s.id), ['water', 'pot'], 'идём по порядку урока, пока помещается');
  assert.deepEqual(r.cutScenes, ['pot-demo']);
  assert.deepEqual(r.cut, [], 'навык заварника объяснён первой сценой: в «не успеть» он не попадает');
  const r2 = fit(scenes, { budget: 7 });
  assert.deepEqual(r2.cut, ['tea.pot'], 'навык, у которого не показана ни одна обязательная сцена');
  assert.deepEqual(r2.dropped.length, 3, 'если обязательное не поместилось, дополнительное не показываем');
});

test('темп группы: медленной группе время сцен больше, дополнительных сцен остаётся меньше', () => {
  const scenes = mini().lessons[0].scenes;
  const slow = fit(scenes, { budget: 40, pace: 1.5 });
  assert.equal(slow.scenes.find((s) => s.id === 'water').minutes, 9);
  assert.deepEqual(slow.dropped, ['pot-check'], 'обязательное 30 минут, первый вопрос и зацепка помещаются, второй вопрос уже нет');
  // факт вместо плана автора: только когда сцену показывали 3 раза и больше
  assert.equal(fit(scenes, { budget: 40, facts: { water: { n: 2, median: 12 } } }).scenes.find((s) => s.id === 'water').minutes, 6);
  assert.equal(fit(scenes, { budget: 40, facts: { water: { n: 3, median: 12 } } }).scenes.find((s) => s.id === 'water').minutes, 12);
});

test('на уроке: отстали от плана → остаток пересобран по сегодняшнему темпу', () => {
  const scenes = mini().lessons[0].scenes;
  // показали три сцены (по плану 11 минут) за 22 минуты: сегодня вдвое медленнее
  const r = replan(scenes, { budget: 40, shown: ['hook', 'water', 'water-check'], elapsed: 22 });
  assert.equal(r.pace, 2);
  assert.equal(r.left, 18);
  assert.deepEqual(r.scenes.map((s) => s.id), ['pot'], 'в оставшиеся 18 минут помещается одна обязательная сцена (16 мин при сегодняшнем темпе)');
  assert.deepEqual(r.cutScenes, ['pot-demo']);
  // идём по плану: остаётся всё
  const ok = replan(scenes, { budget: 40, shown: ['hook', 'water', 'water-check'], elapsed: 11 });
  assert.equal(ok.pace, 1);
  assert.deepEqual(ok.dropped, []);
});

test('объясняющих экранов подряд не больше двух', () => {
  const s = (id, role) => ({ id, role });
  assert.deepEqual(explainRuns([s('a', 'model'), s('b', 'demo'), s('c', 'check'), s('d', 'model')]), []);
  assert.deepEqual(explainRuns([s('a', 'model'), s('b', 'demo'), s('c', 'model'), s('d', 'check')]), [['a', 'b', 'c']]);
});

test('тест урока: по одному упражнению на навык, потом по второму, пока есть 10 минут', () => {
  const { pack } = compile(mini());
  const t = lessonTest(pack, pack.lessons['tea/01'], { minutes: 10 });
  assert.equal(t.items.length, 4);
  assert.equal(t.minutes, 2);
  assert.deepEqual(new Set(t.items.slice(0, 2).map((id) => pack.items[id].skill)), new Set(['tea.water', 'tea.pot']), 'первый круг: каждый навык по разу');
  const short = lessonTest(pack, pack.lessons['tea/01'], { minutes: 0.5 });
  assert.equal(short.items.length, 1);
  assert.equal(short.later.length, 1, 'навык, которому не хватило времени, уходит в тренировку');
  // «написать» в тест урока не идёт (долго): остаётся быстрая сборка
  assert.deepEqual(lessonTest(pack, pack.lessons['tea/02'], { minutes: 10 }).items, ['tea/02#b1']);
});

test('план урока: расклад, презентация, тест, практика и причины', () => {
  const { pack } = compile(mini());
  const p = lessonPlan(pack, 'tea/01');
  assert.equal(p.budget, 40);
  assert.equal(p.presentation.minutes, 29);
  assert.equal(p.timeline.parts[3].minutes, 41, 'практика: 90 − 29 − 10 − 10');
  assert.deepEqual(p.closing.map((s) => s.id), ['sum'], 'итог урока идёт после практики');
  assert.deepEqual(p.practice.steps.map((s) => s.step), ['guided', 'solo']);
  // учитель сократил презентацию до 25 минут: практики больше
  const quick = lessonPlan(pack, 'tea/01', { budget: 25 });
  assert.equal(quick.timeline.parts[3].minutes, 45);
  assert.ok(quick.why.some((w) => w.includes('Дополнительных сцен убрано')));
  // длиннее нормы нельзя: практика не меньше 30 минут
  assert.equal(lessonPlan(pack, 'tea/01', { budget: 60 }).budget, 40);
});

test('карта: короткая запись, даты по дням занятий, резерв переезжает туда, где понадобился', () => {
  assert.deepEqual(expand('html/01..03'), ['html/01', 'html/02', 'html/03']);
  assert.equal(expand('exam t1'), null);
  assert.deepEqual(points(['a/01..02', 'exam t1', 'review t1', 'reserve 2', 'чепуха']).bad, ['чепуха']);
  assert.deepEqual(classDays('2026-11-30', [1, 3, 5], 4), ['2026-11-30', '2026-12-02', '2026-12-04', '2026-12-07']);
  const { pack } = compile(mini());
  const map = roadmap(pack, { start: '2026-11-30', days: [1, 3, 5] });
  assert.deepEqual(map.map((p) => p.title), ['Чай #1. Вода и заварник', 'Чай #2. Заваривание', 'Тестирование 1. Чай', 'Повторение: Чай', 'Резерв']);
  assert.deepEqual(map.map((p) => p.week), [1, 1, 1, 2, 2]);
  assert.equal(map[3].date, '2026-12-07');
  const moved = roadmap(pack, { used: [{ after: 1, title: 'Резерв: вода' }] });
  assert.deepEqual(moved.map((p) => p.kind), ['lesson', 'reserve', 'lesson', 'exam', 'review'], 'уроков по-прежнему 5');
  assert.equal(moved[1].title, 'Резерв: вода');
});

// ───────── упражнения
const ITEMS = [
  [{ id: 'c', skill: 's', type: 'choice', text: 'В?', options: ['a', 'b', 'c'], correct: 1, explain: 'e' }, 'b', 'a'],
  [{ id: 'm', skill: 's', type: 'multi', text: 'В?', options: ['a', 'b', 'c'], correct: [0, 2], explain: 'e' }, ['c', 'a'], ['a']],
  [{ id: 'p', skill: 's', type: 'pairs', text: 'В?', pairs: [['<h1>', 'заголовок'], ['<p>', 'абзац']], explain: 'e' }, ['заголовок', 'абзац'], ['абзац', 'заголовок']],
  [{ id: 'b', skill: 's', type: 'bug', text: 'Где ошибка?', lang: 'html', code: '<p>Раз</p>\n<p>Два<p>', line: 2, explain: 'e' }, 2, 1],
  [{ id: 'o', skill: 's', type: 'order', text: 'Соберите', lang: 'html', lines: ['<p>', 'Текст', '</p>'], extra: ['<p/>'], explain: 'e' }, ['<p>', 'Текст', '</p>'], ['</p>', 'Текст', '<p>']],
  [{ id: 'g', skill: 's', type: 'gaps', text: 'Вставьте', lang: 'js', code: '___ age = ___;', fills: ['const', '18'], extra: ['var18'], explain: 'e' }, ['const', '18'], ['18', 'const']],
  [{ id: 'u', skill: 's', type: 'output', text: 'Что покажет?', lang: 'js', code: 'console.log(1 + 2)', answer: '3', explain: 'e' }, ' 3 ', '12'],
  [{ id: 'w', skill: 's', type: 'write', text: 'Напишите', lang: 'js', accept: ['const age = 18;'], reject: ['let age = 18'], explain: 'e' }, "const  age=18", 'const age = 19'],
  [{ id: 't', skill: 's', type: 'stage', text: 'Поставьте по центру', stage: { html: '<div class="box"><i></i></div>' }, controls: [{ label: 'По горизонтали', target: '.box', prop: 'justify-content', options: ['flex-start', 'center', 'flex-end'] }], accept: [['center']], explain: 'e' }, ['center'], ['flex-end']],
];

test('упражнения: каждый вид устроен верно, верный ответ засчитан, неверный нет', () => {
  for (const [item, right, wrong] of ITEMS) {
    assert.deepEqual(shape(item), [], item.type);
    assert.equal(grade(item, right).ok, true, item.type + ': верный ответ');
    assert.equal(grade(item, wrong).ok, false, item.type + ': неверный ответ');
    for (const junk of [undefined, null, '', [], {}, 0]) assert.equal(grade(item, junk).ok, false, item.type + ': пустой ответ это «неверно», а не ошибка');
    assert.equal(grade(item, right).explain, 'e');
  }
});

test('упражнения: в данных для ученика нет ответов', () => {
  for (const [item] of ITEMS) {
    const v = view({ ...item, how: 'pick', minutes: 0.5 }, 'ученик-1');
    for (const k of ['correct', 'explain', 'accept', 'reject', 'lines', 'fills', 'answer', 'line', 'pairs', 'extra', 'also']) assert.equal(k in v, false, `${item.type}: поле ${k} ушло бы ученику`);
    assert.deepEqual(view({ ...item }, 'ученик-1'), view({ ...item }, 'ученик-1'), 'у одного ученика порядок вариантов не меняется');
  }
  const o = view(ITEMS[4][0], 'k');
  assert.equal(o.parts.length, 4, 'лишний кусочек перемешан с нужными');
  assert.deepEqual([...o.parts].sort(), ['</p>', '<p/>', '<p>', 'Текст']);
});

test('«напишите код»: пробелы, кавычки и точка с запятой не в счёт; телефонные «умные» кавычки считаются обычными', () => {
  assert.equal(normCode('const  name = ‘Аня’ ;'), normCode('const name="Аня"'));
  assert.equal(normCode('<a href=“page.html”> Дальше </a>'), normCode("<a href='page.html'>Дальше</a>"));
  assert.notEqual(normCode('const age = 18'), normCode('let age = 18'));
  assert.equal(normCode('.price { color: red }'), normCode('.price{color:red;}'), 'точка с запятой перед закрывающей скобкой необязательна');
  assert.notEqual(normCode('p { color: red; font-size: 18px }'), normCode('p { color: red font-size: 18px }'), 'между объявлениями точка с запятой нужна');
  assert.notEqual(normCode('returnx'), normCode('return x'), 'пробел между словами остаётся');
});

// 02.01: работающий код засчитывался как ошибка, потому что записан чуть иначе, чем ждал автор
test('«напишите код»: выражение в console.log или в переменной, другой порядок атрибутов, background одним цветом засчитаны', () => {
  const w = (lang, accept, strict) => ({ id: 'w', skill: 's', type: 'write', lang, text: 'Напишите', accept: [].concat(accept), explain: 'e', strict });
  const fixed = w('js', 'total.toFixed(2)'), hover = w('css', '.button:hover { background-color: black; }', true);
  for (const a of ['total.toFixed(2)', 'console.log(total.toFixed(2));', 'const text = total.toFixed(2);', 'total = total.toFixed(2)']) assert.equal(grade(fixed, a).ok, true, a);
  for (const a of ['total == total.toFixed(2)', 'console.log(total)', 'total = toFixed(total)']) assert.equal(grade(fixed, a).ok, false, a);
  assert.equal(grade(w('js', 'list.push("сок");'), 'list = list.push("сок");').ok, false, 'ответ с точкой с запятой это действие, а не значение: так массив потеряется');
  assert.equal(grade(w('js', 'const price = 100;'), 'price = 100;').ok, false, 'const обязателен');
  assert.equal(grade(w('js', 'parseInt(width)'), 'Number.parseInt(width)').ok, true);
  assert.equal(grade(w('ts', 'Omit<User, "password">'), 'type Open = Omit<User, "password">;').ok, true);
  assert.equal(grade(w('html', '<input type="tel" name="phone" required>'), '<input type="tel" required name=\'phone\' />').ok, true);
  const email = w('html', ['<input name="email">', '<input type="text" name="email">']);
  assert.deepEqual(['<input type="email" name="email">', '<input type="checkbox" name="email">'].map((a) => grade(email, a).ok), [true, false]);
  assert.deepEqual(['.button:hover { background: black; }', '.button:hover{background:black}', '.button :hover { background: black; }', '.button:hover { background: white; }'].map((a) => grade(hover, a).ok), [true, false, false, false], 'строгость к пробелам осталась прежней');
});

// 25.11 (Кирилл: «ученикам должно быть удобно писать код на телефоне»): телефон сам меняет два дефиса на длинное тире,
// и комментарий «<!-- -->» превращается в «<!— —>». Это не ошибка ученика: проверка считает такую запись комментарием.
test('«напишите код» с телефона: комментарий, в котором телефон заменил два дефиса на тире, засчитан', () => {
  const item = { id: 'c', type: 'write', lang: 'html', text: 'Напишите комментарий с текстом: обновить цены', accept: ['<!-- обновить цены -->'], explain: 'Комментарий.' };
  assert.equal(grade(item, '<!— обновить цены —>').ok, true);
  assert.equal(grade(item, '<!- обновить цены ->').ok, false, 'один дефис по-прежнему ошибка');
  assert.notEqual(normCode('цена — 300'), normCode('цена -- 300'), 'тире в обычном тексте не трогаем: меняется только запись комментария');
});

// Текст, который уже назван в задании («Разметьте абзац: Свежий кофе каждый день.»), ученик вставляет нажатием, а не перепечатывает
// с телефона. Готовые куски берутся только из того, что уже видно в задании: ответ по ним не вычислить.
test('«напишите код»: куски ответа, названные в задании, приходят ученику готовыми; тегов среди них нет', () => {
  const p = { id: 'p', type: 'write', lang: 'html', text: 'Разметьте абзац: Свежий кофе каждый день.', accept: ['<p>Свежий кофе каждый день.</p>'], explain: 'Абзац.' };
  assert.deepEqual(givenOf(p), ['Свежий кофе каждый день.']);
  assert.deepEqual(view(p, 'k').given, ['Свежий кофе каждый день.']);
  assert.ok(!JSON.stringify(view(p, 'k')).includes('<p>'), 'тег в данные ученика не попал');
  assert.deepEqual(givenOf({ type: 'write', text: 'Напишите комментарий с текстом: обновить цены', accept: ['<!-- обновить цены -->'] }), ['обновить цены']);
  assert.deepEqual(givenOf({ type: 'write', text: 'Отметьте слово важно как важное: тегом strong', accept: ['<strong>важно</strong>'] }), ['важно']);
  assert.deepEqual(givenOf({ type: 'write', text: 'Напишите закрывающий тег для заголовка.', accept: ['</h1>'] }), [], 'в ответе только тег: готовых кусков нет');
  assert.deepEqual(givenOf({ type: 'write', text: 'Напишите элемент: абзац со своим текстом', accept: ['<p>Привет</p>'] }), [], 'текста из ответа в задании нет: подсказки нет');
  assert.equal(view({ id: 'c', type: 'choice', text: 'Что?', options: ['а', 'б'], correct: 0, explain: 'x' }, 'k').given, undefined);
});

// Учебная запись первого урока: теги русскими словами (<заголовок>). Проверка вложенности понимает и их.
test('учебная запись русскими словами: теги закрыты и вложены верно', () => {
  assert.equal(htmlBalanced('<секция>\n  <заголовок>Привет</заголовок>\n</секция>'), true);
  assert.equal(htmlBalanced('<секция><текст>Привет</секция></текст>'), false);
  assert.equal(htmlBalanced('<секция><текст>Привет</текст>'), false);
});

// 25.11 упражнение «расставьте отступы» (docs/ENGINE-TZ.md, раздел 3.4): клавиши Tab на телефоне нет, а отступы тренировать
// нужно. Ученик сдвигает строки вправо и влево; ответ это уровень каждой строки. Верные отступы автор пишет прямо в коде.
test('«расставьте отступы»: ученик получает строки без отступов, ответ это уровни строк, верный код проверяет машина', () => {
  const item = { id: 'i', type: 'indent', lang: 'html', text: 'Расставьте отступы', code: '<section>\n  <p>\n    <button>Заказать</button>\n  </p>\n</section>', explain: 'Уровень на каждый слой.' };
  assert.deepEqual(shape(item), []);
  assert.deepEqual(prove(item), []);
  const v = view({ ...item, how: 'build', minutes: 1 }, 'k');
  assert.deepEqual(v.lines, ['<section>', '<p>', '<button>Заказать</button>', '</p>', '</section>']);
  assert.ok(!('code' in v), 'код с верными отступами ученику не уходит');
  assert.equal(grade(item, [0, 1, 2, 1, 0]).ok, true);
  assert.equal(grade(item, [0, 1, 1, 1, 0]).ok, false);
  assert.equal(grade(item, [0, 0, 0, 0, 0]).ok, false);
  assert.equal(grade(item, 'что угодно').ok, false);
  assert.equal(grade(item, [0, 1, 1, 1, 0]).right, item.code, 'после ошибки ученик видит код с верными отступами');
  // ошибки автора
  assert.match(shape({ ...item, code: '<p>\n</p>' })[0], /не короче трёх строк/);
  assert.match(shape({ ...item, code: '<section>\n   <p>x</p>\n</section>' })[0], /кратен 2 пробелам/);
  assert.match(shape({ ...item, code: '<p>a</p>\n<p>b</p>\n<p>c</p>' })[0], /нет ни одной вложенной строки/);
  assert.match(prove({ ...item, code: '<section>\n  <p>x</p>\n    <p>y</p>\n</section>' })[0], /отступы в коде не совпадают с вложенностью: должны быть уровни 0, 1, 1, 0/);
  assert.match(prove({ ...item, code: '<section>\n  <p>x\n</section>' })[0], /не закрыт тег/);
});

test('упражнения: ошибки устройства названы по-русски', () => {
  const base = ITEMS[0][0];
  has(shape({ ...base, options: ['a', 'a', 'b'] }), 'варианты ответа повторяются');
  has(shape({ ...base, correct: 7 }), 'не указывает на существующий вариант');
  has(shape({ ...base, explain: '' }), 'нет объяснения');
  has(shape({ ...ITEMS[4][0], lines: ['a', 'b'], extra: undefined }), 'кусочков всего два');
  has(shape({ ...ITEMS[4][0], extra: ['<p>'] }), 'совпадает с нужным');
  has(shape({ ...ITEMS[5][0], fills: ['const'] }), 'пропусков в коде 2');
  has(shape({ ...ITEMS[7][0], reject: ['const age=18'] }), 'проходит проверку');
  has(shape({ ...ITEMS[8][0], accept: [['left']] }), 'из её вариантов');
  has(shape({ ...base, type: 'essay' }), 'неизвестный вид');
});

test('ответы доказываются машиной: собранный код разбирается, вывод кода совпадает с ответом автора', () => {
  assert.equal(htmlBalanced('<p>Раз <b>два</b></p><br><img src="a.png">'), true);
  assert.equal(htmlBalanced('<p><b>два</p></b>'), false);
  for (const [item] of ITEMS) assert.deepEqual(prove(item, { run: () => ['3'] }), [], item.type);
  has(prove({ ...ITEMS[4][0], lines: ['<p>', 'Текст', '</b>'] }), 'не разбирается как html');
  has(prove({ ...ITEMS[5][0], fills: ['const', '18 18'] }), 'не разбирается как js');
  has(prove({ ...ITEMS[7][0], accept: ['const = 18'] }), 'не разбирается как js');
  has(prove(ITEMS[6][0], { run: () => ['12'] }), 'на самом деле покажет «12»');
  has(prove({ ...ITEMS[3][0], code: '<p>Раз</p>\n<p>Два</p>' }), 'все теги закрыты верно');
});

// ───────── проверка пакета: испорченный пакет даёт именно свою ошибку
const broken = (edit) => { const s = mini(); edit(s); return errs(s); };

test('проверка пакета: паспорт и карта', () => {
  has(broken((s) => { s.course.lesson.practiceMin = 80; }), 'на презентацию не остаётся времени');
  has(broken((s) => { s.course.total = 105; }), 'в карте 5 пунктов, а в курсе должно быть 105 уроков (total): не хватает 100');
  has(broken((s) => { s.course.memory.days = [21, 7]; }), 'memory.days');
  // растяжка (27.11): после урока карты свои уроки, которых в карте нет (второй месяц, а не вторые занятия)
  has(broken((s) => { s.course.stretch = [{ after: 'tea/01', lessons: ['tea/02'] }]; }), 'урок tea/02 уже стоит в карте: урок растяжки идёт только у растянутой группы');
  has(broken((s) => { s.course.stretch = [{ after: 'tea/09', lessons: ['tea/01'] }]; }), 'урока tea/09 нет в карте');
  has(broken((s) => { s.course.stretch = [{ after: 'tea/01', lessons: ['tea/07'] }]; }), 'урока tea/07 нет среди уроков курса');
  has(broken((s) => { s.course.roadmap = ['tea/01..02', 'exam t1', 'reserve 2']; }), 'сразу после него в карте нужен урок повторения');
  has(broken((s) => { s.course.roadmap = ['tea/01', 'exam t1', 'review t1', 'tea/02', 'reserve 1']; }), 'проверяет урок tea/02, а он идёт после тестирования');
  has(broken((s) => { s.course.roadmap[0] = 'tea/01'; s.course.total = 4; }), 'урока нет в карте курса');
  has(broken((s) => { s.course.roadmap.push('tea/02'); }), 'стоит дважды');
  has(broken((s) => { s.course.roadmap.push('урок номер пять'); }), 'не понял запись');
});

test('дерево развития: навык, который ни на чём не стоит и ничего не открывает, движок называет', () => {
  const warns = (src) => check(src).filter((i) => i.level === 'warn').map((i) => i.where + ': ' + i.text);
  const s = mini();
  s.skills.push({ id: 'tea.cup', title: 'Чашка', can: 'Выбирает чашку под сорт чая', kind: 'fact' });
  s.lessons[1].skills.push('tea.cup');
  has(warns(s), 'навык tea.cup: навык вне дерева');
  assert.ok(!warns(mini()).some((t) => t.includes('вне дерева')), 'корень, на котором стоят другие навыки, в дереве');
});

// Два слоя программы (docs/STANDARD.md, 2.9): дополнительный навык можно пропустить, и от этого ничего не ломается
const layered = (change = () => {}) => {
  const s = mini();
  s.skills.push({ id: 'tea.cups', title: 'Чашки', can: 'Подбирает чашки под сорт чая', kind: 'rule', needs: ['tea.pot'], extra: true });
  s.lessons[0].skills.push('tea.cups');
  s.lessons[0].scenes.push({ id: 'cups', skills: ['tea.cups'], role: 'model', type: 'theory', minutes: 5, must: true, title: 'Чашки' });
  s.lessons[0].items.push(...['c1', 'c2'].map((id) => ({ id, skill: 'tea.cups', type: 'choice', text: 'Вопрос ' + id, options: ['да', 'нет', 'иногда'], correct: 0, explain: 'Потому что да.' })));
  change(s);
  return s;
};

test('два слоя: обязательный навык не стоит на дополнительном, дополнительные идут в конце урока и не тянутся из чужого урока', () => {
  assert.deepEqual(errs(layered()), []);
  has(errs(layered((s) => { s.skills[2].needs = ['tea.cups']; })), 'навык tea.brew: обязательный навык стоит на дополнительном «tea.cups»');
  has(errs(layered((s) => { s.lessons[0].skills = ['tea.water', 'tea.cups', 'tea.pot']; s.skills[3].needs = ['tea.water']; })), 'tea/01: в списке навыков урока сначала обязательные, потом дополнительные');
  has(errs(layered((s) => { s.skills[2].extra = true; })), 'tea/02: у урока нет обязательных навыков');
  has(errs(layered((s) => { s.skills.push({ id: 'tea.tray', title: 'Поднос', can: 'Ставит чашки на поднос', kind: 'rule', needs: ['tea.brew', 'tea.cups'], extra: true }); s.lessons[1].skills.push('tea.tray'); })),
    'навык tea.tray: дополнительный навык стоит на дополнительном «tea.cups» из другого урока (tea/01)');
  has(errs(layered((s) => { s.skills[3].extra = 'да'; })), 'extra: дополнительный навык отмечают так');
});

// 27.11 (Кирилл: «идея со вторым занятием фигня»): второго занятия нет. Урок это одно занятие из обязательных навыков;
// дополнительный навык учитель ставит в занятие сам, «весь урок» берёт всё
test('два слоя: занятие урока собрано из обязательных навыков, дополнительный ставит учитель', async () => {
  const { deck } = await import('../../engine/kit/deck.js');
  const { tree, lessonSkills } = await import('../../engine/kit/tree.js');
  const { pack } = compile(layered());
  const ids = (d) => d.plan.presentation.scenes.map((s) => s.id);
  assert.ok(!ids(deck(pack, 'tea/01')).includes('cups') && ids(deck(pack, 'tea/01')).includes('pot'));
  assert.ok(ids(deck(pack, 'tea/01')).includes('water-check'), 'закрепление по обязательным навыкам на своём занятии, а не на втором');
  assert.ok(ids(deck(pack, 'tea/01', { extras: ['tea.cups'] })).includes('cups'), 'дополнительный навык учитель поставил в занятие');
  assert.deepEqual(deck(pack, 'tea/01', { part: 'extra' }).meta.plan.parts.length, 4, 'part: extra больше не второе занятие: обычное занятие с тестом');
  assert.ok(ids(deck(pack, 'tea/01', { part: 'all' })).includes('cups'));
  assert.deepEqual(tree(pack).sections[0].classes, { fast: 2 }, 'занятие на урок');
  assert.deepEqual(lessonSkills(pack, 'tea/02').entry.map((x) => x.id), ['tea.water', 'tea.pot'], 'новичку до второго урока: всё, на чём он стоит; дополнительного здесь нет');
});

test('ознакомительная неделя: первые занятия карты отмечены в пакете; больше главных понятий, чем сказано в паспорте, движок не пропускает', () => {
  const intro = (v, change = () => {}) => { const s = mini(); s.course.intro = v; change(s); return s; };
  assert.deepEqual(errs(intro({ lessons: 1, heads: 2 })), []);
  const { pack } = compile(intro({ lessons: 1, heads: 2 }));
  assert.deepEqual(pack.intro, { lessons: ['tea/01'], start: 'tea/02' }, 'start: первое занятие после знакомства');
  assert.deepEqual([pack.lessons['tea/01'].intro, pack.lessons['tea/02'].intro, pack.skills['tea.water'].intro, pack.skills['tea.brew'].intro], [true, undefined, true, undefined]);
  assert.equal(compile(mini()).pack.intro, undefined, 'курс без ознакомительной недели: как раньше');
  has(errs(intro({ lessons: 1, heads: 1 })), 'tea/01: ознакомительное занятие: главных понятий 2, а в первую неделю не больше 1 (Вода для чая; Заварник)');
  // навык, записанный частью другого, главным понятием не считается
  assert.deepEqual(errs(intro({ lessons: 1, heads: 1 }, (s) => { s.skills[1].of = 'tea.water'; })), []);
  has(errs(intro({ lessons: 0, heads: 5 })), 'course.json: intro: ознакомительная неделя');
  has(errs(intro({ lessons: 3 })), 'course.json: intro: ознакомительная неделя');
});

test('этапы: несколько уроков подряд с результатом; идут по порядку карты курса, у каждого название и результат', () => {
  const staged = (modules) => { const s = mini(); s.course.modules = modules; return s; };
  const good = [{ title: 'Вода', lessons: ['tea/01'], result: 'выбрана вода и заварник' }, { title: 'Чай', lessons: ['tea/02'], result: 'чай заварен' }];
  assert.deepEqual(errs(staged(good)), []);
  const { pack } = compile(staged(good));
  assert.deepEqual([pack.modules.map((m) => m.lessons), pack.lessons['tea/02'].module], [[['tea/01'], ['tea/02']], 1]);
  has(errs(staged([{ title: 'Вода', lessons: ['tea/01'] }])), 'этап 1: у этапа нужны название (title) и результат (result)');
  has(errs(staged([{ title: 'Чай', lessons: ['tea/02'], result: 'чай заварен' }])), 'этап 1: уроки этапов идут подряд и в порядке карты курса: здесь ждал tea/01, а записан tea/02');
  has(errs(layered((s) => { s.lessons[0].practice[1].part = 'второе'; })), 'tea/01 · задание solo: part: задание «своя страница» (дома, растёт от урока к уроку) отмечают так');
});

test('урок-черновик: навыки расписаны, материалы ещё старые. Чего не хватает, движок называет замечанием и сборку не останавливает', () => {
  const bare = (draft) => layered((s) => { s.lessons[0].draft = draft; s.lessons[0].items = s.lessons[0].items.filter((it) => it.skill !== 'tea.cups'); s.lessons[0].scenes.pop(); });
  has(errs(bare(false)), 'tea/01 · навык tea.cups: нет обязательной сцены с объяснением');
  assert.deepEqual(errs(bare(true)), []);
  has(check(bare(true)).filter((i) => i.level === 'warn').map((i) => i.where + ': ' + i.text), 'tea/01 · навык tea.cups: дополнительный навык, материалы не дописаны: нет слайдов объяснения; упражнений 0 из 2');
  assert.equal(compile(bare(true)).pack.lessons['tea/01'].draft, true);
});

test('проверка пакета: навыки и паутина', () => {
  has(broken((s) => { s.skills[1].needs = ['tea.nothing']; }), 'предпосылки «tea.nothing» нет');
  has(broken((s) => { s.skills[0].needs = ['tea.brew']; }), 'круговая зависимость');
  has(broken((s) => { s.skills[0].needs = ['tea.pot']; s.skills[1].needs = []; }), 'изучается позже');
  has(broken((s) => { s.skills[2].can = 'Заваривание'; }), 'can повторяет title');
  has(broken((s) => { s.skills[1].can = s.skills[0].can; }), 'слово в слово как у навыка tea.water');
  has(broken((s) => { s.skills[1].kind = 'magic'; }), 'kind: вид навыка');
  has(broken((s) => { s.lessons[1].skills.push('tea.pot'); }), 'уже изучается в уроке tea/01');
  has(broken((s) => { s.skills.push({ id: 'tea.cup', title: 'Чашка', can: 'Выбирает чашку', kind: 'fact' }); }), 'не изучается ни в одном уроке');
});

test('проверка пакета: сцены, упражнения, практика', () => {
  has(broken((s) => { s.lessons[0].scenes[1].minutes = 40; }), 'урок перегружен на 14 мин');
  has(broken((s) => { s.lessons[0].scenes = s.lessons[0].scenes.filter((x) => x.id !== 'water'); }), 'нет обязательной сцены с объяснением');
  has(broken((s) => { s.lessons[0].scenes.splice(2, 0, { id: 'x1', skills: ['tea.water'], role: 'model', type: 'theory', minutes: 1, must: true, title: 'Ещё' }, { id: 'x2', skills: ['tea.water'], role: 'demo', type: 'theory', minutes: 1, must: true, title: 'И ещё' }); }), 'объясняющих экранов подряд больше двух');
  has(broken((s) => { s.lessons[0].scenes[1].title = Array(80).fill('слово').join(' '); }), 'слов на экране (предел 70)');
  has(broken((s) => { s.lessons[0].items.pop(); }), 'упражнений 1, нужно не меньше 2');
  has(broken((s) => { s.lessons[1].items.pop(); s.lessons[1].items.push({ ...s.lessons[1].items[0], id: 'b3' }); }), 'выбором варианта этот навык подтвердить нельзя');
  has(broken((s) => { s.lessons[0].items[0].skill = 'tea.brew'; }), 'не из этого урока');
  has(broken((s) => { s.lessons[0].items[0].correct = 9; }), 'не указывает на существующий вариант');
  has(broken((s) => { s.lessons[0].practice = [s.lessons[0].practice[0]]; }), 'нет задания ступени «сам»');
});

test('старый урок сборку не останавливает: те же замечания идут предупреждениями', () => {
  const s = mini();
  s.lessons[0].legacy = true;
  for (const k of s.skills.slice(0, 2)) k.legacy = true;
  s.lessons[0].scenes[1].minutes = 40;
  s.lessons[0].items.pop();
  const issues = check(s);
  assert.deepEqual(errorsOf(issues), []);
  const warns = issues.map((i) => i.text);
  has(warns, 'урок перегружен на 14 мин');
  has(warns, 'упражнений 1, нужно не меньше 2');
  assert.ok(compile(s).pack, 'пакет со старым уроком собирается');
});

test('пакет с ошибками не собирается', () => {
  const s = mini();
  s.course.total = 105;
  assert.equal(compile(s).pack, null);
});

test('«выбрать ответ»: верный вариант не выдаёт себя длиной', () => {
  const q = (options, correct = 0) => ({ type: 'choice', options, correct });
  // как было в тесте урока HTML #1: верный ответ с пояснением, неверные в одно слово
  assert.equal(lengthCue(q(['Одну строку: «Чуй, 120 второй этаж»', 'Две строки', 'Ошибку', 'Пустой абзац'])), true);
  assert.equal(lengthCue(q(['Одну строку', 'Две строки', 'Ошибку', 'Пустой абзац'])), false);
  assert.equal(lengthCue(q(['Да, сразу', 'Нет: коммит лежит на компьютере, пока его не отправили', 'Да, через минуту'], 1)), true);
  assert.equal(lengthCue(q(['Нет', 'Да, всегда', 'Да, если файл маленький'])), false, 'короткий верный ответ не подсказка');
  assert.equal(lengthCue({ type: 'multi', options: ['а', 'б', 'очень длинный верный вариант ответа'], correct: [2] }), false, 'только для одного ответа');
});

// 02.01, снимок ученицы («Абсолютно одинаковый ответ»): «[  Айдай  ]» и «[ Айдай ]» в файле разные, а браузер сжимает пробелы подряд
test('варианты ответа, которые на экране выглядят одинаково, движок не принимает', () => {
  const item = (options) => ({ type: 'choice', text: 't', explain: 'e', options, correct: 0 });
  assert.ok(shape(item(['[  Айдай  ]', '[Айдай]', '[ Айдай ]'])).includes('варианты ответа повторяются'));
  assert.ok(!shape(item(['[ Айдай ]', '[Айдай]', '[name]'])).includes('варианты ответа повторяются'));
});

// 02.01, слова ученицы: «иногда не засчитывает… может быть, формат не нравится»: проверяем, понял ли ученик код, а не оформление ответа
test('«что выведет код»: кавычки, запятые, скобки массива и заглавная от телефона не в счёт, а склейка, регистр и значение в счёт', () => {
  const ok = (answer, a) => grade({ type: 'output', answer, explain: 'e' }, a).ok;
  for (const [want, list] of [
    ['string', ['"string"', "'string'", '«string»', 'String', 'string.']],
    ['10 20 30', ['10, 20, 30', '10,20,30', '[10, 20, 30]', '10\n20\n30']],
    ['49.50', ['49,50', '"49.50"']], ['кофе', ['Кофе', '`кофе`']], ['Привет, Айгуль', ['"Привет, Айгуль"', 'привет, Айгуль']],
    ['J10', ['"J10"', 'j10']], ['1\n2', ['1, 2', '1 2']], ['Чай: 50', ['"Чай: 50"']],
  ]) for (const a of list) assert.equal(ok(want, a), true, `${want} ← ${a}`);
  for (const [want, a] of [['J10', '10'], ['J10', 'J'], ['J10', 'J 10'], ['ПРИВЕТ', 'Привет'], ['Привет, Айгуль', 'Привет,Айгуль'], ['49.50', '49.5'], ['13', '121'], ['10 20 30', '102030'], ['кофе', '"'], ['2', '-2']]) assert.equal(ok(want, a), false, `${want} ≠ ${a}`);
});
