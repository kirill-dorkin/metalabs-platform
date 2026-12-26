// Проверка уроков по правилам презентации (SPEC.md, модуль 6) — «храповиком»: урок не может стать хуже, чем записано
// в course/scripts/lesson-rules-baseline.json (известные ошибки старых уроков правятся постепенно; новые — без ошибок).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { allLessons, check, checkAll, baseline, goalProblems, loadLesson } from '../../course/scripts/lesson-rules.mjs';
import { COMMON, AFTER } from '../../engine/kit/legacy.mjs';

test('уроки: ошибок по правилам презентации не больше известных', async () => {
  const base = baseline();
  const worse = [];
  for (const r of await checkAll()) {
    const id = r.id;
    if (r.errors > (base[id] || 0)) worse.push(`${id}: ошибок ${r.errors}, было ${base[id] || 0} — ${r.issues.filter((x) => x.level === 'error').map((x) => x.text).join('; ')}`);
  }
  assert.deepEqual(worse, [], 'урок стал хуже — исправьте или (если осознанно) node course/scripts/lesson-rules.mjs --update-baseline');
});

// 26.12 (Кирилл на уроке: «был момент, где не работал следующий шаг»): у слайда своего вида не было steps — «Следующий шаг →» нажимался,
// но оставлял «ШАГ 1 / 5». Рисуем первый и последний шаг: на первом кнопка включена, на последнем выключена
test('слайды по шагам: «Следующий шаг» доходит до последнего шага у каждого слайда своего вида', () => {
  const bad = []; let seen = 0;
  for (const id of allLessons()) {
    const L = loadLesson(id);
    L.slides.forEach((s, i) => {
      const view = L.views?.[s.type];
      if (!view) return;
      const at = (step) => {
        let next = null; // [номер шага, всего]
        const text = () => '';
        const h = new Proxy({ stepButtons: (idx, total) => { next = [idx, total]; return ''; } }, { get: (o, k) => o[k] || text });
        try { view(s, { step }, h); } catch { /* вид рисует больше, чем умеет заглушка: кнопку он мог показать до этого */ }
        return next;
      };
      const first = at(0);
      if (!first) return;
      seen++;
      if (first[1] !== (s.steps || 1)) bad.push(`${id} слайд ${i + 1} (${s.type}): шагов ${first[1]}, а в steps ${s.steps ?? 'ничего'}`);
    });
  }
  assert.ok(seen > 25, 'слайды с кнопкой шага найдены: ' + seen);
  assert.deepEqual(bad, []);
});

test('правила презентации: длинный урок, 4 объясняющих подряд и стена текста — ошибки', () => {
  const theory = (n) => Array.from({ length: n }, () => ({ type: 'theory', section: 'Тема', minutes: 5, title: 'T' }));
  const r = check('test/01', {
    slides: [
      { type: 'cover', section: 'Начало', minutes: 1 },
      { type: 'quiz', section: 'Разминка', minutes: 2 },
      ...theory(4),
      { type: 'quiz', section: 'Тема', minutes: 3, question: Array(80).fill('слово').join(' ') },
      { type: 'practice', practice: 'joint', section: 'Практика', minutes: 50 },
      { type: 'practice', practice: 'solo', section: 'Практика', minutes: 30 },
      { type: 'end', section: 'Итог', minutes: 5 }, { type: 'summary', section: 'Итог', minutes: 1 },
    ],
  });
  const rules = r.issues.filter((x) => x.level === 'error' && !['order', 'level'].includes(x.rule)).map((x) => x.rule).sort(); // порядок слайдов и уровень TypeScript #1: свои тесты ниже
  assert.deepEqual(rules, ['minutes', 'passive', 'words']);
});

