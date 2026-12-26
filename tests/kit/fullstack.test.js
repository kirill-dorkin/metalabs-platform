// Курс Full Stack в стандарте движка: 86 старых уроков подключены через мост, карта из 105 уроков, семь тестирований на своих местах.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import fs from 'node:fs';
import os from 'node:os';
import { fileURLToPath } from 'node:url';
import { build, report } from '../../engine/kit/cli.mjs';
import { check, errorsOf } from '../../engine/kit/check.js';
import { lessonPractice, today } from '../../engine/kit/queue.js';
import { states, gentle } from '../../engine/kit/memory.js';
import { bridges } from '../../engine/kit/adapt.js';
import { roadmap } from '../../engine/kit/roadmap.js';
import { lessonPlan } from '../../engine/kit/plan.js';
import { view, grade } from '../../engine/kit/items.js';
import { topicLessons, loadDeck, legacyLesson } from '../../engine/kit/legacy.mjs';
import { deck } from '../../engine/kit/deck.js';
import { tree, lessonSkills } from '../../engine/kit/tree.js';

const DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'courses', 'fullstack');
const { src, pack, issues } = await build(DIR);

test('Full Stack: пакет собирается без ошибок: 88 уроков карты и 13 уроков второго месяца HTML&CSS', () => {
  assert.deepEqual(errorsOf(issues).map((e) => e.where + ': ' + e.text), []);
  assert.equal(Object.keys(pack.lessons).length, 101, '88 уроков карты и 13 уроков второго месяца HTML&CSS (27.11)');
  assert.equal(Object.values(pack.lessons).filter((l) => l.legacy).length, 0, 'старых уроков нет: весь курс расписан по навыкам');
  assert.equal(Object.values(pack.lessons).filter((l) => l.draft).length, 85, 'все уроки, кроме первых трёх и HTML&CSS #14–26 (27–28.11, у второго месяца свои презентации): навыки продуманы, презентация пока старая');
  assert.ok(Object.keys(pack.skills).length >= 400);
  assert.ok(Object.keys(pack.items).length >= 700);
});

test('Full Stack: карта из 112 занятий, тестирования там, где просил Кирилл', () => {
  const map = roadmap(pack);
  assert.equal(map.length, 112);
  assert.deepEqual(map.slice(0, 4).map((p) => p.lesson), ['start/01', 'start/02', 'html/01', 'html/02'], 'первыми идут три занятия ознакомительной недели');
  const at = (kind, exam) => map.find((p) => p.kind === kind && p.exam === exam).n;
  // после 13 уроков HTML&CSS; второе через 6 уроков: повторение, 4 урока Git («примерно через неделю» при 3 уроках в неделю)
  assert.equal(map[at('exam', 't1') - 2].lesson, 'html/13');
  assert.equal(at('exam', 't2') - at('exam', 't1'), 7); // 26.11: после тестирования два урока повторения
  assert.equal(map[at('exam', 't2') - 2].lesson, 'git/04');
  // JavaScript: после первых 12 уроков и после вторых 12
  assert.equal(map[at('exam', 't3') - 2].lesson, 'js/12');
  assert.equal(map[at('exam', 't4') - 2].lesson, 'js/24');
  // пятое после 6 уроков TypeScript («примерно через две недели» после четвёртого)
  assert.equal(at('exam', 't5') - at('exam', 't4'), 9);
  assert.equal(map[at('exam', 't6') - 2].lesson, 'react/18');
  assert.equal(map[at('exam', 't7') - 2].lesson, 'nest/16');
  for (const id of Object.keys(pack.exams)) assert.equal(at('review', id), at('exam', id) + 1, 'сразу после тестирования идёт урок повторения');
  // 26.11: одно из четырёх резервных занятий отдано ознакомительной неделе (второе вводное занятие): длина курса та же
  assert.deepEqual(map.slice(107).map((p) => p.kind), ['review', 'review', 'reserve', 'reserve', 'reserve']);
  assert.equal(map[111].week, 38, '112 занятий по 3 в неделю это 38 недель');
});

test('мост: имена навыков и упражнений старых уроков постоянные (по ним уже записаны ответы учеников)', () => {
  // 26.11: расписан весь курс. Тем старых тестов как навыков больше нет; упражнения остались под своими именами
  assert.equal(pack.skills['git/02:remote'], undefined);
  assert.equal(pack.items['git/02#origin'].skill, 'git.remote');
  assert.equal(pack.lessons['git/02'].quiz.origin, 'git.remote');
  // урок расписали по навыкам: упражнение осталось под своим именем и перешло к новому навыку, старого навыка-темы больше нет
  assert.equal(pack.items['html/02#mojibake'].lesson, 'html/02');
  assert.equal(pack.items['html/02#mojibake'].skill, 'html.charset');
  assert.equal(pack.lessons['html/02'].quiz['first-line'], 'html.doctype', 'по этой записи прежние ответы теста урока идут в новый навык, даже когда он переехал на другое занятие');
  assert.equal(pack.skills['html/02:skeleton'], undefined);
  assert.equal(pack.items['js/22#order'].skill, 'js.timeout');
  assert.equal(pack.lessons['html/02'].name, 'HTML&CSS #2');
  assert.equal(pack.lessons['git/02'].name, 'Git #2');
  assert.deepEqual(pack.lessons['html/02'].practice.map((p) => p.step), ['guided', 'solo', 'home', 'solo']);
});

test('мост: слайды стали сценами с ролями; закрепление и итог дополнительные, объяснение обязательное', () => {
  // 27.11 HTML #2 переделан по образцу TypeScript #1: метки тем «тема N из M», вопрос до темы, действие после (23.12: пять тем)
  const sc = Object.fromEntries(pack.lessons['html/02'].scenes.map((s) => [s.id, s]));
  assert.equal(sc['разминка'].role, 'recall');
  assert.equal(sc['тема 1 из 5'].role, 'model');
  assert.equal(sc['тема 1 из 5'].must, true);
  assert.equal(sc['как думаете'].role, 'hook', 'вопрос перед объяснением');
  assert.equal(sc['пропуски#2'].role, 'check', 'действие после объяснения');
  // слайд привязан к теме через вопрос теста, который на него ссылается; тема отдаёт слайд своим навыкам (topics урока)
  assert.deepEqual(sc['тема 3 из 5'].skills, ['html.head', 'html.title', 'html.charset', 'html.viewport']);
  assert.deepEqual(sc['тема 2 из 5'].skills, ['html.attr']);
  assert.equal(sc['документ по частям'].role, 'demo');
  assert.equal(sc['отладка'].role, 'fix');
  assert.equal(sc['отладка'].must, false);
  // раздел «Закрепление» остался у старых уроков (28.11 хакатоны переделаны по эталону TypeScript #1): вопросы в нём движок делает дополнительными
  // 23.12: в курсе таких уроков не осталось (последний, html/11, доработан), правило проверяем на маленьком уроке
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'after-'));
  fs.mkdirSync(path.join(tmp, 'x', '01'), { recursive: true });
  fs.writeFileSync(path.join(tmp, 'x', '01', 'lesson.js'), "window.LESSON = { slides: [{ type: 'theory', section: 'Тема', tag: 'тема', minutes: 3 }, { type: 'quiz', section: 'Закрепление', tag: 'проверка', minutes: 2 }] };");
  fs.writeFileSync(path.join(tmp, 'x', '01', 'quiz.json'), JSON.stringify({ skills: {}, questions: [] }));
  const old = Object.fromEntries(legacyLesson(tmp, 'x/01', 'X #1').lesson.scenes.map((s) => [s.id, s]));
  fs.rmSync(tmp, { recursive: true });
  assert.deepEqual([old['тема'].must, old['проверка'].must], [true, false], 'закрепление теперь в тесте и тренировке');
  assert.equal(sc['шпаргалка'].role, 'sum');
  assert.ok(!('вместе' in sc), 'практика это не сцена презентации');
  // повторяющиеся метки слайдов получают номер, имена сцен не совпадают
  for (const l of Object.values(pack.lessons)) assert.equal(new Set(l.scenes.map((s) => s.id)).size, l.scenes.length, l.id);
});

