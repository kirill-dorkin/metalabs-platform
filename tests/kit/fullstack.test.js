// Курс Full Stack в стандарте движка: 86 старых уроков подключены через мост, карта из 105 уроков, семь тестирований на своих местах.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build, report } from '../../engine/kit/cli.mjs';
import { errorsOf } from '../../engine/kit/check.js';
import { roadmap } from '../../engine/kit/roadmap.js';
import { lessonPlan } from '../../engine/kit/plan.js';
import { view, grade } from '../../engine/kit/items.js';
import { topicLessons } from '../../engine/kit/legacy.mjs';
import { deck } from '../../engine/kit/deck.js';

const DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'courses', 'fullstack');
const { src, pack, issues } = await build(DIR);

test('Full Stack: пакет собирается без ошибок: 86 готовых уроков и вводный урок', () => {
  assert.deepEqual(errorsOf(issues).map((e) => e.where + ': ' + e.text), []);
  assert.equal(Object.keys(pack.lessons).length, 87);
  assert.equal(Object.values(pack.lessons).filter((l) => l.legacy).length, 85, 'два урока уже в новом стандарте');
  assert.ok(Object.keys(pack.skills).length >= 400);
  assert.ok(Object.keys(pack.items).length >= 700);
});

test('Full Stack: карта из 105 уроков, тестирования там, где просил Кирилл', () => {
  const map = roadmap(pack);
  assert.equal(map.length, 105);
  assert.deepEqual(map.slice(0, 2).map((p) => p.lesson), ['start/01', 'html/01'], 'первым идёт вводный урок');
  const at = (kind, exam) => map.find((p) => p.kind === kind && p.exam === exam).n;
  // после 13 уроков HTML&CSS; второе через 6 уроков: повторение, 4 урока Git («примерно через неделю» при 3 уроках в неделю)
  assert.equal(map[at('exam', 't1') - 2].lesson, 'html/13');
  assert.equal(at('exam', 't2') - at('exam', 't1'), 6);
  assert.equal(map[at('exam', 't2') - 2].lesson, 'git/04');
  // JavaScript: после первых 12 уроков и после вторых 12
  assert.equal(map[at('exam', 't3') - 2].lesson, 'js/12');
  assert.equal(map[at('exam', 't4') - 2].lesson, 'js/24');
  // пятое после 6 уроков TypeScript («примерно через две недели» после четвёртого)
  assert.equal(at('exam', 't5') - at('exam', 't4'), 8);
  assert.equal(map[at('exam', 't6') - 2].lesson, 'react/18');
  assert.equal(map[at('exam', 't7') - 2].lesson, 'nest/16');
  for (const id of Object.keys(pack.exams)) assert.equal(at('review', id), at('exam', id) + 1, 'сразу после тестирования идёт урок повторения');
  assert.deepEqual(map.slice(101).map((p) => p.kind), Array(4).fill('reserve'));
  assert.equal(map[104].week, 35, '105 уроков по 3 в неделю это 35 недель');
});

test('мост: имена навыков и упражнений старых уроков постоянные (по ним уже записаны ответы учеников)', () => {
  assert.equal(pack.skills['html/02:skeleton'].title, 'Скелет документа');
  assert.equal(pack.skills['html/02:skeleton'].lesson, 'html/02');
  assert.equal(pack.skills['html/02:skeleton'].legacy, true);
  assert.equal(pack.items['html/02#first-line'].lesson, 'html/02');
  assert.equal(pack.items['js/22#order'].skill, 'js/22:timeout');
  assert.equal(pack.lessons['html/02'].name, 'HTML&CSS #2');
  assert.equal(pack.lessons['git/02'].name, 'Git #2');
  assert.deepEqual(pack.lessons['html/02'].practice.map((p) => p.step), ['guided', 'solo', 'home']);
});

