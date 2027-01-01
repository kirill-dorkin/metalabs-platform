/* JavaScript #21. Модули: import и export */
(() => {
  // Карта модулей (слайд «Кто откуда берёт»): те же файлы, что в темах урока и в практике
  const FILES = {
    'data.js': 'export const menu = [\n  { name: "Чай", price: 180 },\n  { name: "Кофе", price: 250 },\n  { name: "Какао", price: 220 },\n];',
    'utils.js': 'export function formatPrice(price) {\n  return price + " сом";\n}\nexport function total(items) {\n  return items.reduce((s, item) => s + item.price, 0);\n}',
    'greet.js': 'export default function greet(name) {\n  return "Добро пожаловать, " + name + "!";\n}',
  };
  const MAIN = 'import { menu } from "./data.js";\nimport { formatPrice, total } from "./utils.js";\nimport greet from "./greet.js";\nimport * as utils from "./utils.js";\n\nconsole.log(greet("Айдай"));\nconsole.log(formatPrice(total(menu)));\nconsole.log(utils.total(menu));';
  const LINKS = [
    { imp: 1, file: 'data.js', exp: 1, say: '`menu` берём из data.js. Имя в фигурных скобках такое же, как после `export const`.', term: 'named import — именованный импорт' },
    { imp: 2, file: 'utils.js', exp: [1, 4], say: 'Из utils.js берём две функции одной строкой, через запятую.', term: 'named export — именованный экспорт' },
    { imp: 3, file: 'greet.js', exp: 1, say: '`greet` отдан через `export default`, поэтому его берут без фигурных скобок.', term: 'default export — экспорт по умолчанию' },
    { imp: 4, file: 'utils.js', exp: [1, 4], say: '`* as utils` берёт весь utils.js одним объектом: `utils.total`, `utils.formatPrice`.', term: 'namespace import — импорт всего модуля' },
    { imp: [6, 7, 8], file: null, exp: [], say: 'Ниже импортов обычный код: взятые функции вызывают как свои. Консоль: «Добро пожаловать, Айдай!», «650 сом», 650.', term: 'entry point — точка входа, главный файл' },
  ];

  window.LESSON = {
    track: 'js', n: 21, title: 'Модули: import и export', standard: 2,
    methods: ['export', 'import', 'export default', 'as', 'import * as'],
    materials: {
      joint: { title: 'Практика: кофейня по файлам', files: ['main.js', 'data.js', 'utils.js', 'greet.js', 'index.html'] },
      solo: { title: 'Дополнительно: калькулятор по модулям', files: ['main.js', 'math.js', 'format.js', 'index.html'] },
      homework: { title: 'Домашнее задание: каталог по файлам', files: ['main.js', 'products.js', 'filters.js', 'cart.js', 'format.js', 'index.html'] },
    },
    platform: {
      homework: `«Каталог по файлам»

Раскладываем магазин настольных игр и книг по модулям: данные в одном файле, отбор товаров в другом, корзина в третьем, цена в четвёртом. main.js берёт готовое и собирает вместе.

Как делать:
1. Скачайте homework.zip и распакуйте.
2. Откройте папку в VS Code. Запуск только через Live Server: правый клик по index.html → Open with Live Server. Если пункта Open with Live Server нет: в VS Code слева откройте Extensions (квадратики), найдите Live Server, нажмите Install. Консоль: F12 → Console.
3. В main.js 9 шагов. В каждом «Что:» говорит, что сделать и в каком файле, «Проверка:» показывает, что должно появиться в консоли. Заготовок кода сегодня нет, пишете сами.
4. Все import пишите в самом начале main.js, остальной код под шагами. После шага: Ctrl+S → сверьте консоль с «Проверкой».

Что нужно сделать (9 шагов):
• отдать наружу товары и категории и взять их в main.js;
• написать отбор товаров: по категории и по цене;
• отдать функцию цены через export default;
• написать корзину: добавить, посчитать, убрать, не меняя старую;
• взять функцию под другим именем, а весь файл одним объектом;
• собрать отчёт для владельца из функций всех файлов.

После шага 9 есть бонус по желанию: поиск по названию. В конце main.js письменно ответьте на 3 вопроса и сделайте «Своё задание».
Если что-то забыли: презентация урока или шпаргалка SUMMARY.md в архиве.`,
    },

    cover: {
      h1: 'Модули:<br><span>import и export</span>',
      sub: 'Большой script.js делим на файлы, у каждого файла своя задача. Так устроены проекты на React и Node, которые будут дальше в курсе.',
      goals: [
        ['Отдать функцию из файла через `export`', 'export', '`export` отдаёт функцию наружу, без него она видна только в файле'],
        ['Взять функцию из другого файла через `import`', 'import', 'Имена берут в `{ }` точно как в `export`, путь пишут `./файл.js`'],
        ['Отличить экспорт по умолчанию от именованного', 'default', '`export default` один на файл, его берут без `{ }` и под любым именем'],
        ['Взять импорт под другим именем', 'alias', '`as` даёт импорту своё имя, `* as` берёт весь файл одним объектом'],
        ['Запустить страницу с модулями в браузере', 'launch', 'Модулям нужен `type="module"` и запуск через Live Server'],
      ],
    },
    end: {
      next: 'асинхронность: setTimeout, Promise и async/await, код, который ждёт.',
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
      // думаем ДО объяснения: у каждой карточки свой вопрос и пояснение «почему»; код не длиннее 4 строк
      exp: {
        prompt: 'видно снаружи?', cols: 2, file: 'utils.js',
        items: [
          ['export const CAFE = "Кофейня";', 'да', 'boolean', 'Увидит ли `CAFE` другой файл?', 'Перед `const` стоит `export`: значение отдано наружу, другой файл может его взять.'],
          ['const secret = 42;', 'нет', 'error', 'Увидит ли `secret` другой файл?', 'Без `export` переменная видна только внутри своего файла.'],
          ['export function formatPrice(price) {\n  return price + " сом";\n}', 'да', 'boolean', 'Можно ли взять `formatPrice` в main.js?', '`export` ставят и перед функцией. После этого её можно взять в другом файле.'],
          ['const tax = 1.12;\nexport const withTax = (p) => p * tax;', 'нет', 'error', 'Увидит ли `tax` другой файл?', '`tax` без `export`, снаружи её не видно. Но `withTax` из того же файла пользуется ею свободно.'],
        ],
      },
      imp: {
        prompt: 'сработает?', cols: 2, file: 'main.js',
        items: [
          ['// utils.js: export function total\nimport { total } from "./utils.js";', 'сработает', 'boolean', 'Сработает ли импорт?', 'Имя в фигурных скобках совпадает с именем после `export`, путь начинается с `./` и кончается `.js`.'],
          ['// utils.js: export function total\nimport { Total } from "./utils.js";', 'ошибка', 'error', 'Сработает ли импорт?', 'Имя должно совпасть буква в букву: `total`, а не `Total`. Браузер напишет, что экспорта Total нет.'],
          ['// utils.js: export function total\nimport { total } from "utils.js";', 'ошибка', 'error', 'Сработает ли импорт?', 'Без `./` браузер ищет не файл рядом, а установленную библиотеку с таким именем и не находит.'],
          ['// utils.js: export function total\nimport { total } from "./utils";', 'ошибка', 'error', 'Сработает ли импорт?', 'Без `.js` браузер ищет файл с именем `utils` без расширения. Такого файла нет: ошибка 404.'],
        ],
      },
      def: {
        prompt: 'сработает?', cols: 2, file: 'main.js',
        items: [
          ['// greet.js: export default greet\nimport greet from "./greet.js";', 'сработает', 'boolean', 'Сработает ли импорт?', '`default` берут без фигурных скобок.'],
          ['// greet.js: export default greet\nimport hello from "./greet.js";', 'сработает', 'boolean', 'Сработает ли импорт?', 'Имя для `default` выбирают при импорте: `hello` это та же функция `greet`.'],
          ['// greet.js: export default greet\nimport { greet } from "./greet.js";', 'ошибка', 'error', 'Сработает ли импорт?', 'В скобках браузер ищет обычный `export function greet`. В greet.js его нет, есть только `default`.'],
          ['// utils.js: export function total\nimport total from "./utils.js";', 'ошибка', 'error', 'Сработает ли импорт?', 'Без скобок берут `default`, а в utils.js его нет. Обычный `export` берут в скобках: `{ total }`.'],
        ],
      },
      alias: {
        prompt: 'что получится?', cols: 2, file: 'main.js',
        items: [
          ['import { total as sum } from "./utils.js";', 'sum', 'string', 'Как её теперь зовут?', 'После `as` стоит новое имя. Дальше в main.js пишут `sum(menu)`.'],
          ['import { total as sum } from "./utils.js";\nconsole.log(total(menu));', 'ошибка', 'error', 'Сработает ли вызов?', 'Имени `total` в main.js нет, его заменило `sum`: ReferenceError: total is not defined.'],
          ['import * as utils from "./utils.js";\nconsole.log(typeof utils);', 'object', 'string', 'Что выведется?', '`* as utils` собирает всё, что отдаёт файл, в один объект.'],
          ['import * as utils from "./utils.js";\nconsole.log(utils.formatPrice(250));', '250 сом', 'string', 'Что выведется?', 'Функцию из такого объекта вызывают через точку, как метод.'],
        ],
      },
      run: {
        prompt: 'заработает?', cols: 2,
        items: [
          ['<script src="main.js"></script>', 'ошибка', 'error', 'Заработает?', 'Без `type="module"` браузер не знает слова `import`: «Cannot use import statement outside a module».'],
          ['<script type="module" src="main.js"></script>\n<!-- открыли двойным кликом -->', 'ошибка', 'error', 'Заработает?', 'Двойной клик открывает адрес `file://`. Модули с такого адреса браузер не грузит: ошибка CORS.'],
          ['<script type="module" src="main.js"></script>\n<!-- открыли через Live Server -->', 'сработает', 'boolean', 'Заработает?', 'Live Server открывает страницу по адресу `http://127.0.0.1:5500`. С него модули грузятся.'],
          ['<script type="module" src="main.js"></script>\n<script type="module" src="utils.js"></script>', 'не нужна', 'string', 'Нужна ли вторая строка?', 'main.js сам загрузит utils.js по своему `import`. В index.html подключают только главный файл.'],
        ],
      },
    },

    // «Без кода» (шаблон движка scene, docs/STANDARD.md §2.6.2). Одна картина на весь слайд: меню кафе.
    // Меню это то, что кухня отдаёт гостям (export); заказ пишут точно по названию из меню (import по имени)
    scene: { main: { steps: [
      { art: 'kitchen', out: ['Латте', 'Чай'], take: 0, inside: true, label: 'Окно выдачи', say: 'В окно выдачи кухня ставит только блюда из меню, официант берёт их оттуда. Кастрюли, ножи и заготовки остаются на кухне.' },
      { art: 'form', title: 'ЗАКАЗ', rows: [['Стол', '5'], ['Блюдо', 'Латте'], ['Сколько', '1']], edit: 2, label: 'Заказ по меню', say: 'Официант пишет в бланке блюдо точно как в меню. Чего в меню нет, кухня не отдаст.' },
      { art: 'editor', label: 'Так в коде', ok: true, lines: ['export function total…', '', 'import { total }', '  from "./utils.js";'], bad: [3, 9, 14], tip: 'взяли по имени', say: 'Файл так же: `export` вносит функцию в «меню» файла, `import` берёт её оттуда по точному имени.' },
    ], sum: 'Модуль это файл: `export` отдаёт наружу, `import` берёт по имени.', term: 'module — модуль, файл со своим кодом' } },

    slides: [
      { self: "Тема урока: модули. Как разложить код по файлам и связать файлы между собой.\n\nНа обложке пять умений, которые будут у вас после урока. В конце вернитесь к этому списку и проверьте себя.\n\nПроект с модулями не открывается двойным кликом по index.html. Нужен Live Server в VS Code. Поставьте его заранее: слева откройте Extensions (квадратики), найдите Live Server, нажмите Install.", type: 'cover', section: 'Начало', minutes: 1, notes: "Прочитайте вслух пять умений. До урока проверьте, что у всех стоит Live Server: модули не работают, если открыть файл двойным кликом." },
      { self: "Разминка по уроку 6: функция получает цену и возвращает строку. `250 + \" сом\"`: число склеилось со строкой, получилось «250 сом».\n\nА если эта функция нужна в десяти файлах? Копировать её не придётся: сегодня научимся брать её из одного файла.", type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>функции</em>', lead: 'Урок 6.', minutes: 2,
        code: 'function formatPrice(price) {\n  return price + " сом";\n}\nconsole.log(formatPrice(250));', question: 'Что выведется?', choices: ['250', '"250 сом"', '250 сом', 'undefined'], correct: 2,
        explain: 'Функция вернула строку «250 сом», консоль показывает её без кавычек. Сегодня эта функция будет лежать в своём файле, а другие файлы будут брать её оттуда.', notes: "Голосование с устройств (кнопка на слайде). Если верных от 30 до 70%: минута обсудить с соседом и переголосовать." },
      { self: "Разминка по прошлому уроку: в скобках стрелки `({ name })` сразу достаём свойство `name` из каждого объекта. `map` собирает имена в массив, `join` склеивает их в строку.\n\nТакая строка понадобится в практике.", type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>распаковку</em>', lead: 'Урок 20 и урок 12: скобки стрелки и map.', minutes: 2,
        code: 'const menu = [{ name: "Чай" }, { name: "Кофе" }];\nconst names = menu.map(({ name }) => name);\nconsole.log(names.join(" | "));', question: 'Что выведется?', choices: ['Чай | Кофе', 'Чай,Кофе', '[object Object]', 'name | name'], correct: 0,
        explain: "`({ name })` достаёт из каждого объекта свойство `name`. `map` собрал массив `[\"Чай\", \"Кофе\"]`, а `join(\" | \")` склеил его в строку.", notes: "Ошиблись: напомните, что фигурные скобки в параметре стрелки это распаковка из прошлого урока." },

      // ── без кода
      { self: "Сначала картина из жизни, потом код. В кафе гостю видно только меню. Рецепты и заготовки остаются на кухне.\n\nОфициант пишет заказ точно по названию из меню. Файл с кодом устроен так же: `export` вносит функцию в его «меню», а другой файл берёт её через `import` по точному имени.\n\nЛистайте шаги кнопкой «Следующий шаг».", type: 'scene', demo: 'main', id: 'life', tag: 'без кода', section: 'Идея', title: 'Модуль: <em>export отдаёт, import берёт</em>', lead: 'Меню кафе и заказ по нему.', minutes: 3, notes: 'Спросите: «можно в кафе заказать то, чего нет в меню?» Нет: кухня отдаёт только то, что в меню. Так и файл отдаёт только то, что помечено export. Второй вопрос: «официант напишет „латэ“ вместо „Латте“, поймут на кухне?» Человек поймёт, браузер нет: имя должно совпасть буква в букву.' },

      { optional: true, self: "Зачем делить код на файлы. Когда весь код лежит в одном script.js на 300 строк, нужное в нём ищут прокруткой, а когда двое правят один файл, их правки сталкиваются.\n\nМодуль это отдельный файл со своей задачей: в одном данные, в другом расчёты, в третьем корзина. main.js только собирает их вместе.", focus: [[1, 1], [3, 7], [8, 8]], type: 'theory', tag: 'зачем', section: 'Идея', title: 'Один файл: <em>одна задача</em>', lead: 'Проект кофейни после деления на файлы.', minutes: 3,
        code: '// было: всё в script.js, 300 строк\n\n// стало:\n// data.js    данные: меню, цены\n// utils.js   расчёты: formatPrice, total\n// cart.js    корзина: addToCart\n// render.js  показ на странице\n// main.js    берёт нужное и запускает',
        items: [['Было: один файл', 'Весь код в одном script.js: функцию цены ищут среди 300 строк.', 'monolith — монолит, всё в одном'], ['Стало: модули', 'Каждый файл делает одно дело: меню в data.js, цена в utils.js.', 'module — модуль'], ['main.js собирает', 'Берёт нужное из остальных файлов и запускает.', 'entry point — точка входа']],
        notes: 'Спросите: «где искать функцию, которая считает сумму меню?» В utils.js: имя файла подсказывает. Двое могут одновременно править data.js и render.js, не мешая друг другу.' },

      // ── тема 1: export
      { self: "Это новая запись, её ещё не объясняли. Подумайте над каждым вопросом и только потом откройте карточку: под ответом будет объяснение. Ошибиться не страшно: когда сначала думаешь сам, объяснение запоминается лучше.", type: 'guess', demo: 'exp', tag: 'как думаете', section: 'export', title: 'Что <em>видно снаружи</em>?', lead: 'Все карточки из файла utils.js. Скажите свой вариант, потом откроем ответ.', minutes: 2, notes: "Карточки не открывайте сразу: пусть 2–3 человека скажут версии. Подсказка для класса: смотрите на первое слово строки." },
      { self: "До сих пор весь код лежал в одном файле, и любая функция была видна везде. В модуле не так: всё, что объявлено в файле, видно только внутри него.\n\nЧтобы другой файл мог взять функцию, перед ней пишут `export`. Таких функций в файле сколько угодно: это именованный экспорт, у каждой своё имя.\n\n`CURRENCY` без `export`: им пользуется `formatPrice` в этом же файле, а снаружи его не видно.", id: 'export', focus: [[3, 5], [7, 9], [1, 1]], type: 'theory', tag: 'тема 1 из 5', section: 'export', title: 'export: <em>отдать наружу</em>', lead: 'utils.js отдаёт две функции, константу оставляет себе.', minutes: 3,
        file: 'utils.js', code: 'const CURRENCY = "сом";\n\nexport function formatPrice(price) {\n  return price + " " + CURRENCY;\n}\n\nexport function total(items) {\n  return items.reduce((s, item) => s + item.price, 0);\n}',
        items: [['export перед функцией', 'Отдаёт `formatPrice` наружу: её может взять другой файл.', 'export — экспорт, «отдать наружу»'], ['Сколько угодно', 'Второй `export` отдаёт `total`. Каждую берут по её имени.', 'named export — именованный экспорт'], ['Без export', '`CURRENCY` видна только внутри utils.js.', 'scope — область видимости']],
        notes: 'Спросите: «какие имена main.js сможет взять из utils.js?» Ответ: formatPrice и total. CURRENCY нет. Зачем прятать: чем меньше файл отдаёт, тем меньше другие файлы могут сломать случайно.' },
      { self: "Попробуйте сами: main.js хочет взять `formatPrice` и `total`. Что дописать в utils.js, чтобы импорт сработал? Потом откройте решение и сравните.", type: 'try', tag: 'пропуски', section: 'export', title: 'Отдать <em>наружу</em>', lead: 'Скажите, что вписать вместо каждого ___. Потом откроем решение.', minutes: 2,
        code: [['main.js', 'import { formatPrice, total } from "./utils.js";']], file: 'utils.js', task: '`main.js` берёт `formatPrice` и `total`. Что дописать в utils.js перед каждой функцией?',
        how: "___ function formatPrice(price) {\n  return price + \" сом\";\n}\n___ function total(items) {\n  return items.reduce((s, item) => s + item.price, 0);\n}", answer: "export function formatPrice(price) {\n  return price + \" сом\";\n}\nexport function total(items) {\n  return items.reduce((s, item) => s + item.price, 0);\n}", lines: [["export function formatPrice", "отдаёт функцию цены наружу."], ["export function total", "отдаёт функцию суммы."], ["import { formatPrice, total }", "теперь импорт в main.js сработает. Без `export` браузер написал бы, что такого экспорта нет."]], notes: "Спросите 2–3 человек, что вписать. Потом откройте решение. Дополнительный вопрос: «а если перед total забыть export?» main.js не запустится: «does not provide an export named 'total'»." },

      // ── тема 2: import
      { self: "Теперь вторая сторона: как другой файл берёт отданное. В каждой карточке первая строка говорит, что отдаёт файл, вторая показывает, как это берут. Подумайте, сработает ли импорт, и только потом откройте карточку.", type: 'guess', demo: 'imp', tag: 'как думаете', section: 'import', title: 'Сработает <em>импорт</em>?', lead: 'Смотрите на имя в скобках и на путь в кавычках.', minutes: 2, notes: "Главные вопросы классу: «имя совпадает буква в букву?» и «путь начинается с ./ и кончается .js?»" },
      { self: "`import` берёт отданное из другого файла. Импорты пишут в самом начале файла, до остального кода.\n\nВ фигурных скобках перечисляют, что взять. Имена точно как после `export`, с большими и маленькими буквами.\n\nПосле `from` в кавычках путь к файлу: `./` значит «в этой же папке», `.js` в браузере пишут обязательно.\n\nВзятые функции вызывают как свои. В data.js лежит меню из трёх напитков: 180 + 250 + 220 = 650.", id: 'import', focus: [[2, 2], [1, 2], [4, 5]], type: 'theory', tag: 'тема 2 из 5', section: 'import', title: 'import: <em>взять из файла</em>', lead: 'Меню в data.js: 180, 250 и 220 сом. main.js берёт его и две функции.', minutes: 3,
        file: 'main.js', code: 'import { menu } from "./data.js";\nimport { formatPrice, total } from "./utils.js";\n\nconst sum = total(menu);\nconsole.log(formatPrice(sum));   // 650 сом',
        items: [['Имена в скобках', 'Что взять. Имена точно как в `export`.', 'named import — именованный импорт'], ['Путь к файлу', '`./` значит «в этой же папке», `.js` обязательно.', 'path — путь к файлу'], ['Дальше как обычно', 'Взятые функции вызывают как свои.', 'import — импорт, «взять из файла»']],
        notes: 'Спросите: «откуда в main.js взялось menu?» Из data.js, первая строка. Частая ошибка в практике: путь без ./ и ошибка «Failed to resolve module specifier».' },
      { self: "Попробуйте сами: в data.js лежит меню, в utils.js функция `total`. Допишите импорты в main.js так, чтобы консоль показала сумму меню.", type: 'try', tag: 'пропуски', section: 'import', title: 'Взять <em>из файла</em>', lead: 'Скажите, что вписать вместо каждого ___. Потом откроем решение.', minutes: 2,
        code: [['data.js', 'export const menu = [\n  { name: "Чай", price: 180 },\n  { name: "Кофе", price: 250 },\n  { name: "Какао", price: 220 },\n];'], ['utils.js', 'export function total(items) {\n  return items.reduce((s, item) => s + item.price, 0);\n}']], file: 'main.js', task: 'Возьмите `menu` из data.js и `total` из utils.js. Что вписать в скобки и в путь?',
        how: "import { ___ } from \"./data.js\";\nimport { total } from \"___\";\n\nconsole.log(total(menu));", answer: "import { menu } from \"./data.js\";\nimport { total } from \"./utils.js\";\n\nconsole.log(total(menu));", expect: ['650'], lines: [["{ menu }", "имя как после `export const` в data.js."], ["\"./utils.js\"", "файл в этой же папке: `./` в начале и `.js` в конце."], ["total(menu)", "взятую функцию вызываем как обычную: 180 + 250 + 220 = 650."]], notes: "Ответы вслух, потом решение. Спросите: «а если написать \"utils.js\" без ./?» Ошибка: браузер ищет библиотеку, а не файл." },

      // ── тема 3: export default
      { self: "Новое слово `default`. Как думаете, как берут такой экспорт: в скобках или без? Подумайте над каждой карточкой и только потом откройте её.", type: 'guess', demo: 'def', tag: 'как думаете', section: 'default', title: 'Скобки <em>нужны или нет</em>?', lead: 'Первая строка: как файл отдал функцию. Вторая: как её берут.', minutes: 2, notes: "Пусть класс сравнит первую и третью карточки: файл тот же, разница только в скобках." },
      { self: "`export default` отдаёт главное значение файла. Такой экспорт в файле один. Его ставят, когда файл делает одно дело: greet.js только приветствует. В React (он будет позже в курсе) так отдают компоненты.\n\nDefault берут без фигурных скобок. Скобки остаются у именованных: `{ total }`.\n\nИмя для default выбирают при импорте: `import hello from \"./greet.js\"` даст ту же функцию.", id: 'default', focus: [[1, 3], [4, 5], [7, 8]], type: 'theory', tag: 'тема 3 из 5', section: 'default', title: 'export default: <em>главное в файле</em>', lead: 'Как «блюдо дня» в кафе: его заказывают, не называя.', minutes: 3,
        code: [['greet.js', 'export default function greet(name) {\n  return "Добро пожаловать, " + name + "!";\n}'], ['main.js', 'import greet from "./greet.js";\nimport { total } from "./utils.js";\n\nconsole.log(greet("Айдай"));\n// Добро пожаловать, Айдай!']],
        items: [['export default', 'Главное значение файла. Такой экспорт в файле один.', 'default export — экспорт по умолчанию'], ['Без скобок', '`greet` берут без скобок, именованный `{ total }` в скобках.', 'default import — импорт по умолчанию'], ['Вызов как обычно', 'Имя `greet` выбрали при импорте.', 'function call — вызов функции']],
        notes: 'Правило для класса: «default без скобок, именованный в скобках». Спросите: «можно ли в greet.js написать второй export default?» Нет, будет ошибка: default в файле один.' },
      { self: "Проверьте себя: в greet.js функция отдана через `export default`, в utils.js через обычный `export`. Как правильно взять обе в main.js?", type: 'quiz', vote: true, tag: 'проверка', section: 'default', title: 'Как взять <em>обе функции</em>?', lead: 'Один файл отдаёт default, другой обычный export.', minutes: 2,
        code: [['greet.js', 'export default function greet(name) {\n  return "Добро пожаловать, " + name + "!";\n}'], ['utils.js', 'export function total(items) {\n  return items.reduce((s, item) => s + item.price, 0);\n}']], question: 'Как взять greet и total в main.js?', choices: ['greet без скобок, total в скобках', 'Обе в фигурных скобках', 'Обе без скобок', 'greet в скобках, total без'], correct: 0,
        explain: '`import greet from "./greet.js"` и `import { total } from "./utils.js"`. Default берут без скобок, именованный экспорт в скобках.', notes: "Голосование с устройств. Если разброс: минута с соседом и переголосовать." },

      // ── тема 4: as и * as
      { self: "Два новых слова: `as` и `* as`. Подумайте, что получится в каждой карточке, и только потом откройте её.", type: 'guess', demo: 'alias', tag: 'как думаете', section: 'as', title: 'Как теперь <em>зовут функцию</em>?', lead: 'as значит «как»: «возьми total как sum».', minutes: 2, notes: "После второй карточки спросите: «почему total больше нет?» Потому что в main.js её назвали sum." },
      { self: "Иногда имя из чужого файла уже занято: в main.js есть своя переменная `total`. Тогда при импорте дают другое имя через `as`: `total as menuTotal`.\n\n`* as utils` берёт всё, что отдаёт файл, одним объектом. Функции из него вызывают через точку: `utils.formatPrice(250)`.\n\n`Object.keys(utils)` показывает, что лежит в объекте: только то, что отдано через `export`. `CURRENCY` там нет.", id: 'alias', focus: [[2, 2], [3, 3], [6, 8]], type: 'theory', tag: 'тема 4 из 5', section: 'as', title: 'as и * as: <em>своё имя</em>', lead: 'В main.js своя переменная total, функцию берём под другим именем.', minutes: 3,
        file: 'main.js', code: 'import { menu } from "./data.js";\nimport { total as menuTotal } from "./utils.js";\nimport * as utils from "./utils.js";\n\nconst total = menuTotal(menu); // 650\nconsole.log(utils.formatPrice(total)); // 650 сом\nconsole.log(Object.keys(utils));\n// [\'formatPrice\', \'total\']',
        items: [['as: другое имя', '`total` из utils.js здесь зовётся `menuTotal`.', 'alias — псевдоним, другое имя'], ['* as: весь файл', 'Всё, что отдаёт utils.js, в одном объекте `utils`.', 'namespace import — импорт всего модуля'], ['Через точку', '`utils.formatPrice(…)` вызывает функцию из объекта.', 'object — объект']],
        notes: 'Спросите: «что будет без as в строке 2?» Два total в одном файле: SyntaxError, имя уже объявлено. * as берут, когда из файла нужно много функций: строка импорта не растёт.' },
      { self: "Подумайте, что вписать вместо пропусков, и только потом откройте решение. После второй строки функции вызывают так: `utils.total(…)`, `utils.formatPrice(…)`.", type: 'try', tag: 'пропуски', section: 'as', title: 'Своё имя: <em>as и * as</em>', lead: 'Скажите, что вписать вместо каждого ___. Потом откроем решение.', minutes: 2,
        code: [['utils.js', 'export function total(items) { … }\nexport function formatPrice(price) { … }']], file: 'main.js', task: "Первая строка: возьмите `total` под именем `sum`. Вторая: возьмите всё из utils.js одним объектом `utils`.",
        how: "import { total ___ sum } from \"./utils.js\";\nimport ___ utils from \"./utils.js\";", answer: "import { total as sum } from \"./utils.js\";\nimport * as utils from \"./utils.js\";", lines: [["{ total as sum }", "берём `total`, в main.js он будет называться `sum`."], ["* as utils", "берём всё, что отдаёт utils.js, одним объектом `utils`."], ["utils.formatPrice(250)", "так потом вызывают функции из этого объекта."]], notes: "Ответы вслух, потом решение. Спросите: «как теперь вызвать formatPrice?» Ответ: utils.formatPrice(250)." },
      { optional: true, self: "Карта: слева три файла, справа main.js. На каждом шаге подсвечена строка `import` и то место в файле, откуда она берёт значение.\n\nДо нажатия отвечайте себе: из какого файла это придёт? В скобках или без?", id: 'map', type: 'mods', tag: 'по шагам', section: 'as', title: 'Кто откуда <em>берёт</em>', lead: 'Строка import в main.js ↔ export в своём файле.', minutes: 4, steps: LINKS.length, notes: 'Повторение трёх тем на одном экране. На каждом шаге спрашивайте: «из какого файла это придёт? в скобках или без?»' },

      // ── тема 5: запуск
      { self: "Раньше вы подключали script.js обычным тегом и открывали страницу двойным кликом. С модулями так не выйдет. Подумайте, какая из четырёх страниц заработает, и только потом откройте карточку.", type: 'guess', demo: 'run', tag: 'как думаете', section: 'Запуск', title: 'Страница <em>заработает</em>?', lead: 'В main.js есть import. Смотрите на тег script и на способ открытия.', minutes: 2, notes: "Четвёртая карточка самая частая ошибка новичков: подключают каждый файл своим тегом. Не нужно: браузер сам идёт по import." },
      { self: "Чтобы модули заработали, нужны два условия.\n\nПервое: в теге script написать `type=\"module\"`. Без него браузер не знает слова `import` и пишет «Cannot use import statement outside a module».\n\nВторое: открыть страницу через сервер. Двойной клик открывает адрес `file://`, и браузер блокирует модули (ошибка CORS). В VS Code: правый клик по index.html → Open with Live Server, адрес будет `http://127.0.0.1:5500`.\n\nЕсли пункта Open with Live Server нет: в VS Code слева откройте Extensions (квадратики), найдите Live Server, нажмите Install.", id: 'launch', focus: [[3, 3], [6, 6], [7, 7]], type: 'theory', tag: 'тема 5 из 5', section: 'Запуск', title: 'Запуск <em>модулей</em>', lead: 'Два условия, иначе ошибка в консоли.', minutes: 3, lang: 'html',
        file: 'index.html', code: '<body>\n  <h1>Кофейня</h1>\n  <script type="module" src="main.js"></script>\n</body>\n\n<!-- двойной клик: file:// → ошибка CORS -->\n<!-- Live Server: http:// → работает -->',
        items: [['type="module"', 'Подключают только main.js, остальные файлы браузер загрузит сам.', 'ES module — модуль JavaScript'], ['Не двойным кликом', 'С адреса `file://` модули заблокированы: ошибка CORS.', 'CORS — правило браузера, откуда грузить файлы'], ['Live Server', 'Правый клик по index.html → Open with Live Server.', 'local server — локальный сервер']],
        notes: 'Покажите вживую: откройте index.html двойным кликом, в консоли красная ошибка CORS. Потом Open with Live Server, и всё работает. У кого такого пункта нет, пусть поставит сейчас: Extensions → Live Server → Install. Live Server открывает страницу по адресу 127.0.0.1:5500 и сам обновляет её после Ctrl+S.' },
      { self: "Шесть типичных ошибок с модулями. Прочитайте, что хотели и что получилось, и ответьте на вопрос до того, как откроете исправление.\n\nЭти ошибки чаще всего встречаются в практике и домашнем задании.", type: 'bugs', tag: 'отладка', section: 'Ошибки', title: 'Почему <em>не так</em>?', lead: 'Сначала группа объясняет причину. Потом откройте исправление.', minutes: 4, notes: 'Эти ошибки будут у половины группы на практике. Если времени мало, разберите первые три: тег script, CORS и путь без ./.' },
      { type: 'type', project: 'Кубики против робота', tag: 'проект урока', section: 'Практика', title: 'Кубики <em>против робота</em>', lead: 'Печатаете код в трёх файлах и сразу видите, что каждый отдаёт и берёт.', minutes: 14, self: 'Нажмите «Собрать проект»: код печатают поверх бледного образца, каждый шаг сразу работает. В конце проект можно скачать. Скачанный открывайте через Live Server.', notes: 'Каждый печатает в своём темпе. На слайде видно, сколько собрал каждый. Ждать всех не нужно: не успели, продолжат дома с того же места. Спросите на шаге 1: «почему roll нет в списке?», на шаге 4: «почему winner без скобок, а points в скобках?»' },
      { self: "В классе эту практику каждый делает сам, шаг за шагом, а преподаватель помогает. Сделайте так же.\n\nСкачайте ZIP, распакуйте и откройте папку в VS Code. Запуск — только через Live Server: правый клик по index.html → Open with Live Server. Консоль: F12 → Console.\n\nВсе задания — в main.js. Код для data.js, utils.js и greet.js пишите в этих файлах. После каждого шага: Ctrl+S → страница обновится сама → сравните консоль со строкой «Проверка».", type: 'practice', practice: 'joint', tag: 'каждый сам', section: 'Практика', title: 'Кофейня <em>по файлам</em>', lead: 'Решите до шага: в каком файле пишем, что пишем и что выведет консоль.', minutes: 15, notes: 'Каждый делает сам по шагам ТЗ, вы ходите по классу и помогаете. Где многие застряли, покажите шаг на экране и спросите: «в каком файле пишем?», «что пишем?», «что выведет?». Сценарий — teacher/JOINT-GUIDE.md.' },
      { self: "Проверьте себя: это те же пункты, что были на обложке. Получится сделать каждый без подсказки? Если не уверены, нажмите «К слайду» и вернитесь к теме.\n\nДальше самостоятельная работа. Домашнее задание ждёт в кабинете.", type: 'end', section: 'Итог', minutes: 3, notes: "Пусть каждый про себя ответит на 5 пунктов. По ошибкам теста, который ученики пройдут в кабинете перед домашним заданием, соберите разминку следующего урока. Дальше самостоятельная до конца урока. Домашка: каталог по файлам. Напомните: запуск только через Live Server." },
      { self: "Весь урок на одном экране. Если какая-то строка непонятна, вернитесь к слайду с этой темой (кнопка «Слайды» внизу справа или клавиша G).", type: 'summary', part: 'concepts', tag: 'шпаргалка', section: 'Итог', title: 'Весь урок <em>на одном экране</em>', lead: 'Сфотографируйте или скачайте: она есть в архиве.', minutes: 1, notes: 'Не читайте: покажите и скажите, что она есть в архиве (SUMMARY.md).' },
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
      { title: 'import в обычном скрипте', problem: 'Хотели подключить функции из других файлов, а браузер пишет «Cannot use import statement outside a module».', ask: 'Чего не хватает тегу script?', task: 'Подключить функции из других файлов.', got: 'Cannot use import statement outside a module.', file: 'index.html', lang: 'html', bad: '<script src="main.js"></script>\n<!-- SyntaxError: Cannot use import\n     statement outside a module -->', good: '<script type="module" src="main.js"></script>', why: 'Браузер понимает `import` только в скриптах-модулях.', lint: { parse: false } },
      { title: 'Модули заблокированы', problem: 'Открыли сайт с модулями, а браузер пишет «blocked by CORS policy».', ask: 'Как нужно открывать такой сайт?', task: 'Открыть сайт с модулями.', got: 'Access … blocked by CORS policy.', file: 'адресная строка', bad: 'file:///Users/.../index.html\n// Access ... blocked by CORS policy', good: 'Open with Live Server\nhttp://127.0.0.1:5500/index.html', why: 'Модули загружаются только по адресу http. Нужен локальный сервер.', lint: { parse: false } },
      { title: 'Модуль не нашёлся', problem: 'Хотели подключить меню из data.js, а браузер пишет «Failed to resolve module specifier».', ask: 'Что не так в пути?', task: 'Подключить меню из data.js.', got: 'Failed to resolve module specifier.', file: 'main.js', bad: 'import { menu } from "data.js";\n// Failed to resolve module specifier', good: 'import { menu } from "./data.js";', why: 'Без `./` браузер ищет установленную библиотеку, а не файл рядом. Свой файл: `./` в начале и `.js` в конце.' },
      { title: 'greet не нашлась', problem: 'Хотели подключить функцию greet, а браузер пишет, что такого экспорта нет.', ask: 'Как берут default?', task: 'Подключить функцию greet.', got: 'does not provide an export named \'greet\'.', bad: [['greet.js', 'export default function greet(name) { … }'], ['main.js', 'import { greet } from "./greet.js";\n// SyntaxError: does not provide\n// an export named \'greet\'']], good: [['main.js', 'import greet from "./greet.js";']], why: 'Default берут без фигурных скобок.' },
      { title: 'total не нашлась', problem: 'Хотели подключить total из utils.js, а браузер пишет, что такого экспорта нет.', ask: 'Что забыли в utils.js?', task: 'Подключить total из utils.js.', got: 'does not provide an export named \'total\'.', bad: [['utils.js', 'function total(items) { … }'], ['main.js', 'import { total } from "./utils.js";\n// SyntaxError: does not provide\n// an export named \'total\'']], good: [['utils.js', 'export function total(items) { … }']], why: 'Без `export` функция видна только внутри своего файла.' },
      { title: 'Функция не нашлась', problem: 'Хотели подключить formatPrice, а браузер пишет, что экспорта formatprice нет.', ask: 'Что не так в имени?', task: 'Подключить formatPrice.', got: 'does not provide an export named \'formatprice\'.', file: 'main.js', bad: 'import { formatprice } from "./utils.js";\n// does not provide an export\n// named \'formatprice\'', good: 'import { formatPrice } from "./utils.js";', why: 'Имя в скобках должно совпасть с экспортом буква в букву, с большими и маленькими буквами.' },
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
      ['Разделение ответственности', 'separation of concerns', '«каждый файл своё»', 'data / utils / main'],
      ['Повторное использование', 'reuse', '«переиспользовать»', 'formatPrice везде'],
      ['Точка входа', 'entry point', '«энтри поинт»', 'main.js'],
    ],

    summary: [
      ['Модуль', 'module', ['Отдельный файл со своим кодом.', 'Наружу видно только то, что с `export`.', 'Один файл, одна задача.']],
      ['export', 'named', ['`export const x = 1`.', '`export function f() {}`.', 'Сколько угодно в файле.']],
      ['import', 'import', ['`import { a, b } from "./x.js"`.', 'Имена точно как в `export`.', 'Путь: `./` и `.js`, импорты в начале файла.']],
      ['export default', 'default', ['`export default function f() {}`.', 'Один на файл.', '`import f from "./f.js"`: без скобок, имя любое.']],
      ['as и * as', 'alias', ['`{ total as sum }`: другое имя.', '`import * as m`: всё одним объектом.', '`m.total(…)`: вызов через точку.']],
      ['Запуск', 'type="module"', ['`<script type="module" src="main.js">`.', 'Остальные файлы браузер грузит сам.', 'Только через сервер: Live Server.']],
    ],
    exceptions: [
      'Без `type="module"` браузер падает на первом `import`: SyntaxError.',
      'Двойной клик по index.html даёт ошибку CORS. Нужен Live Server.',
      'Путь без `./`: браузер ищет библиотеку и падает.',
      'Default без фигурных скобок, именованный в скобках.',
      'Имя именованного импорта точно как в экспорте, с регистром.',
      '`export default` только один на файл.',
      'Импорты пишут в начале файла, не внутри if и функций.',
      'Переменные модуля не видны в консоли браузера: у каждого модуля своя область.',
      '`import * as m`: ключи объекта m идут по алфавиту.',
      'Модуль выполняется один раз, даже если его импортируют несколько файлов.',
    ],
  };
})();
