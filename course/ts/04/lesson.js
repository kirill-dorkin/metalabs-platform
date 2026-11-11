/* TypeScript #4. Функции, колбэки и дженерики */
(() => {
  const SIG = 'function first<T>(items: T[]): T | undefined {\n  return items[0];\n}';
  const CALLS = [
    { call: 'first([10, 20, 30])', T: 'number', arg: 'number[]', res: 'number | undefined', val: '10', say: 'Массив чисел — TS подставил `T = number`. Результат — число (или undefined, если массив пуст).' },
    { call: 'first(["Чай", "Кофе"])', T: 'string', arg: 'string[]', res: 'string | undefined', val: '"Чай"', say: 'Та же функция, другой тип. `T = string` — и `.toUpperCase()` после проверки разрешён.' },
    { call: 'first(products)', T: 'Product', arg: 'Product[]', res: 'Product | undefined', val: '{ id: 1, title: "Uno", … }', say: 'С массивом товаров `T = Product` — после `?.` подсказки полей товара.' },
    { call: 'first([])', T: 'never', arg: 'never[]', res: 'undefined', val: 'undefined', say: 'Пустой массив — элементов нет, результат `undefined`. Поэтому в ответе `| undefined`.' },
  ];

  window.LESSON = {
    track: 'ts', n: 4, title: 'Функции, колбэки и дженерики',
    methods: ['void', 'Partial', 'Pick', 'Omit', 'keyof', 'extends'],
    materials: {
      joint: { title: 'Вместе: утилиты каталога', files: ['src/main.ts', 'package.json', 'tsconfig.json'] },
      solo: { title: 'Самостоятельно: помощники для задач', files: ['src/main.ts', 'package.json', 'tsconfig.json'] },
      homework: { title: 'Домашнее задание: утилиты каталога', files: ['src/main.ts', 'package.json', 'tsconfig.json'] },
    },
    platform: {
      homework: `«Утилиты каталога»

Пишем свои универсальные функции для каталога: аналоги map и filter с типизированными колбэками, поиск по id для любых объектов, обновление без мутаций через Partial и типы форм через Omit и Pick.

Как делать:
1. Скачайте homework.zip и распакуйте. Откройте папку в VS Code.
2. В терминале один раз: npm install
3. В src/main.ts только задание в комментариях. Код пишите под каждым шагом.
4. Запуск: npm start. Проверка типов: npm run check — 0 ошибок.

Что нужно сделать (10 шагов):
• тип функции-колбэка и свой filter;
• дженерики <T> и <T, R> — свой map;
• ограничение T extends { id: number } — findById;
• updateItem с Partial<T> без мутаций;
• Omit и Pick — типы формы и превью.

В конце main.ts письменно ответьте на 3 вопроса.
Если что-то забыли — презентация урока или шпаргалка SUMMARY.md в архиве.`,
    },

    cover: {
      h1: 'Одна функция —<br><span>любые типы</span>',
      sub: 'Типы колбэков, void и дженерики: пишем утилиты один раз и используем с товарами, пользователями, задачами — с полной проверкой типов.',
      pills: ['(p: Product) => boolean', 'void', '<T>', 'T extends', 'keyof T', 'Partial · Pick · Omit'],
      console: [['first([10, 20])', 'number', 'number'], ['first(["Чай"])', 'string', 'string'], ['first(products)', 'Product', 'object'], ['Omit<Product, "id">', 'форма без id', 'object']],
      input: 'function first<T>(items: T[]): T | undefined',
      caption: 'generics',
    },
    end: {
      h1: 'Тип — тоже<br><em>параметр.</em>',
      p: 'Тип колбэка описывает, что функция получит и вернёт. Дженерик <T> — переменная для типа: TS подставляет её сам при вызове. extends ограничивает T, keyof берёт имена полей, а Partial, Pick и Omit собирают новые типы из готовых.',
      tags: ['(item: T) => boolean', '(): void', 'first<T>(items: T[])', 'T extends { id: number }', 'key: keyof T', 'Omit<Product, "id">'],
      next: 'классы и ООП — корзина как класс и первое знакомство с внедрением зависимостей.',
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
      main: {
        prompt: 'какой тип?', cols: 4,
        items: [['() => console.log("x")', '() => void', 'undefined'], ['first(["a", "b"])', 'string | undefined', 'string'], ['Partial<{ a: number }>', '{ a?: number }', 'object'], ['Omit<{ id; title }, "id">', '{ title }', 'object'],
          ['Pick<Product, "price">', '{ price: number }', 'object'], ['keyof { id; title }', '"id" | "title"', 'string'], ['Array<number>', 'number[]', 'array'], ['async (): Promise<string>', 'вернёт Promise', 'object']],
      },
    },

    slides: [
      { type: 'cover', section: 'Начало', minutes: 1, notes: 'TypeScript #4. Самая «программистская» тема: функции как типы и дженерики. Звучит страшно — на деле это «переменная для типа». Ведите через конкретные примеры, не через теорию. План: 5 — разминка, 40 — теория с машинкой T, 25 — вместе, 15 — сами, 5 — итог.' },
      { type: 'quiz', tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>JS #12</em>', lead: 'Колбэк в filter.', minutes: 2,
        code: 'const cheap = products.filter((p) => p.price < 1000);', question: 'Что такое (p) => p.price < 1000?', choices: ['Переменная', 'Функция-колбэк, которая возвращает boolean', 'Массив', 'Условие if'], correct: 1,
        explain: 'Это функция, которую filter вызывает для каждого товара. Сегодня научимся описывать тип таких функций.', notes: '' },
      { type: 'theory', tag: 'типы функций', section: 'Функции', title: 'Тип <em>функции</em>', lead: 'Что принимает и что возвращает.', minutes: 3,
        code: 'type PriceFormatter = (price: number) => string;\n\nconst som: PriceFormatter = (p) => p + " сом";\nconst usd: PriceFormatter = (p) => "$" + (p / 89).toFixed(2);\n\n// функция без результата — void\nfunction logTitle(title: string): void {\n  console.log("Товар: " + title);\n}',
        items: [['(a: A) => R', 'Тип функции: параметры и тип результата после стрелки.', 'function type — тип функции'], ['Параметры выводятся', 'Если тип известен — `(p) =>` без аннотации: TS знает, что p — number.', 'contextual typing'], ['void', 'Функция ничего не возвращает — только делает действие.', 'void — пустота']],
        notes: 'void — как forEach из JS #12: делает, но не возвращает.' },
      { type: 'theory', tag: 'колбэки', section: 'Функции', title: 'Колбэк в <em>параметре</em>', lead: 'Своя функция, которая принимает функцию.', minutes: 3,
        code: 'function countBy(\n  items: Product[],\n  test: (p: Product) => boolean,\n): number {\n  let count = 0;\n  for (const p of items) {\n    if (test(p)) count++;\n  }\n  return count;\n}\n\ncountBy(products, (p) => p.price < 1000);   // p — Product!\ncountBy(products, (p) => p.titel);          // ✗ опечатка',
        items: [['Тип колбэка', '`test: (p: Product) => boolean` — что придёт и что вернуть.', 'callback type'], ['Подсказки внутри', 'В стрелке TS знает тип `p` — подсказывает поля.', 'inference'], ['Защита', 'Колбэк вернул не то — ошибка.', 'type check']],
        notes: 'Это ровно то, как устроены filter и map внутри.' },
      { type: 'theory', tag: 'дженерики', section: 'Дженерики', title: 'Дженерик — <em>переменная для типа</em>', lead: 'Функция работает с любым типом и не теряет его.', minutes: 4,
        code: '// без дженерика — теряем тип\nfunction firstAny(items: any[]): any { return items[0]; }\nfirstAny(products).titel;      // TS молчит ✗\n\n// с дженериком — тип сохраняется\nfunction first<T>(items: T[]): T | undefined {\n  return items[0];\n}\nfirst(products)?.title;        // Product → подсказки ✓\nfirst([10, 20])?.toFixed(1);   // number ✓',
        items: [['<T>', 'Параметр-тип. Буква любая, принято T (Type).', 'generic — обобщённый тип'], ['Подставляется сам', 'TS смотрит на аргумент и выводит T при каждом вызове.', 'type argument inference'], ['Вместо any', 'any теряет тип, дженерик — сохраняет.', 'type-safe']],
        notes: 'Аналогия: формочка для печенья. Форма одна, тесто разное — шоколадное, ванильное. T — какое тесто.' },
      { type: 'generic', tag: 'машинка T', section: 'Дженерики', title: 'Что TS подставит <em>вместо T</em>', lead: 'Одна функция — разные вызовы.', minutes: 4, notes: 'На каждом вызове спрашивайте: «что будет T?» Покажите в VS Code: наведите на first в каждом вызове.' },
      { type: 'theory', tag: 'вы их знаете', section: 'Дженерики', title: 'Дженерики, которые <em>вы уже видели</em>', lead: 'Угловые скобки встречались всё время.', minutes: 2,
        code: 'const list: Array<number> = [1, 2, 3];   // то же, что number[]\nconst stock: Record<string, number> = {};  // TS #2\n\nasync function load(): Promise<Product[]> {\n  const res = await fetch("products.json");\n  return res.json();\n}\n\n// React (скоро):\n// useState<Product[]>([])',
        items: [['Array<T>', 'Массив элементов типа T.', 'Array<T>'], ['Promise<T>', 'Обещание, которое вернёт T. Тип async-функций.', 'Promise<T>'], ['Record<K, V>', 'Словарь — тоже дженерик с двумя параметрами.', 'Record<K, V>']],
        notes: 'useState<Product[]> в React — тот же приём.' },
      { type: 'theory', tag: 'extends и keyof', section: 'Ограничения', title: 'Ограничить <em>T</em>', lead: 'Когда нужно, чтобы у T было определённое поле.', minutes: 3,
        code: 'function findById<T extends { id: number }>(items: T[], id: number) {\n  return items.find((item) => item.id === id);\n}\nfindById(products, 2);   // ✓ у товара есть id\nfindById(users, 5);      // ✓ у пользователя тоже\nfindById([1, 2], 1);     // ✗ у числа нет id\n\nfunction sortBy<T>(items: T[], key: keyof T): T[] {\n  return [...items].sort((a, b) => (a[key] < b[key] ? -1 : 1));\n}\nsortBy(products, "price");   // ✓\nsortBy(products, "prise");   // ✗',
        items: [['T extends {…}', '«T — любой тип, но с полем id».', 'generic constraint — ограничение'], ['keyof T', 'Union имён полей: `"id" | "title" | "price"`.', 'keyof — ключи типа'], ['Копия', '`[...items].sort` — не мутируем исходный (JS #13).', 'immutable']],
        notes: 'keyof даёт подсказки при вызове: sortBy(products, " → список полей.' },
      { type: 'theory', tag: 'служебные типы', section: 'Служебные типы', title: 'Partial, Pick, <em>Omit</em>', lead: 'Новые типы из готовых — без копирования.', minutes: 3,
        code: 'interface Product { id: number; title: string; price: number }\n\ntype ProductForm = Omit<Product, "id">;        // { title; price }\ntype Preview = Pick<Product, "title" | "price">;\ntype ProductPatch = Partial<Product>;         // все поля с ?\n\nfunction update(p: Product, changes: Partial<Product>): Product {\n  return { ...p, ...changes };\n}\nupdate(uno, { price: 500 });   // ✓ только цена',
        items: [['Omit', 'Тип без указанных полей. Форма создания — без id.', 'Omit — без'], ['Pick', 'Только указанные поля. Превью, карточка.', 'Pick — выбрать'], ['Partial', 'Все поля необязательные. Изменения, фильтры.', 'Partial — частичный']],
        notes: 'Required — обратный Partial. Readonly<T> — все поля только для чтения.' },
      { type: 'guess', tag: 'игра', section: 'Закрепление', title: 'Какой <em>тип</em>?', lead: 'Ученик отвечает — кликните по карточке.', minutes: 4, notes: 'Пусть проверяют наведением мыши в Playground.' },
      { type: 'bugs', tag: 'отладка', section: 'Ошибки', title: 'Почему <em>красное</em>?', lead: 'Читаем ошибку — исправляем.', minutes: 4, notes: 'Особенно частая: забыли <T> перед скобками.' },
      { type: 'practice', practice: 'joint', tag: 'вместе', section: 'Практика', title: 'Вместе: <em>утилиты каталога</em>', lead: 'filterBy, sortBy, groupBy — для любых массивов.', minutes: 25, notes: 'Сценарий — teacher/JOINT-GUIDE.md.' },
      { type: 'practice', practice: 'solo', tag: 'сами', section: 'Практика', title: 'Самостоятельно: <em>помощники для задач</em>', lead: 'findById, Partial и Pick на списке задач.', minutes: 15, notes: 'Спрашивайте: «что здесь T?»' },
      { type: 'glossary', tag: 'словарь', section: 'Итог', title: 'Словарь <em>разработчика</em>', lead: 'Как это называют в документации, на собеседованиях и в команде.', minutes: 3, notes: 'Вы говорите русский термин — группа хором английский.' },
      { type: 'summary', part: 'concepts', tag: 'шпаргалка 1/2', section: 'Итог', title: 'Шпаргалка: <em>главное</em>', lead: 'Весь урок на одном экране.', minutes: 3, notes: 'Пусть сфотографируют или скачают.' },
      { type: 'summary', part: 'exceptions', tag: 'шпаргалка 2/2', section: 'Итог', title: 'Шпаргалка: <em>ловушки</em>', lead: 'Именно эти случаи дают ошибки в домашке.', minutes: 2, notes: 'Спросите 2–3 пункта: «почему так?»' },
      { type: 'end', section: 'Итог', minutes: 1, notes: 'Домашнее задание: утилиты каталога — свои map и filter, findById, updateItem.' },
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