test('мост: слайды стали сценами с ролями; закрепление и итог дополнительные, объяснение обязательное', () => {
  const sc = Object.fromEntries(pack.lessons['html/02'].scenes.map((s) => [s.id, s]));
  assert.equal(sc['разминка'].role, 'recall');
  assert.equal(sc['скелет'].role, 'model');
  assert.equal(sc['скелет'].must, true);
  assert.deepEqual(sc['скелет'].skills, ['html/02:skeleton'], 'слайд привязан к навыку через вопрос теста, который на него ссылается');
  assert.deepEqual(sc['атрибуты'].skills, ['html/02:attrs']);
  assert.equal(sc['документ по частям'].role, 'demo');
  assert.equal(sc['отладка'].role, 'fix');
  assert.equal(sc['отладка'].must, false);
  assert.equal(sc['игра'].must, false, 'закрепление теперь в тесте и тренировке');
  assert.equal(sc['шпаргалка 1/2'].role, 'sum');
  assert.ok(!('вместе' in sc), 'практика это не сцена презентации');
  // повторяющиеся метки слайдов получают номер, имена сцен не совпадают
  for (const l of Object.values(pack.lessons)) assert.equal(new Set(l.scenes.map((s) => s.id)).size, l.scenes.length, l.id);
});

// ───────── первые уроки на атомарных навыках (docs/ENGINE-TZ.md, шаг 9)
// 25.11 первый урок переписан по образцу Кирилла: шесть понятий (тег, элемент, вложенность, табуляция, редактор кода, IDE),
// объяснение с нуля. Слайды урока собраны из карточек объяснения навыков, своих сцен в файле урока нет.
test('первый урок и HTML #1 проходят проверку пакета без единого замечания', () => {
  assert.deepEqual(issues.filter((i) => /^(start\/01|html\/01)\b|^навык (start|html)\./.test(i.where)), []);
  assert.equal(pack.lessons['start/01'].skills.length, 15);
  assert.equal(pack.lessons['html/01'].skills.length, 7);
  assert.equal(pack.lessons['start/01'].built, true, 'сцены первого урока собраны из навыков');
  assert.ok(!pack.skills['html/01:element'], 'шесть общих навыков старого урока заменены атомарными');
  // с нуля: первый навык курса ни от чего не зависит, остальные ведёт цепочка предпосылок
  assert.deepEqual(pack.skills['html.tag'].needs, []);
  const chain = (id, seen = new Set()) => { for (const n of pack.skills[id].needs) if (!seen.has(n)) { seen.add(n); chain(n, seen); } return seen; };
  assert.deepEqual([...chain('html.indent')].sort(), ['html.element', 'html.nesting', 'html.tag', 'html.tag.close']);
  assert.ok(chain('html.devtools').has('start.folder'), 'F12 опирается на всю цепочку: папка, редактор, цикл правки');
  // шесть понятий из образца Кирилла это главные навыки урока; остальные записаны их частями
  const heads = pack.lessons['start/01'].skills.map((id) => pack.skills[id]).filter((s) => !s.of).map((s) => s.title);
  assert.deepEqual(heads, ['Тег', 'Элемент', 'Вложенность', 'Табуляция', 'Редактор кода', 'IDE']);
  assert.deepEqual(pack.lessons['start/01'].skills.filter((id) => pack.skills[id].of === 'html.tag'), ['html.tag.close', 'html.tag.names']);
});