// 26.11 (Кирилл: «чтобы было прям конкретно расписано всё… чтобы методисту было конкретно ясно, что нужно прописывать»;
// docs/STANDARD.md §2.6.0): порядок слайдов урока. Эталон без ошибок; каждая пропущенная часть называет, что дописать
test('порядок слайдов: эталон проходит, пропущенная часть называет, что дописать', () => {
  const order = (id, L) => check(id, L).issues.filter((x) => x.rule === 'order' && x.level === 'error').map((x) => x.text);
  assert.deepEqual(order('ts/01'), [], 'TypeScript #1 собран по порядку');
  const goal = (n, id) => [`Указать тип ${n}`, id, 'Главное'];
  const lesson = (slides, goals = [goal('переменной', 'a'), goal('массива', 'b'), goal('функции', 'c')]) => ({ cover: { goals }, slides: [{ type: 'cover' }, ...slides] });
  const warm = [{ type: 'quiz', section: 'Разминка' }, { type: 'quiz', section: 'Разминка' }], scene = { type: 'scene' };
  const theme = (id) => [{ type: 'guess' }, { type: 'theory', id }, { type: 'try' }];
  const good = [...warm, scene, ...theme('a'), ...theme('b'), ...theme('c'), { type: 'practice' }];
  assert.deepEqual(order('x/01', lesson(good)), []);
  assert.match(order('x/01', lesson(good, [])).join(), /нет списка «После урока вы сможете»/);
  assert.match(order('x/01', lesson(good.slice(1))).join(), /две разминки/);
  assert.match(order('x/01', lesson(good.filter((s) => s !== scene))).join(), /«без кода»/);
  assert.match(order('x/01', lesson(good.filter((s, i) => i !== 5))).join(), /после темы 1 .* нет действия класса/);
  assert.match(order('x/01', lesson(good, [goal('переменной', 'a'), goal('массива', 'нет'), goal('функции', 'c')])).join(), /цель 2 .* не указан слайд её темы/);
  assert.match(order('x/01', lesson(good, [goal('массива', 'b'), goal('переменной', 'a'), goal('функции', 'c')])).join(), /не в порядке целей/);
});

// 27.11 (ночью, NestJS #6): тема в разделе «Проверка». Движок (engine/kit/legacy.mjs) счёл её вопрос и упражнение закреплением,
// и в презентации урока их не стало. Так же были «Ошибки», «Ошибки и all», «Проверка данных» ещё в семи уроках
test('раздел темы назван как общий («Проверка», «Ошибки»): проверка урока говорит, что упражнения выпадут', () => {
  const order = (L) => check('x/01', L).issues.filter((x) => x.rule === 'order' && x.level === 'error').map((x) => x.text).join();
  const goals = [['Указать тип переменной', 'a', 'Главное'], ['Указать тип массива', 'b', 'Главное'], ['Указать тип функции', 'c', 'Главное']];
  const theme = (id, section) => [{ type: 'guess', section }, { type: 'theory', id, section }, { type: 'try', section }];
  const lesson = (section) => ({ cover: { goals }, slides: [{ type: 'cover' }, { type: 'quiz', section: 'Разминка' }, { type: 'quiz', section: 'Разминка' }, { type: 'scene' },
    ...theme('a', 'Типы'), ...theme('b', section), ...theme('c', 'Функции'), { type: 'bugs', section: 'Ошибки' }, { type: 'practice', section: 'Практика' }] });
  for (const bad of ['Проверка', 'Ошибки', 'Ошибки и all', 'Проверка данных', 'Закрепление']) {
    assert.ok(AFTER.test(bad) || COMMON.test(bad), `движок считает «${bad}» общим разделом`);
    assert.match(order(lesson(bad)), new RegExp(`тема 2 .*раздел «${bad}» движок считает общим`), bad);
  }
  assert.equal(order(lesson('Валидация')), '', 'раздел по теме проходит; слайд «Почему не так?» в разделе «Ошибки» не в счёт');
});

// 26.11 (Кирилл по первому слайду TypeScript #1: «нужно говорить, что сможет, и не добавлять, как… это нужно взять за правило»):
// цели на обложке — каждая одно умение словами. Ни одного исключения во всём курсе: ни храповика, ни baseline
test('цели на обложке: у всех уроков одно умение глаголом, без пояснений, команд и знаков', () => {
  const bad = [];
  for (const id of allLessons()) for (const x of check(id).issues.filter((i) => i.rule === 'goal')) bad.push(`${id}: ${x.text}`);
  // уроки, собранные движком из навыков (без своей презентации): у них те же цели на обложке, 3–5 (docs/STANDARD.md §2.6.0)
  const dir = new URL('../../courses/fullstack/lessons/', import.meta.url);
  for (const f of fs.readdirSync(dir)) {
    const l = JSON.parse(fs.readFileSync(new URL(f, dir), 'utf8'));
    if (l.deck) continue;
    const goals = l.cover?.goals || [];
    if (goals.length < 3 || goals.length > 5) bad.push(`${l.id}: целей ${goals.length}, нужно 3–5 (cover.goals)`);
    for (const g of goals) for (const p of goalProblems(g)) bad.push(`${l.id}: цель «${g}»: ${p}`);
  }
  assert.deepEqual(bad, []);
});

