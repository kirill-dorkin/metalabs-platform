/* TypeScript #2. Объекты: type и interface */
(() => {
  const TYPE = 'interface Product {\n  readonly id: number;\n  title: string;\n  price: number;\n  inStock?: boolean;\n}';
  const CASES = [
    { label: 'всё верно', obj: 'const p: Product = {\n  id: 1,\n  title: "Uno",\n  price: 450,\n  inStock: true,\n};', rows: [['id', 'number', '1', 'ok'], ['title', 'string', '"Uno"', 'ok'], ['price', 'number', '450', 'ok'], ['inStock?', 'boolean', 'true', 'ok']], err: '', say: 'Все поля на месте и нужного типа — объект подходит под форму.' },
    { label: 'нет поля', obj: 'const p: Product = {\n  id: 2,\n  title: "Шахматы",\n};', rows: [['id', 'number', '2', 'ok'], ['title', 'string', '"Шахматы"', 'ok'], ['price', 'number', '—', 'miss'], ['inStock?', 'boolean', '—', 'opt']], err: "TS2741: Property 'price' is missing in type '{ id: number; title: string; }' but required in type 'Product'.", say: 'Обязательное поле забыли — ошибка. А `inStock?` можно не писать: знак вопроса.' },
    { label: 'не тот тип', obj: 'const p: Product = {\n  id: 3,\n  title: "Пазл",\n  price: "650",\n};', rows: [['id', 'number', '3', 'ok'], ['title', 'string', '"Пазл"', 'ok'], ['price', 'number', '"650"', 'bad'], ['inStock?', 'boolean', '—', 'opt']], err: "TS2322: Type 'string' is not assignable to type 'number'.", say: 'Цена пришла строкой — как из формы. TS ловит это сразу.' },
    { label: 'лишнее поле', obj: 'const p: Product = {\n  id: 4,\n  title: "Мяч",\n  price: 500,\n  colour: "red",\n};', rows: [['id', 'number', '4', 'ok'], ['title', 'string', '"Мяч"', 'ok'], ['price', 'number', '500', 'ok'], ['colour', '—', '"red"', 'extra']], err: "TS2353: Object literal may only specify known properties, and 'colour' does not exist in type 'Product'.", say: 'Лишнее поле — часто это опечатка (`colour` вместо `color`). TS не даёт её протащить.' },
    { label: 'readonly', obj: 'const p: Product = {\n  id: 5, title: "Кубик", price: 300,\n};\np.price = 350;   // ✓\np.id = 6;        // ✗', rows: [['id', 'readonly number', '5 → 6', 'ro'], ['title', 'string', '"Кубик"', 'ok'], ['price', 'number', '300 → 350', 'ok'], ['inStock?', 'boolean', '—', 'opt']], err: "TS2540: Cannot assign to 'id' because it is a read-only property.", say: '`readonly` — поле только для чтения. id товара менять нельзя, цену — можно.' },
  ];
  const ST = { ok: '✓', miss: 'нет поля', bad: 'не тот тип', extra: 'лишнее', opt: 'можно без него', ro: 'только чтение' };

  window.LESSON = {
    track: 'ts', n: 2, title: 'Объекты: type и interface',
    methods: ['type', 'interface', '?', 'readonly', 'Product[]', 'Record', 'extends'],
    materials: {
      joint: { title: 'Вместе: типы интернет-магазина', files: ['src/main.ts', 'src/types.ts', 'package.json', 'tsconfig.json'] },
      solo: { title: 'Самостоятельно: библиотека', files: ['src/main.ts', 'package.json', 'tsconfig.json'] },
      homework: { title: 'Домашнее задание: типы интернет-магазина', files: ['src/main.ts', 'src/types.ts', 'package.json', 'tsconfig.json'] },
    },
    platform: {
      homework: `«Типы интернет-магазина»

Описываем типами весь магазин: категории, товары, пользователей, корзину и заказ. Считаем итог заказа, списываем остатки со склада без мутаций и расширяем пользователя до администратора.

Как делать:
1. Скачайте homework.zip и распакуйте. Откройте папку в VS Code.
2. В терминале один раз: npm install
3. Типы — в src/types.ts, код — в src/main.ts. В файлах только задание в комментариях.
4. Запуск: npm start. Проверка типов: npm run check — 0 ошибок.

Что нужно сделать (10 шагов):
• interface для Category, Product, User, CartItem, Order;
• необязательные (?) и readonly-поля, вложенные типы;
• массивы объектов Product[] и методы map, filter, reduce;
• словарь остатков Record<ProductId, number> и списание без мутаций;
• extends — администратор на основе пользователя.

В конце main.ts письменно ответьте на 3 вопроса.
Если что-то забыли — презентация урока или шпаргалка SUMMARY.md в архиве.`,
    },

    cover: {
      h1: 'Форма<br><span>для данных</span>',
      sub: 'type и interface описывают, какие поля есть у объекта и какого они типа. TS проверяет каждый объект и подсказывает поля в редакторе.',
      pills: ['interface Product', 'type', 'поле?', 'readonly', 'Product[]', 'Record<K, V>', 'extends'],
      console: [['p.title', 'string', 'string'], ['p.prise', 'TS2551', 'error'], ['p.id = 2', 'TS2540 readonly', 'error'], ['catalog.map(p => p.)', 'id · title · price', 'array']],
      input: 'interface Product { id: number; title: string }',
      caption: 'shape',
    },
    end: {
      h1: 'Описали форму —<br><em>получили подсказки.</em>',
      p: 'interface и type описывают объекты: обязательные и необязательные поля, readonly, вложенные типы. Product[] — массив, Record — словарь. TS проверяет каждый объект и подсказывает поля в колбэках map и filter.',
      tags: ['interface Product { … }', 'type Category = { … }', 'inStock?: boolean', 'readonly id', 'Product[]', 'Record<string, number>'],
      next: 'union и литеральные типы — статусы заказа, загрузка и ошибки без багов.',
    },

    views: {
      // Подходит ли объект под форму: построчная проверка полей
      shape(s, st, h) {
        const i = Math.max(0, Math.min(st.pick || 0, CASES.length - 1)), c = CASES[i];
        const rows = c.rows.map(([k, t, v, stt]) => '<div class="sh2-row ' + stt + '"><code>' + h.esc(k) + '</code><span class="sh2-t">' + h.hlJS(t) + '</span><span class="sh2-v">' + h.hlJS(v) + '</span><b>' + ST[stt] + '</b></div>').join('');
        return '<div class="sh2-wrap"><div class="sh2-picks"><div class="caps">Объект</div>' + CASES.map((x, k) => '<button class="conv-pick ' + (k === i ? 'on' : '') + '" data-action="conv" data-value="' + k + '">' + h.esc(x.label) + '</button>').join('') + '</div>'
          + '<div class="sh2-code">' + h.codeWindow(TYPE, { caption: 'types.ts' }) + h.codeWindow(c.obj, { caption: 'main.ts' }) + '</div>'
          + '<div class="sh2-check"><div class="pane-heading"><span>ПРОВЕРКА ПОЛЕЙ</span><span>' + (c.err ? 'tsc: ошибка' : 'tsc: ✓') + '</span></div><div class="sh2-head"><span>поле</span><span>ждём</span><span>пришло</span><span></span></div>' + rows
          + (c.err ? '<div class="tc-err">' + h.esc(c.err) + '</div>' : '<div class="tc-ok">✓ Объект подходит под Product</div>') + '<div class="mem-step">' + h.rich(c.say) + '</div></div></div>';
      },
    },

    guess: {
      main: {
        prompt: 'будет ошибка?', cols: 4,
        items: [['{ id: 1 } как { id; name? }', '✓ name необязательно', 'boolean'], ['{ id: "1" } как { id: number }', '✗ строка вместо числа', 'error'], ['p.id = 2 (readonly id)', '✗ только чтение', 'error'], ['[] как Product[]', '✓ пустой массив можно', 'boolean'],
          ['{ a: 1, b: 2 } как { a }', '✗ лишнее поле', 'error'], ['Record<string, number>', 'любые ключи, числа', 'number'], ['interface B extends A {}', 'B — всё из A', 'boolean'], ['user.adress.city', '✗ опечатка — подсказка', 'error']],
      },
    },

    slides: [
      { type: 'cover', section: 'Начало', minutes: 1, notes: 'TypeScript #2. В JS #11 объекты были «что угодно». Сегодня описываем их форму — и TS проверяет каждое поле. Это главный навык TS: в React так описывают props, на бэкенде — данные запросов. План: 5 — разминка, 35 — теория, 30 — вместе, 15 — сами, 5 — итог.' },
      { type: 'quiz', tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>TS #1</em>', lead: 'Тип параметра.', minutes: 2,
        code: 'function total(items) {\n  return items.length;\n}', question: 'Что скажет TS в strict-режиме?', choices: ['Всё хорошо', 'items implicitly has an any type', 'length does not exist', 'Missing return'], correct: 1,
        explain: 'Параметру нужен тип. Но какой у items? Массив товаров, у каждого id, title, price… Сегодня научимся описывать такие объекты.', notes: '' },
      { type: 'theory', tag: 'interface', section: 'Форма объекта', title: 'interface — <em>описание формы</em>', lead: 'Какие поля есть и какого они типа.', minutes: 3,
        code: 'interface Product {\n  id: number;\n  title: string;\n  price: number;\n}\n\nconst uno: Product = { id: 1, title: "Uno", price: 450 };\n\nfunction label(p: Product): string {\n  return p.title + " — " + p.price + " сом";\n}\n\nlabel(uno);   // ✓ подсказки p. → id, title, price',
        items: [['Форма', 'Имя с большой буквы, поля через `;`. Это только описание — в JS оно исчезнет.', 'interface — интерфейс'], ['Проверка', 'Объект с аннотацией `: Product` проверяется поле за полем.', 'type checking — проверка типов'], ['Подсказки', 'Пишете `p.` — VS Code показывает все поля. Опечаток больше нет.', 'autocomplete — автодополнение']],
        notes: 'Аналогия: форма-трафарет. Объект должен в неё «лечь» — ни больше, ни меньше.' },
      { type: 'shape', tag: 'проверка формы', section: 'Форма объекта', title: 'Подходит ли <em>объект</em>?', lead: 'Выберите объект — TS проверит каждое поле.', minutes: 5, notes: 'Пройдите все пять. Особенно «лишнее поле» — ученики удивляются, что это ошибка.' },
      { type: 'theory', tag: '? и readonly', section: 'Поля', title: 'Необязательные и <em>только для чтения</em>', lead: 'Два модификатора поля.', minutes: 3,
        code: 'interface User {\n  readonly id: number;   // нельзя менять\n  name: string;\n  email: string;\n  phone?: string;        // может не быть\n}\n\nconst u: User = { id: 1, name: "Эмир", email: "e@mail.kg" };\n\nu.phone;                 // string | undefined\nu.phone ?? "без телефона";\nu.id = 2;                // ✗ TS2540',
        items: [['?', 'Поле может отсутствовать. Его тип — `string | undefined`, проверяем через `??` или `if`.', 'optional property — необязательное поле'], ['readonly', 'Задали при создании — дальше только читаем. id, дата создания.', 'readonly — только чтение'], ['Это только TS', 'В JS readonly исчезнет — защита работает в редакторе.', 'compile-time only']],
        notes: 'Связь с JS #11: «нет свойства → undefined». Теперь TS знает, где это возможно.' },
      { type: 'theory', tag: 'вложенные', section: 'Поля', title: 'Вложенные типы и <em>массивы</em>', lead: 'Тип внутри типа — как объект внутри объекта.', minutes: 3,
        code: 'interface Category {\n  id: number;\n  name: string;\n}\n\ninterface Product {\n  id: number;\n  title: string;\n  category: Category;     // вложенный тип\n  tags: string[];         // массив строк\n}\n\nconst catalog: Product[] = [ … ];   // массив товаров\ncatalog.filter((p) => p.category.name === "Игры");',
        items: [['Вложенность', 'Поле может иметь тип другого интерфейса.', 'nested type — вложенный тип'], ['Product[]', 'Массив объектов. То же: `Array<Product>`.', 'array of objects'], ['Колбэки', 'В `filter`, `map` TS знает тип `p` — подсказывает поля.', 'contextual typing — тип из контекста']],
        notes: 'Покажите вживую: напишите catalog.map((p) => p. — и список полей.' },
      { type: 'theory', tag: 'type', section: 'type или interface', title: 'type или <em>interface</em>?', lead: 'Для объектов оба работают. Есть простое правило.', minutes: 3,
        code: '// объект — оба варианта одинаковы\ntype Category = { id: number; name: string };\ninterface Category2 { id: number; name: string }\n\n// type умеет больше: не только объекты\ntype ProductId = number;\ntype Price = number;\n\n// interface расширяется через extends\ninterface User { name: string }\ninterface Admin extends User { role: string }',
        items: [['interface', 'Для объектов и классов. Расширение через `extends`.', 'interface'], ['type', 'Для всего остального: псевдонимы, объединения (TS #3).', 'type alias — псевдоним типа'], ['Правило команды', 'Главное — одинаково во всём проекте. Мы: объекты — interface.', 'convention — соглашение']],
        notes: 'Не тратьте много времени на спор type vs interface — на практике разница небольшая.' },
      { type: 'theory', tag: 'Record', section: 'Словари', title: 'Record — <em>словарь</em>', lead: 'Когда ключи заранее неизвестны: остатки, оценки, счётчики.', minutes: 2,
        code: 'const stock: Record<string, number> = {\n  uno: 12,\n  chess: 0,\n};\n\nstock["puzzle"] = 5;     // ✓ любой ключ-строка\nstock.uno = "много";     // ✗ значение — number\n\ntype ProductId = number;\nconst left: Record<ProductId, number> = { 1: 5, 3: 2 };',
        items: [['Record<K, V>', 'Объект, где все ключи типа K и все значения типа V.', 'Record — словарь'], ['Любые ключи', 'Нужен, когда поля не фиксированы заранее.', 'index signature — индексная сигнатура'], ['Без мутаций', 'Изменить остаток — `{ ...stock, uno: 11 }` (JS #13).', 'immutable update']],
        notes: 'Запись { [key: string]: number } — то же самое, встретится в чужом коде.' },
      { type: 'guess', tag: 'игра', section: 'Закрепление', title: 'Будет <em>ошибка</em>?', lead: 'Ученик отвечает — кликните по карточке.', minutes: 4, notes: 'Коварное: лишнее поле — ошибка только в объектном литерале.' },
      { type: 'bugs', tag: 'отладка', section: 'Ошибки', title: 'Почему <em>красное</em>?', lead: 'Читаем ошибку — исправляем.', minutes: 4, notes: 'Требуйте читать сообщение TS вслух.' },
      { type: 'practice', practice: 'joint', tag: 'вместе', section: 'Практика', title: 'Вместе: <em>типы магазина</em>', lead: 'types.ts — формы данных, main.ts — работа с каталогом.', minutes: 30, notes: 'Сценарий — teacher/JOINT-GUIDE.md.' },
      { type: 'practice', practice: 'solo', tag: 'сами', section: 'Практика', title: 'Самостоятельно: <em>библиотека</em>', lead: 'Книги, авторы, рейтинги и электронные книги.', minutes: 15, notes: 'Спрашивайте: «обязательное поле или с вопросом?»' },
      { type: 'glossary', tag: 'словарь', section: 'Итог', title: 'Словарь <em>разработчика</em>', lead: 'Как это называют в документации, на собеседованиях и в команде.', minutes: 3, notes: 'Вы говорите русский термин — группа хором английский.' },
      { type: 'summary', part: 'concepts', tag: 'шпаргалка 1/2', section: 'Итог', title: 'Шпаргалка: <em>главное</em>', lead: 'Весь урок на одном экране.', minutes: 3, notes: 'Пусть сфотографируют или скачают.' },
      { type: 'summary', part: 'exceptions', tag: 'шпаргалка 2/2', section: 'Итог', title: 'Шпаргалка: <em>ловушки</em>', lead: 'Именно эти случаи дают ошибки в домашке.', minutes: 2, notes: 'Спросите 2–3 пункта: «почему так?»' },
      { type: 'end', section: 'Итог', minutes: 1, notes: 'Домашнее задание: типы интернет-магазина. Типы — в types.ts.' },
    ],

    bugs: [
      { title: 'Забыли поле', problem: 'Хотели создать товар, а TS пишет: «price is missing».', ask: 'Какие поля интерфейса обязательные?', bad: 'const p: Product = { id: 1, title: "Uno" };\n// TS2741: price is missing', good: 'const p: Product = { id: 1, title: "Uno", price: 450 };', why: 'Все поля без `?` — обязательные.' },
      { title: 'Необязательное как обычное', problem: 'Хотели длину телефона, а TS пишет: «possibly undefined».', ask: 'Что значит знак ? у поля?', bad: 'u.phone.length;\n// TS18048: possibly undefined', good: 'u.phone?.length ?? 0;', why: 'Поле с `?` может отсутствовать — проверяем.' },
      { title: 'Запятые вместо ;', problem: 'Код работает, но так интерфейсы в команде не оформляют.', ask: 'Как принято разделять поля?', bad: 'interface P { id: number, title: string }\n// работает, но в команде так не пишут', good: 'interface P {\n  id: number;\n  title: string;\n}', why: 'Оба варианта допустимы, но принято `;` и по полю на строку.' },
      { title: '= вместо :', problem: 'Хотели описать интерфейс, а код не запустился: SyntaxError.', ask: 'Какой знак нужен в описании типа?', bad: 'interface P {\n  id = number;\n}\n// SyntaxError', good: 'interface P {\n  id: number;\n}', why: 'В описании типа — двоеточие. `=` — для значений.' },
      { title: 'interface вместо значения', problem: 'Хотели вывести Product, а TS пишет: «only refers to a type».', ask: 'Существует ли интерфейс во время работы программы?', bad: 'console.log(Product);\n// Product only refers to a type', good: 'const p: Product = { … };\nconsole.log(p);', why: 'Интерфейс — только описание, в JS его нет. Выводим объект.' },
      { title: 'Тип для одного, массив для многих', problem: 'Хотели каталог из двух товаров, а TS выдал ошибку типа.', ask: 'Какой тип у массива товаров?', bad: 'const catalog: Product = [uno, chess];\n// TS2740', good: 'const catalog: Product[] = [uno, chess];', why: 'Массив товаров — `Product[]`.' },
    ],

    practice: {
      joint: {
        title: 'Типы интернет-магазина', files: 'src/main.ts · src/types.ts',
        tasks: [
          ['Категория', 'type Category', 'НОВОЕ: type'],
          ['Товар', 'interface Product', 'НОВОЕ'],
          ['Необязательное', 'inStock?', 'НОВОЕ: ?'],
          ['Только чтение', 'readonly id', 'НОВОЕ'],
          ['Каталог', 'Product[] + filter', 'JS #12'],
          ['Подсказки', 'map((p) => p.)', 'autocomplete'],
          ['Корзина', 'CartItem + reduce', 'вложенный'],
          ['Остатки', 'Record', 'НОВОЕ: словарь'],
        ],
      },
      solo: {
        title: 'Библиотека', files: 'src/main.ts',
        tasks: [
          ['Автор', 'type Author', 'type'],
          ['Книга', 'interface Book', 'interface'],
          ['Полка', 'Book[]', 'массив'],
          ['В наличии', 'available?', 'filter'],
          ['Старые', 'year < 1950', 'filter + map'],
          ['По умолчанию', '?? true', 'необязательное'],
          ['Рейтинги', 'Record', 'словарь'],
          ['Электронная', 'extends', 'расширение'],
        ],
      },
    },

    glossary: [
      ['Интерфейс', 'interface', '«интерфейс»', 'interface Product {}'],
      ['Псевдоним типа', 'type alias', '«тайп»', 'type Id = number'],
      ['Форма объекта', 'object shape', '«шейп»', '{ id: number }'],
      ['Свойство', 'property', '«проперти», «поле»', 'title: string'],
      ['Необязательное поле', 'optional property', '«опциональное»', 'phone?: string'],
      ['Только для чтения', 'readonly', '«ридонли»', 'readonly id'],
      ['Вложенный тип', 'nested type', '«вложенный»', 'category: Category'],
      ['Массив объектов', 'array type', '«массив товаров»', 'Product[]'],
      ['Словарь', 'Record', '«рекорд»', 'Record<string, number>'],
      ['Индексная сигнатура', 'index signature', '«индекс»', '{ [k: string]: number }'],
      ['Расширение', 'extends', '«экстендс»', 'Admin extends User'],
      ['Автодополнение', 'autocomplete', '«подсказки»', 'p. → title'],
      ['Лишнее поле', 'excess property', '«лишнее свойство»', 'TS2353'],
      ['Экспорт типа', 'export type', '«экспорт тайп»', 'export interface …'],
    ],

    summary: [
      ['interface', 'форма', ['`interface Product { id: number; title: string }`.', 'Объект `: Product` проверяется поле за полем.', 'В JS исчезает — это только описание.']],
      ['Поля', '? · readonly', ['`phone?: string` — может не быть.', '`readonly id` — нельзя менять.', 'Необязательное — проверяем `??`, `?.`.']],
      ['Вложенные и массивы', 'nested', ['`category: Category` — тип внутри типа.', '`tags: string[]`, `catalog: Product[]`.', 'В колбэках тип выводится сам.']],
      ['type', 'alias', ['`type ProductId = number`.', '`type Category = { … }` — для объектов тоже.', 'Объединения — следующий урок.']],
      ['Record', 'словарь', ['`Record<string, number>` — любые ключи.', 'Остатки, оценки, счётчики.', 'Изменяем копией: `{ ...stock, uno: 11 }`.']],
      ['extends', 'расширение', ['`interface Admin extends User { role: string }`.', 'Admin — всё из User + своё.', 'Типы — в отдельный `types.ts`.']],
    ],
    exceptions: [
      'Все поля без `?` — обязательные.',
      'Поле с `?` имеет тип `T | undefined`.',
      'Лишнее поле в объектном литерале — ошибка TS2353.',
      '`readonly` защищает только в TS — в JS поле можно поменять.',
      'Массив товаров — `Product[]`, не `Product`.',
      'В описании типа — `:`, не `=`.',
      'Интерфейс нельзя вывести в консоль — его нет в JS.',
      'Имена типов — с большой буквы: `Product`, `User`.',
      '`Record<string, number>` — обращение `r["x"]` может дать undefined.',
      'Экспорт типов: `export interface`, импорт: `import type { … }`.',
    ],
  };
})();