test('у каждого навыка двух первых уроков есть объяснение, лестница упражнений и подтверждение нужного вида', () => {
  for (const lid of ['start/01', 'html/01']) {
    const l = pack.lessons[lid];
    const guided = new Set(l.practice.filter((t) => t.step === 'guided' && t.steps).flatMap((t) => t.skills || []));
    for (const id of l.skills) {
      const sk = pack.skills[id], mine = l.items.map((i) => pack.items[i]).filter((it) => it.skill === id);
      assert.ok(sk.can && sk.trap, id + ': что умеет ученик и типичная ошибка');
      assert.ok(mine.length >= 2, id + ': не меньше двух упражнений');
      assert.ok(mine.some((it) => it.how === 'pick'), id + ': есть ступень «узнал»');
      const want = { pick: 0, build: 1, write: 2 }[sk.proof];
      assert.ok(mine.some((it) => ({ pick: 0, build: 1, write: 2 })[it.how] >= want), id + ': есть упражнение, которым навык подтверждается');
      const shown = l.scenes.some((s) => s.must && ['model', 'demo'].includes(s.role) && s.skills.includes(id));
      assert.ok(shown || guided.has(id), id + ': обязательная сцена с объяснением или задание с подсказками по шагам');
      if (lid === 'start/01' && shown) assert.ok(sk.gist && l.scenes.some((s) => s.role === 'check' && s.skills.includes(id)), id + ': суть одной строкой и действие учеников после объяснения');
    }
  }
  assert.deepEqual([...new Set(pack.lessons['start/01'].scenes.flatMap((s) => s.skills))].length, 11, 'одиннадцать навыков объясняет презентация');
  assert.deepEqual(pack.lessons['start/01'].skills.filter((id) => !pack.lessons['start/01'].scenes.some((s) => s.skills.includes(id))), ['start.file', 'start.folder', 'start.editor.open', 'start.cycle'], 'четырём учит практика по шагам: это действия руками');
  assert.equal(pack.skills['html.tag.close'].proof, 'write', 'закрывающий тег подтверждается только написанным');
  assert.equal(pack.skills['start.folder'].proof, 'build', 'порядок действий с папкой подтверждается сборкой шагов');
  assert.equal(pack.skills['html.indent'].proof, 'build', 'табуляция подтверждается расстановкой отступов');
});

test('два первых урока помещаются в 90 минут без урезаний; тест первого урока проверяет то, что объясняла презентация', () => {
  const start = lessonPlan(pack, 'start/01'), html = lessonPlan(pack, 'html/01');
  assert.deepEqual(start.timeline.parts.map((p) => p.minutes), [40, 10, 10, 30]);
  assert.deepEqual(html.timeline.parts.map((p) => p.minutes), [38, 10, 10, 32]);
  assert.equal(start.presentation.over + html.presentation.over, 0);
  assert.deepEqual([start.presentation.cut, start.presentation.dropped, html.presentation.cut], [[], [], []]);
  assert.equal(start.presentation.scenes.length, 26);
  assert.equal(start.presentation.scenes.filter((s) => !s.must).length, 1, 'одна дополнительная сцена: вопрос про родителя');
  assert.equal(start.test.later.length + html.test.later.length, 0, 'в тест урока попадает каждый навык презентации');
  const tested = new Set(start.test.items.map((id) => pack.items[id].skill));
  assert.equal(tested.size, 11);
  assert.ok(!tested.has('start.cycle') && !tested.has('start.folder'), 'тест идёт до практики: навыки практики в него не входят');
  // объяснений подряд не больше двух: после них вопрос классу или практика на слайде
  let run = 0;
  for (const s of start.presentation.scenes) { run = ['model', 'demo'].includes(s.role) ? run + 1 : 0; assert.ok(run <= 2, s.id); }
});

