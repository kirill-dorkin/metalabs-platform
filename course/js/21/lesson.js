/* JavaScript #21. Модули: import и export */
(() => {
  const FILES = {
    'data.js': 'export const menu = [{ name: "Чай", price: 180 }];\nexport const CURRENCY = "сом";',
    'utils.js': 'export function formatPrice(price) {\n  return price + " сом";\n}\nexport const total = (items) =>\n  items.reduce((s, i) => s + i.price, 0);',
    'greet.js': 'export default function greet(name) {\n  return "Привет, " + name + "!";\n}',
  };
  const MAIN = 'import { menu, CURRENCY } from "./data.js";\nimport { formatPrice, total } from "./utils.js";\nimport greet from "./greet.js";\nimport * as utils from "./utils.js";\n\nconsole.log(greet("Айдай"));\nconsole.log(formatPrice(total(menu)));\nconsole.log(utils.total(menu), CURRENCY);';
  const LINKS = [
    { imp: 1, file: 'data.js', exp: [1, 2], say: '`import { menu, CURRENCY }` — именованный импорт: имена в фигурных скобках ДОЛЖНЫ совпадать с экспортом.', term: 'named import — именованный импорт' },
    { imp: 2, file: 'utils.js', exp: [1, 4], say: 'Из одного файла можно взять несколько функций сразу.', term: 'named export — именованный экспорт' },
    { imp: 3, file: 'greet.js', exp: 1, say: '`export default` — главное значение файла. Импорт БЕЗ скобок и под любым именем.', term: 'default export — экспорт по умолчанию' },
    { imp: 4, file: 'utils.js', exp: [1, 4], say: '`* as utils` — всё, что экспортирует файл, одним объектом: `utils.total`, `utils.formatPrice`.', term: 'namespace import — импорт всего модуля' },
    { imp: [6, 7, 8], file: null, exp: [], say: 'Дальше — обычный код. Каждый файл отвечает за своё: данные, форматирование, приветствие.', term: 'separation of concerns — разделение ответственности' },
  ];

  window.LESSON = {
    track: 'js', n: 21, title: 'Модули: import и export',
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
3. Во всех .js-файлах — только задание в комментариях. Код пишите под ним.
4. После каждого шага: Ctrl+S → обновить страницу → сверьте вывод с «Проверкой».

Что нужно сделать (10 шагов):
• export — данные, функции фильтров и корзины;
• export default — функция форматирования цены;
• import { … } — именованный импорт, as — переименование;
• import * as — весь модуль одним объектом;
• собрать отчёт по категориям в main.js.

В конце main.js письменно ответьте на 3 вопроса.
Если что-то забыли — презентация урока или шпаргалка SUMMARY.md в архиве.`,
    },

    cover: {
      h1: 'Код<br><span>по полочкам</span>',
      sub: 'Модули: каждый файл отвечает за своё. export — отдать наружу, import — взять из другого файла. Так устроен любой проект на React и Node.',
      pills: ['export', 'import { }', 'export default', 'as', '* as', 'type="module"', 'Live Server'],
      console: [['import { menu } from "./data.js"', 'menu', 'array'], ['import greet from "./greet.js"', 'greet', 'function'], ['greet("Айдай")', '"Привет, Айдай!"', 'string']],
      input: 'export function formatPrice(p) { … }',
      caption: 'модули',
    },
    end: {
      h1: 'Один файл —<br><em>одна задача.</em>',
      p: 'export отдаёт значение из файла, import забирает его в другой. Именованных экспортов сколько угодно, default — один. Модули работают только через сервер и script type="module".',
      tags: ['export const x', 'export function f', 'export default', 'import { x } from "./a.js"', 'import f from "./b.js"', 'import * as m'],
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
      main: {
        prompt: 'сработает?', cols: 4,
        items: [['import { menu } from "./data.js"', '✓ если есть export menu', 'boolean'], ['import { Menu } from "./data.js"', '✗ регистр не тот', 'error'], ['import anyName from "./greet.js"', '✓ default — любое имя', 'boolean'], ['import { greet } from "./greet.js"', '✗ greet — default', 'error'],
          ['import { menu } from "data.js"', '✗ нужен "./"', 'error'], ['<script src="main.js">', '✗ нужен type="module"', 'error'], ['file:///…/index.html', '✗ CORS — нужен сервер', 'error'], ['import { total as sum } …', '✓ переименовали', 'boolean']],
      },
    },

    slides: [
      { type: 'cover', section: 'Начало', minutes: 1, notes: 'Урок 21. Наш script.js разросся — в мини-проекте было 150+ строк. Сегодня раскладываем код по файлам. Внимание: модули НЕ работают при открытии файла двойным кликом — нужен Live Server. Проверьте, что он установлен у всех, ДО урока. План: 5 — разминка, 35 — теория, 30 — вместе, 15 — сами, 5 — шпаргалка.' },
      { type: 'quiz', tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>функции</em>', lead: 'Урок 6.', minutes: 2,
        code: 'function formatPrice(price) {\n  return price + " сом";\n}\nconsole.log(formatPrice(250));', question: 'Что выведется?', choices: ['250', '"250 сом"', '250 сом', 'undefined'], correct: 2,
        explain: 'Функция вернула строку «250 сом». А теперь представьте: эта функция нужна в 10 файлах. Копировать? Нет — импортировать.', notes: '' },
      { type: 'theory', tag: 'зачем', section: 'Зачем', title: 'Один файл — <em>одна задача</em>', lead: 'Большой script.js трудно читать, искать в нём и делить работу.', minutes: 3,
        code: '// было: всё в script.js (300 строк)\n\n// стало:\n// data.js      — данные: товары, категории\n// utils.js     — помощники: formatPrice, total\n// cart.js      — корзина: add, remove\n// render.js    — отрисовка\n// main.js      — собирает всё вместе',
        items: [['Модуль', 'Отдельный файл со своим кодом. Наружу видно только то, что он экспортирует.', 'module — модуль'], ['Порядок', 'Легко найти: цена форматируется в utils.js — и только там.', 'separation of concerns — разделение ответственности'], ['Команда', 'Двое работают в разных файлах — не мешают друг другу.', 'reuse — повторное использование']],
        notes: 'Аналогия: кухня ресторана. Повар на горячем, кондитер на десертах. Каждый знает свою зону, а официант (main.js) собирает заказ.' },
      { type: 'theory', tag: 'export', section: 'export', title: 'export — <em>отдать наружу</em>', lead: 'Без export функция или переменная видна только внутри своего файла.', minutes: 3,
        code: '// utils.js\nexport function formatPrice(price) {\n  return price + " сом";\n}\n\nexport const CURRENCY = "сом";\n\nfunction secret() { }   // без export — только внутри\n\n// greet.js — главное значение файла\nexport default function greet(name) {\n  return "Привет, " + name + "!";\n}',
        items: [['Именованный', '`export` перед `const` или `function`. Сколько угодно в одном файле.', 'named export — именованный экспорт'], ['По умолчанию', '`export default` — ОДИН на файл. Главная вещь модуля.', 'default export — экспорт по умолчанию'], ['Приватное', 'Без `export` — не видно снаружи. Это хорошо: меньше путаницы.', 'private — внутреннее']],
        notes: 'Правило в командах: если файл — это одна функция или компонент, используйте default. Набор помощников — именованные.' },
      { type: 'theory', tag: 'import', section: 'import', title: 'import — <em>взять из файла</em>', lead: 'Импорты — всегда в самом начале файла.', minutes: 3,
        code: '// main.js\nimport { formatPrice, CURRENCY } from "./utils.js";\nimport greet from "./greet.js";\n\nimport { formatPrice as fp } from "./utils.js";\nimport * as utils from "./utils.js";\n\nconsole.log(formatPrice(250));      // 250 сом\nconsole.log(greet("Айдай"));       // Привет, Айдай!\nconsole.log(utils.CURRENCY);        // сом',
        items: [['{ имена }', 'Именованные — в фигурных скобках, имена как при экспорте.', 'named import — именованный импорт'], ['Без скобок', 'Default — без скобок, имя придумываем сами.', 'default import — импорт по умолчанию'], ['as и * as', '`as` — переименовать. `* as m` — всё одним объектом.', 'alias · namespace — псевдоним · пространство имён']],
        notes: 'Путь начинается с ./ (эта же папка) и заканчивается .js — в браузере это обязательно.' },
      { type: 'mods', tag: 'карта', section: 'import', title: 'Кто откуда <em>берёт</em>', lead: 'Строка import в main.js ↔ export в своём файле.', minutes: 4, steps: LINKS.length, notes: 'На каждом шаге спрашивайте: «из какого файла это придёт? с фигурными скобками или без?»' },
      { type: 'theory', tag: 'запуск', section: 'Запуск', title: 'Как <em>запустить</em> модули', lead: 'Два условия — иначе ошибка в консоли.', minutes: 3, lang: 'html',
        code: '<!-- index.html -->\n<script type="module" src="main.js"></script>\n\n<!-- type="module":\n  — разрешает import / export\n  — работает как defer: ждёт HTML\n  — у каждого файла своя область видимости -->',
        items: [['type="module"', 'Без него `import` — SyntaxError: Cannot use import statement outside a module.', 'ES module — модуль'], ['Только через сервер', 'Двойной клик по index.html (file://) → ошибка CORS. Нужен Live Server.', 'CORS · local server'], ['Live Server', 'VS Code → правый клик по index.html → Open with Live Server. Адрес 127.0.0.1:5500.', 'Live Server — расширение VS Code']],
        notes: 'Покажите ошибку вживую: откройте двойным кликом — красный CORS. Потом Live Server — всё работает.' },
      { type: 'quiz', tag: 'проверка', section: 'Запуск', title: 'default или <em>нет</em>?', lead: 'Файл и импорт.', minutes: 2,
        code: '// greet.js\nexport default function greet(name) {\n  return "Привет, " + name;\n}\n\n// main.js\nimport hello from "./greet.js";\nconsole.log(hello("Эмир"));', question: 'Что выведется?', choices: ['SyntaxError: нет hello', 'Привет, Эмир', 'undefined', 'hello is not a function'], correct: 1,
        explain: 'Default импортируется под ЛЮБЫМ именем — `hello` указывает на ту же функцию `greet`. С именованным так нельзя.', notes: '' },
      { type: 'guess', tag: 'игра', section: 'Закрепление', title: 'Сработает <em>или нет</em>?', lead: 'Ученик отвечает — кликните по карточке.', minutes: 4, notes: 'Главные: default в фигурных — ошибка; без ./ — ошибка; file:// — CORS.' },
      { type: 'bugs', tag: 'отладка', section: 'Ошибки', title: 'Почему <em>не так</em>?', lead: 'Сначала группа объясняет причину. Потом откройте исправление.', minutes: 4, notes: 'Именно эти ошибки будут у половины группы на практике.' },
      { type: 'practice', practice: 'joint', tag: 'вместе', section: 'Практика', title: 'Вместе: <em>кофейня по файлам</em>', lead: 'Четыре файла: данные, помощники, приветствие и main.js.', minutes: 30, notes: 'Сценарий — teacher/JOINT-GUIDE.md. Сначала все запускают Live Server!' },
      { type: 'practice', practice: 'solo', tag: 'сами', section: 'Практика', title: 'Самостоятельно: <em>калькулятор по модулям</em>', lead: 'math.js с операциями, format.js с default-экспортом.', minutes: 15, notes: 'Спрашивайте: «именованный или default? с какими скобками импортировать?»' },
      { type: 'glossary', tag: 'словарь', section: 'Итог', title: 'Словарь <em>разработчика</em>', lead: 'Как это называют в документации, на собеседованиях и в команде.', minutes: 3, notes: 'Вы говорите русский термин — группа хором английский.' },
      { type: 'summary', part: 'concepts', tag: 'шпаргалка 1/2', section: 'Итог', title: 'Шпаргалка: <em>главное</em>', lead: 'Весь урок на одном экране.', minutes: 3, notes: 'Пусть сфотографируют или скачают.' },
      { type: 'summary', part: 'exceptions', tag: 'шпаргалка 2/2', section: 'Итог', title: 'Шпаргалка: <em>ловушки</em>', lead: 'Именно эти случаи дают ошибки в домашке.', minutes: 2, notes: 'Спросите 2–3 пункта: «почему так?»' },
      { type: 'end', section: 'Итог', minutes: 1, notes: 'Домашнее задание: каталог по файлам. Напомните: запуск только через Live Server.' },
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
      { title: 'import — ошибка', problem: 'Хотели подключить функции из других файлов, а браузер пишет «Cannot use import statement outside a module».', ask: 'Чего не хватает тегу script?', task: 'Подключить функции из других файлов.', got: 'Cannot use import statement outside a module.', bad: '<script src="main.js"></script>\n// SyntaxError: Cannot use import\n// statement outside a module', good: '<script type="module" src="main.js"></script>', why: 'Браузер понимает `import` только в скриптах-модулях.' },
      { title: 'Модули заблокированы', problem: 'Открыли сайт с модулями, а браузер пишет «blocked by CORS policy».', ask: 'Как нужно открывать такой сайт?', task: 'Открыть сайт с модулями.', got: 'Access … blocked by CORS policy.', bad: 'file:///Users/.../index.html\n// Access ... blocked by CORS policy', good: 'Open with Live Server\nhttp://127.0.0.1:5500/index.html', why: 'Модули загружаются только по http. Нужен локальный сервер.' },
      { title: 'Модуль не нашёлся', problem: 'Хотели подключить меню из data.js, а браузер пишет «Failed to resolve module specifier».', ask: 'Что не так в пути?', task: 'Подключить меню из data.js.', got: 'Failed to resolve module specifier.', bad: 'import { menu } from "data.js";\n// Failed to resolve module specifier', good: 'import { menu } from "./data.js";', why: 'Без `./` браузер думает, что это пакет из npm. Свой файл — всегда `./` и `.js`.' },
      { title: 'greet не нашлась', problem: 'Хотели подключить функцию greet, а браузер пишет, что такого экспорта нет.', ask: 'Как импортируют default?', task: 'Подключить функцию greet.', got: 'does not provide an export named \'greet\'.', bad: '// greet.js: export default function greet…\nimport { greet } from "./greet.js";\n// SyntaxError: does not provide\n// an export named \'greet\'', good: 'import greet from "./greet.js";', why: 'Default импортируется БЕЗ фигурных скобок.' },
      { title: 'total не нашлась', problem: 'Хотели подключить total из utils.js, а при импорте ошибка.', ask: 'Что забыли в utils.js?', task: 'Подключить total из utils.js.', got: 'SyntaxError при импорте.', bad: '// utils.js\nfunction total(items) { … }\n\n// main.js\nimport { total } from "./utils.js";\n// SyntaxError', good: '// utils.js\nexport function total(items) { … }', why: 'Без `export` функция видна только внутри своего файла.' },
      { title: 'Функция не нашлась', problem: 'Хотели подключить formatPrice, а браузер пишет, что экспорта formatprice нет.', ask: 'Что не так в имени?', task: 'Подключить formatPrice.', got: 'does not provide an export named \'formatprice\'.', bad: 'import { formatprice } from "./utils.js";\n// does not provide an export\n// named \'formatprice\'', good: 'import { formatPrice } from "./utils.js";', why: 'Имена именованных импортов должны совпадать точно, с учётом регистра.' },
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