// ───────── первые уроки на атомарных навыках (docs/ENGINE-TZ.md, шаг 9)
// 25.11 первый урок переписан по образцу Кирилла: шесть понятий (тег, элемент, вложенность, табуляция, редактор кода, IDE),
// объяснение с нуля. Слайды урока собраны из карточек объяснения навыков, своих сцен в файле урока нет.
test('первый урок и HTML #1 проходят проверку пакета без единого замечания', () => {
  assert.deepEqual(issues.filter((i) => /^(start\/0[12]|html\/01)\b|^навык (start|html)\./.test(i.where)), []);
  assert.equal(pack.lessons['start/01'].skills.length, 9);
  assert.deepEqual([pack.lessons['start/02'].skills.length, pack.lessons['html/01'].skills.length], [10, 7], 'второе занятие: редактор, рабочее место и структура страницы; третье: заголовок, абзац и текст');
  assert.equal(pack.lessons['start/01'].built, true, 'сцены первого урока собраны из навыков');
  assert.ok(!pack.skills['html/01:element'], 'шесть общих навыков старого урока заменены атомарными');
  // с нуля: первый навык курса ни от чего не зависит, остальные ведёт цепочка предпосылок
  assert.deepEqual(pack.skills['html.tag'].needs, []);
  const chain = (id, seen = new Set()) => { for (const n of pack.skills[id].needs) if (!seen.has(n)) { seen.add(n); chain(n, seen); } return seen; };
  assert.deepEqual([...chain('html.indent')].sort(), ['html.element', 'html.nesting', 'html.tag', 'html.tag.close']);
  assert.ok(chain('html.devtools').has('start.folder'), 'F12 опирается на всю цепочку: папка, редактор, цикл правки');
  // шесть понятий из образца Кирилла это главные навыки урока; остальные записаны их частями
  const heads = pack.lessons['start/01'].skills.map((id) => pack.skills[id]).filter((s) => !s.of).map((s) => s.title);
  assert.deepEqual(heads, ['Тег', 'Элемент', 'Вложенность', 'Табуляция'], '26.11: редактор кода и IDE переехали на второе занятие, туда, где редактор ставят');
  assert.deepEqual(pack.lessons['start/01'].skills.filter((id) => pack.skills[id].of === 'html.tag'), ['html.tag.close', 'html.tag.names']);
});

test('у каждого навыка двух первых уроков есть объяснение, лестница упражнений и подтверждение нужного вида', () => {
  for (const lid of ['start/01', 'start/02', 'html/01']) {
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
      if (l.built && shown) assert.ok(sk.gist && l.scenes.some((s) => s.role === 'check' && s.skills.includes(id)), id + ': суть одной строкой и действие учеников после объяснения');
    }
  }
  assert.deepEqual([...new Set(pack.lessons['start/01'].scenes.flatMap((s) => s.skills))].length, 9, 'девять навыков объясняет презентация');
  assert.deepEqual(pack.lessons['start/01'].skills.filter((id) => !pack.lessons['start/01'].scenes.some((s) => s.skills.includes(id))), [], 'в первом уроке практика ничему новому не учит: всё объяснила презентация');
  const desk = pack.lessons['start/02'].practice[0];
  assert.deepEqual([desk.tool, desk.skills], ['editor', ['start.vscode.install', 'start.folder', 'start.editor.open', 'start.file', 'start.cycle']], 'работе в редакторе учит задание по шагам второго урока; первым шагом редактор ставят');
  assert.equal(pack.skills['html.tag.close'].proof, 'write', 'закрывающий тег подтверждается только написанным');
  assert.equal(pack.skills['start.folder'].proof, 'build', 'порядок действий с папкой подтверждается сборкой шагов');
  assert.equal(pack.skills['html.indent'].proof, 'build', 'табуляция подтверждается расстановкой отступов');
});

test('два первых урока помещаются в 90 минут без урезаний; тест первого урока проверяет то, что объясняла презентация', () => {
  const start = lessonPlan(pack, 'start/01'), html = lessonPlan(pack, 'html/01');
  assert.deepEqual(start.timeline.parts.map((p) => p.minutes), [32.5, 10, 10, 37.5]);
  assert.deepEqual([lessonPlan(pack, 'start/02').timeline.parts.map((p) => p.minutes), html.timeline.parts.map((p) => p.minutes)], [[16.5, 10, 10, 53.5], [33, 10, 10, 37]], 'ознакомительная неделя: объяснение короче, практике больше (23.12: HTML #1 доработан, объяснение 33 минуты)');
  assert.equal(start.presentation.over + html.presentation.over, 0);
  assert.deepEqual([start.presentation.cut, start.presentation.dropped, html.presentation.cut], [[], [], []]);
  assert.equal(start.presentation.scenes.length, 20);
  assert.equal(start.presentation.scenes.filter((s) => !s.must).length, 0, 'на ознакомительном занятии дополнительные слайды не показывают: время отдано практике');
  assert.equal(start.test.later.length + html.test.later.length, 0, 'в тест урока попадает каждый навык презентации');
  const tested = new Set(start.test.items.map((id) => pack.items[id].skill));
  assert.equal(tested.size, 9);
  const tested2 = new Set(html.test.items.map((id) => pack.items[id].skill));
  assert.ok(!tested2.has('start.vscode.install') && !tested2.has('start.folder'), 'тест идёт до практики: навыки, которым учит практика, в него не входят');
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
  assert.deepEqual(d.meta.cover.skills, [['Тег', 'что это и зачем нужен'], ['Элемент', 'чем отличается от тега'], ['Вложенность', 'что находится внутри чего'], ['Табуляция', 'как сделать код читаемым']]);
  assert.deepEqual(d.meta.end.items.map((x) => x[0]), d.meta.cover.skills.map((x) => x[0]), 'в итоге те же четыре понятий, теперь с ответом');
  assert.equal(d.meta.end.next, 'Старт #2. Рабочее место и структура страницы');
  const kinds = d.slides.map((x) => (x.cover ? 'cover' : x.end ? 'end' : x.slide.type));
  assert.equal(kinds.length, 25); // 26.11: перерыв не слайд, а кнопка «Перерыв» в любой момент
  assert.deepEqual(kinds.slice(0, 5), ['cover', 'stage', 'stage', 'stage', 'quiz'], 'тег: зачем, по шагам, разбор по частям, вопрос классу');
  assert.deepEqual(kinds.slice(-4), ['task', 'task', 'task', 'end'], 'тест, практика, домашнее, итог; перерыв учитель включает кнопкой');
  assert.deepEqual([kinds.filter((k) => k === 'stage').length, kinds.filter((k) => k === 'quiz').length, kinds.filter((k) => k === 'points').length, kinds.filter((k) => k === 'indent').length], [12, 7, 0, 1]);
  const slides = d.slides.filter((x) => x.slide).map((x) => x.slide);
  assert.deepEqual(slides.slice(0, 20).map((s) => s.section).filter((x, i, a) => x !== a[i - 1]), ['Тег', 'Элемент', 'Вложенность', 'Табуляция', 'Тег'], 'над слайдом название понятия; настоящие имена тегов это часть понятия «Тег»');
  const stage = slides.filter((s) => s.type === 'stage');
  assert.ok(stage.every((s) => s.steps === s.frames.length && s.steps >= 2), 'каждый слайд объяснения живой: в нём не меньше двух состояний');
  assert.ok(stage.every((s) => s.alias.заголовок === 'h1'), 'учебная запись русскими словами переводится в настоящие теги');
  const [test, practice, home] = slides.filter((s) => s.type === 'task');
  assert.equal(test.minutes, 10, 'тест 10 минут: число из паспорта курса');
  assert.deepEqual([test.big, test.list.length], [true, 0], '26.11: у теста большой код для камеры, инструкции текстом нет');
  assert.ok(!slides.some((s) => s.type === 'rest'), '26.11: слайда «Перерыв» нет');
  // 25.11 (Кирилл: «тест надо, чтобы прям явная кнопка для перехода на него была»): у слайда теста и практики кнопка перехода
  assert.deepEqual([test.tag, test.go], ['тест', ['Открыть тест урока', '/me/train/start/01']]);
  assert.equal(practice.minutes, Math.round(d.plan.timeline.parts[3].minutes), 'практика занимает всё время практики: на ознакомительном занятии это 37,5 минуты, на слайде округлено');
  assert.deepEqual(practice.go, ['Открыть тренажёр', '/me/train/start/01']);
  assert.deepEqual(practice.list, ['Что не получилось в тесте: ещё по одному вопросу с объяснением', 'Собрать код из кусочков, вставить пропуски, расставить отступы: 13'], '26.11 (Кирилл: «на первом занятии не нужно было писать практику»): код на первом занятии не пишут, только собирают');
  assert.ok(!practice.steps && !home.minutes && home.go[1] === '/me/train', 'практика без шагов по одному; у домашнего нет таймера');
  assert.ok(!/VS Code|редактор|meta/i.test(JSON.stringify([test, practice, home])), 'в первом уроке нет работы в редакторе и каркаса документа');
  for (const s of slides) for (const k of ['skills', 'role', 'must']) assert.ok(!(k in s), 'поля движка в слайд не идут');
});