test('написанный код проверяется строго там, где пробел меняет смысл; отступы проверяются по уровням', () => {
  const k1 = pack.items['start/01#k1'];
  assert.equal(grade(k1, '</h1>').ok, true);
  assert.equal(grade(k1, ' </h1> ').ok, true, 'пробелы по краям не в счёт');
  for (const bad of ['</ h1>', '< /h1>', '<h1/>', '<\\h1>', '/h1']) assert.equal(grade(k1, bad).ok, false, bad);
  const el2 = pack.items['start/01#el2'];
  assert.equal(grade(el2, '<p> Привет </p>').ok, true, 'пробелы внутри элемента допустимы');
  assert.equal(grade(el2, '<p>Привет<p>').ok, false);
  assert.deepEqual(view(el2, 'k').given, ['Привет'], 'текст из задания ученик вставляет нажатием');
  assert.equal(grade(pack.items['html/01#v2'], '<br />').ok, true);
  assert.equal(grade(pack.items['html/01#cm2'], '<!--обновить цены-->').ok, true);
  assert.equal(grade(pack.items['start/01#o1'], ['</button>', '</p>', '</section>']).ok, true);
  assert.equal(grade(pack.items['start/01#o1'], ['</p>', '</button>', '</section>']).ok, false);
  assert.equal(grade(pack.items['html/01#sp2'], 'Чуй, 120').ok, true);
  assert.equal(view(pack.items['start/01#o1'], 'k').before, '<section><p><button>Начать', 'ученик видит код, который нужно закрыть');
  assert.equal(grade(pack.items['start/01#i2'], [0, 1, 1, 0]).ok, true);
  assert.equal(grade(pack.items['start/01#i4'], [0, 1, 2, 1, 0]).ok, true);
  assert.equal(grade(pack.items['start/01#i4'], [0, 1, 1, 1, 0]).ok, false);
});

test('ответы старого теста урока относятся к новым навыкам, в том числе к навыкам первого урока', () => {
  const quiz = pack.lessons['html/01'].quiz;
  assert.deepEqual([quiz.parts, quiz.order, quiz.reload, quiz.void], ['html.tag.close', 'html.nesting.order', 'start.cycle', 'html.br-hr']);
  assert.equal(pack.skills['html.tag.close'].lesson, 'start/01');
  assert.equal(pack.items['html/01#comment'].skill, 'html.comment', 'вопрос старого теста остался упражнением своего навыка');
  assert.ok(!pack.items['html/01#parts'], 'вопрос про навык первого урока упражнением второго урока не стал: у навыка один урок');
});

test('каждый урок курса раскладывается на 90 минут: практика не меньше 30', () => {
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
    for (const k of ['correct', 'explain', 'accept', 'reject', 'fills', 'answer', 'line', 'pairs', 'extra', 'also', 'strict']) assert.ok(!(k in v), `${it.id}: поле ${k} ушло бы ученику`);
    // lines у «расставьте отступы» это строки без отступов (сами отступы и есть ответ); у сборки из кусочков порядок строк ответ, они идут как parts
    if (it.type === 'indent') assert.ok(!('code' in v) && v.lines.every((l) => l === l.trim()), `${it.id}: отступы ушли бы ученику`);
    else assert.ok(!('lines' in v), `${it.id}: поле lines ушло бы ученику`);
  }
});

