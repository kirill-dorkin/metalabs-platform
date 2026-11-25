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
test('атомарные навыки: вводный урок и HTML #1 проходят проверку пакета без единого замечания', () => {
  assert.deepEqual(issues.filter((i) => /^(start\/01|html\/01)\b|^навык (start|html)\./.test(i.where)), []);
  assert.equal(pack.lessons['start/01'].skills.length, 8);
  assert.equal(pack.lessons['html/01'].skills.length, 13);
  assert.ok(!pack.skills['html/01:element'], 'шесть общих навыков старого урока заменены атомарными');
  // с нуля: первый навык курса ни от чего не зависит, а до тега ученика ведёт цепочка предпосылок
  assert.deepEqual(pack.skills['start.program'].needs, []);
  const chain = (id, seen = new Set()) => { for (const n of pack.skills[id].needs) if (!seen.has(n)) { seen.add(n); chain(n, seen); } return seen; };
  assert.deepEqual([...chain('html.tag')].sort(), ['html.markup', 'start.browser', 'start.program', 'start.site']);
  assert.ok(chain('html.devtools').has('start.folder'), 'F12 опирается на всю цепочку: папка, редактор, цикл правки');
});

test('атомарные навыки: у каждого есть объяснение, лестница упражнений и подтверждение нужного вида', () => {
  for (const lid of ['start/01', 'html/01']) {
    const l = pack.lessons[lid];
    for (const id of l.skills) {
      const sk = pack.skills[id], mine = l.items.map((i) => pack.items[i]).filter((it) => it.skill === id);
      assert.ok(sk.can && sk.trap, id + ': что умеет ученик и типичная ошибка');
      assert.ok(mine.length >= 2, id + ': не меньше двух упражнений');
      assert.ok(mine.some((it) => it.how === 'pick'), id + ': есть ступень «узнал»');
      const want = { pick: 0, build: 1, write: 2 }[sk.proof];
      assert.ok(mine.some((it) => ({ pick: 0, build: 1, write: 2 })[it.how] >= want), id + ': есть упражнение, которым навык подтверждается');
      assert.ok(l.scenes.some((s) => s.must && ['model', 'demo'].includes(s.role) && s.skills.includes(id)), id + ': обязательная сцена с объяснением');
    }
  }
  assert.equal(pack.skills['html.tag.close'].proof, 'write', 'закрывающий тег подтверждается только написанным');
  assert.equal(pack.skills['start.folder'].proof, 'build', 'порядок действий с папкой подтверждается сборкой шагов');
});

test('атомарные навыки: уроки помещаются в 90 минут без урезаний; вводный оставляет 45 минут практики', () => {
  const start = lessonPlan(pack, 'start/01'), html = lessonPlan(pack, 'html/01');
  assert.deepEqual(start.timeline.parts.map((p) => p.minutes), [25, 10, 10, 45]);
  assert.deepEqual(html.timeline.parts.map((p) => p.minutes), [40, 10, 10, 30]);
  assert.equal(start.presentation.over + html.presentation.over, 0);
  assert.deepEqual(html.presentation.cut, []);
  assert.equal(html.presentation.scenes.filter((s) => !s.at && s.at !== 0).length, 3, 'три новых вопроса классу между объяснениями');
  assert.ok(html.presentation.scenes.every((s) => s.must), 'закрепление ушло в тест и тренировку');
  assert.equal(start.test.later.length + html.test.later.length, 0, 'в тест урока попадает каждый навык');
});

test('атомарные навыки: написанный код проверяется строго там, где пробел меняет смысл', () => {
  const k1 = pack.items['html/01#k1'];
  assert.equal(grade(k1, '</h1>').ok, true);
  assert.equal(grade(k1, ' </h1> ').ok, true, 'пробелы по краям не в счёт');
  for (const bad of ['</ h1>', '< /h1>', '<h1/>', '<\\h1>', '/h1']) assert.equal(grade(k1, bad).ok, false, bad);
  const el2 = pack.items['html/01#el2'];
  assert.equal(grade(el2, '<p> Привет </p>').ok, true, 'пробелы внутри элемента допустимы');
  assert.equal(grade(el2, '<p>Привет<p>').ok, false);
  assert.equal(grade(pack.items['html/01#v2'], '<br />').ok, true);
  assert.equal(grade(pack.items['html/01#cm2'], '<!--обновить цены-->').ok, true);
  assert.equal(grade(pack.items['html/01#n2'], ['</em>', '</strong>', '</p>']).ok, true);
  assert.equal(grade(pack.items['html/01#n2'], ['</strong>', '</em>', '</p>']).ok, false);
  assert.equal(grade(pack.items['html/01#sp2'], 'Чуй, 120').ok, true);
  assert.equal(view(pack.items['html/01#n2'], 'k').before, '<p>Цена: <strong>300 <em>сом', 'ученик видит код, который нужно закрыть');
});

