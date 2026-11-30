/* TypeScript #4. Функции, колбэки и дженерики
   Переделан 27.11 ночью по образцу TypeScript #1 и порядку слайдов docs/STANDARD.md §2.6.0: цели и главное для итога, две разминки
   голосованием, «без кода» шаблоном движка, у каждой темы вопрос до объяснения и действие после. «Машинка T» (свой вид generic)
   оставлена: она показывает, какой тип TypeScript подставит вместо T. Задания практики и домашнее задание прежние. */
(() => {
  const SIG = 'function first<T>(items: T[]): T | undefined {\n  return items[0];\n}';
  const CALLS = [
    { call: 'first([10, 20, 30])', T: 'number', arg: 'number[]', res: 'number | undefined', val: '10', say: 'Массив чисел — TS подставил `T = number`. Результат — число (или undefined, если массив пуст).' },
    { call: 'first(["Чай", "Кофе"])', T: 'string', arg: 'string[]', res: 'string | undefined', val: '"Чай"', say: 'Та же функция, другой тип. `T = string` — и `.toUpperCase()` после проверки разрешён.' },
    { call: 'first(products)', T: 'Product', arg: 'Product[]', res: 'Product | undefined', val: '{ id: 1, title: "Uno", … }', say: 'С массивом товаров `T = Product` — после `?.` подсказки полей товара.' },
    { call: 'first([])', T: 'never', arg: 'never[]', res: 'undefined', val: 'undefined', say: 'Пустой массив — элементов нет, результат `undefined`. Поэтому в ответе `| undefined`.' },
  ];

  window.LESSON = {
    track: 'ts', n: 4, title: 'Функции, колбэки и дженерики', standard: 2,
    methods: ['void', 'Partial', 'Pick', 'Omit', 'keyof', 'extends'],
    materials: {
      joint: { title: 'Практика: утилиты каталога', files: ['src/main.ts', 'package.json', 'tsconfig.json'] },
      solo: { title: 'Дополнительно: помощники для задач', files: ['src/main.ts', 'package.json', 'tsconfig.json'] },
      homework: { title: 'Домашнее задание: утилиты каталога', files: ['src/main.ts', 'package.json', 'tsconfig.json'] },
    },
    platform: {
      homework: `«Утилиты каталога»

Пишем свои универсальные функции для каталога: аналоги map и filter с типизированными колбэками, поиск по id для любых объектов, обновление без мутаций через Partial и типы форм через Omit и Pick.

Как делать:
1. Скачайте homework.zip и распакуйте. Откройте папку в VS Code.
2. В терминале один раз: npm install
3. В src/main.ts только задание в комментариях. Код пишите под каждым шагом.
4. Запуск: npm start. Проверка типов: npm run check, должно быть 0 ошибок.

Что нужно сделать (10 шагов):
• тип функции-колбэка и свой filter;
• дженерики <T> и <T, R>: свой map;
• ограничение T extends { id: number }: findById;
• updateItem с Partial<T> без мутаций;
• Omit и Pick: типы формы и превью.

В конце main.ts письменно ответьте на 3 вопроса.
Если что-то забыли: презентация урока или шпаргалка SUMMARY.md в архиве.`,
    },

    cover: {
      goals: [
        // третье значение — главное по теме одной строкой: его учитель открывает в итоге урока (docs/STANDARD.md §2.6.3)
        ['Описать тип функции', 'fntype', '`(p: number) => string` описывает функцию, без результата `void`'],
        ['Передать колбэк с типом параметра', 'callback', 'Тип колбэка `(p: Product) => boolean` подсказывает поля p'],
        ['Написать функцию для любого типа через дженерик', 'generic', '`<T>` переменная для типа: TypeScript подставит её сам'],
        ['Ограничить дженерик нужным полем', 'extends', '`T extends { id: number }` обещает, что у T есть id'],
        ['Собрать новый тип из готового', 'utility', '`Omit` убирает поля, `Pick` берёт нужные, `Partial` делает все с `?`'],
      ],
    },
    end: {
      next: 'классы и ООП: корзина как класс и первое знакомство с внедрением зависимостей.',
    },

    // «Без кода» (шаблон движка scene): одна коробка, разные подписи; одна функция, разные типы
    scene: {
      main: {
        steps: [
          { art: 'box', label: 'Коробка «Книги»', tag: 'КНИГИ', say: 'Коробку подписали «Книги»: внутри только книги, кастрюлю не положат.' },
          { art: 'box', label: 'Та же коробка', tag: 'ИГРУШКИ', say: 'Та же коробка с подписью «Игрушки»: теперь внутри только игрушки.' },
          { art: 'editor', label: 'TypeScript', lines: ['first([10, 20]);', 'first(["Чай"]).toFixed();'], bad: [2, 15, 22], tip: 'T = string', say: 'Дженерик одна функция: TypeScript для каждого вызова подставляет свой тип T.' },
        ],
        sum: 'Дженерик: одна функция, тип подставляется при вызове.',
        term: 'generic — обобщённый тип',
      },
    },

    views: {
      // Дженерик-машинка: какой тип TS подставит вместо T
      generic(s, st, h) {
        const i = Math.max(0, Math.min(st.pick || 0, CALLS.length - 1)), c = CALLS[i];
        return '<div class="gn-wrap"><div class="gn-picks"><div class="caps">Вызов</div>' + CALLS.map((x, k) => '<button class="conv-pick ' + (k === i ? 'on' : '') + '" data-action="conv" data-value="' + k + '">' + h.hlJS(x.call) + '</button>').join('') + '</div>'
          + '<div class="gn-stage">' + h.codeWindow(SIG, { caption: 'utils.ts' })
          + '<div class="gn-flow"><div class="gn-box"><span class="caps">аргумент</span><code>' + h.hlJS(c.arg) + '</code></div><b>→</b><div class="gn-box t"><span class="caps">T =</span><code>' + h.hlJS(c.T) + '</code></div><b>→</b><div class="gn-box"><span class="caps">результат</span><code>' + h.hlJS(c.res) + '</code></div></div>'
          + '<div class="gn-sig">' + h.inlineCode('first<' + c.T + '>(items: ' + c.arg + '): ' + c.res) + '</div><div class="gn-val">вернёт: ' + h.hlJS(c.val) + '</div><div class="mem-step">' + h.rich(c.say) + '</div></div></div>';
      },
    },

    guess: {
      // думаем ДО объяснения: у каждой карточки вопрос и пояснение «почему»
      fn: {
        prompt: 'что скажет TS?', cols: 2,
        items: [
          ['const f: (n: number) => string =\n  (n) => n + " сом";', 'всё верно', 'boolean', 'Что скажет TS?', 'Получили число, вернули строку: как обещали.'],
          ['const f: (n: number) => string =\n  (n) => n * 2;', 'ошибка', 'error', 'Что скажет TS?', 'Вернули число, а обещали строку.'],
          ['function log(s: string): void {\n  console.log(s);\n}', 'всё верно', 'boolean', 'Что скажет TS?', 'void значит «ничего не возвращает».'],
          ['const g: (n: number) => string =\n  (n) => n.toUpperCase();', 'ошибка', 'error', 'Что скажет TS?', 'n число: у числа нет toUpperCase.'],
        ],
      },
      gen: {
        prompt: 'какой тип вернёт вызов?', cols: 2,
        items: [
          ['first([10, 20])', 'number | undefined', 'number', 'Какой тип?', 'Массив чисел: T стал number.'],
          ['first(["Чай", "Кофе"])', 'string | undefined', 'string', 'Какой тип?', 'Массив строк: T стал string.'],
          ['first(products)', 'Product | undefined', 'array', 'Какой тип?', 'Массив товаров: T стал Product.'],
          ['firstAny(products)', 'any ⚠', 'undefined', 'Какой тип?', 'Без дженерика тип потерян: any.'],
        ],
      },
      util: {
        prompt: 'какой тип получится?', cols: 2,
        items: [
          ['Omit<Product, "id">', '{ title; price }', 'array', 'Какой тип?', 'Omit убрал поле id.'],
          ['Pick<Product, "title">', '{ title }', 'array', 'Какой тип?', 'Pick взял только title.'],
          ['Partial<Product>', 'все поля с ?', 'array', 'Какой тип?', 'Partial сделал все поля необязательными.'],
          ['keyof Product', '"id" | "title" | "price"', 'string', 'Какой тип?', 'keyof даёт имена полей.'],
        ],
      },
    },

    slides: [
      { self: 'Тема урока: функции, колбэки и дженерики. Тип функции описывает, что она принимает и что возвращает. Дженерик это переменная для типа: одна функция работает с числами, строками и товарами и не теряет тип.\n\nНа обложке пять умений: в конце урока проверьте по ним себя.', type: 'cover', section: 'Начало', minutes: 1,
        notes: 'Прочитайте вслух пять пунктов. Звучит страшно, на деле дженерик это «переменная для типа». Ведите через конкретные примеры, а не через теорию.' },
      { self: 'Разминка по уроку JS #12: в filter передают функцию-колбэк. filter вызывает её для каждого товара, а она отвечает true или false.\n\nСегодня научимся описывать тип таких функций.', type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>колбэк</em>', lead: 'Урок JS #12: filter.', minutes: 2,
        code: 'const cheap = products.filter((p) => p.price < 1000);', question: 'Что такое (p) => p.price < 1000?', choices: ['Переменная', 'Функция-колбэк, которая возвращает true или false', 'Массив', 'Условие if'], correct: 1,
        explain: 'Это функция, которую filter вызывает для каждого товара. Сегодня научимся описывать тип таких функций.', notes: 'Голосование. Спросите: «что получает колбэк и что возвращает?»' },
      { self: 'Разминка по уроку TS #3: параметр бывает строкой или числом. Без проверки можно только то, что есть у обоих.\n\nСегодня узнаем, как написать функцию, которая работает с любым типом и не теряет его.', type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>union</em>', lead: 'Урок TS #3: строка или число.', minutes: 2,
        code: 'function show(v: string | number) {\n  return v.toFixed(2);\n}', question: 'Что скажет TS?', choices: ['Ошибка: у строки нет toFixed', 'Всё хорошо', 'Вернёт строку', 'Ошибка только при запуске'], correct: 0,
        explain: 'Без проверки можно только общее у всех вариантов. У строки нет toFixed. Сегодня дженерики: тип, который подставляется сам.', notes: 'Если ошиблись: вспомните воронку типов из TS #3.' },

      // ── без кода
      { self: 'Дженерик это одна функция для разных типов: тип подставляется при вызове.\n\nТак же коробка: одна и та же, а подпись решает, что внутри.\n\nЛистайте шаги кнопкой «Следующий шаг».', type: 'scene', demo: 'main', id: 'life', tag: 'без кода', section: 'Идея', title: 'Дженерик: одна функция <em>для любого типа</em>', lead: 'Тип подставляется при вызове.', minutes: 2,
        notes: 'Без кода. Аналогия: формочка для печенья. Форма одна, тесто разное. T это какое тесто.' },

      // ── тема 1: тип функции
      { self: 'Это новая запись, её ещё не объясняли. Тип функции пишут как стрелку: что получает и что вернёт. Подумайте над каждой карточкой и только потом откройте её.', type: 'guess', demo: 'fn', tag: 'как думаете', section: 'Функции', title: 'Что скажет <em>TypeScript</em>?', lead: 'Тип функции: что получает и что вернёт.', minutes: 2,
        notes: 'Ключевой вопрос: «вернули то, что обещали?»' },
      { self: 'Тип функции пишут как стрелку: `(price: number) => string`. Слева параметры, справа тип результата.\n\nЕсли тип функции известен, параметры в стрелке можно не подписывать: TypeScript знает, что `p` это число.\n\n`void` значит «ничего не возвращает»: функция только делает действие, как `forEach`.', id: 'fntype', focus: [[1, 1], [3, 4], [6, 9]], type: 'theory', tag: 'тема 1 из 5', section: 'Функции', title: 'Тип <em>функции</em>', lead: 'Что принимает и что возвращает.', minutes: 3,
        file: 'main.ts', code: 'type PriceFormatter = (price: number) => string;\n\nconst som: PriceFormatter = (p) => p + " сом";\nconst usd: PriceFormatter = (p) => "$" + (p / 89).toFixed(2);\n\n// функция без результата: void\nfunction logTitle(title: string): void {\n  console.log("Товар: " + title);\n}',
        items: [['(a: A) => R', 'Слева параметры, справа тип результата.', 'function type — тип функции'], ['Параметры сами', 'Тип известен: `(p) =>` без аннотации, TS знает, что p число.', 'contextual typing — тип из контекста'], ['void', 'Ничего не возвращает: только делает действие.', 'void — пустота']],
        notes: 'void как forEach из JS #12: делает, но не возвращает.' },
      { self: 'Проверьте себя: как описать тип функции «принимает число, возвращает строку»?', type: 'quiz', vote: true, tag: 'проверка', section: 'Функции', title: 'Как записать <em>тип функции</em>?', lead: 'Принимает число, возвращает строку.', minutes: 2,
        question: 'Как описать тип функции «принимает число, возвращает строку»?', choices: ['type F = (price: number) => string;', 'type F = (price: number): string;', 'type F = function(number): string;', 'type F = number => string;'], correct: 0,
        explain: 'Тип функции пишут стрелкой: параметры в скобках, тип результата после `=>`.', notes: 'Голосование. Частая путаница: двоеточие пишут в самой функции, стрелку в типе.' },

      // ── тема 2: колбэк
      { self: 'Проверьте себя до объяснения: функция countBy принимает товары и колбэк, который возвращает true или false. Что скажет TypeScript на опечатку внутри колбэка?', type: 'quiz', vote: true, tag: 'как думаете', section: 'Колбэки', title: 'Заметит ли <em>опечатку</em>?', lead: 'test: (p: Product) => boolean', minutes: 2,
        code: 'countBy(products, (p) => p.titel === "Uno");', question: 'Что скажет TS?', choices: ['Ошибка: у Product нет titel', 'Всё хорошо', 'Вернёт 0', 'Ошибка только при запуске'], correct: 0,
        explain: 'Тип колбэка говорит, что p это Product. Поэтому TypeScript знает его поля и ловит опечатку.', notes: 'Голосование до объяснения.' },
      { self: 'Колбэк в параметре описывают типом функции: `test: (p: Product) => boolean`. Так видно, что колбэк получит и что должен вернуть.\n\nВнутри стрелки TypeScript знает тип `p` и подсказывает поля. Колбэк вернул не то: ошибка.\n\nТак устроены `filter` и `map` внутри.', id: 'callback', focus: [[1, 4], [12, 12], [13, 13]], type: 'theory', tag: 'тема 2 из 5', section: 'Колбэки', title: 'Колбэк <em>в параметре</em>', lead: 'Своя функция, которая принимает функцию.', minutes: 2,
        file: 'main.ts', code: 'function countBy(\n  items: Product[],\n  test: (p: Product) => boolean,\n): number {\n  let count = 0;\n  for (const p of items) {\n    if (test(p)) count++;\n  }\n  return count;\n}\n\ncountBy(products, (p) => p.price < 1000);   // p это Product\ncountBy(products, (p) => p.titel);          // ✗ опечатка',
        items: [['Тип колбэка', '`test: (p: Product) => boolean`: что придёт и что вернуть.', 'callback type — тип колбэка'], ['Подсказки внутри', 'В стрелке TS знает тип `p` и подсказывает поля.', 'inference — вывод типа'], ['Защита', 'Колбэк вернул не то: ошибка в редакторе.', 'type check — проверка типов']],
        notes: 'Это ровно то, как устроены filter и map внутри.' },
      { self: 'Попробуйте сами: колбэк для фильтра отвечает «да» или «нет». Что он возвращает?', type: 'try', tag: 'пропуски', section: 'Колбэки', title: 'Опишите <em>колбэк</em>', lead: 'Скажите, что вписать вместо ___. Потом откроем решение.', minutes: 2,
        code: [['задача', '// колбэк фильтра: получает товар,\n// отвечает: подходит или нет']], file: 'main.ts', task: 'Что возвращает колбэк фильтра?',
        how: 'function filterBy(\n  items: Product[],\n  test: (p: Product) => ___,\n): Product[] { … }',
        answer: 'function filterBy(\n  items: Product[],\n  test: (p: Product) => boolean,\n): Product[] { … }',
        lines: [['=> boolean', 'колбэк отвечает «подходит или нет»: true или false.']],
        notes: 'Доп. вопрос: «а у колбэка для map что вернётся?» Новое значение любого типа.' },

      // ── тема 3: дженерики
      { self: 'Новая запись: функция first с угловыми скобками <T>. Какой тип вернёт каждый вызов? Подумайте и только потом откройте карточку.', type: 'guess', demo: 'gen', tag: 'как думаете', section: 'Дженерики', title: 'Какой тип <em>вернёт вызов</em>?', lead: 'function first<T>(items: T[]): T | undefined', minutes: 2,
        notes: 'Коварная последняя: firstAny теряет тип. Покажите контраст с дженериком.' },
      { self: 'Дженерик это переменная для типа. В угловых скобках `<T>` объявляют параметр-тип, буква любая, принято T.\n\nПри каждом вызове TypeScript смотрит на аргумент и сам подставляет T: числа, строки, товары.\n\n`any` теряет тип, и опечатку никто не заметит. Дженерик тип сохраняет. Вы уже видели такие: `Array<number>`, `Promise<Product[]>`, `Record<K, V>`.', id: 'generic', focus: [[1, 3], [5, 8], [9, 10]], type: 'theory', tag: 'тема 3 из 5', section: 'Дженерики', title: 'Дженерик: <em>переменная для типа</em>', lead: 'Функция работает с любым типом и не теряет его.', minutes: 3,
        file: 'utils.ts', code: '// без дженерика тип теряется\nfunction firstAny(items: any[]): any { return items[0]; }\nfirstAny(products).titel;      // TS молчит ✗\n\n// с дженериком тип сохраняется\nfunction first<T>(items: T[]): T | undefined {\n  return items[0];\n}\nfirst(products)?.title;        // Product → подсказки ✓\nfirst([10, 20])?.toFixed(1);   // number ✓',
        items: [['<T>', 'Параметр-тип в угловых скобках. Буква любая, принято T.', 'generic — обобщённый тип'], ['Подставляется сам', 'TS смотрит на аргумент и выводит T при каждом вызове.', 'type inference — вывод типа'], ['Вместо any', 'any теряет тип, дженерик сохраняет.', 'type-safe — безопасно по типам']],
        notes: 'Аналогия: формочка для печенья. useState<Product[]> в React это тот же приём.' },
      { self: 'Машинка T: выберите вызов и посмотрите, какой тип TypeScript подставит вместо T.', type: 'generic', tag: 'машинка T', section: 'Дженерики', title: 'Что TS подставит <em>вместо T</em>', lead: 'Одна функция, разные вызовы.', minutes: 2,
        notes: 'На каждом вызове спрашивайте: «что будет T?» Покажите в VS Code: наведите на first в каждом вызове.' },
      { self: 'Проверьте себя: нужно ли писать тип в угловых скобках при вызове `first([1, 2])`?', type: 'quiz', vote: true, tag: 'проверка', section: 'Дженерики', title: 'Писать <em>first&lt;number&gt;</em>?', lead: 'Вызов first([1, 2])', minutes: 2,
        question: 'Нужно ли писать first<number>([1, 2])?', choices: ['Нет, TS выведет T = number сам', 'Да, всегда', 'Да, иначе будет any', 'Нельзя: будет ошибка'], correct: 0,
        explain: 'TypeScript смотрит на аргумент и подставляет T сам. Писать явно нужно редко.', notes: 'Голосование.' },

      // ── тема 4: ограничение T
      { self: 'Проверьте себя до объяснения: универсальный поиск по id. Что скажет TypeScript на `i.id`?', type: 'quiz', vote: true, tag: 'как думаете', section: 'Ограничения', title: 'Знает ли TS <em>про id</em>?', lead: 'Про T ничего не известно.', minutes: 2,
        code: 'function byId<T>(items: T[], id: number) {\n  return items.find((i) => i.id === id);\n}', question: 'Что скажет TS?', choices: ['Ошибка: у T нет поля id', 'Всё хорошо', 'Вернёт undefined', 'Ошибка только при запуске'], correct: 0,
        explain: 'Про T TypeScript ничего не знает: это может быть и число. Поэтому поле id брать нельзя.', notes: 'Голосование до объяснения. Подведите: как пообещать, что у T есть id?' },
      { self: '`T extends { id: number }` значит «T любой тип, но с полем id». Теперь TypeScript разрешает `item.id`, а вызов с массивом чисел подчеркнёт.\n\n`keyof T` даёт имена полей типа: `"id" | "title" | "price"`. Так в sortBy можно передать только существующее поле.\n\nСортируем копию `[...items]`: исходный массив не трогаем, как в JS #13.', id: 'extends', focus: [[1, 3], [4, 6], [8, 12]], type: 'theory', tag: 'тема 4 из 5', section: 'Ограничения', title: 'Ограничить <em>T</em>', lead: 'Когда у T должно быть определённое поле.', minutes: 2,
        file: 'utils.ts', code: 'function findById<T extends { id: number }>(items: T[], id: number) {\n  return items.find((item) => item.id === id);\n}\nfindById(products, 2);   // ✓ у товара есть id\nfindById(users, 5);      // ✓ у пользователя тоже\nfindById([1, 2], 1);     // ✗ у числа нет id\n\nfunction sortBy<T>(items: T[], key: keyof T): T[] {\n  return [...items].sort((a, b) => (a[key] < b[key] ? -1 : 1));\n}\nsortBy(products, "price");   // ✓\nsortBy(products, "prise");   // ✗',
        items: [['T extends {…}', '«T любой тип, но с полем id».', 'generic constraint — ограничение'], ['keyof T', 'Имена полей: `"id" | "title" | "price"`.', 'keyof — ключи типа'], ['Копия', '`[...items].sort`: исходный массив не меняем.', 'immutable — без изменения оригинала']],
        notes: 'keyof даёт подсказки при вызове: sortBy(products, " и список полей.' },
      { self: 'Попробуйте сами: пообещайте TypeScript, что у T есть числовое поле id.', type: 'try', tag: 'пропуски', section: 'Ограничения', title: 'Ограничьте <em>T</em>', lead: 'Скажите, что вписать вместо ___. Потом откроем решение.', minutes: 2,
        code: [['задача', '// найти по id в любом массиве объектов с id']], file: 'utils.ts', task: 'Что вписать после extends?',
        how: 'function byId<T extends ___>(items: T[], id: number) {\n  return items.find((i) => i.id === id);\n}',
        answer: 'function byId<T extends { id: number }>(items: T[], id: number) {\n  return items.find((i) => i.id === id);\n}',
        lines: [['{ id: number }', 'обещание: у T есть числовое поле id.']],
        notes: 'Доп. вопрос: «что скажет TS на byId(["a"], 1)?» Ошибка: у строки нет id.' },

      // ── тема 5: служебные типы
      { self: 'Служебные типы собирают новый тип из готового. Какой тип получится? Подумайте и только потом откройте карточку.', type: 'guess', demo: 'util', tag: 'как думаете', section: 'Служебные типы', title: 'Какой тип <em>получится</em>?', lead: 'Product: id, title, price.', minutes: 2,
        notes: 'Пусть догадаются по английским словам: omit пропустить, pick выбрать, partial частичный.' },
      { self: '`Omit<Product, "id">` это Product без поля id: форма создания товара.\n\n`Pick<Product, "title" | "price">` берёт только нужные поля: превью, карточка.\n\n`Partial<Product>` делает все поля необязательными: изменения, фильтры. Так пишут обновление без мутаций: `{ ...p, ...changes }`.', id: 'utility', focus: [[3, 3], [4, 4], [5, 9]], type: 'theory', tag: 'тема 5 из 5', section: 'Служебные типы', title: 'Partial, Pick, <em>Omit</em>', lead: 'Новые типы из готовых без копирования.', minutes: 2,
        file: 'types.ts', code: 'interface Product { id: number; title: string; price: number }\n\ntype ProductForm = Omit<Product, "id">;        // { title; price }\ntype Preview = Pick<Product, "title" | "price">;\ntype ProductPatch = Partial<Product>;         // все поля с ?\n\nfunction update(p: Product, changes: Partial<Product>): Product {\n  return { ...p, ...changes };\n}\nupdate(uno, { price: 500 });   // ✓ только цена',
        items: [['Omit', 'Тип без указанных полей. Форма создания без id.', 'Omit — без'], ['Pick', 'Только указанные поля. Превью, карточка.', 'Pick — выбрать'], ['Partial', 'Все поля необязательные. Изменения, фильтры.', 'Partial — частичный']],
        notes: 'Required обратный Partial. Readonly<T> делает все поля только для чтения.' },
      { self: 'Проверьте себя: какой тип нужен для формы создания товара, где id ещё нет?', type: 'quiz', vote: true, tag: 'проверка', section: 'Служебные типы', title: 'Тип для <em>формы создания</em>', lead: 'Product: id, title, price. id ещё нет.', minutes: 2,
        question: 'Какой тип у формы создания товара без id?', choices: ['Omit<Product, "id">', 'Pick<Product, "id">', 'Partial<Product>', 'Product'], correct: 0,
        explain: 'Omit убирает поле id: в форме остаются title и price.', notes: 'Голосование. Подведите к практике: утилиты каталога.' },

      { self: 'Типичные ошибки. Прочитайте, что хотели и что получилось, и ответьте на вопрос до того, как откроете исправление.', type: 'bugs', tag: 'отладка', section: 'Ошибки', title: 'Почему <em>красное</em>?', lead: 'Сначала читаем текст ошибки, потом исправляем.', minutes: 3,
        notes: 'Особенно частая: забыли <T> перед скобками.' },
      { type: 'type', tag: 'на время', section: 'Практика', title: 'Печатаем <em>код</em>', lead: 'Код из тем урока: наберите его сами и сравните с прошлым разом.', minutes: 5, self: "Нажмите на код и печатайте прямо по нему, пока идёт время. Ещё не набранное — бледное, набранное верно — ярким цветом, ошибка — красным. Раскладка — английская. Отступы в начале строк можно не ставить. Результат — знаков в минуту: в следующий раз сравните с собой.", notes: 'Выберите время на код (− и +) и нажмите «Старт» — у всех пойдёт время; самим печатать не нужно. Под кодом видно, кто сколько набрал. «Закончить» — остановить раньше, «Следующий код» — дальше. Цель — привычка печатать код быстро, а не соревнование: результат каждый видит только свой.' },
      { self: 'В классе эту практику каждый делает сам, шаг за шагом, а преподаватель помогает. Сделайте так же.\n\nСкачайте ZIP, распакуйте и откройте папку в VS Code. В терминале: npm install (один раз), потом npm start. В конце npm run check: 0 ошибок.', type: 'practice', practice: 'joint', tag: 'каждый сам', section: 'Практика', title: 'Практика: <em>утилиты каталога</em>', lead: 'filterBy, sortBy, groupBy для любых массивов.', minutes: 25,
        notes: 'Каждый делает сам по шагам ТЗ, вы ходите по классу и помогаете; где многие застряли, покажите шаг на экране. Сценарий: teacher/JOINT-GUIDE.md. Где многие застряли, покажите шаг на экране и спросите: «что здесь T?», «что вернёт колбэк?»' },
      { self: 'Проверьте себя: это те же пункты, что были на обложке. Получится сделать каждый без подсказки? Если не уверены, нажмите «К слайду» и вернитесь к теме.\n\nПотом пройдите тест урока. Дальше самостоятельная работа и домашнее задание.', type: 'end', section: 'Итог', minutes: 3,
        notes: 'Откройте пункты по одному: группа говорит своими словами, вы открываете главное. Потом тест урока. Домашка: утилиты каталога.' },
      { self: 'Весь урок на одном экране. Если какая-то строка непонятна, вернитесь к слайду с этой темой (кнопка «Слайды» внизу справа или клавиша G).', type: 'summary', part: 'concepts', tag: 'шпаргалка', section: 'Итог', title: 'Весь урок <em>на одном экране</em>', lead: 'Сфотографируйте или скачайте: она есть в архиве.', minutes: 1,
        notes: 'Не читайте: покажите и скажите, что она есть в архиве (SUMMARY.md).' },
      { self: 'Дополнительное задание: помощники для задач. findById, Partial и Pick на списке задач.\n\nПосле каждого шага запускайте npm run check: 0 ошибок.', type: 'practice', practice: 'solo', tag: 'по желанию', section: 'Практика', title: 'Дополнительно: <em>помощники для задач</em>', lead: 'findById, Partial и Pick на списке задач.', minutes: 15,
        notes: 'Для тех, кто сделал практику урока раньше. Спрашивайте: «что здесь T?» Не успели: по желанию дома.' },
    ],

    bugs: [
      { title: 'Нет <T>', problem: 'Хотели универсальную функцию first, а TS пишет: «Cannot find name \'T\'».', ask: 'Где объявляют параметр-тип?', bad: 'function first(items: T[]): T {\n  return items[0];\n}\n// Cannot find name \'T\'', good: 'function first<T>(items: T[]): T | undefined {\n  return items[0];\n}', why: 'Параметр-тип объявляют в угловых скобках перед круглыми.' },
      { title: 'any вместо дженерика', problem: 'Опечатка titel прошла без единого предупреждения.', ask: 'Почему TS ничего не заметил?', bad: 'function last(items: any[]): any { … }\nlast(products).titel;   // молчит', good: 'function last<T>(items: T[]): T | undefined { … }', why: 'any теряет тип — опечатки не видно.' },
      { title: 'Поле, которого нет у T', problem: 'Хотели найти элемент по id, а TS пишет: «Property \'id\' does not exist on type \'T\'».', ask: 'Как пообещать TS, что у T есть id?', bad: 'function byId<T>(items: T[], id: number) {\n  return items.find((i) => i.id === id);\n}\n// Property \'id\' does not exist on type \'T\'', good: 'function byId<T extends { id: number }>(…)', why: 'Про T ничего не известно. extends обещает, что поле id есть.' },
      { title: 'Колбэк возвращает не то', problem: 'Хотели посчитать товары по условию, а TS ругается на колбэк.', ask: 'Что должен возвращать колбэк?', bad: 'countBy(products, (p) => p.title);\n// string → boolean ✗', good: 'countBy(products, (p) => p.title === "Uno");', why: 'Тип колбэка требует boolean.' },
      { title: 'sort мутирует', problem: 'Хотели отсортированную копию, а исходный массив тоже изменился.', ask: 'Что делает sort с массивом?', bad: 'function sortBy<T>(items: T[], key: keyof T) {\n  return items.sort(…);   // исходный изменился!\n}', good: 'return [...items].sort(…);', why: '`sort` меняет массив на месте. Сначала копия.' },
      { title: 'Omit с опечаткой', problem: 'Хотели форму без поля id, а id в ней остался.', ask: 'Что не так в ключе для Omit?', bad: 'type Form = Omit<Product, "ID">;\n// id останется!', good: 'type Form = Omit<Product, "id">;', why: 'Omit не проверяет, что ключ существует. Регистр важен.' },
    ],

    practice: {
      joint: {
        title: 'Утилиты каталога', files: 'src/main.ts',
        tasks: [
          ['Формат цены', 'type PriceFormatter', 'НОВОЕ: тип функции'],
          ['Вывести товар', '(): void', 'НОВОЕ: void'],
          ['Посчитать', 'test: (p) => boolean', 'колбэк'],
          ['Первый', 'first<T>', 'НОВОЕ: дженерик'],
          ['Отобрать', 'filterBy<T>', 'дженерик + колбэк'],
          ['Сортировать', 'key: keyof T', 'НОВОЕ: keyof'],
          ['Группировать', 'Record<string, T[]>', 'TS #2'],
          ['Новый товар', 'Omit<Product, "id">', 'НОВОЕ: Omit'],
        ],
      },
      solo: {
        title: 'Помощники для задач', files: 'src/main.ts',
        tasks: [
          ['Проверка', 'type Check', 'тип функции'],
          ['Печать', 'void', 'void'],
          ['Последний', 'last<T>', 'дженерик'],
          ['По id', 'T extends { id }', 'ограничение'],
          ['Пользователь', 'findById(users)', 'тот же код'],
          ['Обновить', 'Partial<Task>', 'служебный тип'],
          ['Превью', 'Pick<Task, …>', 'служебный тип'],
          ['Сколько', 'countBy<T>', 'дженерик + колбэк'],
        ],
      },
    },

    glossary: [
      ['Тип функции', 'function type', '«тип функции»', '(p: number) => string'],
      ['Без результата', 'void', '«войд»', '(): void'],
      ['Колбэк', 'callback', '«колбэк»', 'test: (p) => boolean'],
      ['Дженерик', 'generic', '«дженерик»', 'first<T>'],
      ['Параметр-тип', 'type parameter', '«тип-параметр», «T»', '<T>'],
      ['Ограничение', 'constraint', '«констрейнт»', 'T extends { id: number }'],
      ['Ключи типа', 'keyof', '«кейоф»', 'keyof Product'],
      ['Частичный', 'Partial', '«паршл»', 'Partial<Product>'],
      ['Выбрать поля', 'Pick', '«пик»', 'Pick<Product, "title">'],
      ['Без полей', 'Omit', '«омит»', 'Omit<Product, "id">'],
      ['Обязательные', 'Required', '«риквайред»', 'Required<User>'],
      ['Обещание', 'Promise<T>', '«промис оф ти»', 'Promise<Product[]>'],
      ['Служебные типы', 'utility types', '«ютилити тайпс»', 'Partial · Pick · Omit'],
      ['Вывод аргумента типа', 'type inference', '«выводится»', 'first([1]) → number'],
    ],

    summary: [
      ['Тип функции', 'function type', ['`(price: number) => string`.', '`void` — ничего не возвращает.', 'Тип параметров колбэка выводится сам.']],
      ['Колбэки', 'callbacks', ['`test: (p: Product) => boolean`.', 'Внутри колбэка — подсказки полей.', 'Не тот результат — ошибка.']],
      ['Дженерики', '<T>', ['`function first<T>(items: T[]): T | undefined`.', 'T подставляется при вызове.', 'Вместо any — тип сохраняется.']],
      ['Ограничения', 'extends · keyof', ['`T extends { id: number }` — у T есть id.', '`key: keyof T` — только имена полей.', 'Подсказки ключей при вызове.']],
      ['Служебные типы', 'utility types', ['`Partial<T>` — все поля с ?.', '`Pick<T, "a">` — только a.', '`Omit<T, "id">` — без id.']],
      ['Готовые дженерики', 'built-in', ['`Array<T>` = `T[]`.', '`Promise<T>` — у async-функций.', '`Record<K, V>` — словарь.']],
    ],
    exceptions: [
      '`<T>` объявляют до круглых скобок: `first<T>(…)`.',
      'Без `extends` у T нельзя брать поля.',
      'any теряет тип — дженерик сохраняет.',
      'Колбэк в filter должен вернуть boolean.',
      '`sort` мутирует массив — сначала копия.',
      'Omit/Pick не ловят опечатку в имени ключа у Omit.',
      '`Partial<T>` делает необязательными ВСЕ поля.',
      'Тип функции пишут через `=>`, а не `:` перед результатом.',
      'async-функция всегда возвращает `Promise<…>`.',
      'Дженерик выводится сам — `first<number>([1])` писать не нужно.',
    ],
  };
})();