test('правило цели ловит то, что было на обложке TypeScript #1, и пропускает исправленное', () => {
  const was = [
    ['Объяснить, зачем TypeScript: ошибка видна в редакторе, а не у пользователя', /двоеточие/],
    ['Подписать тип переменной и массива и понять, где TypeScript выведет его сам', /два умения/],
    ['Описать функцию: типы параметров и результата, `?` и значение по умолчанию', /знак или команда `\?`/],
    ['Запустить проект: `npm install`, `npm start`, `npm run check`', /команда `npm install`/],
    ['Типы в функциях', /не с действия/],
  ];
  for (const [g, why] of was) assert.ok(goalProblems(g).some((p) => why.test(p)), g);
  for (const g of ['Объяснить, зачем нужен TypeScript', 'Указать типы параметров и результата функции', 'Выбрать `unknown` вместо `any` для данных неизвестного типа'])
    assert.deepEqual(goalProblems(g), [], g);
});

// 26.11 (Кирилл: «вместо абстрактных записей „Подчеркнуть заранее“ надо писать конкретно… прямое, простое пояснение всегда»):
// заголовок слайда «без кода» называет предмет урока; образ без предмета — ошибка
test('«без кода»: заголовок называет предмет урока, а не образ', () => {
  const lesson = (title) => ({ title: 'Зачем TypeScript и первая настройка', methods: [': number'], slides: [{ type: 'scene', demo: 'main', title }],
    scene: { main: { steps: [{ art: 'phone', label: 'Телефон', say: 'Телефон подчёркивает слово с ошибкой.' }, { art: 'box', label: 'Коробка', say: 'На коробке написано, что внутри.' }], sum: 'Ошибка видна до запуска.' } } });
  const scene = (title) => check('x/01', lesson(title)).issues.filter((x) => x.rule === 'scene').map((x) => x.text);
  assert.match(scene('Подчеркнуть <em>заранее</em>').join(), /не называет предмет урока/);
  assert.deepEqual(scene('TypeScript находит <em>ошибку до запуска</em>'), []);
});

// 01.12 (Кирилл, TypeScript #3: на коробке «S M L» нарисованы книги и кастрюля, «хотя про одежду речь»): открытая коробка
// рисует внутри книги, если не сказано иное; подпись не про книги — урок обязан назвать, что внутри (inside)
test('«без кода»: в открытой коробке нарисовано то, что написано на ней', () => {
  const box = (step) => check('x/01', { title: 'TypeScript', slides: [{ type: 'scene', demo: 'main', title: 'TypeScript: union' }],
    scene: { main: { steps: [step, { art: 'phone', label: 'Касса', say: 'Касса берёт карту.' }], sum: 'Только из списка.' } } })
    .issues.filter((x) => /внутри/.test(x.text)).map((x) => x.text);
  assert.match(box({ art: 'box', label: 'Размеры', tag: 'S M L', say: 'Футболки только S, M или L.' }).join(), /внутри нарисованы книги/);
  assert.deepEqual(box({ art: 'box', label: 'Размеры', tag: 'S M L', inside: 'shirts', no: 'XL', say: 'Футболки только S, M или L.' }), []);
  assert.deepEqual(box({ art: 'box', label: 'Книги', tag: 'КНИГИ', say: 'Внутри книги.' }), []);
  assert.deepEqual(box({ art: 'box', label: 'Наклейка', tag: 'ХРУПКОЕ', sealed: true, say: 'Коробка заклеена.' }), [], 'заклеенную не видно внутри');
});

// 26.11: итог урока — главное по каждой теме (третье значение цели); есть у одной цели — нужно у всех, не длиннее 90 знаков
test('итог урока: главное по темам у всех целей, одно предложение, одной строкой', () => {
  const base = { slides: [], cover: {} };
  const rule = (goals) => check('x/01', { ...base, cover: { goals } }).issues.filter((x) => x.rule === 'summary').map((x) => x.level);
  assert.deepEqual(rule([['Указать тип переменной', 'a'], ['Объяснить, зачем нужен TypeScript', 'b']]), ['warn'], 'нет главного — учителю нечем обобщить');
  assert.deepEqual(rule([['Указать тип переменной', 'a', 'Тип пишут после двоеточия'], ['Объяснить, зачем нужен TypeScript', 'b']]), ['error'], 'главное не у всех целей');
  assert.deepEqual(rule([['Указать тип переменной', 'a', 'Тип пишут после двоеточия'], ['Объяснить, зачем нужен TypeScript', 'b', 'Ошибки видны до запуска']]), []);
  assert.deepEqual(rule([['Указать тип переменной', 'a', 'Тип пишут после двоеточия. Есть значение: тип выведется сам'], ['Объяснить, зачем нужен TypeScript', 'b', 'Ошибки видны до запуска']]), ['error'], 'два предложения — нельзя');
});