test('атомарные навыки: ответы старого теста урока относятся к новым навыкам', () => {
  assert.equal(pack.lessons['html/01'].quiz.parts, 'html.tag.close');
  assert.equal(pack.lessons['html/01'].quiz.reload, 'start.cycle');
  assert.equal(pack.items['html/01#parts'].skill, 'html.tag.close', 'вопрос старого теста остался упражнением своего нового навыка');
  assert.equal(pack.items['start/01#reload'].skill, 'start.cycle');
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
    for (const k of ['correct', 'explain', 'accept', 'reject', 'lines', 'fills', 'answer', 'line', 'pairs', 'extra', 'also', 'strict']) assert.ok(!(k in v), `${it.id}: поле ${k} ушло бы ученику`);
  }
});

test('презентация вводного урока собрана по формуле: обложка → объяснение → тест → перерыв → практика → итог', () => {
  const d = deck(pack, 'start/01');
  assert.equal(d.from, 'html/01', 'три слайда взяты из готовой презентации HTML #1, остальные новые');
  assert.deepEqual(d.meta.track + '/' + d.meta.n, 'start/1');
  const kinds = d.slides.map((x) => (x.cover ? 'cover' : x.end ? 'end' : x.at !== undefined ? 'old' : x.slide.section === 'Практика' ? 'task' : x.slide.tag));
  assert.deepEqual(kinds, ['cover', 'программа', 'три языка', 'old', 'old', 'папка проекта', 'с чего начать', 'old', 'сохранить', 'тест', 'перерыв', 'task', 'task', 'task', 'end']);
  const slide = (tag) => d.slides.find((x) => x.slide?.tag === tag).slide;
  assert.equal(slide('тест').minutes + slide('перерыв').minutes, 20, 'тест 10 минут и перерыв 10 минут: числа из паспорта курса');
  assert.ok(!slide('тест').links, 'у урока нового стандарта ссылки на тест пока нет');
  const tasks = d.slides.filter((x) => x.slide?.section === 'Практика').map((x) => x.slide);
  assert.equal(tasks[0].minutes + tasks[1].minutes, d.plan.timeline.parts[3].minutes, 'минуты заданий на уроке в сумме равны времени практики');
  assert.match(tasks[0].code, /^1\. Создайте на рабочем столе папку coffee/);
  for (const x of d.slides) if (x.slide) for (const k of ['skills', 'role', 'must']) assert.ok(!(k in x.slide), 'поля движка в слайд не идут');
  assert.equal(d.meta.cover.goals.length, 5);
  assert.equal(d.meta.end.links, false, 'теста и домашнего задания у вводного урока ещё нет: кнопок в итоге нет');
});

test('презентация HTML #1: три новых вопроса между объяснениями, закрепление убрано, шпаргалка после практики', () => {
  const d = deck(pack, 'html/01');
  assert.equal(d.slides.filter((x) => x.practice !== 'homework').length, 21, 'у домашнего задания своего слайда нет: на экране 21 слайд');
  assert.equal(d.slides.filter((x) => x.slide && x.slide.type === 'quiz').length, 3);
  assert.deepEqual(d.slides.filter((x) => x.practice).map((x) => [x.practice, x.minutes]), [['joint', 21], ['solo', 9], ['homework', undefined]], 'практика 30 минут: задания старого урока сжаты в них');
  const test = d.slides.find((x) => x.slide?.tag === 'тест').slide;
  assert.deepEqual(test.links, [['Открыть тест урока', '/quiz/?lesson=html/01']]);
  const tail = d.slides.slice(-4, -1).map((x) => pack.lessons['html/01'].scenes.find((s) => s.at === x.at).role);
  assert.deepEqual(tail, ['sum', 'sum', 'sum'], 'словарь и шпаргалка идут после практики');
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