test('презентация HTML #1: по эталону TypeScript #1, разминки и вопросы классу, шпаргалка после практики', () => {
  const d = deck(pack, 'html/01');
  assert.equal(d.from, 'html/01');
  // 28.11 урок переделан по эталону TypeScript #1: две разминки и голосование после тем 2–4, все слайды в презентации урока
  const sceneAt = (x) => pack.lessons['html/01'].scenes.find((s) => s.at === x.at);
  assert.equal(d.slides.filter((x) => x.at !== undefined && sceneAt(x)?.type === 'quiz').length, 5, 'две разминки и три вопроса классу');
  // 25.11 задания и домашка второго урока записаны шагами по навыкам: старых слайдов практики больше нет
  assert.deepEqual(d.slides.filter((x) => x.practice), []);
  const tasks = d.slides.filter((x) => x.slide?.section === 'Практика').map((x) => x.slide);
  assert.deepEqual(tasks.map((t) => [t.title, t.tag, t.minutes, t.list.length]), [['По шагам: кофейня «Утро»', 'практика · по шагам', 19, 8], ['Сам: визитка фотографа, а потом своя', 'практика · сам', 13, 7], ['Дома: афиша мастер-класса', 'дома · по желанию', 0, 7]]);
  // 26.11 (Кирилл: «надо ссылку для скачки VS Code предоставить ученикам, даже такие мелкие детали продумай»): ссылка стоит в том шаге,
  // где она нужна; отдельной кнопки «Скачать материалы» сбоку больше нет
  assert.deepEqual([tasks[0].list[0].slice(0, 30), tasks[0].go, tasks[0].links[0], tasks[1].links[0], tasks[2].links[0]], ['Откройте папку joint в VS Code', undefined, ['Материалы урока', '/html/01/materials/joint.zip'], ['Материалы задания', '/html/01/materials/solo.zip'], ['Домашнее задание в кабинете', '/me/lesson/html/01']], 'архив ДЗ — из кабинета, после теста (22.12)');
  assert.ok(d.meta.plan.why.some((w) => /Ознакомительное занятие: показано только главное объяснение\. Дополнительных слайдов 3: время отдано практике/.test(w)), 'причина короткого объяснения названа в «Составе урока»');
  assert.deepEqual(pack.lessons['html/01'].practice.map((t) => t.tool), ['editor', 'editor', 'editor']);
  assert.ok(pack.lessons['html/01'].practice.every((t) => t.steps.every((st) => st.do && pack.skills[st.skill])), 'у каждого шага назван навык');
  const test = d.slides.find((x) => x.slide?.tag === 'тест').slide;
  assert.deepEqual(test.go, ['Открыть тест урока', '/quiz/?lesson=html/01']);
  const tail = d.slides.slice(-2, -1).map((x) => sceneAt(x).role);
  assert.deepEqual(tail, ['sum'], 'шпаргалка идёт после практики');
  const roles = Object.fromEntries(pack.lessons['html/01'].scenes.map((s) => [s.id, s.role]));
  assert.deepEqual([roles['разминка'], roles['разминка#2']], ['recall', 'recall'], 'тег и вложенность объяснил первый урок: здесь их вспоминают разминками');
  // 28.11: перегруженный урок доведён до уровня TypeScript #1 (docs/STANDARD.md §2.6.5): обязательное помещается в 40 минут, ничего
  // не уходит в «продолжим на следующем уроке»; показы «по шагам» и вторые проверки необязательные (optional: true), и без свободного
  // времени движок их не ставит. Обрезку перегруженного урока проверяет core.test.js
  const js = deck(pack, 'js/12'), p = js.plan.presentation, loose = pack.lessons['js/12'].scenes.filter((s) => !s.must && s.role !== 'sum' && s.role !== 'fix');
  assert.deepEqual([p.over, p.cutScenes], [0, []]);
  assert.ok(loose.length >= 6 && loose.some((s) => p.dropped.includes(s.id)), 'необязательные показы не поместились и не показаны');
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

// 25.11 ошибка из жизни (Кирилл о практике первого урока): «Как мы будем на первом уроке писать код, если мы ничего для этого не
// выучили… нельзя „Откройте её в VS Code“, пока мы не скачали его. Нельзя „перепишите <meta charset>“, потому что мы каркас не
// изучили и вообще мы теги ещё не проходили». Те же два шага возвращаем в первый урок настоящего курса: сборка не проходит.
test('всё по навыкам на настоящем курсе: шаги, из-за которых ругался Кирилл, сборка больше не пропускает', () => {
  const first = (change) => { const copy = structuredClone(src); change(copy.lessons.find((l) => l.id === 'start/01')); return errorsOf(check(copy)).map((e) => e.where + ': ' + e.text); };
  const old = { id: 'first-page', step: 'guided', tool: 'editor', minutes: 20, title: 'По шагам: первая страница в редакторе кода', steps: [
    { do: 'Откройте её в VS Code: File, затем Open Folder', skill: 'html.element' },
    { do: 'Первой строкой перепишите: <meta charset="utf-8">. С ней браузер верно покажет русские буквы', skill: 'html.element' },
  ] };
  assert.deepEqual(first((l) => { l.practice = [old, ...l.practice]; }), [
    'start/01 · задание first-page · шаг 1: шаг делают в «VS Code на компьютере», а навык «Установить VS Code» ещё не выучен: сначала шаг, который ему учит',
    'start/01 · задание first-page · шаг 1: слово «VS Code…» ещё не ввели: его вводит навык «Редактор кода» (start/02)',
    'start/01 · задание first-page · шаг 2: шаг делают в «VS Code на компьютере», а навык «Установить VS Code» ещё не выучен: сначала шаг, который ему учит',
    'start/01 · задание first-page · шаг 2: тег <meta> ещё не введён ни одним навыком этого и прошлых уроков',
  ]);
  // навык «Установить VS Code» изучается во втором уроке: в первом на него опереться нельзя
  assert.match(first((l) => { l.practice = [{ ...old, steps: [{ do: 'Скачайте VS Code', skill: 'start.vscode.install' }] }, ...l.practice]; })[0], /опирается на навык «Установить VS Code», а он изучается позже \(start\/02\)/);
  // теги, которых в первом уроке не вводили, нельзя и в упражнении; четыре введённых можно
  assert.match(first((l) => { l.practice.unshift({ ...old, tool: 'trainer', steps: [{ do: 'Напишите список <ul>', skill: 'html.element' }] }); })[0], /тег <ul> ещё не введён/);
  // слова тоже: «Сохраните: Ctrl+S» в первом уроке нельзя, это вводит навык второго урока
  assert.match(first((l) => { l.practice.unshift({ ...old, tool: 'trainer', steps: [{ do: 'Сохраните файл: Ctrl+S', skill: 'html.element' }] }); })[0], /слово «Ctrl\+S…» ещё не ввели: его вводит навык «Правка, сохранить, обновить» \(start\/02\)/);
  assert.deepEqual(first(() => {}), [], 'сам урок проверку проходит');
  // во всём курсе редактором пользуются только после урока, где его ставят
  const install = pack.roadmap.findIndex((p) => p.lesson === pack.skills['start.vscode.install'].lesson);
  for (const p of pack.roadmap.filter((x) => x.kind === 'lesson')) {
    const uses = pack.lessons[p.lesson].practice.some((t) => t.tool === 'editor');
    if (uses) assert.ok(pack.roadmap.indexOf(p) >= install, p.lesson + ': задание в редакторе раньше урока, где редактор ставят');
  }
  assert.deepEqual(pack.lessons['start/01'].practice.map((t) => t.tool), ['trainer', 'trainer']);
});

test('практика первого урока в тренажёре: сначала повтор ошибок теста, потом собрать, потом написать; всё на выученных навыках', () => {
  const T0 = Date.UTC(2026, 10, 2, 6), ans = (item, ok, how = pack.items[item].how) => ({ item, skill: pack.items[item].skill, ok, how, at: T0 });
  const run = (answers) => lessonPractice(pack, 'start/01', { states: states(pack, answers, T0 + 1), answers, seed: 's1' });
  const fresh = run([]);
  assert.deepEqual([fresh.total, fresh.solved, fresh.done, fresh.items.length], [13, 0, false, 13]);
  const hows = fresh.items.map((x) => pack.items[x.item].how);
  assert.deepEqual([hows.filter((h) => h === 'build').length, hows.filter((h) => h === 'write').length, hows.indexOf('write')], [13, 0, -1]);
  assert.equal(fresh.minutes, 13, '13 упражнений «собрать» по минуте: на первом занятии код не пишут');
  assert.deepEqual(fresh.items.slice(0, 3).map((x) => x.item), ['start/01#k2', 'start/01#k5', 'start/01#nm5'].sort((a, b) => pack.lessons['start/01'].skills.indexOf(pack.items[a].skill) - pack.lessons['start/01'].skills.indexOf(pack.items[b].skill)).slice(0, 2).concat('start/01#el1'), 'порядок навыков урока');
  // ошибся в тесте по «Вложенности»: практика начинается с вопроса попроще по этому навыку
  const weak = run([ans('start/01#n1', false)]);
  assert.deepEqual([weak.items[0].why, pack.items[weak.items[0].item].skill, pack.items[weak.items[0].item].how], ['разберём ещё раз', 'html.nesting', 'pick'], 'навык первой недели: повтор с объяснением тот же, но без слов «не получилось»');
  assert.notEqual(weak.items[0].item, 'start/01#n1', 'другое упражнение того же навыка');
  // верный ответ убирает упражнение; две ошибки за день откладывают
  assert.ok(!run([ans('start/01#k2', true)]).items.some((x) => x.item === 'start/01#k2'));
  const once = run([ans('start/01#k2', false)]);
  assert.deepEqual([once.items.at(-1).item, once.items.at(-1).why], ['start/01#k2', 'ещё раз']);
  assert.ok(!run([ans('start/01#k2', false), ans('start/01#k2', false)]).items.some((x) => x.item === 'start/01#k2'));
  // всё решено: практика закончена
  const all = fresh.items.map((x) => ans(x.item, true));
  assert.deepEqual([run(all).done, run(all).solved], [true, 13]);
  // в упражнениях практики только учебная запись и четыре тега, введённых в уроке
  const tags = new Set(fresh.items.flatMap((x) => [...JSON.stringify(pack.items[x.item]).matchAll(/<\/?([a-z][a-z0-9]*)/g)].map((m) => m[1])));
  assert.deepEqual([...tags].sort(), ['button', 'h1', 'p', 'section']);
});

// 25.11 занятие это нарезка темы (Кирилл: «блок можно за месяц пройти, а можно за два»). Не успели тему за одно занятие:
// первое занятие кончается там, куда дошли, следующее начинается с первого необъяснённого навыка. Программа та же.
test('занятие как нарезка темы: не успели, значит следующее занятие продолжает с навыка, на котором остановились', () => {
  const one = deck(pack, 'start/01', { budget: 25 });
  const rest = one.meta.plan.rest;
  assert.equal(rest, 'html.indent', 'за 25 минут дошли до табуляции: с неё и продолжать');
  assert.deepEqual(one.meta.cover.skills.map((x) => x[0]), ['Тег', 'Элемент', 'Вложенность'], 'на обложке первого занятия то, что сегодня объяснят');
  const done = new Set(one.plan.presentation.scenes.flatMap((s) => s.skills));
  assert.ok(one.plan.test.items.every((id) => done.has(pack.items[id].skill)), 'тест первого занятия: только по объяснённому');
  const count = (d) => Number(d.slides.map((x) => x.slide).find((s) => s?.title === 'Практика: тренажёр урока').list[1].split(': ')[1]);
  const two = deck(pack, 'start/01', { from: rest });
  assert.deepEqual(two.meta.cover.skills.map((x) => x[0]), ['Табуляция'], 'второе занятие: оставшиеся понятия темы');
  assert.ok(two.plan.presentation.scenes.every((s) => !done.has(s.skills[0])), 'слайды второго занятия не повторяют первое');
  assert.deepEqual(two.plan.presentation.scenes.map((s) => s.skills[0]).filter((x, i, a) => x !== a[i - 1]), ['html.indent', 'html.tag.names']);
  assert.ok(two.plan.test.items.every((id) => !done.has(pack.items[id].skill)));
  assert.match(two.meta.plan.why[0], /Продолжение темы: занятие начинается с навыка «Табуляция»\. Навыков темы пройдено раньше: 7\./);
  assert.equal(count(one) + count(two), 13, 'упражнения «собрать» разделились между двумя занятиями без потерь и повторов');
  assert.equal(two.meta.plan.rest, undefined, 'остаток темы помещается во второе занятие');
  assert.equal(deck(pack, 'start/01', { from: 'нет.такого' }).slides.length, deck(pack, 'start/01').slides.length, 'неизвестный навык: занятие с начала темы');
});

test('дерево развития: раздел, урок, навык; у навыка видно, на чём он стоит, что открывает и всё, что нужно знать до него', () => {
  const t = tree(pack);
  assert.deepEqual([t.total, t.linked, t.roots], [648, 648, 4], 'в дереве весь курс, начальных навыков четыре: всё остальное на чём-то стоит (28.11: +6 навыков проектов HTML&CSS #25–26; 23.12: +2 в React: useDispatch и хук загрузки)');
  assert.deepEqual(t.sections.map((s) => s.name), ['Старт', 'HTML&CSS', 'Git & GitHub', 'JavaScript', 'TypeScript', 'React', 'Node.js', 'NestJS']);
  assert.deepEqual(t.sections.map((s) => s.linked), [19, 175, 43, 144, 38, 99, 28, 102], 'каждый навык каждого раздела стоит в дереве');
  // 23.12 доработка уроков: README в Git #2 стал обязательным; «Изменить много элементов», «Строки и числа из страницы» и Redux DevTools
  // уроки показывают только дополнительными слайдами: стали дополнительными навыками; в React 3 навыка ушли в обязательные слайды тем
  assert.deepEqual(t.sections.map((s) => s.extra), [0, 0, 7, 31, 6, 16, 5, 16], 'дополнительные навыки есть в каждом разделе, кроме вводного и HTML&CSS: там они стали уроками второго месяца (27.11)');
  const html = t.sections[1], first = html.lessons[0];
  assert.equal(first.name, 'HTML&CSS #1');
  assert.ok(t.sections.every((s) => s.lessons.every((l) => !l.old)), 'старых уроков в курсе нет');
  const second = t.sections[0].lessons[1], cycle = second.skills.find((s) => s.id === 'start.cycle');
  assert.deepEqual(cycle.needs.map((x) => x.title), ['Открыть папку в VS Code', 'Файл страницы и расширение .html']);
  assert.ok(cycle.needs.every((x) => !x.lesson), 'основа из того же урока: урок не называем');
  assert.deepEqual(cycle.before.map((x) => x.id), ['start.editor', 'start.vscode.install', 'start.file', 'start.folder', 'start.editor.open'], 'всё до навыка, в порядке программы');
  assert.equal(second.skills.find((s) => s.id === 'html.skeleton').before[0].lesson, 'Старт #1', 'основа из другого урока названа с уроком');
  assert.deepEqual(cycle.opens.map((x) => x.id), ['html.devtools']);
  assert.deepEqual(cycle.terms, ['Ctrl+S', 'F5'], 'слова, которые вводит навык');
  assert.deepEqual([cycle.slides, cycle.items], [0, { pick: 2, build: 1, write: 0 }], 'слайдов у навыка нет (ему учит задание), упражнения по ступеням');
  assert.equal(t.sections[0].lessons[0].skills[0].slides, 4, 'у навыка первого урока свои слайды');
  const tag = t.sections[0].lessons[0].skills[0];
  assert.deepEqual([tag.id, tag.linked, tag.needs.length], ['html.tag', true, 0], 'начальный навык: ни на чём не стоит, но открывает другие');
  assert.ok(tag.opens.some((x) => x.id === 'html.comment' && x.lesson === 'HTML&CSS #1'), 'открывает навык следующего урока');
  assert.ok(t.sections.every((s) => s.linked === s.total));
});

// 26.11 (Кирилл: «первая неделя должна быть больше ознакомительно. Не нужно сильно давить. Туда ещё люди будут записываться»)
test('ознакомительная неделя: три лёгких занятия, каждое с результатом; основа повторяется для новых людей', () => {
  assert.deepEqual(pack.intro, { lessons: ['start/01', 'start/02', 'html/01'], start: 'html/02' });
  const week = pack.intro.lessons.map((l) => lessonPlan(pack, l));
  assert.deepEqual(week.map((p) => p.timeline.parts[0].minutes), [32.5, 16.5, 33], 'объяснение: 82 минуты за неделю (до перестройки 101; 23.12 HTML #1 +3 минуты)');
  assert.ok(week.every((p) => p.timeline.parts[3].minutes >= 37 && !p.presentation.over), 'практике на каждом занятии не меньше 37 минут');
  // мало нового: главных понятий (то, что объясняют слайды) на занятии не больше пяти; установке редактора учат руками, по шагам
  const heads = (l) => l.skills.filter((id) => !pack.skills[id].of && l.scenes.some((s) => s.must && ['model', 'demo'].includes(s.role) && s.skills.includes(id))).length;
  assert.deepEqual(pack.intro.lessons.map((l) => heads(pack.lessons[l])), [4, 4, 6]);
  assert.deepEqual(pack.intro.lessons.map((l) => pack.lessons[l].skills.length), [9, 10, 7], '26 навыков за неделю: понятия, рабочее место со структурой страницы, текст');
  assert.ok(pack.intro.lessons.every((l) => pack.lessons[l].practice.some((t) => t.step === 'solo')), 'каждое занятие заканчивается тем, что ученик сделал сам');
  assert.ok(Object.values(pack.skills).every((s) => !!s.intro === pack.intro.lessons.includes(s.lesson)));
  // в классе каждый раз могут быть новые люди: основа повторяется всегда, без оглядки на ответы группы
  assert.deepEqual(bridges(pack, 'start/01').before, [], 'первое занятие начинается с нуля: повторять нечего');
  assert.deepEqual(bridges(pack, 'start/02').before.map((s) => [s.skills[0], s.role, s.minutes]), [['html.nesting', 'recall', 2]]);
  assert.match(bridges(pack, 'start/02').why[0], /Ознакомительная неделя: в группе могут быть новые люди\. В начало поставлено повторение: «Вложенность»/);
  assert.deepEqual(bridges(pack, 'html/01').before, [], 'третье занятие повторяет тег, элемент и вложенность своими слайдами: второй раз движок их не ставит');
  assert.deepEqual(bridges(pack, 'html/02').before.map((s) => s.skills[0]), ['html.element'], 'общий старт: первое занятие после знакомства начинается с основы: элемент (каркас с 23.12 объясняет тема 1 самого урока)');
  assert.deepEqual(bridges(pack, 'html/03').before, [], 'дальше повторение ставится только по ответам группы');
  // 26.11 (Кирилл: «на первом занятии не нужно было писать практику, установка и разбор структуры на втором»)
  assert.equal(pack.lessons['start/01'].practice[0].max, 'build');
  assert.ok(lessonPractice(pack, 'start/01', { states: {}, answers: [], seed: 's' }).items.every((x) => pack.items[x.item].how === 'build'), 'на первом занятии код не пишут: в практике только «собрать»');
  assert.deepEqual(pack.lessons['start/02'].skills.slice(2), ['start.vscode.install', 'start.file', 'start.folder', 'start.editor.open', 'start.cycle', 'html.skeleton', 'html.doctype', 'html.head'], 'второе занятие: установка и разбор структуры');
  assert.deepEqual(pack.lessons['start/02'].practice.map((t) => t.title), ['По шагам: рабочее место', 'По шагам: разбор файла страницы', 'Сам: своя кофейня', 'Дома: тренажёр, 10 минут в день']);
  assert.deepEqual(pack.lessons['start/02'].practice[0].steps.slice(0, 2).map((st) => st.link), [['code.visualstudio.com', 'https://code.visualstudio.com/'], ['Материалы урока', '/html/01/materials/joint.zip']], 'первый шаг: ссылка на сайт редактора, второй: материалы урока');
  assert.ok(['html.h1', 'html.p'].every((id) => pack.skills[id].lesson === 'html/01'), 'заголовок и абзац пишут на третьем занятии');
  // слова на слайдах: тест это знакомство, домашнее по желанию
  const tasks = (id) => deck(pack, id).slides.map((x) => x.slide).filter((s) => s?.type === 'task');
  assert.match(tasks('start/01')[0].lead, /Это знакомство, а не проверка/);
  assert.equal(tasks('start/01')[0].check, 'Верный ответ идёт в навыки. Ошибка на первой неделе ничего не отнимает');
  assert.deepEqual(tasks('start/01').at(-1).tag, 'дома · по желанию');
  assert.deepEqual([tasks('start/02').at(-1).tag, tasks('html/01').at(-1).tag], ['дома · по желанию', 'дома · по желанию']);
  assert.match(tasks('html/02')[0].lead, /проверка для себя/, 'со второй недели слайд теста обычный');
  // на обложке второго занятия главные понятия; навыки, которым учит задание по шагам, на обложку не идут
  assert.deepEqual(deck(pack, 'start/02').meta.cover.skills.map((x) => x[0]), ['Редактор кода', 'IDE', 'Каркас: html, head и body', 'Что лежит в head']);
});

test('знакомство без давления: в первую неделю тренажёр ничего не требует, со второй недели доводит основу у всех одинаково', () => {
  const T0 = Date.UTC(2026, 10, 2, 6), why = (t) => [...new Set(t.items.map((i) => i.why))];
  // первая неделя: следующее занятие тоже ознакомительное, «нужно к следующему уроку» нет
  assert.deepEqual(why(today(pack, { states: {}, taught: ['start/01'], next: 'start/02', seed: 'u', extra: true })), ['новое']);
  // общий старт: и тот, кто был, но не подтвердил, и тот, кто пришёл на вторую неделю, получают основу следующего урока по порядку программы
  const late = today(pack, { states: {}, taught: pack.intro.lessons, next: 'html/02', seed: 'u', extra: true });
  assert.deepEqual(late.items.filter((i) => i.why === 'нужно к следующему уроку').map((i) => i.skill),
    ['html.tag', 'html.tag.close', 'html.element', 'html.nesting', 'start.editor', 'start.vscode.install', 'start.file', 'start.folder', 'start.editor.open', 'html.skeleton', 'html.head']);
  assert.equal(late.items[0].why, 'нужно к следующему уроку', 'основа идёт первой');
  // ошибка на знакомстве: навык возвращается на повтор, как всегда, но ученику его не называют «не получается»
  const miss = { skill: 'html.element', at: T0, ok: false, how: 'pick' };
  const first = states(pack, [miss], T0 + 1);
  assert.deepEqual([first['html.element'].weak, gentle(pack.skills['html.element'], first['html.element'])], [true, true]);
  assert.equal(today(pack, { states: first, taught: ['start/01'], seed: 'u' }).items[0].why, 'разберём ещё раз');
  // после первого верного ответа всё как обычно: ошибка это уже забытое, а не знакомство
  const later = states(pack, [{ ...miss, ok: true }, { ...miss, at: T0 + 864e5 }], T0 + 864e5 + 1);
  assert.equal(gentle(pack.skills['html.element'], later['html.element']), false);
  assert.equal(today(pack, { states: later, taught: ['start/01'], seed: 'u' }).items[0].why, 'не получается');
  // навык не из первой недели мягким не бывает
  const css = states(pack, [{ ...miss, skill: 'css.rule' }], T0 + 1);
  assert.equal(gentle(pack.skills['css.rule'], css['css.rule']), false);
});

// 26.11 (Кирилл: «нужно продумать тщательнее блок html css», затем «Да, делай»). docs/STANDARD.md 2.11, SPEC.md 7.18
test('блок HTML&CSS: пять этапов с результатом, итоговая работа, урок в одно занятие, своя страница дома', () => {
  // этапы идут подряд по карте курса; у каждого результат; этап начинается с точки входа для новичка
  assert.deepEqual(pack.modules.slice(0, 5).map((m) => [m.title, m.lessons.length]), [['Знакомство', 3], ['Содержимое', 3], ['Оформление', 3], ['Раскладка', 3], ['Живой сайт', 3]]);
  assert.ok(pack.modules.every((m) => m.result.length > 20));
  // 26.11 этапы есть у каждого блока курса: все 88 уроков стоят в этапах подряд, номер этапа считается внутри своего блока
  assert.deepEqual(pack.modules.flatMap((m) => m.lessons), pack.roadmap.filter((p) => p.kind === 'lesson').map((p) => p.lesson));
  assert.equal(pack.modules.length, 23);
  assert.deepEqual(lessonSkills(pack, 'js/13').stage, { n: 4, of: 5, title: 'Живая страница', result: 'каталог с корзиной: страница откликается на нажатия и ввод, исходные данные не портятся', first: true });
  assert.deepEqual([lessonSkills(pack, 'git/03').stage.n, lessonSkills(pack, 'git/03').stage.of, lessonSkills(pack, 'nest/16').stage.title], [2, 2, 'Страница и сервер вместе']);
  // граница этапа стоит на тестировании: этап не продолжается после него
  const pts = pack.roadmap, lastOf = (m) => pts.findIndex((p) => p.lesson === m.lessons.at(-1));
  for (const e of ['t1', 't2', 't3', 't4', 't5', 't6', 't7']) { const at = pts.findIndex((p) => p.kind === 'exam' && p.exam === e); assert.ok(pack.modules.some((m) => lastOf(m) === at - 1), e + ': перед тестированием заканчивается этап'); }
  const html = tree(pack).sections[1];
  assert.match(html.goal, /^Итоговая работа: своя страница/);
  assert.ok(tree(pack).sections.filter((s) => s.id !== 'start').every((s) => /^Итоговая работа: /.test(s.goal)), 'итоговая работа записана у каждого блока курса');
  assert.deepEqual(html.lessons.filter((l) => l.stage?.first).map((l) => [l.id, l.stage.n, l.stage.title, l.entry]), [['html/02', 2, 'Содержимое', 11], ['html/05', 3, 'Оформление', 14], ['html/08', 4, 'Раскладка', 18], ['html/11', 5, 'Живой сайт', 8]]);
  assert.deepEqual(lessonSkills(pack, 'html/06').stage, { n: 3, of: 5, title: 'Оформление', result: 'оформленная страница: цвета, шрифты, карточки с отступами и рамкой', first: false });
  // 27.11 (Кирилл: «идея со вторым занятием фигня»): у урока HTML&CSS одно занятие. Что объясняет свой урок, стало обязательным;
  // остальные дополнительные навыки стали уроками второго месяца (HTML&CSS #14–26)
  const core = (id) => !pack.skills[id].extra;
  assert.equal(Object.values(pack.skills).filter((s) => /^(start|html)\//.test(s.lesson) && !s.extra).length, 147, 'навыков первого месяца 147, все обязательные');
  assert.ok(['css.font.family', 'css.max-width', 'css.img.fluid', 'css.list.reset', 'css.link.decor'].every(core), 'без них итоговую страницу не сверстать');
  assert.ok(['css.z-index', 'css.margin.collapse', 'html.link.tel', 'html.lists.nested', 'css.position.sticky', 'html.select'].every((id) => core(id) && /^html\//.test(pack.skills[id].lesson)), 'их объясняет свой урок: они обязательные в своём уроке');
  assert.ok(['css.modal', 'css.grid.areas', 'html.favicon'].every((id) => /^htmlx\//.test(pack.skills[id].lesson)), 'то, что свой урок не объяснял, ушло во второй месяц');
  assert.ok(core('html.checkbox') && core('html.radio'), 'переключатели и галочки нужны дальше: на них стоит урок JavaScript «Формы и ввод»');
  // урок в одно занятие: объяснение не длиннее 40 минут; fixed и sticky на своём уроке
  const first = (id) => deck(pack, id).meta.plan.parts.map((p) => p.minutes);
  assert.deepEqual([first('html/11'), first('html/13')], [[39, 10, 10, 31], [39, 10, 10, 31]]); // 23.12: html/11 доработан, 39 минут
  for (let n = 2; n <= 13; n++) assert.ok(first('html/' + String(n).padStart(2, '0'))[0] <= 40);
  assert.ok(deck(pack, 'html/11').plan.presentation.scenes.some((s) => s.skills.includes('css.position.sticky')), 'fixed и sticky на самом уроке');
  assert.equal(deck(pack, 'html/11').plan.presentation.cut.length, 0, 'урок целиком помещается в занятие');
  // своя страница: после урока дома, по желанию
  const own11 = deck(pack, 'html/11').slides.filter((x) => x.slide?.title?.startsWith('Своя страница')).map((x) => [x.slide.tag, x.slide.minutes]);
  assert.deepEqual(own11, [['дома · своя страница', 0]], 'своя страница дома по желанию, практику на уроке не отнимает');
  // своя страница растёт от урока к уроку: шаг есть у каждого урока блока со второго по тринадцатый, каждый шаг стоит на обязательном навыке
  for (let n = 2; n <= 13; n++) {
    const own = pack.lessons['html/' + String(n).padStart(2, '0')].practice.find((t) => t.id === 'own');
    assert.ok(own && own.part === 'extra' && own.steps.length >= 3 && own.steps.every((st) => core(st.skill)), 'html/' + n);
  }
});

// 26.11 ночь (Кирилл: «в программу курса зашла, а там блоки html css | js и так далее с уроками. В уроке… обязательные навыки
// и он мог дополнительные поставить… после тестирования пара уроков с повторением плохо усвоенных навыков и написано у группы, какой процент»)
test('программа курса блоками; учитель ставит дополнительные навыки в занятие, движок считает время; после тестирования два урока повторения с процентами', async () => {
  const { program } = await import('../../engine/kit/tree.js');
  const { reviewPlan } = await import('../../engine/kit/review.js');
  const P = program(pack);
  assert.deepEqual(P.blocks.map((b) => [b.name, b.lessons]), [['HTML&CSS', 28], ['Git & GitHub', 4], ['JavaScript', 24], ['TypeScript', 6], ['React', 18], ['Node.js', 5], ['NestJS', 16]]);
  // 27.11 (Кирилл: «первые 13 обязательные, а вторые для того, если нужно будет 2 месяца вести… если группу совмещают, то первая
  // заканчивает вместе со второй»; «идея со вторым занятием фигня»): после HTML&CSS #13 свои уроки 14–26, потом тестирование
  const second = P.blocks[0].points.filter((p) => p.kind === 'second');
  assert.deepEqual([second.length, second[0].id, second[0].n, second[0].name, second.at(-1).n], [13, 'htmlx/14', 14, 'HTML&CSS #14', 26]);
  assert.equal(P.blocks[0].points.findIndex((p) => p.kind === 'second'), P.blocks[0].points.findIndex((p) => p.id === 'html/13') + 1, 'сразу после урока 13');
  assert.equal(P.blocks[0].points.findIndex((p) => p.kind === 'exam'), P.blocks[0].points.findIndex((p) => p.kind === 'second') + 13, 'тестирование после второго месяца');
  // длина курса: обычный путь — карта (уроки, тестирования, повторения, резерв), растянутая группа дольше на 13 уроков второго месяца
  const { courseLength } = await import('../../engine/kit/roadmap.js');
  assert.deepEqual([courseLength(pack), courseLength(pack, ['html/13'])], [112, 125]);
  assert.deepEqual(P.blocks[0].points.slice(0, 2).map((p) => [p.id, p.intro, p.core]), [['start/01', true, 9], ['start/02', true, 10]], 'вводные занятия стоят в блоке HTML&CSS');
  assert.deepEqual(P.blocks[0].points.slice(-3).map((p) => [p.kind, p.n]), [['exam', undefined], ['review', 1], ['review', 2]], 'после тестирования два урока повторения');
  assert.equal(P.reserve, 3);
  for (const id of Object.keys(pack.exams)) assert.equal(pack.roadmap.filter((p) => p.kind === 'review' && p.exam === id).length, 2, id);
  // дополнительные в занятии: время пересчитано; без выбора всё как было. 23.12: уроки доработаны и почти все заняли 40 минут
  // объяснения; запас времени под дополнительный навык есть у React #17 (35 минут), на нём и проверяем
  const plain = lessonSkills(pack, 'react/17').plan, more = lessonSkills(pack, 'react/17', { extras: ['react.project.board'] }).plan;
  assert.deepEqual([plain.parts.map((p) => p.minutes), plain.picked], [[35, 10, 10, 35], []]);
  assert.deepEqual(more.picked, ['react.project.board']);
  assert.ok(more.parts[0].minutes > 35 && more.parts[0].minutes <= 40 && more.parts[3].minutes >= 30, 'объяснение выросло, практике не меньше 30 минут');
  // урок без запаса (Git #4, 40 минут): дополнительные не влезают, движок честно называет, что уйдёт на следующий урок
  assert.ok(lessonSkills(pack, 'git/04', { extras: ['git.issues'] }).plan.why.some((t) => /Не успеть: Задачи в GitHub Issues/.test(t)));
  assert.ok(more.why.some((t) => /В занятие добавлены дополнительные навыки: /.test(t)));
  assert.deepEqual(deck(pack, 'git/04', { extras: ['git.commit', 'нет.такого'] }).meta.plan.picked, undefined, 'обязательный навык и чужое имя дополнительными не становятся');
  // повторение: слабые навыки группы от самого слабого, у каждого процент; второй урок берёт то, что не поместилось в первый
  const ids = pack.exams.t1.lessons.flatMap((l) => pack.lessons[l].skills).filter((id) => !pack.skills[id].extra);
  const results = Object.fromEntries(ids.map((id, i) => [id, { n: 10, ok: i % 10 }])); // у каждого навыка от 0 до 90% верных
  const one = reviewPlan(pack, 't1', { results }), two = reviewPlan(pack, 't1', { results, part: 2 });
  assert.ok(one.presentation.blocks.length >= 3 && one.presentation.blocks.every((b) => b.percent < 80 && Number.isInteger(b.percent)));
  assert.deepEqual(one.presentation.blocks.map((b) => b.percent), [...one.presentation.blocks.map((b) => b.percent)].sort((a, b) => a - b), 'от самого слабого');
  const first = new Set(one.presentation.blocks.map((b) => b.skill));
  assert.ok(two.presentation.blocks.length >= 3 && two.presentation.blocks.every((b) => !first.has(b.skill)), 'второй урок повторения не повторяет первый');
  assert.equal(two.part, 2);
  assert.match(two.why[0], /Первый урок повторения разобрал \d+ самых слабых, во второй поместилось \d+/);
  assert.equal(reviewPlan(pack, 't1', { results: {} }).asked, 0, 'нет ответов группы: процентов нет, движок их не выдумывает');
});

// Гибкая программа (docs/STANDARD.md, 2.9; сценарии: docs/SCENARIOS.md, «Гибкая программа»)
test('два слоя навыков: раздел HTML&CSS это 13 уроков за месяц или 26 за два; обязательный навык никогда не стоит на дополнительном', () => {
  const html = tree(pack).sections[1];
  assert.deepEqual([html.total - html.extra, html.extra], [175, 0], 'в HTML&CSS дополнительных нет: они стали уроками второго месяца');
  assert.deepEqual([html.classes, html.lessons.filter((l) => /^html\//.test(l.id)).length], [{ fast: 26 }, 13], '13 уроков первого месяца и 13 второго');
  for (const s of Object.values(pack.skills)) if (!s.extra) assert.deepEqual(s.needs.filter((n) => pack.skills[n].extra), [], `${s.id}: быстрая группа дополнительные не проходит`);
  for (const l of html.lessons) {
    const flags = l.skills.map((s) => !!s.extra);
    assert.deepEqual(flags, [...flags].sort(), `${l.id}: сначала обязательные, потом дополнительные`);
  }
  // дальше по курсу на дополнительных ничего не стоит: группы, которые шли в разном темпе, сходятся на границе раздела
  const after = Object.values(pack.skills).filter((s) => !s.lesson.startsWith('html/') && !s.lesson.startsWith('start/'));
  assert.ok(after.every((s) => s.needs.every((n) => !pack.skills[n].extra)));
});

// 26.11 выбор дополнительных навыков запоминается у группы (docs/STANDARD.md, 2.9)
test('дополнительный навык в тренажёре: только если ученик его встречал или учитель поставил его группе', () => {
  const taught = ['js/01', 'js/02', 'js/03'];
  const skills = (opts) => new Set(today(pack, { states: {}, taught, seed: 'u', extra: true, ...opts }).items.map((x) => x.skill));
  assert.ok(!skills({}).has('js.math.random'), 'быстрой группе дополнительный навык не дают');
  assert.ok(skills({ taken: ['js.math.random'] }).has('js.math.random'), 'учитель поставил навык группе: тренажёр даёт его упражнения');
  assert.ok(!skills({ taken: ['js.math.random'] }).has('js.math.minmax'), 'остальные дополнительные навыки урока не идут');
});

test('урок у преподавателя: список навыков урока, дополнительные отдельно, и что нужно знать новичку до урока', () => {
  const v = lessonSkills(pack, 'html/03');
  assert.deepEqual([v.name, v.core.length, v.extra.length], ['HTML&CSS #3', 11, 0], '27.11: у урока HTML&CSS дополнительных нет');
  assert.deepEqual(v.core.slice(0, 3).map((s) => s.title), ['Заголовки разделов: h2–h6', 'План страницы из заголовков', 'Ссылка: a и href']);
  const g = lessonSkills(pack, 'git/04');
  assert.ok(g.extra.length === 2 && g.extra.every((s) => s.extra) && g.core.every((s) => !s.extra), 'дополнительные отдельно');
  // порог входа: всё, на чём стоят обязательные навыки урока, от основы; дополнительные и навыки самого урока в него не входят
  assert.deepEqual(v.entry.map((x) => x.id), ['html.tag', 'html.tag.close', 'html.element', 'html.void', 'html.nesting', 'html.nesting.order', 'html.h1', 'html.attr']);
  assert.equal(v.entry.at(-1).lesson, 'HTML&CSS #2');
  // новичок пришёл через две недели, группа на седьмом уроке: до него пройдено 75 обязательных навыков, а для входа нужно 7
  const seven = lessonSkills(pack, 'html/07');
  assert.deepEqual(seven.entry.map((x) => x.id), ['html.tag', 'html.tag.close', 'html.element', 'css.role', 'css.rule', 'css.color', 'css.units.px']);
  const passed = ['start/01', 'start/02', 'html/01', 'html/02', 'html/03', 'html/04', 'html/05', 'html/06'].flatMap((l) => pack.lessons[l].skills).filter((id) => !pack.skills[id].extra).length;
  assert.equal(passed, 75);
  // слияние групп: порог входа считается и через разделы. В Git нужна только папка проекта, в NestJS #12 всё, на чём стоит вход по токену
  const git = lessonSkills(pack, 'git/01');
  assert.deepEqual([git.old, git.draft, git.core.length, git.extra.length, git.entry.map((x) => x.id)], [undefined, true, 10, 2, ['start.folder']]);
  assert.equal(lessonSkills(pack, 'nest/12').entry.length, 137);
  assert.equal(lessonSkills(pack, 'html/99'), null);
});

// 27.11 (Кирилл: «идея со вторым занятием фигня»): у урока одно занятие; дополнительный навык учитель ставит в него сам
test('занятие урока: обязательные навыки урока; дополнительный ставит учитель; старая презентация и её вопросы остались при новых навыках', () => {
  const one = deck(pack, 'html/03');
  assert.equal(one.meta.plan.skills, 11);
  assert.ok(one.plan.presentation.scenes.length >= 6, 'слайды старой презентации на месте');
  assert.ok(one.plan.test.items.length >= 4 && one.plan.test.items.every((id) => !pack.skills[pack.items[id].skill].extra), 'тест: по обязательным');
  assert.ok(!one.meta.plan.why.some((t) => /второ/i.test(t)), 'о втором занятии нигде не говорится');
  assert.ok(deck(pack, 'git/04').meta.plan.why.some((t) => /Дополнительных навыков у урока 2: учитель ставит их в занятие сам/.test(t)), 'у урока с дополнительными сказано, как их поставить');
  assert.deepEqual(deck(pack, 'git/04', { part: 'extra' }).meta.plan.parts.map((p) => p.kind), ['presentation', 'test', 'break', 'practice'], 'второго занятия без теста больше нет');
  // весь урок в одно занятие вместе с дополнительными: у JavaScript #3 объяснение и так длиннее 40 минут, движок говорит, что не успеть
  const all = deck(pack, 'js/03', { part: 'all' });
  assert.ok(all.meta.plan.why.some((t) => /Объяснение не помещается в 40 мин.*Не успеть: .*Случайное число/.test(t)));
  // навык без слайдов в презентации урока показывается слайдами своей карточки: учитель ставит его в занятие
  // 23.12: у Git #4 объяснение заняло все 40 минут, карточка «Задачи в GitHub Issues» не помещается; пример на React #12
  const fig = deck(pack, 'react/12', { extras: ['redux.persist'] });
  assert.deepEqual(fig.meta.plan.picked, ['redux.persist']);
  assert.ok(fig.plan.presentation.scenes.some((sc) => sc.skills.includes('redux.persist') && sc.id.startsWith('redux.persist:')), 'слайд из карточки навыка в занятии');
  assert.equal(deck(pack, 'html/01').meta.plan.skills, 7, 'у урока без дополнительных навыков занятие одно, как раньше');
  // 26.11 материалы написаны всем навыкам курса: слайды, не меньше двух упражнений и упражнение, которым навык подтверждается
  assert.equal(issues.filter((i) => i.text.includes('материалы не дописаны')).length, 0);
  const count = {};
  for (const it of Object.values(pack.items)) count[it.skill] = (count[it.skill] || 0) + 1;
  assert.ok(Object.keys(pack.skills).every((id) => count[id] >= 2), 'у каждого навыка не меньше двух упражнений');
});

// 27.11 (Кирилл: «ВМЕСТЕ, чтобы была самостоятельной, а САМИ дополнительным заданием»; SPEC.md §7.23): у старого урока всё время
// практики получает практика урока (joint), которую каждый делает сам; дополнительное задание (solo) без своих минут
test('практика урока: всё время практики у joint (кроме минут «Печатаем код»), у дополнительного задания (solo) минут нет', () => {
  for (const id of ['htmlx/16', 'js/15', 'git/03', 'html/02']) {
    const d = deck(pack, id), given = d.meta.plan.parts.at(-1).minutes - (pack.lessons[id].typing?.minutes || 0);
    const m = Object.fromEntries(d.slides.filter((s) => s.practice && s.practice !== 'homework').map((s) => [s.practice, s.minutes]));
    assert.equal(m.joint, given, id + ': практика урока получает всё время практики без «Печатаем код» (' + given + ' мин)');
    assert.equal(m.solo, 0, id + ': у дополнительного задания своего времени нет');
    assert.ok(d.meta.plan.parts.at(-1).minutes >= 30, id + ': практике не меньше 30 минут');
  }
});

// 12.12 (Кирилл: «я веду по одним презентациям где есть скорость печати и так далее, а есть другие которые без кода открываются
// если просто смотреть kit»): сборка движка выкидывала «Печатаем код» из объяснения (29.11), но в практику его не ставила
test('«Печатаем код» есть и в собранной движком презентации: первым в практике, сразу после теста; его минуты из практики', () => {
  let n = 0;
  for (const [id, l] of Object.entries(pack.lessons)) {
    if (!l.deck) continue;
    const at = (loadDeck(path.join(DIR, '..', '..', 'course'), l.deck).slides || []).findIndex((s) => s.type === 'type');
    if (at < 0) continue;
    n++;
    const d = deck(pack, id), i = d.slides.findIndex((s) => s.at === at), given = d.meta.plan.parts.at(-1).minutes;
    assert.ok(i > 0, id + ': слайд «Печатаем код» есть в презентации');
    assert.equal(d.slides[i - 1].slide?.section, 'Тест', id + ': сразу после слайда теста, в начале практики');
    const work = d.slides.slice(i).filter((s) => s.at === at || (s.practice && s.practice !== 'homework') || (s.slide?.type === 'task' && !/^дома/.test(s.slide.tag)));
    const sum = work.reduce((a, s) => a + (s.minutes ?? s.slide.minutes ?? 0), 0);
    assert.ok(Math.abs(sum - given) < 1, id + ': вместе с заданиями всё время практики (' + given + ' мин, минуты заданий целые): ' + sum);
  }
  assert.ok(n >= 90, 'слайд «Печатаем код» есть в старых презентациях почти всех уроков: ' + n);
});

// 28.11 (Кирилл: «И что бы такого же качества для повторения после тестирования презентация собиралась»): урок повторения
// по образцу TypeScript #1. По каждому слабому навыку: слайд с процентом группы, вопрос до объяснения, слайды темы из самого
// урока (у кода шаги подсветки) и действие класса после; слайды уроков подключаются из их файлов, данные их видов находятся
test('урок повторения как урок TypeScript #1: у каждого навыка вопрос до, тема из урока и действие после; все слайды на месте', async () => {
  const vm = await import('node:vm');
  const { reviewPlan } = await import('../../engine/kit/review.js');
  const { reviewScriptOf } = await import('../../server/services/learn.js');
  const STORES = ['guess', 'scene', 'compile', 'run', 'memory', 'tree', 'dom', 'page', 'play', 'belt', 'lab'];
  for (const exam of Object.keys(pack.exams)) {
    const ids = pack.exams[exam].lessons.flatMap((l) => pack.lessons[l].skills).filter((id) => !pack.skills[id].extra);
    const plan = reviewPlan(pack, exam, { results: Object.fromEntries(ids.map((id, i) => [id, { n: 10, ok: (i * 7) % 10 }])) });
    assert.ok(plan.presentation.blocks.length >= 3, exam + ': есть что повторять');
    assert.ok(plan.presentation.minutes <= 40, exam + ': объяснение в 40 минутах');
    const ctx = { window: {} };
    vm.runInNewContext(reviewScriptOf(pack, plan), ctx, { timeout: 5000 });
    const L = ctx.window.LESSON, S = L.slides;
    assert.match(L.title, /^Повторение: /, exam + ': тема на обложке');
    // блок навыка: от слайда с процентом до следующего
    const starts = S.map((s, i) => (s.type === 'points' && /^навык \d+ из \d+$/.test(s.tag) ? i : -1)).filter((i) => i >= 0);
    assert.equal(starts.length, plan.presentation.blocks.length, exam + ': слайд с процентом у каждого навыка');
    starts.forEach((a, k) => {
      const part = S.slice(a + 1, starts[k + 1] ?? S.findIndex((s) => s.type === 'task'));
      const theme = part.findIndex((s) => ['theory', 'cards', 'stage', 'points', 'page', 'compile'].includes(s.type) || L.views[s.type] || (STORES.includes(s.type) && s.type !== 'guess'));
      const where = `${exam}, ${plan.presentation.blocks[k].skill}`;
      if (!plan.presentation.blocks[k].taught) return; // у навыка без слайдов объяснения только вопросы (причина в плане)
      // вопрос до темы есть, если у навыка есть вопрос с выбором или «Как думаете» в уроке (у Node.js #1 «env» нет ни того, ни другого)
      if (plan.presentation.blocks[k].scenes[0].role === 'hook') assert.ok(theme > 0 && ['quiz', 'guess'].includes(part[0].type), where + ': вопрос до темы');
      assert.ok(part.slice(theme + 1).some((s) => ['try', 'guess', 'quiz'].includes(s.type)), where + ': действие после темы');
      // шаги подсветки у слайда темы проверяет course/scripts/lesson-rules.mjs у каждого урока (правило level)
    });
    for (const s of S) if (STORES.includes(s.type)) assert.ok(L[s.type]?.[s.demo || 'main'], `${exam}: данные вида ${s.type} «${s.demo}» найдены`);
    assert.equal(S.at(-2).type, 'task', exam + ': практика по своим ошибкам');
    assert.ok(L.end.items.every(([t, g]) => t && g), exam + ': в итоге главное по каждому навыку');
  }
});

test('Упражнения «напишите сами»: верный код, написанный по-своему, принят, неработающий нет; код из задания виден (27.12)', () => {
  const it = (id) => { const x = Object.values(pack.items).find((i) => i.id === id || i.id.endsWith('#' + id)); assert.ok(x, id); return x; };
  const yes = [['js-map-w', (a) => a.replace(/\((\w+)\) => (.+)\)/, '($1) => { return $2; })')], ['js-map-w', (a) => a.replace(/\((\w+)\) => (.+)\)/, 'function ($1) { return $2; })')], ['js-ternary-w', (a) => a.replace('ё', 'е')],
    ['css-shadow-w', () => 'box-shadow: 0px 4px 12px gray'], ['css-font-family-b', () => "font-family: 'Arial', sans-serif;"], ['html-required-w', () => '<input type="tel" name="phone" required />'], ['js-compare-w', () => '18 <= age']];
  for (const [id, f] of yes) { const x = it(id), a = f(x.accept[0]); assert.equal(grade(x, a).ok, true, id + ': ' + a); }
  const no = [['js-compare-w', 'age > = 18'], ['js-map-w', it('js-map-w').accept[0].replace('=>', '= >')], ['css-font-family-b', 'font - family: Arial, sans-serif;'], ['html-required-w', '< input name="phone" required>'], ['js-map-w', it('js-map-w').accept[0].replace(/=> (.+)\)/, '=> { $1 })')]];
  for (const [id, a] of no) assert.equal(grade(it(id), a).ok, false, id + ': ' + a);
  for (const x of Object.values(pack.items)) {
    if (x.type !== 'write') continue;
    for (const a of x.accept) assert.equal(grade(x, a).ok, true, x.id + ': ' + a);
    if (x.code) assert.equal(view(x).code, x.code, x.id + ': без кода задание не решить');
  }
  // пробел, который в браузере ломает CSS: «. price», «repeat (3, 1fr)»; «@media (» и «0 .5rem» верны
  const css = (accept) => ({ type: 'write', lang: 'css', accept: [accept] });
  for (const [ok, bad] of [['.price { color: red; }', '. price { color: red; }'], ['.menu a { color: red; }', '. menu a { color: red; }'], ['grid-template-columns: repeat(3, 1fr);', 'grid-template-columns: repeat (3, 1fr);']]) {
    assert.equal(grade(css(ok), ok).ok, true, ok); assert.equal(grade(css(ok), bad).ok, false, bad);
  }
  for (const ok of ['@media (max-width: 600px) { .a { margin: 0 .5rem; } }']) assert.equal(grade(css(ok), ok).ok, true, ok);
  const nested = it('html-lists-nested-p');
  assert.equal(grade(nested, nested.also[0]).ok, true, 'ol снаружи, ul внутри');
  const fig = it('html-figure-a');
  assert.equal(grade(fig, [fig.lines[0], fig.lines[2], fig.lines[1], fig.lines[3]]).ok, true, 'подпись над картинкой');
});
