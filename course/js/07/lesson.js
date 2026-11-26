/* JavaScript #7. Стрелочные функции и область видимости. Стандарт 2 (как js/22): цели, пример из жизни, «Как думаете», пропуски — ответы проверяются по консоли. */
(() => {
// Без кода, один экран: галочка и квартира
const LIFE = [
  ['✓', 'Галочка вместо фразы', 'Вместо «сообщение отправлено» — просто ✓. Смысл тот же, запись короче.', '(n) => n * 2', 'tick'],
  ['🏢', 'Квартира в подъезде', 'Из квартиры видно, что в подъезде. Из подъезда не видно, что в квартире.', '{ изнутри видно внешнее }', 'flat'],
];
const LIFE_CSS = '<style>.rf-cols{flex:1;min-height:0;display:grid;grid-template-columns:1fr 1fr;gap:24px}'
  + '.rf{--c:var(--warn);display:flex;flex-direction:column;justify-content:center;gap:16px;padding:26px 30px;border-radius:22px;border:2.5px solid var(--c);background:color-mix(in srgb,var(--c) 7%,var(--surface))}.rf.flat{--c:var(--good)}'
  + '.rf i{font-style:normal;font-size:64px}.rf b{font-size:34px}.rf p{margin:0;font-size:25px;line-height:1.4}.rf code{align-self:flex-start;font:700 26px var(--mono,monospace);padding:6px 16px;border-radius:12px;background:var(--surface);border:2px solid var(--c)}</style>';

window.LESSON = {
  track: 'js', n: 7, title: 'Стрелочные функции и область видимости',
  standard: 2, // слайды по правилу «ничего необъявленного и непройденного» — scripts/lint-slides.mjs
  materials: {
    joint: { title: 'Вместе: мини-калькулятор на стрелках', files: ['script.js', 'index.html'] },
    solo: { title: 'Самостоятельно: игровой счёт', files: ['script.js', 'index.html'] },
    homework: { title: 'Домашнее задание: счётчики и скидки', files: ['script.js', 'index.html'] },
  },
  platform: {
    homework: `«Счётчики и скидки»

Перепишите расчёты магазина на стрелочные функции: скидки, форматирование цены, счётчик просмотров. Отдельно разберитесь, где «живут» переменные и почему одни видны, а другие — нет.

Как делать:
1. Скачайте homework.zip и распакуйте.
2. Откройте папку в VS Code, а index.html — в браузере. Консоль: F12 → Console.
3. В script.js только задание в комментариях. Код пишите под каждым шагом.
4. После каждого шага: Ctrl+S → F5 → сверьте вывод с «Проверкой».

Что нужно сделать (8 шагов):
• стрелочные функции в короткой форме и с телом в { };
• параметр по умолчанию;
• функция как аргумент другой функции;
• счётчик на внешней переменной;
• область видимости: что видно внутри функции и снаружи.

В конце файла письменно ответьте на 3 вопроса.
Если что-то забыли — презентация урока или шпаргалка SUMMARY.md в архиве.`,
  },

  cover: {
    h1: 'Короче<br><span>и видимость</span>',
    sub: 'Стрелочные функции, функции как значения и правило «изнутри видно наружу».',
    goals: [
      ['Записать функцию стрелкой', 'arrow', "Стрелка `(n) => n * 2` сразу возвращает результат"],
      ['Передать функцию в другую функцию', 'callback', "Функцию передают без скобок: `calc(10, 5, sum)`"],
      ['Объяснить, где видна переменная', 'scope', "Переменная видна внутри своих `{ }` и глубже, снаружи нет"],
      ['Изменить внешнюю переменную из функции', 'outer', "Счётчик объявляют снаружи функции, чтобы он помнил между вызовами"],
    ],
  },
  end: {
    next: 'строки — длина, поиск, регистр и шаблонные строки.',
  },

  run: {
    arrows: {
      code: 'const double = (n) => n * 2;\nconst sum = (a, b) => a + b;\nconst greet = () => "Привет!";\nconst tax = (price) => {\n  const t = price * 0.12;\n  return price + t;\n};\n\nconsole.log(double(21));\nconsole.log(sum(2, 3));\nconsole.log(greet());\nconsole.log(tax(1000));',
      steps: [
          {"line":1,"vars":[["double","ƒ","function","new"]],"logs":[],"label":"Стрелочная функция — это ЗНАЧЕНИЕ. Кладём её в переменную, как число или строку.","term":"arrow function — стрелочная функция"},
          {"line":2,"vars":[["double","ƒ","function"],["sum","ƒ","function","new"]],"logs":[],"label":"Справа от `=>` одно выражение — оно возвращается само, без слова `return`.","term":"implicit return — неявный возврат"},
          {"line":3,"vars":[["double","ƒ","function"],["sum","ƒ","function"],["greet","ƒ","function","new"]],"logs":[],"label":"Без параметров — пустые скобки `()`."},
          {"line":[4,5,6,7],"vars":[["double","ƒ","function"],["sum","ƒ","function"],["greet","ƒ","function"],["tax","ƒ","function","new"]],"logs":[],"label":"Несколько строк — тело в `{ }`, и тогда `return` обязателен.","term":"function body — тело функции"},
          {"line":9,"vars":[["double","ƒ","function"],["sum","ƒ","function"],["greet","ƒ","function"],["tax","ƒ","function"]],"logs":[["42","number"]],"label":"Вызываем как обычную функцию: имя и скобки с аргументом. 21 × 2 = 42."},
          {"line":10,"vars":[["double","ƒ","function"],["sum","ƒ","function"],["greet","ƒ","function"],["tax","ƒ","function"]],"logs":[["42","number"],["5","number"]],"label":"`sum(2, 3)` — два параметра: 2 + 3 = 5."},
          {"line":11,"vars":[["double","ƒ","function"],["sum","ƒ","function"],["greet","ƒ","function"],["tax","ƒ","function"]],"logs":[["42","number"],["5","number"],["Привет!","string"]],"label":"`greet()` — без аргументов: функция просто вернула «Привет!»."},
          {"line":12,"vars":[["double","ƒ","function"],["sum","ƒ","function"],["greet","ƒ","function"],["tax","ƒ","function"]],"logs":[["42","number"],["5","number"],["Привет!","string"],["1120","number"]],"label":"Все четыре формы работают одинаково — разница только в записи. 1000 + 12% = 1120."},
        ],
    },
    scope: {
      code: 'const city = "Бишкек";\n\nfunction order() {\n  const drink = "чай";\n  console.log(city);\n  console.log(drink);\n}\n\norder();\nconsole.log(city);\nconsole.log(drink);',
      steps: [
        { line: 1, vars: [['city', '"Бишкек"', 'string', 'new']], logs: [], label: '`city` объявлена снаружи всех функций — глобальная. Видна везде в файле.', term: 'global scope — глобальная область' },
        { line: 4, vars: [['city', '"Бишкек"', 'string'], ['drink', '"чай"', 'string', 'new']], logs: [], label: 'Вызвали `order()` — внутри появилась `drink`. Она живёт только внутри `order`.', term: 'local scope — локальная область' },
        { line: 5, vars: [['city', '"Бишкек"', 'string'], ['drink', '"чай"', 'string']], logs: [['Бишкек', 'string']], label: 'Изнутри функции видна внешняя `city`.' },
        { line: 6, vars: [['city', '"Бишкек"', 'string'], ['drink', '"чай"', 'string']], logs: [['Бишкек', 'string'], ['чай', 'string']], label: 'И своя `drink`.' },
        { line: 10, vars: [['city', '"Бишкек"', 'string']], logs: [['Бишкек', 'string'], ['чай', 'string'], ['Бишкек', 'string']], label: 'Функция закончилась — её переменные исчезли. Снаружи осталась только `city`.' },
        { line: 11, vars: [['city', '"Бишкек"', 'string']], logs: [['Бишкек', 'string'], ['чай', 'string'], ['Бишкек', 'string'], ['ReferenceError: drink is not defined', 'error']], label: 'Снаружи `drink` не существует. Ошибка ReferenceError — «нет такой переменной», программа дальше не идёт.', term: 'ReferenceError — ошибка ссылки' },
      ],
    },
    counter: {
      code: 'let clicks = 0;\n\nconst click = () => {\n  clicks++;\n  return clicks;\n};\n\nclick();\nclick();\nconsole.log(click());\nconsole.log(clicks);',
      steps: [
        { line: 1, vars: [['clicks', '0', 'number', 'new']], logs: [], label: 'Счётчик объявлен снаружи функции.' },
        { line: 8, vars: [['clicks', '1', 'number', 'changed']], logs: [], label: 'Функция видит внешнюю `clicks` и МЕНЯЕТ её: `clicks++` — плюс один (урок 3).' },
        { line: 9, vars: [['clicks', '2', 'number', 'changed']], logs: [], label: 'Второй вызов — значение сохранилось и выросло.' },
        { line: 10, vars: [['clicks', '3', 'number', 'changed']], logs: [['3', 'number']], label: 'Третий вызов возвращает 3.' },
        { line: 11, vars: [['clicks', '3', 'number']], logs: [['3', 'number'], ['3', 'number']], label: 'Если бы `let clicks = 0` стояло ВНУТРИ функции — каждый вызов начинал бы с нуля. Эту ошибку разберём дальше.', term: 'outer variable — внешняя переменная' },
      ],
    },
  },

  views: {
    // Без кода: галочка и квартира
    life(s, st, h) {
      return LIFE_CSS + '<div class="rf-cols">' + LIFE.map(([i, b, p, code, cls]) => '<div class="rf ' + cls + '"><i>' + i + '</i><b>' + h.esc(b) + '</b><p>' + h.esc(p) + '</p><code>' + h.esc(code) + '</code></div>').join('') + '</div>'
        + '<div class="mem-step">' + h.rich('Стрелка — короткая запись функции. А фигурные скобки — стены: изнутри видно то, что снаружи, но не наоборот.') + h.term('scope — область видимости') + '</div>';
    },
    // Матрёшка видимости: снаружи → функция → блок, точки A / B / C
    scope(s, st, h) {
      const pts = { A: 2, B: 1, C: 0 };
      const keys = ['A', 'B', 'C'], cur = keys[st.pick ?? 0], depth = pts[cur];
      const levels = [['global', 'снаружи всего', ['city']], ['function', 'функция order()', ['drink']], ['block', 'блок if { }', ['temp']]];
      const chip = (name, lvl) => '<span class="sc-chip ' + (lvl <= depth ? 'ok' : 'no') + '"><code>' + name + '</code>' + (lvl <= depth ? '✓' : '✗') + '</span>';
      const build = (lvl) => {
        if (lvl > 2) return '';
        const [cls, title, vars] = levels[lvl];
        return '<div class="sc-box sc-' + cls + ' ' + (lvl <= depth ? 'lit' : 'dim') + '"><div class="sc-title">' + title + '</div><div class="sc-vars">' + vars.map((v) => chip(v, lvl)).join('') + (lvl === depth ? '<b class="sc-here">● точка ' + cur + '</b>' : '') + '</div>' + build(lvl + 1) + '</div>';
      };
      const code = 'const city = "Бишкек";\n\nfunction order(isHot) {\n  const drink = "чай";\n  if (isHot) {\n    const temp = 80;\n    // ● точка A\n  }\n  // ● точка B\n}\n// ● точка C';
      const lineOf = { A: 7, B: 9, C: 11 };
      const visible = levels.slice(0, depth + 1).map((l) => l[2][0]);
      return '<div class="sc-wrap"><div class="sc-left"><div class="conv-picks"><span class="caps">Где мы?</span>' + keys.map((k, i) => '<button class="conv-pick ' + (k === cur ? 'on' : '') + '" data-action="conv" data-value="' + i + '">точка ' + k + '</button>').join('') + '</div>' + h.codeWindow(code, { active: [lineOf[cur]] })
        + '<div class="sc-say">Из точки ' + cur + ' видно: ' + visible.map((v) => h.inlineCode(v)).join(' ') + '</div></div><div class="sc-right">' + build(0) + '</div></div>';
    },
  },

  guess: {
    // угадываем ДО объяснения: у каждой карточки свой вопрос и «почему»; код — не длиннее 4 строк
    arrow: {
      prompt: 'что выведется?', cols: 2,
      items: [
        ['const double = (n) => n * 2;\nconsole.log(double(4));', '8', 'number', 'Что выведется?', 'Стрелка в одну строку сама возвращает результат.'],
        ['const hi = () => "Привет";\nconsole.log(hi());', 'Привет', 'string', 'Что выведется?', 'Без параметров — пустые скобки `()`.'],
        ['const square = (n) => {\n  n * n;\n};\nconsole.log(square(4));', 'undefined', 'undefined', 'Что выведется?', 'С фигурными скобками нужен `return` — без него `undefined`.'],
        ['const sum = (a, b) => a + b;\nconsole.log(sum(2, 3));', '5', 'number', 'Что выведется?', 'Два параметра — в скобках через запятую.'],
      ],
    },
    callback: {
      prompt: 'что выведется?', cols: 2,
      items: [
        ['const shout = (t) => t + "!";\nconst apply = (v, fn) => fn(v);\nconsole.log(apply("Кофе", shout));', 'Кофе!', 'string', 'Что выведется?', '`shout` передали как значение, внутри `apply` её вызвали.'],
        ['const apply = (v, fn) => fn(v);\nconsole.log(apply(3, (n) => n * 10));', '30', 'number', 'Что выведется?', 'Стрелку можно передать прямо на месте.'],
        ['const shout = (t) => t + "!";\nconst apply = (v, fn) => fn(v);\nconsole.log(apply("Кофе", shout()));', 'ошибка', 'error', 'Что будет?', '`shout()` — вызвали сразу и передали результат-строку, а не функцию.'],
        ['const sayHi = () => "Привет";\nconsole.log(typeof sayHi);', 'function', 'string', 'Что выведется?', 'Функция — тоже значение, её тип — `function`.'],
      ],
    },
    scope: {
      prompt: 'видно или нет?', cols: 2,
      items: [
        ['if (true) {\n  const msg = "Скидка";\n}\nconsole.log(msg);', 'ошибка', 'error', 'Что выведется?', '`msg` живёт внутри `if` — снаружи его нет: ReferenceError.'],
        ['const city = "Ош";\nconst show = () => console.log(city);\nshow();', 'Ош', 'string', 'Что выведется?', 'Изнутри видно то, что снаружи.'],
        ['const hide = () => {\n  const secret = 42;\n};\nconsole.log(typeof secret);', 'undefined', 'undefined', 'Что выведется?', 'Снаружи `secret` нет, но `typeof` не ломается — `undefined`.'],
        ['let x = 1;\nif (true) { x = 2; }\nconsole.log(x);', '2', 'number', 'Что выведется?', 'Изнутри можно поменять внешнюю переменную.'],
      ],
    },
    outer: {
      prompt: 'что выведется?', cols: 2,
      items: [
        ['let clicks = 0;\nconst click = () => { clicks++; };\nclick(); click();\nconsole.log(clicks);', '2', 'number', 'Что выведется?', 'Функция меняет внешнюю переменную — она помнит между вызовами.'],
        ['const name = "Зерно";\nconst show = () => { const name = "Гость"; return name; };\nconsole.log(show(), name);', 'Гость Зерно', 'string', 'Что выведется?', 'Внутри — своя `name`, внешняя не тронута.'],
        ['const click = () => { let c = 0; c++; return c; };\nclick();\nconsole.log(click());', '1', 'number', 'Что выведется?', 'Переменная внутри создаётся заново при каждом вызове.'],
        ['let total = 100;\nconst addTip = () => { total += 50; };\naddTip();\nconsole.log(total);', '150', 'number', 'Что выведется?', 'Стрелка прибавила к внешнему `total`.'],
      ],
    },
  },

  slides: [
    { self: "Тема урока — стрелочные функции и область видимости. Пишем функции короче, передаём их как значения и разбираемся, где «живёт» переменная.\n\nНа обложке — что вы сможете после урока. В конце вернётесь к этому списку и проверите себя.", type: 'cover', section: 'Начало', minutes: 1, notes: 'Короткая запись функций и правило «видно изнутри наружу». Прочитайте 4 пункта «вы сможете».' },
    { self: "Разминка по уроку 6: без `return` функция ничего не отдаёт — снаружи `undefined`.", type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>return</em>', lead: 'Урок 6: что отдаёт функция?', minutes: 2,
      code: 'function half(n) {\n  n / 2;\n}\nconsole.log(half(10));', question: 'Что выведется?', choices: ['5', 'undefined', '10', 'NaN'], correct: 1,
      explain: 'Посчитала, но не вернула — нет `return`. Снаружи `undefined`. Сегодня в стрелках это частая ловушка.', notes: 'Голосование с устройств (кнопка на слайде).' },
    { self: "Разминка по уроку 6: аргумент не передали — сработало значение по умолчанию.", type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>по умолчанию</em>', lead: 'Урок 6: вызвали без аргумента.', minutes: 2,
      code: 'function greet(name = "гость") {\n  return "Привет, " + name;\n}\nconsole.log(greet());', question: 'Что выведется?', choices: ['Привет, гость', 'Привет, undefined', 'Привет, ', 'Ошибка'], correct: 0,
      explain: 'Без аргумента в `name` попало значение по умолчанию «гость».', notes: '' },

    // ── без кода
    { self: "Прежде чем писать код — две картинки из жизни. Вместо фразы «сообщение отправлено» — просто галочка ✓: смысл тот же, запись короче. Так и стрелочная функция.\n\nИз квартиры видно, что в подъезде, а из подъезда не видно, что в квартире. Так и переменные: изнутри видно внешнее, снаружи внутреннее — нет.", type: 'life', id: 'life', tag: 'без кода', section: 'Идея', title: 'Галочка <em>и квартира</em>', lead: 'Короче — то же самое. Изнутри видно наружу.', minutes: 2, notes: 'Без кода. Спросите: «соседи видят, что у вас в квартире?» Нет. «А вы видите лифт?» Да.' },

    // ── тема 1: стрелочная функция
    { self: "Это новое — его ещё не объясняли. Подумайте, что выведется, и только потом откройте карточку — под ответом будет объяснение. Ошибиться не страшно: когда сначала думаешь сам, объяснение запоминается лучше.", type: 'guess', demo: 'arrow', tag: 'как думаете', section: 'Стрелка', title: 'Что <em>вернёт стрелка</em>?', lead: 'Новое: (n) => n * 2.', minutes: 2, notes: 'Третья карточка — фигурные скобки без return.' },
    { id: 'arrow', focus: [[7, 7], [10, 13], [2, 4]], self: "Стрелочная функция — короткая запись той же функции: `const addTip = (sum) => sum + 50`.\n\nВ одну строку после `=>` — результат сам возвращается, `return` не пишем. Если строк много — фигурные скобки, и тогда `return` обязателен.\n\nПараметров нет — пустые скобки `() =>`. Стрелку кладём в `const`.", type: 'theory', tag: 'тема 1 из 4', section: 'Стрелка', title: 'Стрелочная функция — <em>=></em>', lead: 'Как галочка вместо фразы.', minutes: 3,
      code: '// урок 6 — обычная функция\nfunction addTip(sum) {\n  return sum + 50;\n}\n\n// сегодня — то же самое стрелкой\nconst addTipArrow = (sum) => sum + 50;\n\n// много строк — фигурные скобки и return\nconst total = (price, count) => {\n  const sum = price * count;\n  return sum + 50;\n};\nconsole.log(addTipArrow(300), total(100, 2));  // 350 250',
      items: [['Как читать', '`(sum) => sum + 50` — «возьми sum, верни sum + 50».', 'arrow function — стрелочная функция'], ['Фигурные скобки', 'Много строк — `{ }`, и тогда нужен `return`.', 'block body — тело-блок'], ['То же, что function', 'Работает так же, просто короче.', 'syntax — запись']],
      notes: 'Скобки вокруг одного параметра можно опустить, но Prettier ставит их всегда — так и пишем.' },
    { self: "Слева код, справа — переменные и консоль. Нажимайте «Дальше» и до нажатия угадывайте результат.", type: 'run', demo: 'arrows', tag: 'по шагам', section: 'Стрелка', title: 'Стрелки — <em>в работе</em>', lead: 'Одна строка, много строк, без параметров.', minutes: 3, notes: 'Главный шаг — фигурные скобки без return.' },
    { self: "Проверьте себя: у стрелки фигурные скобки, а `return` нет.", type: 'quiz', vote: true, tag: 'проверка', section: 'Стрелка', title: 'Скобки <em>и return</em>', lead: 'Квадрат числа.', minutes: 1,
      code: 'const square = (n) => {\n  n * n;\n};\nconsole.log(square(4));', question: 'Что выведется?', choices: ['16', 'undefined', '4', 'Ошибка'], correct: 1,
      explain: 'С фигурными скобками нужен `return`. Или пишите в одну строку: `(n) => n * n`.', notes: '' },
    { self: "Откройте VS Code и напишите сами. Слева данные — перепишите их в script.js. Справа: что сделать и заготовка, где вместо ___ впишите своё. Сверьте консоль с «Проверкой», только потом откройте решение.", type: 'try', tag: 'заполните пропуски', section: 'Стрелка', title: 'Перепишите <em>стрелкой</em>', lead: 'Что в скобках и какой знак?', minutes: 2,
      code: '// было:\n// function addTip(sum) {\n//   return sum + 50;\n// }', task: 'Перепишите функцию стрелкой в одну строку и выведите `addTip(300)`.',
      how: 'const addTip = (___) ___ sum + 50;\nconsole.log(addTip(300));', answer: 'const addTip = (sum) => sum + 50;\nconsole.log(addTip(300));', expect: ['350'],
      lines: [['(sum)', 'параметр.'], ['=> sum + 50', 'одна строка — результат возвращается сам.']], notes: 'Спросите: «а с фигурными скобками как?» → { return sum + 50; }.' },

    // ── тема 2: функция как значение
    { self: "Новое: функцию можно передать в другую функцию. Подумайте, что выведется, и только потом откройте карточку.", type: 'guess', demo: 'callback', tag: 'как думаете', section: 'Функция как значение', title: 'Кто кого <em>вызвал</em>?', lead: 'Новое: функция в параметре.', minutes: 2, notes: 'Третья карточка — передали вызов, а не функцию.' },
    { id: 'callback', focus: [[5, 5], [7, 8], [9, 9]], self: "Функция — такое же значение, как число или строка: её можно положить в переменную и передать в другую функцию.\n\n`calc(10, 5, sum)` — передали `sum` без скобок: саму функцию. Внутри `calc` её вызвали: `operation(a, b)`.\n\nТакую функцию называют колбэком. Можно передать стрелку прямо на месте. Это понадобится в уроках про массивы и события.", type: 'theory', tag: 'тема 2 из 4', section: 'Функция как значение', title: 'Функцию <em>можно передать</em>', lead: 'Как дать соседу ключ, а не открыть дверь самому.', minutes: 3,
      code: 'const sum = (a, b) => a + b;\nconst mul = (a, b) => a * b;\n\n// operation — параметр, в него придёт функция\nconst calc = (a, b, operation) => operation(a, b);\n\nconsole.log(calc(10, 5, sum));  // 15\nconsole.log(calc(10, 5, mul));  // 50\nconsole.log(calc(10, 5, (a, b) => a - b)); // 5',
      items: [['Как читать', '`operation(a, b)` — «вызови то, что пришло в параметр operation».', 'callback — функция обратного вызова'], ['Без скобок', '`calc(10, 5, sum)` — передаём саму функцию, а не её результат.', 'function as value — функция как значение'], ['На месте', '`(a, b) => a - b` — стрелку пишут прямо в вызове.', 'inline — на месте']],
      notes: 'Связь вперёд: forEach (урок 12), addEventListener (урок 16).' },
    { self: "Проверьте себя: функцию передали в другую функцию.", type: 'quiz', vote: true, tag: 'проверка', section: 'Функция как значение', title: 'Кто кого <em>вызвал</em>?', lead: 'Функция в параметре.', minutes: 1,
      code: 'const shout = (text) => text + "!";\nconst apply = (value, fn) => fn(value);\n\nconsole.log(apply("Кофе", shout));', question: 'Что выведется?', choices: ['Кофе!', 'Кофе', 'shout', 'Ошибка'], correct: 0,
      explain: '`apply` получила «Кофе» и функцию `shout`, вызвала `shout("Кофе")` → «Кофе!».', notes: '' },
    { self: "Откройте VS Code и напишите сами: перепишите данные, заполните заготовку и сверьте консоль с «Проверкой».", type: 'try', tag: 'заполните пропуски', section: 'Функция как значение', title: 'Калькулятор <em>с функцией</em>', lead: 'Что передать в calc?', minutes: 2,
      code: 'const sum = (a, b) => a + b;\nconst calc = (a, b, operation) => operation(a, b);', task: 'Через `calc` посчитайте 10 + 5 с функцией `sum`, а 10 × 5 — стрелкой прямо на месте.',
      how: 'console.log(calc(10, 5, ___));\nconsole.log(calc(10, 5, (a, b) => a ___ b));', answer: 'console.log(calc(10, 5, sum));\nconsole.log(calc(10, 5, (a, b) => a * b));', expect: ['15', '50'],
      lines: [['calc(10, 5, sum)', 'передали функцию без скобок.'], ['(a, b) => a * b', 'стрелка на месте — умножение.']], notes: 'Спросите: «а calc(10, 5, sum(10, 5))?» → ошибка: передали число 15.' },

    // ── тема 3: где живёт переменная
    { self: "Новое: где видна переменная. Подумайте, видно или нет, и только потом откройте карточку.", type: 'guess', demo: 'scope', tag: 'как думаете', section: 'Область видимости', title: 'Видно <em>или нет</em>?', lead: 'Новое: область видимости.', minutes: 2, notes: 'Первая карточка — главная ошибка: переменная из if снаружи.' },
    { id: 'scope', focus: [[1, 1], [7, 7], [9, 9]], self: "Фигурные скобки `{ }` — граница. Переменная, объявленная внутри функции или `if`, живёт только внутри своих скобок.\n\nИзнутри видно всё, что снаружи: в блоке `if` видны и `drink` из функции, и `city` снаружи. А изнутри наружу — нет: снаружи блока `temp` нет, будет ReferenceError.\n\nНужно значение после `if` — объявляем переменную снаружи, а внутри только меняем.", type: 'theory', tag: 'тема 3 из 4', section: 'Область видимости', title: 'Где <em>живёт</em> переменная', lead: 'Как квартира в подъезде.', minutes: 3,
      code: 'const city = "Бишкек";          // снаружи всего\n\nfunction order(isHot) {\n  const drink = "чай";          // внутри функции\n  if (isHot) {\n    const temp = 80;            // внутри блока if\n    console.log(city, drink, temp); // ✓ видно всё\n  }\n  console.log(temp);            // ✗ ReferenceError\n}\n\norder(true);',
      items: [['Как читать', '`{ }` — граница: переменная видна внутри своих скобок и глубже.', 'scope — область видимости'], ['Изнутри — видно', 'В блоке видны переменные снаружи.', 'outer scope — внешняя область'], ['Наружу — нет', 'Снаружи блока его переменных нет: ReferenceError.', 'block scope — область блока']],
      notes: 'typeof secret не ломается — даёт "undefined". Удобно, чтобы проверить, есть ли переменная.' },
    { self: "Выберите точку в коде — увидите, какие переменные оттуда видны. Чем глубже точка, тем больше видно.", type: 'scope', tag: 'наглядно', section: 'Область видимости', title: 'Матрёшка <em>видимости</em>', lead: 'Выберите точку в коде — увидите, какие переменные оттуда доступны.', minutes: 3, notes: 'Тот же код, что на прошлом слайде. Точка A — внутри всего, видно всё. Точка C — снаружи, видна только city. Попросите объяснить правило своими словами.' },
    { self: "Слева код, справа — переменные и консоль. Нажимайте «Дальше» и следите, когда переменная исчезает.", type: 'run', demo: 'scope', tag: 'по шагам', section: 'Область видимости', title: 'Почему <em>ReferenceError</em>', lead: 'Когда переменная исчезает.', minutes: 2, notes: 'Главный шаг — выход из блока if.' },
    { self: "Проверьте себя: переменная объявлена внутри `if`.", type: 'quiz', vote: true, tag: 'проверка', section: 'Область видимости', title: 'Видна ли <em>снаружи</em>?', lead: 'Скидка внутри if.', minutes: 1,
      code: 'const isVip = true;\n\nif (isVip) {\n  const msg = "Скидка 20%";\n}\nconsole.log(msg);', question: 'Что выведется?', choices: ['Скидка 20%', 'undefined', 'ReferenceError', 'true'], correct: 2,
      explain: '`msg` живёт только внутри `if`. Снаружи его нет — ReferenceError. Решение — `let msg` снаружи.', notes: '' },
    { self: "Откройте VS Code и напишите сами: перепишите данные, заполните заготовку и сверьте консоль с «Проверкой».", type: 'try', tag: 'заполните пропуски', section: 'Область видимости', title: 'Скидка <em>после if</em>', lead: 'Где объявить и каким словом?', minutes: 2,
      code: 'const isVip = true;', task: 'Выведите сообщение о скидке после `if` без ReferenceError: объявите `msg` снаружи («Без скидки»), а внутри поменяйте на «Скидка 20%».',
      how: '___ msg = "Без скидки";\nif (isVip) {\n  msg = "Скидка 20%";\n}\nconsole.log(msg);', answer: 'let msg = "Без скидки";\nif (isVip) {\n  msg = "Скидка 20%";\n}\nconsole.log(msg);', expect: ['Скидка 20%'],
      lines: [['let msg', 'снаружи — видна после if; let — будем менять.'], ['msg = "Скидка 20%"', 'внутри только меняем.']], notes: 'Спросите: «а const msg снаружи?» → ошибка при перезаписи.' },

    // ── тема 4: внешние переменные
    { self: "Новое: функция и внешние переменные. Подумайте, что выведется, и только потом откройте карточку.", type: 'guess', demo: 'outer', tag: 'как думаете', section: 'Внешние', title: 'Помнит <em>или забыла</em>?', lead: 'Новое: функция меняет внешнее.', minutes: 2, notes: 'Третья карточка — переменная внутри создаётся заново.' },
    { id: 'outer', focus: [[3, 3], [11, 11], [1, 1]], self: "Функция видит переменные снаружи и может их менять: `clicks++` внутри меняет внешний `clicks`. Так считают клики и очки — значение помнится между вызовами.\n\nПеременная, объявленная ВНУТРИ функции, создаётся заново при каждом вызове.\n\nЕсли внутри объявить переменную с тем же именем — это своя, она закрывает внешнюю. Внешняя не меняется.", type: 'theory', tag: 'тема 4 из 4', section: 'Внешние', title: 'Функция видит <em>внешнее</em>', lead: 'Как квартира: из неё видно подъезд.', minutes: 3,
      code: 'let clicks = 0;\nconst click = () => {\n  clicks++;               // меняем внешнюю\n  return clicks;\n};\nclick();\nconsole.log(click());     // 2\n\nconst name = "Зерно";\nconst show = () => {\n  const name = "Гость";   // своя, закрыла внешнюю\n  return name;\n};\nconsole.log(show(), name); // Гость Зерно',
      items: [['Как читать', '`clicks++` внутри функции — «прибавь к внешнему счётчику».', 'closure — замыкание'], ['Своя с тем же именем', 'Внутри своя `name` — внешняя не тронута.', 'shadowing — перекрытие'], ['Счётчик снаружи', 'Чтобы помнить между вызовами — объявляем снаружи.', 'state — состояние']],
      notes: 'Слово «замыкание» можно назвать, но не углубляться.' },
    { self: "Слева код, справа — переменные и консоль. Нажимайте «Дальше» и до нажатия угадывайте, сколько станет в счётчике.", type: 'run', demo: 'counter', tag: 'по шагам', section: 'Внешние', title: 'Счётчик — <em>в работе</em>', lead: 'Сколько станет после вызова?', minutes: 2, notes: 'Счётчик помнит — потому что он снаружи.' },
    { self: "Откройте VS Code и напишите сами: перепишите данные, заполните заготовку и сверьте консоль с «Проверкой».", type: 'try', tag: 'заполните пропуски', section: 'Внешние', title: 'Игровые <em>очки</em>', lead: 'Какой знак прибавит к внешнему счёту?', minutes: 2,
      code: 'let score = 0;', task: 'Стрелка `addPoints(n)` прибавляет очки к внешнему `score`. Добавьте 10, потом 5 и выведите счёт.',
      how: 'const addPoints = (n) => {\n  score ___ n;\n};\naddPoints(10);\naddPoints(___);\nconsole.log(score);', answer: 'const addPoints = (n) => {\n  score += n;\n};\naddPoints(10);\naddPoints(5);\nconsole.log(score);', expect: ['15'],
      lines: [['score += n', 'меняем внешнюю переменную.'], ['два вызова', '0 + 10 + 5 = 15.']], notes: 'Спросите: «а если let score = 0 перенести внутрь?» → каждый раз заново, итог ошибка (score нет снаружи).' },

    { id: 'debug', self: "Шесть типичных ошибок со стрелками и видимостью. Прочитайте, что хотели и что получилось, и ответьте на вопрос до того, как откроете исправление.", type: 'bugs', tag: 'отладка', section: 'Ошибки', title: 'Почему <em>не так</em>?', lead: 'Сначала причина — словами. Потом исправление.', minutes: 3, notes: 'Требуйте называть причину словами.' },
    { self: "В классе этот код пишет преподаватель на экране, а группа подсказывает. Сделайте его сами.\n\nСкачайте ZIP, распакуйте и откройте папку в VS Code, а `index.html` — в браузере. Консоль: F12 → Console. Задание — комментариями в `script.js`, код пишите под каждым шагом. «Как:» — заготовка: вместо ___ впишите своё.\n\nПосле каждого шага: Ctrl+S → F5 → сверьте консоль с «Проверкой».", type: 'practice', practice: 'joint', tag: 'вместе', section: 'Практика', title: 'Мини-<em>калькулятор</em>', lead: 'Пишет преподаватель, вы подсказываете: стрелка, колбэк, где объявить.', minutes: 22, notes: 'Пишете вы, группа подсказывает. Сценарий — teacher/JOINT-GUIDE.md.' },
    { self: "Проверьте себя: это те же пункты, что были на обложке. Получится сделать каждый без подсказки? Если не уверены — нажмите «К слайду» и вернитесь к теме.\n\nПотом пройдите тест урока — так преподаватель увидит, что тема закрыта. Дальше — самостоятельная работа и домашнее задание.", type: 'end', section: 'Итог', minutes: 2, notes: 'Пусть каждый про себя ответит на 4 пункта. Потом тест урока.' },
    { self: "Весь урок на одном экране. Если какая-то строка непонятна — вернитесь к слайду с этой темой (кнопка «Слайды» внизу справа или клавиша G).", type: 'summary', part: 'concepts', tag: 'шпаргалка', section: 'Итог', title: 'Весь урок <em>на одном экране</em>', lead: 'Сфотографируйте или скачайте — она есть в архиве.', minutes: 1, notes: 'Не читайте — покажите и скажите, что она есть в архиве (SUMMARY.md).' },
    { self: "Самостоятельная практика: игровой счёт. Перед каждым шагом спросите себя: стрелка в одну строку или с фигурными скобками? где объявить счёт?\n\nПодсказка «Как:» есть только в первых шагах — дальше пишите сами.", type: 'practice', practice: 'solo', tag: 'сами', section: 'Практика', title: 'Игровой <em>счёт</em>', lead: 'Очки, бонусы и уровни — стрелками.', minutes: 14, notes: 'Спрашивайте: «где объявить счёт?».' },
  ],

  bugs: [
    { title: 'Квадрат — undefined', problem: 'Хотели квадрат 4 — это 16, а функция вернула undefined.', ask: 'Почему стрелка ничего не вернула?', task: 'Квадрат 4 — это 16.', got: 'undefined.', bad: 'const square = (n) => {\n  n * n;\n};\nconsole.log(square(4));\n// undefined', good: 'const square = (n) => n * n;\nconsole.log(square(4)); // 16', why: 'С фигурными скобками неявного возврата нет. Либо убрать `{ }`, либо написать `return n * n`.' },
    { title: 'Функция «не найдена»', problem: 'Хотели удвоить 2 — это 4, а получили ReferenceError.', ask: 'Почему функция «не найдена»?', task: 'Удвоить 2 — это 4.', got: 'ReferenceError.', bad: 'console.log(double(2));\nconst double = (n) => n * 2;\n// ReferenceError', good: 'const double = (n) => n * 2;\nconsole.log(double(2)); // 4', why: 'Стрелочная функция в `const` существует только ПОСЛЕ своей строки. Сначала объявляем, потом вызываем.' },
    { title: 'Скидка «не найдена»', problem: 'Хотели вывести VIP-скидку 20, а получили ReferenceError.', ask: 'Где живёт переменная discount?', task: 'VIP-скидка 20 — вывести 20.', got: 'ReferenceError.', bad: 'const isVip = true;\nif (isVip) {\n  const discount = 20;\n}\nconsole.log(discount);\n// ReferenceError', good: 'const isVip = true;\nlet discount = 0;\nif (isVip) {\n  discount = 20;\n}\nconsole.log(discount); // 20', why: '`const` в блоке живёт только в нём. Нужна снаружи — объявляем снаружи через `let`, в блоке только меняем.' },
    { title: 'Счётчик застыл', problem: 'Хотели, чтобы второй клик дал счётчик 2, а всегда 1.', ask: 'Почему счётчик каждый раз с нуля?', task: 'Второй клик — счётчик 2.', got: 'Всегда 1.', bad: 'const click = () => {\n  let count = 0;\n  count++;\n  return count;\n};\nclick();\nconsole.log(click());\n// 1', good: 'let count = 0;\nconst click = () => {\n  count++;\n  return count;\n};\nclick();\nconsole.log(click()); // 2', why: 'Переменная внутри создаётся заново при каждом вызове. Состояние — снаружи.' },
    { title: 'Код не запускается', problem: 'Хотели функцию сложения двух чисел, а код не запустился: SyntaxError.', ask: 'Чего не хватает параметрам?', task: 'Функция сложения двух чисел.', got: 'SyntaxError.', bad: 'const sum = a, b => a + b;\n// SyntaxError', good: 'const sum = (a, b) => a + b;\nconsole.log(sum(2, 3)); // 5', why: 'Без скобок можно только ОДИН параметр. Два и больше — в скобках.', lint: { allow: ['a'] } },
    { title: 'Сумма не выросла', problem: 'Было 100, прибавили 50 — хотели 150, а осталось 100.', ask: 'Какую переменную на самом деле поменяла функция?', task: 'Было 100, прибавили 50 — 150.', got: 'Осталось 100.', bad: 'let total = 100;\nconst add = (x) => {\n  let total = 0;\n  total += x;\n};\nadd(50);\nconsole.log(total);\n// 100', good: 'let total = 100;\nconst add = (x) => {\n  total += x;\n};\nadd(50);\nconsole.log(total); // 150', why: '`let total` внутри создал НОВУЮ переменную с тем же именем. Внешняя не изменилась.' },
  ],

  practice: {
    joint: {
      title: 'Мини-калькулятор', files: 'index.html · script.js',
      tasks: [
        ['Удвоить', '(n) => n * 2', 'НОВОЕ: =>'],
        ['Сложить', '(a, b) => a + b', 'НОВОЕ'],
        ['Без параметров', '() => "Привет!"', 'НОВОЕ'],
        ['С телом', '(p) => { return … }', 'НОВОЕ: { } + return'],
        ['Функция-аргумент', 'calc(10, 5, sum)', 'НОВОЕ: колбэк'],
        ['Из функции', 'typeof secret', 'НОВОЕ: видимость'],
        ['Из блока', 'typeof inside', 'НОВОЕ: блок'],
        ['Счётчик', 'clicks++ снаружи', 'НОВОЕ: внешняя'],
      ],
    },
    solo: {
      title: 'Игровой счёт', files: 'index.html · script.js',
      tasks: [
        ['Очки', '(score, p) => …', 'стрелка'],
        ['Победа?', '(score) => score >= 100', 'урок 4'],
        ['Бонус', '() => 50', 'без параметров'],
        ['Уровень', '{ if … return }', 'тело + урок 5'],
        ['Дважды', 'fn(fn(x))', 'колбэк'],
        ['Раунды', 'total += pts', 'внешняя'],
        ['Итог', 'isWinner(total)', 'вызов'],
        ['Видимость', 'typeof temp', 'область'],
      ],
    },
  },

  glossary: [
    ['Стрелочная функция', 'arrow function', '«стрелка», «эрроу»', '(a, b) => a + b'],
    ['Неявный возврат', 'implicit return', '«без return»', '(x) => x * 2'],
    ['Тело функции', 'function body', '«тело»', '(p) => { return p; }'],
    ['Функциональное выражение', 'function expression', '«функция в переменной»', 'const f = () => 1'],
    ['Функция как значение', 'function as value', '«передать функцию»', 'calc(10, 5, sum)'],
    ['Колбэк', 'callback', '«колбэк»', 'operation(a, b)'],
    ['Анонимная функция', 'anonymous function', '«без имени»', '(a, b) => a - b'],
    ['Область видимости', 'scope', '«скоуп»', '{ const x = 1; }'],
    ['Глобальная область', 'global scope', '«глобалка»', 'const city'],
    ['Блочная область', 'block scope', '«блок»', 'if (ok) { let x }'],
    ['Ошибка ссылки', 'ReferenceError', '«is not defined»', 'console.log(secret)'],
    ['Внешняя переменная', 'outer variable', '«снаружи»', 'let clicks = 0'],
    ['Состояние', 'state', '«стейт»', 'clicks++'],
    ['Затенение', 'shadowing', '«перекрыть имя»', 'const name внутри'],
  ],

  summary: [
    ['Стрелочная', 'arrow function', ['`const f = (a, b) => a + b;`', 'Одно выражение — возвращается само.', 'С `{ }` — нужен `return`.']],
    ['Формы', 'syntax', ['`() => …` — без параметров.', '`x => …` — один (скобки можно опустить).', '`(a, b) => …` — несколько.']],
    ['Функция — значение', 'callback', ['`sum` — функция, `sum(2, 3)` — её результат.', 'Передаём без скобок: `calc(10, 5, sum)`.', 'Внутри её вызывают: `operation(a, b)`.']],
    ['Область видимости', 'scope', ['Переменная живёт в своих `{ }`.', 'Изнутри видно наружу, снаружи внутрь — нет.', 'Нет переменной → ReferenceError, `typeof` → "undefined".']],
    ['Внешние переменные', 'outer scope', ['Функция видит и меняет внешние.', 'Состояние (счётчик) храним снаружи.', 'Одно имя внутри «закрывает» внешнее.']],
    ['Правила команды', 'style', ['Стрелки — для коротких функций и колбэков.', '`const` для функций в переменных.', 'Переменных снаружи всего — как можно меньше.']],
  ],
  exceptions: [
    '`(n) => { n * 2 }` вернёт `undefined` — с `{ }` нужен `return`.',
    'Стрелку в `const` нельзя вызвать выше её объявления.',
    '`a, b => …` без скобок — синтаксическая ошибка.',
    '`const` и `let` в `if { }` не видны после блока.',
    'Переменные функции исчезают после её завершения.',
    '`console.log(неизвестная)` — ReferenceError, а `typeof неизвестная` — `"undefined"`.',
    '`let x` внутри функции создаёт новую переменную, внешняя не меняется.',
    'Счётчик внутри функции сбрасывается при каждом вызове.',
    'Функция без скобок `f` — значение, `f()` — вызов.',
    'Колбэк передают без скобок: `calc(1, 2, sum)`, а не `calc(1, 2, sum())`.',
  ],
};
})();