// 28.11 (Кирилл: «Все презентации до уровня ts 1 урока надо довести. Каждую»; docs/STANDARD.md §2.6.5): чем TypeScript #1 лучше
// остальных, проверяет машина. Эталон проходит; у слайда без заметок учителю, без текста для ученика, у кода темы без шагов
// подсветки и у пункта без термина — ошибка
test('уровень TypeScript #1: эталон проходит, слайд без заметок, текста ученику, шагов подсветки или термина — ошибка', async () => {
  const level = (L) => check('x/01', L).issues.filter((x) => x.rule === 'level').map((x) => x.text);
  assert.deepEqual(level(loadLesson('ts/01')), [], 'TypeScript #1 проходит');
  const theory = { type: 'theory', self: 'Тип пишут после двоеточия.', notes: 'Спросите: а здесь тип нужен?', code: 'let a: number = 1;\nlet b = 2;\nb = "x";', focus: [[1, 1], [2, 3]], items: [['Аннотация', 'После имени тип', 'type annotation']] };
  assert.deepEqual(level({ standard: 2, slides: [theory] }), []);
  assert.match(level({ slides: [theory] }).join(), /standard: 2/);
  assert.match(level({ standard: 2, slides: [{ ...theory, notes: '' }] }).join(), /нет заметок учителю/);
  assert.match(level({ standard: 2, slides: [{ ...theory, self: undefined }] }).join(), /проходит урок сам/);
  assert.match(level({ standard: 2, slides: [{ ...theory, focus: undefined }] }).join(), /без шагов подсветки/);
  assert.match(level({ standard: 2, slides: [{ ...theory, items: [['Аннотация', 'После имени тип']] }] }).join(), /нет термина/);
  // план движка: эталон показывается целиком, урок без своей презентации назван
  const all = await checkAll();
  const fit = (id) => all.find((r) => r.id === id)?.issues.filter((x) => x.rule === 'fit').map((x) => x.text) || [];
  assert.deepEqual(fit('ts/01'), [], 'TypeScript #1 помещается в 40 минут объяснения');
  // 28.11 вечер: все уроки курса доведены до уровня TypeScript #1 — известных ошибок нет, новая ошибка сразу роняет тест
  assert.deepEqual(baseline(), {}, 'course/scripts/lesson-rules-baseline.json пуст: ни один урок не ниже уровня TypeScript #1');
  assert.deepEqual(all.filter((r) => r.errors).map((r) => `${r.id}: ${r.issues.filter((x) => x.level === 'error').map((x) => x.text).join('; ')}`), []);
  assert.ok(!all.some((r) => r.id.startsWith('start/')), '«Старт» собирает движок из карточек навыков: так задумано (docs/STANDARD.md §2.10)');
});

// 28.11: второе действие темы можно сделать необязательным (optional: true): движок покажет его, если останется время,
// а действием темы оно не считается (иначе тема могла бы остаться без действия класса)
test('необязательный слайд: не считается действием темы', () => {
  const goals = [['Указать тип переменной', 'a', 'Главное'], ['Указать тип массива', 'b', 'Главное'], ['Указать тип функции', 'c', 'Главное']];
  const theme = (id, opt) => [{ type: 'guess' }, { type: 'theory', id }, { type: 'try', ...(opt ? { optional: true } : {}) }];
  const order = (opt) => check('x/01', { cover: { goals }, slides: [{ type: 'cover' }, { type: 'quiz', section: 'Разминка' }, { type: 'quiz', section: 'Разминка' }, { type: 'scene' },
    ...theme('a'), ...theme('b', opt), ...theme('c'), { type: 'practice' }] }).issues.filter((x) => x.rule === 'order' && x.level === 'error').map((x) => x.text).join();
  assert.equal(order(false), '');
  assert.match(order(true), /после темы 2 .* нет действия класса/);
});
