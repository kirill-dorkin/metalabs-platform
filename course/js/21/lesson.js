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
      joint: { title: 'Практика: кофейня по файлам', files: ['main.js', 'data.js', 'utils.js', 'greet.js', 'index.html'] },
      solo: { title: 'Дополнительно: калькулятор по модулям', files: ['main.js', 'math.js', 'format.js', 'index.html'] },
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
        ['Отдать функцию или переменную из файла через `export`', 'export', "`export` отдаёт функцию из файла, `export default` главное значение"],
        ['Взять функцию из другого файла через `import`', 'import', "Обычный экспорт берут в `{ }`, default берут без скобок"],
        ['Взять импорт под другим именем', 'map', "`as` даёт импорту другое имя, `* as` берёт весь файл"],
        ['Запустить проект с модулями', 'launch', "Модулям нужен `type=\"module\"` и запуск через Live Server"],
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
          ['// utils.js\nexport const CURRENCY = "сом";', 'да', 'boolean', 'Увидит ли `CURRENCY` другой файл?', 'Перед `const` стоит `export` — значение отдано наружу, его можно взять в другом файле.'],
          ['// utils.js\nconst secret = 42;', 'нет', 'error', 'Увидит ли `secret` другой файл?', 'Без `export` переменная видна только внутри своего файла.'],
          ['// utils.js\nexport function formatPrice(p) { … }', 'да', 'boolean', 'Можно ли взять `formatPrice` в main.js?', '`export` ставят и перед функцией — после этого её можно взять в другом файле.'],
          ['// greet.js\nexport default function greet() { … }', 'главное в файле', 'string', 'Что значит `default`?', '`export default` — главное, что отдаёт файл. Такой экспорт в файле только один.'],
        ],
      },
      imp: {
        prompt: 'сработает?', cols: 2,
        items: [
          ['// utils.js: export function total\nimport { total } from "./utils.js";', 'сработает', 'boolean', 'Сработает ли импорт?', 'Имя в фигурных скобках совпадает с именем в `export` — всё верно.'],
          ['// utils.js: export function total\nimport { Total } from "./utils.js";', 'ошибка', 'error', 'Сработает ли импорт?', 'Имя должно совпадать точно, с большими и маленькими буквами: `total`, а не `Total`.'],
          ['// greet.js: export default greet\nimport hello from "./greet.js";', 'сработает', 'boolean', 'Сработает ли импорт?', '`default` берут без скобок и под любым именем: `hello` — это та же функция `greet`.'],
          ['// greet.js: export default greet\nimport { greet } from "./greet.js";', 'ошибка', 'error', 'Сработает ли импорт?', '`default` берут без фигурных скобок. В скобках браузер ищет обычный `export greet` — а его нет.'],
        ],
      },
    },

    // «Без кода» (шаблон движка scene, docs/STANDARD.md §2.6.2): переведён со своего вида 27.11
    scene: { main: { steps: [{ art: 'houses', names: ['cart.js', 'utils.js', 'main.js'], label: 'Цеха кухни', say: 'На кухне каждый за своё: один режет, другой жарит, третий подаёт. Так и файлы-модули.' }, { art: 'board', screen: true, title: 'utils.js', rows: [['export', 'total'], ['export', 'format']], label: 'Что отдаёт файл', say: 'Файл отдаёт наружу только то, что пометил export. Остальное остаётся внутри.' }, { art: 'editor', label: 'JavaScript', ok: true, lines: ['import { total }', '  from "./utils.js";'], bad: [2, 7, 19], tip: 'взяли с полки', say: 'Нужное берут из другого файла через import, как книгу с полки: не переписывают от руки.' }], sum: 'Модуль это файл со своей задачей: export отдаёт, import берёт.', term: 'module — модуль' } },

    slides: [
      { self: "Тема урока — модули: как разложить код по файлам и связать файлы между собой.\n\nНа обложке — что вы сможете после урока. В конце вернётесь к этому списку и проверите себя.\n\nВажно: проект с модулями не открывается двойным кликом по index.html. Нужен Live Server в VS Code — поставьте его заранее.", type: 'cover', section: 'Начало', minutes: 1, notes: "Прочитайте вслух 4 пункта «вы сможете». Проверьте ДО урока, что Live Server установлен: модули не работают при открытии файла двойным кликом." },
      { self: "Разминка по уроку 6: функция получает цену и возвращает строку. `250 + \" сом\"` — число склеилось со строкой, получилось «250 сом».\n\nА если эта функция нужна в десяти файлах? Копировать её не нужно — сегодня научимся брать её из одного файла.", type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>функции</em>', lead: 'Урок 6.', minutes: 2,
        code: 'function formatPrice(price) {\n  return price + " сом";\n}\nconsole.log(formatPrice(250));', question: 'Что выведется?', choices: ['250', '"250 сом"', '250 сом', 'undefined'], correct: 2,
        explain: 'Функция вернула строку «250 сом». А если эта функция нужна в 10 файлах? Копировать не будем — сегодня научимся брать её из одного файла.', notes: "Голосование с устройств (кнопка на слайде). 30–70% верных — минута обсудить с соседом и переголосовать." },
      { self: "Разминка по прошлому уроку: в скобках стрелки `({ name })` сразу достаём свойство `name` из каждого объекта. `map` собирает имена в массив, `join` склеивает их в строку.\n\nТакая строка сегодня понадобится в практике.", type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>распаковку</em>', lead: 'Урок 20 и урок 12: скобки стрелки и map.', minutes: 2,
        code: 'const menu = [{ name: "Чай" }, { name: "Кофе" }];\nconst names = menu.map(({ name }) => name);\nconsole.log(names.join(" | "));', question: 'Что выведется?', choices: ['Чай | Кофе', 'Чай,Кофе', '[object Object]', 'name | name'], correct: 0,
        explain: "`({ name })` достаёт из каждого объекта свойство `name`. `map` собрал массив `[\"Чай\", \"Кофе\"]`, а `join(\" | \")` склеил его в строку.", notes: "Если ошиблись — напомните: фигурные скобки в параметре стрелки — это распаковка из прошлого урока." },

      // ── без кода
      { self: "Прежде чем писать код — две картинки из жизни. На большой кухне работают по цехам: один режет, другой жарит, третий подаёт — каждый за своё.\n\nВ библиотеке книгу не переписывают от руки — берут с нужной полки. Так и файлы кода: один отдаёт, другой берёт.\n\nЛистайте шаги кнопкой «Следующий шаг».", type: 'scene', demo: 'main', id: 'life', tag: 'без кода', section: 'Идея', title: 'Модуль: <em>цеха и библиотека</em>', lead: 'Каждый файл — за своё.', minutes: 2, notes: 'Без кода. Спросите: «что будет, если весь ресторан — один повар?» Медленно и всё в одном месте — как один огромный файл.' },

      { self: "Зачем нужны модули. Когда весь код лежит в одном script.js на 300 строк, в нём трудно что-то найти и нельзя работать вдвоём.\n\nМодуль — это отдельный файл со своей задачей: в одном данные, в другом функции-помощники, в третьем корзина. А main.js только собирает всё вместе.", focus: [[1, 1], [3, 8], null], type: 'theory', tag: 'зачем', section: 'Зачем', title: 'Один файл — <em>одна задача</em>', lead: 'Большой script.js трудно читать, искать в нём и делить работу.', minutes: 3,
        code: '// было: всё в script.js (300 строк)\n\n// стало:\n// data.js      — данные: товары, категории\n// utils.js     — помощники: formatPrice, total\n// cart.js      — корзина: add, remove\n// render.js    — отрисовка\n// main.js      — собирает всё вместе',
        items: [['Было: один файл', 'Весь код в одном script.js: чем длиннее, тем труднее искать.', 'monolith — монолит'], ['Стало: модули', 'Модуль это файл со своей задачей: данные, помощники, корзина. `main.js` собирает их.', 'module — модуль'], ['Что это даёт', 'Нужное легко найти, и двое работают в разных файлах, не мешая друг другу.', 'separation of concerns — разделение задач']],
        notes: 'Аналогия: кухня ресторана. Повар на горячем, кондитер на десертах. Каждый знает свою зону, а официант (main.js) собирает заказ.' },
      { self: "Это новая запись — её ещё не объясняли. Подумайте над каждым вопросом и только потом откройте карточку: под ответом будет объяснение. Ошибиться не страшно: когда сначала думаешь сам, объяснение запоминается лучше.", type: 'guess', demo: 'exp', tag: 'как думаете', section: 'export', title: "Что <em>видно снаружи</em>?", lead: "Эту запись ещё не объясняли. Скажите свой вариант — потом откроем ответ и разберём почему.", minutes: 2, notes: "Карточки не открывайте сразу: пусть 2–3 человека скажут версии. Потом откройте и прочитайте вслух строку «почему». Подробно — на следующем слайде." },
      { self: "`export` — отдать наружу. Без него функция или переменная видна только внутри своего файла.\n\nОбычный (именованный) экспорт: слово `export` перед `const` или `function`. Таких в файле может быть сколько угодно.\n\n`export default` — главное значение файла. Оно в файле только одно.\n\nВсё, что без `export`, остаётся внутри файла — и это хорошо: меньше путаницы.", id: 'export', focus: [[1, 5], [8, 10], [7, 7]], type: 'theory', tag: 'тема 1 из 4', section: 'export', title: 'export — <em>отдать наружу</em>', lead: 'Без этого слова функция или переменная видна только внутри своего файла.', minutes: 3,
        code: [['utils.js', 'export function formatPrice(price) {\n  return price + " сом";\n}\n\nexport const CURRENCY = "сом";\n\nfunction secret() { }   // без export — только внутри'], ['greet.js', 'export default function greet(name) {\n  return "Привет, " + name + "!";\n}']],
        items: [['Обычный export', 'Слово `export` перед `const` или `function` отдаёт их наружу. Таких в файле может быть сколько угодно.', 'named export — именованный экспорт'], ['export default', 'Главное значение файла. В файле оно только одно.', 'default export — экспорт по умолчанию'], ['Без export', 'Функция `secret` видна только внутри utils.js. Другой файл её взять не сможет.', 'private — внутреннее']],
        notes: 'Правило в командах: если файл — это одна функция или компонент, используйте default. Набор помощников — именованные.' },
      { self: "Попробуйте сами: создайте utils.js и напишите в нём функцию и константу так, чтобы их можно было взять в другом файле. Потом откройте решение и сравните.", type: 'try', tag: 'пропуски', section: 'export', title: "Отдать <em>наружу</em>", lead: 'Скажите, что вписать вместо каждого ___. Потом откроем решение.', minutes: 2,
        code: [['main.js', 'import { formatPrice, CURRENCY } from "./utils.js";']], file: 'utils.js', task: "`main.js` хочет взять `formatPrice` и `CURRENCY`. Что дописать в utils.js перед функцией и перед константой?",
        how: "___ function formatPrice(price) {\n  return price + \" сом\";\n}\n___ const CURRENCY = \"сом\";", answer: "export function formatPrice(price) {\n  return price + \" сом\";\n}\nexport const CURRENCY = \"сом\";", lines: [["export function formatPrice", "отдаёт функцию наружу — теперь её можно взять в другом файле."], ["export const CURRENCY", "так же отдаёт наружу константу."], ["import { formatPrice, CURRENCY }", "теперь этот импорт в main.js сработает. Без `export` браузер выдал бы ошибку: брать нечего."]], notes: "Спросите 2–3 человек, что вписать. Потом откройте решение. Доп. вопрос: «а если перед CURRENCY не написать export?» — main.js упадёт с ошибкой." },
      { self: "В каждой карточке первая строка-комментарий говорит, что экспортирует файл, а вторая — как это пытаются взять. Подумайте, сработает ли импорт, и только потом откройте карточку.", type: 'guess', demo: 'imp', tag: 'как думаете', section: 'import', title: "Сработает <em>импорт</em>?", lead: "В первой строке — что написано в файле. Во второй — как это берут. Сначала свой вариант, потом ответ.", minutes: 2, notes: "Ключевые вопросы: «имя совпадает?» и «default или обычный export?»" },
      { self: "`import` — взять из другого файла. Импорты пишут в самом начале файла.\n\nОбычные экспорты берут в фигурных скобках, и имена должны совпадать с теми, что в `export`.\n\n`default` берут без скобок — имя можно придумать любое.\n\n`as` даёт импорту другое имя. `* as utils` забирает всё, что экспортирует файл, одним объектом: `utils.CURRENCY`.\n\nПуть начинается с `./` (эта же папка) и заканчивается на `.js` — в браузере это обязательно.", id: 'import', focus: [[1, 1], [2, 2], [4, 9]], type: 'theory', tag: 'тема 2 из 4', section: 'import', title: 'import — <em>взять из файла</em>', lead: 'Импорты — всегда в самом начале.', minutes: 3,
        file: 'main.js', code: 'import { formatPrice, CURRENCY } from "./utils.js";\nimport greet from "./greet.js";\n\nimport { formatPrice as fp } from "./utils.js";\nimport * as utils from "./utils.js";\n\nconsole.log(formatPrice(250));      // 250 сом\nconsole.log(greet("Айдай"));       // Привет, Айдай!\nconsole.log(utils.CURRENCY);        // сом',
        items: [['В фигурных скобках', '`import { formatPrice, CURRENCY }` — берём обычные экспорты. Имена — точно как в `export`.', 'named import — именованный импорт'], ['Без скобок', '`import greet from …` — так берут `default`. Имя можно придумать любое.', 'default import — импорт по умолчанию'], ['as и * as', '`formatPrice as fp` — взять под другим именем. `* as utils` — взять всё из файла одним объектом: `utils.CURRENCY`.', 'alias — другое имя']],
        notes: 'Путь начинается с ./ (эта же папка) и заканчивается .js — в браузере это обязательно.' },
      { self: "Попробуйте сами: создайте три файла и подключите main.js через `<script type=\"module\">`. Запускайте через Live Server. Сверьте консоль с «Проверкой», потом откройте решение.", type: 'try', tag: 'пропуски', section: 'import', title: "Взять <em>из файла</em>", lead: 'Скажите, что вписать вместо каждого ___. Потом откроем решение.', minutes: 2,
        code: [['utils.js', 'export function formatPrice(price) {\n  return price + " сом";\n}'], ['greet.js', 'export default function greet(name) {\n  return "Привет, " + name + "!";\n}']], file: 'main.js', task: "В `main.js` возьмите `formatPrice` из utils.js и `greet` из greet.js. Что вписать вместо пропусков — со скобками или без?",
        how: "import ___ from \"./utils.js\";\nimport ___ from \"./greet.js\";\n\nconsole.log(greet(\"Айдай\"), formatPrice(250));", answer: "import { formatPrice } from \"./utils.js\";\nimport greet from \"./greet.js\";\n\nconsole.log(greet(\"Айдай\"), formatPrice(250));", expect: ["Привет, Айдай! 250 сом"], answerNotes: "import { formatPrice } from \"./utils.js\"; // export → { }\nimport greet from \"./greet.js\";            // default\n\nconsole.log(greet(\"Айдай\"), formatPrice(250));", notes: "Ответы вслух, потом решение. Спросите: «почему formatPrice в скобках, а greet — без?»" },
      { self: "Карта: слева три файла, справа main.js. На каждом шаге подсвечивается строка `import` и то место в файле, откуда она берёт значение.\n\nДо нажатия отвечайте себе: из какого файла это придёт? В скобках или без?", id: 'map', type: 'mods', tag: 'тема 3 из 4', section: 'import', title: 'Кто откуда <em>берёт</em>', lead: 'Строка import в main.js ↔ export в своём файле.', minutes: 4, steps: LINKS.length, notes: 'На каждом шаге спрашивайте: «из какого файла это придёт? с фигурными скобками или без?»' },
      { self: "Подумайте, что вписать вместо пропусков, и только потом откройте решение. После второй строки функции вызывают так: `utils.total(…)`, `utils.formatPrice(…)`.", type: 'try', tag: 'пропуски', section: 'import', title: "Своё имя: <em>as и * as</em>", lead: 'Скажите, что вписать вместо каждого ___. Потом откроем решение.', minutes: 2,
        code: [['utils.js', 'export function total(items) { … }\nexport function formatPrice(price) { … }']], file: 'main.js', task: "Первая строка: возьмите `total` под именем `sum`. Вторая: возьмите всё из utils.js одним объектом `utils`.",
        how: "import { total ___ sum } from \"./utils.js\";\nimport ___ utils from \"./utils.js\";", answer: "import { total as sum } from \"./utils.js\";\nimport * as utils from \"./utils.js\";", lines: [["{ total as sum }", "берём `total`, но в main.js он будет называться `sum`."], ["* as utils", "берём всё, что отдаёт utils.js, одним объектом `utils`."], ["utils.formatPrice(250)", "так потом вызывают функции из этого объекта."]], notes: "Ответы вслух, потом решение. Спросите: «как теперь вызвать formatPrice?» → utils.formatPrice(250)." },
      { self: "Чтобы модули заработали, нужны два условия.\n\nПервое: в теге script написать `type=\"module\"`. Без этого браузер не понимает `import` и пишет ошибку.\n\nВторое: открывать страницу через сервер. Двойной клик по index.html не работает — браузер блокирует модули. В VS Code: правый клик по index.html → Open with Live Server.", id: 'launch', focus: [[1, 1], [3, 4], [6, 7]], type: 'theory', tag: 'тема 4 из 4', section: 'Запуск', title: 'Как <em>запустить</em> модули', lead: 'Два условия — иначе ошибка в консоли.', minutes: 4, lang: 'html',
        file: 'index.html', code: '<script type="module" src="main.js"></script>\n\n<!-- двойной клик по index.html:\n     file:///…/index.html → ошибка CORS -->\n\n<!-- Live Server: правый клик → Open with Live Server\n     http://127.0.0.1:5500/index.html → работает -->',
        items: [['type="module"', 'Пишется в теге script. Без него браузер не понимает `import`: ошибка в консоли.', 'ES module — модуль'], ['Только через сервер', 'Двойной клик по index.html не сработает: браузер блокирует модули (ошибка CORS).', 'local server — локальный сервер'], ['Live Server', 'В VS Code: правый клик по index.html → Open with Live Server.', 'Live Server — расширение VS Code']],
        notes: 'Покажите ошибку вживую: откройте двойным кликом, в консоли красный CORS. Потом Live Server, и всё работает. Без type="module" ошибка звучит так: «Cannot use import statement outside a module». Live Server открывает страницу по адресу 127.0.0.1:5500.' },
      { self: "Проверьте себя: в greet.js функция называется `greet`, а в main.js её берут под именем `hello`. Сработает ли это?", type: 'quiz', vote: true, tag: 'проверка', section: 'Запуск', title: 'default или <em>нет</em>?', lead: 'В файле функция называется greet, а берут её под именем hello.', minutes: 2,
        code: [['greet.js', 'export default function greet(name) {\n  return "Привет, " + name;\n}'], ['main.js', 'import hello from "./greet.js";\nconsole.log(hello("Эмир"));']], question: 'Что выведется?', choices: ['SyntaxError: нет hello', 'Привет, Эмир', 'undefined', 'hello is not a function'], correct: 1,
        explain: '`default` берут под любым именем: `hello` — это та же функция `greet`. С обычным `export` так нельзя — там имя должно совпадать.', notes: "Голосование с устройств. Если разброс — минута с соседом и переголосовать." },
      { self: "Шесть типичных ошибок с модулями. Прочитайте, что хотели и что получилось, и ответьте на вопрос до того, как откроете исправление.\n\nИменно эти ошибки чаще всего встречаются в практике и домашке.", type: 'bugs', tag: 'отладка', section: 'Ошибки', title: 'Почему <em>не так</em>?', lead: 'Сначала группа объясняет причину. Потом откройте исправление.', minutes: 4, notes: 'Именно эти ошибки будут у половины группы на практике.' },
      { type: 'type', tag: 'на время', section: 'Практика', title: 'Печатаем <em>код</em>', lead: 'Код из тем урока: наберите его сами и сравните с прошлым разом.', minutes: 5, self: "Нажмите на код и печатайте прямо по нему, пока идёт время. Ещё не набранное — бледное, набранное верно — ярким цветом, ошибка — красным. Раскладка — английская. Отступы в начале строк можно не ставить. Результат — знаков в минуту: в следующий раз сравните с собой.", notes: 'Выберите время на код (− и +) и нажмите «Старт» — у всех пойдёт время; самим печатать не нужно. Под кодом видно, кто сколько набрал. «Закончить» — остановить раньше, «Следующий код» — дальше. Цель — привычка печатать код быстро, а не соревнование: результат каждый видит только свой.' },
      { self: "В классе эту практику каждый делает сам, шаг за шагом, а преподаватель помогает. Сделайте так же.\n\nСкачайте ZIP, распакуйте и откройте папку в VS Code. Запуск — только через Live Server: правый клик по index.html → Open with Live Server. Консоль: F12 → Console.\n\nВсе задания — в main.js. Код для data.js, utils.js и greet.js пишите в этих файлах. После каждого шага: Ctrl+S → страница обновится сама → сравните консоль со строкой «Проверка».", type: 'practice', practice: 'joint', tag: 'каждый сам', section: 'Практика', title: 'Кофейня <em>по файлам</em>', lead: 'Решите до шага: в каком файле пишем, что пишем и что выведет консоль.', minutes: 24, notes: 'Каждый делает сам по шагам ТЗ, вы ходите по классу и помогаете. Где многие застряли, покажите шаг на экране и спросите: «в каком файле пишем?», «что пишем?», «что выведет?». Сценарий — teacher/JOINT-GUIDE.md.' },
      { self: "Проверьте себя: это те же пункты, что были на обложке. Получится сделать каждый без подсказки? Если не уверены — нажмите «К слайду» и вернитесь к теме.\n\nПотом пройдите тест урока — так преподаватель увидит, что тема закрыта. Дальше — самостоятельная работа и домашнее задание.", type: 'end', section: 'Итог', minutes: 3, notes: "Пусть каждый про себя ответит на 4 пункта. Потом тест урока (5 минут) — по его ошибкам соберите разминку следующего урока. Дальше — самостоятельная до конца урока. Домашка: каталог по файлам. Напомните: запуск только через Live Server." },
      { self: "Весь урок на одном экране. Если какая-то строка непонятна — вернитесь к слайду с этой темой (кнопка «Слайды» внизу справа или клавиша G).", type: 'summary', part: 'concepts', tag: 'шпаргалка', section: 'Итог', title: 'Весь урок <em>на одном экране</em>', lead: 'Сфотографируйте или скачайте — она есть в архиве.', minutes: 1, notes: 'Не читайте — покажите и скажите, что она есть в архиве (SUMMARY.md).' },
      { self: "Дополнительное задание: калькулятор по модулям. В math.js — операции, в format.js — одна функция с `export default`, main.js всё собирает.\n\nПеред каждым импортом спросите себя: это обычный export или default? В скобках брать или без?\n\nПодсказки «Как:» есть только в первых шагах — дальше пишите сами. Запуск — через Live Server.", type: 'practice', practice: 'solo', tag: 'по желанию', section: 'Практика', title: 'Дополнительно: <em>калькулятор по модулям</em>', lead: 'math.js с операциями, format.js с default-экспортом.', minutes: 22, notes: 'Для тех, кто сделал практику урока раньше. Сначала все запускают Live Server! Ходите по классу, спрашивайте: «обычный export или default? в скобках или без?» Не успели — доделывают дома.' },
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
      { title: 'import — ошибка', problem: 'Хотели подключить функции из других файлов, а браузер пишет «Cannot use import statement outside a module».', ask: 'Чего не хватает тегу script?', task: 'Подключить функции из других файлов.', got: 'Cannot use import statement outside a module.', file: 'index.html', lang: 'html', bad: '<script src="main.js"></script>\n<!-- SyntaxError: Cannot use import\n     statement outside a module -->', good: '<script type="module" src="main.js"></script>', why: 'Браузер понимает `import` только в скриптах-модулях.', lint: { parse: false } },
      { title: 'Модули заблокированы', problem: 'Открыли сайт с модулями, а браузер пишет «blocked by CORS policy».', ask: 'Как нужно открывать такой сайт?', task: 'Открыть сайт с модулями.', got: 'Access … blocked by CORS policy.', file: 'адресная строка', bad: 'file:///Users/.../index.html\n// Access ... blocked by CORS policy', good: 'Open with Live Server\nhttp://127.0.0.1:5500/index.html', why: 'Модули загружаются только по http. Нужен локальный сервер.', lint: { parse: false } },
      { title: 'Модуль не нашёлся', problem: 'Хотели подключить меню из data.js, а браузер пишет «Failed to resolve module specifier».', ask: 'Что не так в пути?', task: 'Подключить меню из data.js.', got: 'Failed to resolve module specifier.', file: 'main.js', bad: 'import { menu } from "data.js";\n// Failed to resolve module specifier', good: 'import { menu } from "./data.js";', why: 'Без `./` браузер думает, что это пакет из npm. Свой файл — всегда `./` и `.js`.' },
      { title: 'greet не нашлась', problem: 'Хотели подключить функцию greet, а браузер пишет, что такого экспорта нет.', ask: 'Как импортируют default?', task: 'Подключить функцию greet.', got: 'does not provide an export named \'greet\'.', bad: [['greet.js', 'export default function greet(name) { … }'], ['main.js', 'import { greet } from "./greet.js";\n// SyntaxError: does not provide\n// an export named \'greet\'']], good: [['main.js', 'import greet from "./greet.js";']], why: 'Default импортируется БЕЗ фигурных скобок.' },
      { title: 'total не нашлась', problem: 'Хотели подключить total из utils.js, а при импорте ошибка.', ask: 'Что забыли в utils.js?', task: 'Подключить total из utils.js.', got: 'SyntaxError при импорте.', bad: [['utils.js', 'function total(items) { … }'], ['main.js', 'import { total } from "./utils.js";\n// SyntaxError']], good: [['utils.js', 'export function total(items) { … }']], why: 'Без `export` функция видна только внутри своего файла.' },
      { title: 'Функция не нашлась', problem: 'Хотели подключить formatPrice, а браузер пишет, что экспорта formatprice нет.', ask: 'Что не так в имени?', task: 'Подключить formatPrice.', got: 'does not provide an export named \'formatprice\'.', file: 'main.js', bad: 'import { formatprice } from "./utils.js";\n// does not provide an export\n// named \'formatprice\'', good: 'import { formatPrice } from "./utils.js";', why: 'Имена именованных импортов должны совпадать точно, с учётом регистра.' },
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
