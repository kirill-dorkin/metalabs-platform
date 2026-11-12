/* JavaScript #21. Модули: import и export */
(() => {
  const FILES = {
    'data.js': 'export const menu = [{ name: "Чай", price: 180 }];\nexport const CURRENCY = "сом";',
    'utils.js': 'export function formatPrice(price) {\n  return price + " сом";\n}\nexport const total = (items) =>\n  items.reduce((s, i) => s + i.price, 0);',
    'greet.js': 'export default function greet(name) {\n  return "Привет, " + name + "!";\n}',
  };
  const MAIN = 'import { menu, CURRENCY } from "./data.js";\nimport { formatPrice, total } from "./utils.js";\nimport greet from "./greet.js";\nimport * as utils from "./utils.js";\n\nconsole.log(greet("Айдай"));\nconsole.log(formatPrice(total(menu)));\nconsole.log(utils.total(menu), CURRENCY);';
  const LINKS = [
    { imp: 1, file: 'data.js', exp: [1, 2], say: '`import { menu, CURRENCY }` — берём обычные экспорты из data.js. Имена в фигурных скобках — точно как в `export`.', term: 'named import — именованный импорт' },
    { imp: 2, file: 'utils.js', exp: [1, 4], say: 'Из одного файла можно взять несколько функций сразу — через запятую.', term: 'named export — именованный экспорт' },
    { imp: 3, file: 'greet.js', exp: 1, say: '`export default` — главное значение файла. Его берут без фигурных скобок и под любым именем.', term: 'default export — экспорт по умолчанию' },
    { imp: 4, file: 'utils.js', exp: [1, 4], say: '`* as utils` — всё, что отдаёт файл, одним объектом: `utils.total`, `utils.formatPrice`.', term: 'namespace import — импорт всего модуля' },
    { imp: [6, 7, 8], file: null, exp: [], say: 'Дальше — обычный код. Каждый файл отвечает за своё: данные, форматирование, приветствие.', term: 'separation of concerns — разделение ответственности' },
  ];

  window.LESSON = {
    track: 'js', n: 21, title: 'Модули: import и export', standard: 2,
    methods: ['export', 'import', 'export default', 'import * as'],
    materials: {
      joint: { title: 'Вместе: кофейня по файлам', files: ['main.js', 'data.js', 'utils.js', 'greet.js', 'index.html'] },
      solo: { title: 'Самостоятельно: калькулятор по модулям', files: ['main.js', 'math.js', 'format.js', 'index.html'] },
      homework: { title: 'Домашнее задание: каталог по файлам', files: ['main.js', 'products.js', 'filters.js', 'cart.js', 'format.js', 'index.html'] },
    },
    platform: {
      homework: `«Каталог по файлам»

Раскладываем магазин настольных игр и книг по модулям: данные в одном файле, фильтры в другом, корзина в третьем, форматирование цены — в четвёртом. main.js только импортирует и собирает.

Как делать:
1. Скачайте homework.zip и распакуйте.
2. Откройте папку в VS Code. Запуск — только через Live Server: правый клик по index.html → Open with Live Server. Консоль: F12 → Console.
3. Все 10 шагов — в main.js. В каждом шаге:
   «Что:» — что сделать и в каком файле;
   «Проверка:» — что должно появиться в консоли.
   В шагах 1–5 есть «Как:» — заготовка строки, вместо ___ впишите своё.
   В шагах 6–10 заготовки нет, только подсказка — пишете сами.
4. После каждого шага: Ctrl+S → обновить страницу → сверьте вывод с «Проверкой».

Что нужно сделать (10 шагов):
• export — данные, функции фильтров и корзины;
• export default — функция форматирования цены;
• import { … } — именованный импорт, as — переименование;
• import * as — весь модуль одним объектом;
• собрать отчёт по категориям в main.js.

В конце main.js письменно ответьте на 3 вопроса и сделайте «Своё задание».
Если что-то забыли — презентация урока или шпаргалка SUMMARY.md в архиве.`,
    },

    cover: {
      h1: 'Модули:<br><span>import и export</span>',
      sub: 'Большой script.js делим на файлы: каждый файл отвечает за своё. Так устроен любой проект на React и Node.',
      goals: [
        ['Отдать функцию или переменную из файла через `export`', 'export'],
        ['Взять её в другом файле через `import` — в фигурных скобках и без них', 'import'],
        ['Переименовать импорт через `as` и взять весь файл через `* as`', 'map'],
        ['Запустить проект с модулями: `type="module"` и Live Server', 'launch'],
      ],
    },
    end: {
      next: 'асинхронность — setTimeout, Promise и async/await: код, который ждёт.',
    },

    views: {
      // Карта модулей: строка import в main.js ↔ export в своём файле
      mods(s, st, h) {
        const i = Math.max(0, Math.min(st.step || 0, LINKS.length - 1)), t = LINKS[i];
        const side = Object.keys(FILES).map((f) => '<div class="md-file ' + (t.file === f ? 'on' : '') + '" style="flex:' + (FILES[f].split('\n').length + 2) + ' 1 0">' + h.codeWindow(FILES[f], { caption: f, active: t.file === f ? [].concat(t.exp) : [] }) + '</div>').join('');
        return '<div class="md-wrap"><div class="md-side">' + side + '</div><div class="md-main"><div class="pane-heading"><span>main.js</span><span>ШАГ ' + (i + 1) + ' / ' + LINKS.length + '</span></div>'
          + h.codeWindow(MAIN, { caption: 'main.js', active: [].concat(t.imp) }) + '<div class="mem-step">' + h.rich(t.say) + h.term(t.term) + '</div>' + h.stepButtons(i, LINKS.length) + '</div></div>';
      },
    },

    guess: {
      // думаем ДО объяснения: у каждой карточки вопрос и пояснение «почему»
      exp: {
        prompt: 'видно снаружи?', cols: 2,
        items: [
          ['// utils.js\nexport const CURRENCY = "сом";', "", "", 'Увидит ли `CURRENCY` другой файл?', ""],
          ['// utils.js\nconst secret = 42;', "", "", 'Увидит ли `secret` другой файл?', ""],
          ['// utils.js\nexport function formatPrice(p) { … }', "", "", 'Можно ли взять `formatPrice` в main.js?', ""],
          ['// greet.js\nexport default function greet() { … }', "", "", 'Что значит `default`?', ""],
        ],
      },
      imp: {
        prompt: 'сработает?', cols: 2,
        items: [
          ['// utils.js: export function total\nimport { total } from "./utils.js";', "", "", 'Сработает ли импорт?', ""],
          ['// utils.js: export function total\nimport { Total } from "./utils.js";', "", "", 'Сработает ли импорт?', ""],
          ['// greet.js: export default greet\nimport hello from "./greet.js";', "", "", 'Сработает ли импорт?', ""],
          ['// greet.js: export default greet\nimport { greet } from "./greet.js";', "", "", 'Сработает ли импорт?', ""],
        ],
      },
    },

    slides: [
      { self: "", type: 'cover', section: 'Начало', minutes: 1, notes: "" },
      { self: "", type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>функции</em>', lead: 'Урок 6.', minutes: 2,
        code: 'function formatPrice(price) {\n  return price + " сом";\n}\nconsole.log(formatPrice(250));', question: 'Что выведется?', choices: ['250', '"250 сом"', '250 сом', 'undefined'], correct: -1,
        explain: "", notes: "" },
      { self: "", type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>распаковку</em>', lead: 'Урок 20 и урок 12: распаковка в скобках и map.', minutes: 2,
        code: 'const menu = [{ name: "Чай" }, { name: "Кофе" }];\nconst names = menu.map(({ name }) => name);\nconsole.log(names.join(" | "));', question: 'Что выведется?', choices: ['Чай | Кофе', 'Чай,Кофе', '[object Object]', 'name | name'], correct: -1,
        explain: "", notes: "" },
      { self: "", focus: [[1, 1], [3, 8], null], type: 'theory', tag: 'зачем', section: 'Зачем', title: 'Один файл — <em>одна задача</em>', lead: 'Большой script.js трудно читать, искать в нём и делить работу.', minutes: 3,
        code: '// было: всё в script.js (300 строк)\n\n// стало:\n// data.js      — данные: товары, категории\n// utils.js     — помощники: formatPrice, total\n// cart.js      — корзина: add, remove\n// render.js    — отрисовка\n// main.js      — собирает всё вместе',
        items: [['Было: один файл', 'Весь код в одном script.js. Чем он длиннее, тем труднее в нём что-то найти.'], ['Стало: модули', 'Модуль — отдельный файл со своей задачей: данные, помощники, корзина. `main.js` собирает их вместе.', 'module — модуль'], ['Что это даёт', 'Легко найти нужное: цена оформляется только в utils.js. И двое могут работать в разных файлах, не мешая друг другу.', 'separation of concerns — у каждого файла своя задача']],
        notes: "" },
      { self: "", type: 'guess', demo: 'exp', tag: 'как думаете', section: 'export', title: "Как думаете: <em>что видно снаружи?</em>", lead: "Эту запись ещё не объясняли. Скажите свой вариант — потом откроем ответ и разберём почему.", minutes: 2, notes: "" },
      { self: "", id: 'export', focus: [[1, 5], [8, 10], [7, 7]], type: 'theory', tag: 'export', section: 'export', title: 'export — <em>отдать наружу</em>', lead: 'Без export функция или переменная видна только внутри своего файла.', minutes: 3,
        code: [['utils.js', 'export function formatPrice(price) {\n  return price + " сом";\n}\n\nexport const CURRENCY = "сом";\n\nfunction secret() { }   // без export — только внутри'], ['greet.js', 'export default function greet(name) {\n  return "Привет, " + name + "!";\n}']],
        items: [['Обычный export', 'Слово `export` перед `const` или `function` отдаёт их наружу. Таких в файле может быть сколько угодно.', 'named export — именованный экспорт'], ['export default', 'Главное значение файла. В файле оно только одно.', 'default export — экспорт по умолчанию'], ['Без export', 'Функция `secret` видна только внутри utils.js. Другой файл её взять не сможет.', 'private — внутреннее']],
        notes: "" },
      { self: "", type: 'try', tag: 'пропуски', section: 'export', title: "Заполните пропуски: <em>отдать наружу</em>", lead: 'Скажите, что вписать вместо каждого ___. Потом откроем решение.', minutes: 2,
        code: [['main.js', 'import { formatPrice, CURRENCY } from "./utils.js";']], file: 'utils.js', task: "`main.js` хочет взять `formatPrice` и `CURRENCY`. Что дописать в utils.js перед функцией и перед константой?",
        how: "___ function formatPrice(price) {\n  return price + \" сом\";\n}\n___ const CURRENCY = \"сом\";", answer: "", lines: [["export function formatPrice", "отдаёт функцию наружу — теперь её можно взять в другом файле."], ["export const CURRENCY", "так же отдаёт наружу константу."], ["import { formatPrice, CURRENCY }", "теперь этот импорт в main.js сработает. Без `export` браузер выдал бы ошибку: брать нечего."]], notes: "" },
      { self: "", type: 'guess', demo: 'imp', tag: 'как думаете', section: 'import', title: "Как думаете: <em>сработает импорт?</em>", lead: "В первой строке — что написано в файле. Во второй — как это берут. Сначала свой вариант, потом ответ.", minutes: 2, notes: "" },
      { self: "", id: 'import', focus: [[1, 1], [2, 2], [4, 9]], type: 'theory', tag: 'import', section: 'import', title: 'import — <em>взять из файла</em>', lead: 'Импорты — всегда в самом начале файла.', minutes: 3,
        file: 'main.js', code: 'import { formatPrice, CURRENCY } from "./utils.js";\nimport greet from "./greet.js";\n\nimport { formatPrice as fp } from "./utils.js";\nimport * as utils from "./utils.js";\n\nconsole.log(formatPrice(250));      // 250 сом\nconsole.log(greet("Айдай"));       // Привет, Айдай!\nconsole.log(utils.CURRENCY);        // сом',
        items: [['В фигурных скобках', '`import { formatPrice, CURRENCY }` — берём обычные экспорты. Имена — точно как в `export`.', 'named import — именованный импорт'], ['Без скобок', '`import greet from …` — так берут `default`. Имя можно придумать любое.', 'default import — импорт по умолчанию'], ['as и * as', '`formatPrice as fp` — взять под другим именем. `* as utils` — взять всё из файла одним объектом: `utils.CURRENCY`.', 'alias — другое имя']],
        notes: "" },
      { self: "", type: 'try', tag: 'пропуски', section: 'import', title: "Заполните пропуски: <em>взять из файла</em>", lead: 'Скажите, что вписать вместо каждого ___. Потом откроем решение.', minutes: 2,
        code: [['utils.js', 'export function formatPrice(price) {\n  return price + " сом";\n}'], ['greet.js', 'export default function greet(name) {\n  return "Привет, " + name + "!";\n}']], file: 'main.js', task: "В `main.js` возьмите `formatPrice` из utils.js и `greet` из greet.js. Что вписать вместо пропусков — со скобками или без?",
        how: "import ___ from \"./utils.js\";\nimport ___ from \"./greet.js\";\n\nconsole.log(greet(\"Айдай\"), formatPrice(250));", answer: "", expect: ["Привет, Айдай! 250 сом"], answerNotes: "import { formatPrice } from \"./utils.js\"; // export → { }\nimport greet from \"./greet.js\";            // default\n\nconsole.log(greet(\"Айдай\"), formatPrice(250));", notes: "" },
      { self: "", id: 'map', type: 'mods', tag: 'карта', section: 'import', title: 'Кто откуда <em>берёт</em>', lead: 'Строка import в main.js ↔ export в своём файле.', minutes: 4, steps: LINKS.length, notes: "" },
      { self: "", type: 'try', tag: 'пропуски', section: 'import', title: "Заполните пропуски: <em>as и * as</em>", lead: 'Скажите, что вписать вместо каждого ___. Потом откроем решение.', minutes: 2,
        code: [['utils.js', 'export function total(items) { … }\nexport function formatPrice(price) { … }']], file: 'main.js', task: "Первая строка: возьмите `total` под именем `sum`. Вторая: возьмите всё из utils.js одним объектом `utils`.",
        how: "import { total ___ sum } from \"./utils.js\";\nimport ___ utils from \"./utils.js\";", answer: "", lines: [["{ total as sum }", "берём `total`, но в main.js он будет называться `sum`."], ["* as utils", "берём всё, что отдаёт utils.js, одним объектом `utils`."], ["utils.formatPrice(250)", "так потом вызывают функции из этого объекта."]], notes: "" },
      { self: "", id: 'launch', focus: [[1, 1], [3, 4], [6, 7]], type: 'theory', tag: 'запуск', section: 'Запуск', title: 'Как <em>запустить</em> модули', lead: 'Два условия — иначе ошибка в консоли.', minutes: 4, lang: 'html',
        file: 'index.html', code: '<script type="module" src="main.js"></script>\n\n<!-- двойной клик по index.html:\n     file:///…/index.html → ошибка CORS -->\n\n<!-- Live Server: правый клик → Open with Live Server\n     http://127.0.0.1:5500/index.html → работает -->',
        items: [['type="module"', 'Пишется в теге script. Без него браузер не понимает `import` и пишет ошибку «Cannot use import statement outside a module».', 'ES module — модуль'], ['Только через сервер', 'Двойной клик по index.html не работает: браузер блокирует модули (ошибка CORS).', 'local server — локальный сервер'], ['Live Server', 'В VS Code: правый клик по index.html → Open with Live Server. Страница откроется по адресу 127.0.0.1:5500.', 'Live Server — расширение VS Code']],
        notes: "" },
      { self: "", type: 'quiz', vote: true, tag: 'проверка', section: 'Запуск', title: 'default или <em>нет</em>?', lead: 'В файле функция называется greet, а берут её под именем hello.', minutes: 2,
        code: [['greet.js', 'export default function greet(name) {\n  return "Привет, " + name;\n}'], ['main.js', 'import hello from "./greet.js";\nconsole.log(hello("Эмир"));']], question: 'Что выведется?', choices: ['SyntaxError: нет hello', 'Привет, Эмир', 'undefined', 'hello is not a function'], correct: -1,
        explain: "", notes: "" },
      { self: "", type: 'bugs', tag: 'отладка', section: 'Ошибки', title: 'Почему <em>не так</em>?', lead: 'Сначала группа объясняет причину. Потом откройте исправление.', minutes: 4, notes: "" },
      { self: "", type: 'practice', practice: 'joint', tag: 'вместе', section: 'Практика', title: 'Вместе: <em>кофейня по файлам</em>', lead: 'Пишет преподаватель, вы подсказываете: в каком файле пишем, что пишем и что выведет консоль.', minutes: 20, notes: "" },
      { self: "", type: 'end', section: 'Итог', minutes: 5, notes: "" },
      { self: "", type: 'summary', part: 'concepts', tag: 'шпаргалка', section: 'Итог', title: 'Шпаргалка: <em>главное</em>', lead: 'Весь урок на одном экране.', minutes: 1, notes: "" },
      { self: "", type: 'practice', practice: 'solo', tag: 'сами', section: 'Практика', title: 'Самостоятельно: <em>калькулятор по модулям</em>', lead: 'math.js с операциями, format.js с default-экспортом.', minutes: 20, notes: "" },
    ],

    practice: {
      joint: {
        title: 'Кофейня по файлам', files: 'index.html · main.js · data.js · utils.js · greet.js',
        tasks: [
          ['Меню', 'export const menu', 'НОВОЕ'],
          ['Цена', 'export function', 'НОВОЕ'],
          ['Сумма', 'total(menu)', 'урок 12: reduce'],
          ['Строки меню', 'два импорта', 'map + join'],
          ['Приветствие', 'export default', 'НОВОЕ'],
          ['Переименовать', 'as', 'НОВОЕ'],
          ['Весь модуль', '* as utils', 'НОВОЕ'],
          ['Валюта', 'export const', 'константа'],
        ],
      },
      solo: {
        title: 'Калькулятор по модулям', files: 'index.html · main.js · math.js · format.js',
        tasks: [
          ['Сложение', 'export function add', 'именованный'],
          ['Умножение', 'multiply', 'именованный'],
          ['Вычитание', 'as minus', 'переименование'],
          ['Константа', 'export const PI', 'значение'],
          ['Деньги', 'export default', 'default'],
          ['Всё сразу', '* as math', 'namespace'],
          ['Что внутри', 'Object.keys', 'урок 11'],
          ['Вместе', 'money(multiply())', 'два модуля'],
        ],
      },
    },

    bugs: [
      { title: 'import — ошибка', problem: 'Хотели подключить функции из других файлов, а браузер пишет «Cannot use import statement outside a module».', ask: 'Чего не хватает тегу script?', task: 'Подключить функции из других файлов.', got: 'Cannot use import statement outside a module.', file: 'index.html', lang: 'html', bad: '<script src="main.js"></script>\n<!-- SyntaxError: Cannot use import\n     statement outside a module -->', good: "", why: "", lint: { parse: false } },
      { title: 'Модули заблокированы', problem: 'Открыли сайт с модулями, а браузер пишет «blocked by CORS policy».', ask: 'Как нужно открывать такой сайт?', task: 'Открыть сайт с модулями.', got: 'Access … blocked by CORS policy.', file: 'адресная строка', bad: 'file:///Users/.../index.html\n// Access ... blocked by CORS policy', good: "", why: "", lint: { parse: false } },
      { title: 'Модуль не нашёлся', problem: 'Хотели подключить меню из data.js, а браузер пишет «Failed to resolve module specifier».', ask: 'Что не так в пути?', task: 'Подключить меню из data.js.', got: 'Failed to resolve module specifier.', file: 'main.js', bad: 'import { menu } from "data.js";\n// Failed to resolve module specifier', good: "", why: "" },
      { title: 'greet не нашлась', problem: 'Хотели подключить функцию greet, а браузер пишет, что такого экспорта нет.', ask: 'Как импортируют default?', task: 'Подключить функцию greet.', got: 'does not provide an export named \'greet\'.', bad: [['greet.js', 'export default function greet(name) { … }'], ['main.js', 'import { greet } from "./greet.js";\n// SyntaxError: does not provide\n// an export named \'greet\'']], good: "", why: "" },
      { title: 'total не нашлась', problem: 'Хотели подключить total из utils.js, а при импорте ошибка.', ask: 'Что забыли в utils.js?', task: 'Подключить total из utils.js.', got: 'SyntaxError при импорте.', bad: [['utils.js', 'function total(items) { … }'], ['main.js', 'import { total } from "./utils.js";\n// SyntaxError']], good: "", why: "" },
      { title: 'Функция не нашлась', problem: 'Хотели подключить formatPrice, а браузер пишет, что экспорта formatprice нет.', ask: 'Что не так в имени?', task: 'Подключить formatPrice.', got: 'does not provide an export named \'formatprice\'.', file: 'main.js', bad: 'import { formatprice } from "./utils.js";\n// does not provide an export\n// named \'formatprice\'', good: "", why: "" },
    ],

    glossary: [
      ['Модуль', 'module', '«модуль»', 'utils.js'],
      ['Экспорт', 'export', '«экспорт»', 'export const x'],
      ['Импорт', 'import', '«импорт»', 'import { x } from "./a.js"'],
      ['Именованный экспорт', 'named export', '«именованный»', 'export function f'],
      ['Экспорт по умолчанию', 'default export', '«дефолтный»', 'export default f'],
      ['Псевдоним', 'alias', '«алиас», «as»', '{ total as sum }'],
      ['Импорт всего модуля', 'namespace import', '«неймспейс»', 'import * as m'],
      ['Путь к модулю', 'module specifier', '«путь»', '"./data.js"'],
      ['Скрипт-модуль', 'ES module', '«ES-модуль», «ESM»', 'type="module"'],
      ['Локальный сервер', 'local server', '«локальный сервер»', 'Live Server'],
      ['Политика CORS', 'CORS', '«корс»', 'file:// → ошибка'],
      ['Разделение ответственности', 'separation of concerns', '«каждый файл — своё»', 'data / utils / main'],
      ['Повторное использование', 'reuse', '«переиспользовать»', 'formatPrice везде'],
      ['Точка входа', 'entry point', '«энтри поинт»', 'main.js'],
    ],

    summary: [
      ['Модуль', 'module', ['Отдельный файл со своим кодом.', 'Наружу — только то, что с `export`.', 'Один файл — одна задача.']],
      ['export', 'named', ['`export const x = 1`.', '`export function f() {}`.', 'Сколько угодно в файле.']],
      ['export default', 'default', ['`export default function f() {}`.', 'Один на файл.', 'Главное значение модуля.']],
      ['import', 'import', ['`import { a, b } from "./x.js"` — именованные.', '`import f from "./y.js"` — default, любое имя.', 'Всегда в начале файла.']],
      ['as и * as', 'alias', ['`{ total as sum }` — переименовать.', '`import * as m` — всё одним объектом.', '`m.total(…)`.']],
      ['Запуск', 'type="module"', ['`<script type="module" src="main.js">`.', 'Только через сервер — Live Server.', 'Путь: `./` и `.js` обязательно.']],
    ],
    exceptions: [
      'Без `type="module"` — SyntaxError на первом `import`.',
      'Двойной клик по index.html → ошибка CORS. Нужен Live Server.',
      'Путь без `./` — браузер ищет пакет и падает.',
      'Default — без фигурных скобок, именованный — в скобках.',
      'Имя именованного импорта — точно как в экспорте, с регистром.',
      '`export default` — только один на файл.',
      'Импорты — в начале файла, не внутри if и функций.',
      'Переменные модуля не видны в консоли: каждый модуль — своя область.',
      '`import * as m` — ключи объекта m отсортированы по алфавиту.',
      'Модуль выполняется один раз, даже если его импортируют несколько файлов.',
    ],
  };
})();