test('презентация первого урока собрана из навыков: список понятий на обложке, объяснение, тест, перерыв, практика, итог', () => {
  const d = deck(pack, 'start/01');
  assert.equal(d.from, null, 'старой презентации у урока нет: все слайды от движка');
  assert.deepEqual(d.meta.track + '/' + d.meta.n, 'start/1');
  assert.deepEqual(d.meta.cover.skills, [['Тег', 'что это и зачем нужен'], ['Элемент', 'чем отличается от тега'], ['Вложенность', 'что находится внутри чего'], ['Табуляция', 'как сделать код читаемым'], ['Редактор кода', 'где пишут код'], ['IDE', 'чем отличается от редактора']]);
  assert.deepEqual(d.meta.end.items.map((x) => x[0]), d.meta.cover.skills.map((x) => x[0]), 'в итоге те же шесть понятий, теперь с ответом');
  assert.equal(d.meta.end.next, 'HTML&CSS #1. Принципы HTML');
  const kinds = d.slides.map((x) => (x.cover ? 'cover' : x.end ? 'end' : x.slide.type));
  assert.equal(kinds.length, 33);
  assert.deepEqual(kinds.slice(0, 5), ['cover', 'stage', 'stage', 'stage', 'quiz'], 'тег: зачем, по шагам, разбор по частям, вопрос классу');
  assert.deepEqual(kinds.slice(-6), ['theory', 'theory', 'task', 'task', 'task', 'end'], 'тест, перерыв, три задания практики, итог');
  assert.deepEqual([kinds.filter((k) => k === 'stage').length, kinds.filter((k) => k === 'quiz').length, kinds.filter((k) => k === 'points').length, kinds.filter((k) => k === 'indent').length], [13, 10, 2, 1]);
  const slides = d.slides.filter((x) => x.slide).map((x) => x.slide);
  assert.deepEqual(slides.slice(0, 26).map((s) => s.section).filter((x, i, a) => x !== a[i - 1]), ['Тег', 'Элемент', 'Вложенность', 'Табуляция', 'Тег', 'Редактор кода', 'IDE'], 'над слайдом название понятия; настоящие имена тегов относятся к «Тегу»');
  const stage = slides.filter((s) => s.type === 'stage');
  assert.ok(stage.every((s) => s.steps === s.frames.length && s.steps >= 2), 'каждый слайд объяснения живой: в нём не меньше двух состояний');
  assert.ok(stage.every((s) => s.alias.заголовок === 'h1'), 'учебная запись русскими словами переводится в настоящие теги');
  const [test, rest] = slides.filter((s) => s.type === 'theory');
  assert.equal(test.minutes + rest.minutes, 20, 'тест 10 минут и перерыв 10 минут: числа из паспорта курса');
  assert.ok(!test.links, 'у урока нового стандарта ссылки на тест пока нет');
  const tasks = slides.filter((s) => s.type === 'task');
  assert.equal(tasks[0].minutes + tasks[1].minutes, d.plan.timeline.parts[3].minutes, 'минуты заданий на уроке в сумме равны времени практики');
  assert.equal(tasks[0].list[0], 'Создайте на рабочем столе папку first-site');
  assert.equal(tasks[0].steps, tasks[0].list.length, 'задание с подсказками идёт по шагам');
  assert.ok(!tasks[1].steps && !tasks[2].minutes, 'задание «сам» одним списком; у домашнего нет таймера');
  for (const s of slides) for (const k of ['skills', 'role', 'must']) assert.ok(!(k in s), 'поля движка в слайд не идут');
});

test('презентация HTML #1: старые слайды в новой роли, два новых вопроса, шпаргалка после практики', () => {
  const d = deck(pack, 'html/01');
  assert.equal(d.from, 'html/01');
  assert.equal(d.slides.filter((x) => x.slide && x.slide.type === 'quiz').length, 2, 'два новых вопроса классу');
  assert.deepEqual(d.slides.filter((x) => x.practice).map((x) => [x.practice, x.minutes]), [['joint', 22], ['solo', 10], ['homework', undefined]], 'практика 32 минуты: задания старого урока сжаты в них');
  const test = d.slides.find((x) => x.slide?.tag === 'тест').slide;
  assert.deepEqual(test.links, [['Открыть тест урока', '/quiz/?lesson=html/01']]);
  const tail = d.slides.slice(-4, -1).map((x) => pack.lessons['html/01'].scenes.find((s) => s.at === x.at).role);
  assert.deepEqual(tail, ['sum', 'sum', 'sum'], 'словарь и шпаргалка идут после практики');
  const roles = Object.fromEntries(pack.lessons['html/01'].scenes.map((s) => [s.id, s.role]));
  assert.deepEqual([roles['тег'], roles['вложенность']], ['recall', 'recall'], 'тег и вложенность объяснил первый урок: здесь их вспоминают на настоящих тегах');
  // старый перегруженный урок: движок оставил то, что помещается в 40 минут, остальное названо
  const js = deck(pack, 'js/12');
  assert.ok(js.plan.presentation.over > 0 && js.plan.presentation.cutScenes.length > 0);
  assert.ok(js.slides.filter((x) => x.at !== undefined).length < pack.lessons['js/12'].scenes.length);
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
