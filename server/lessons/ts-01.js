/* TypeScript #1. Зачем TypeScript и первая настройка */
(() => {
  const CASES = [
    { label: 'строка в число', ts: 'let price: number = 250;\nprice = "дорого";', line: 2, err: "Type 'string' is not assignable to type 'number'.", code: 'TS2322', js: 'let price = 250;\nprice = "дорого";', say: 'Объявили число — положить строку не дадут. В JS это стало бы багом «"дорого" * 2 = NaN» где-то через неделю.' },
    { label: 'опечатка в свойстве', ts: 'const product = { title: "Чай", price: 180 };\nconsole.log(product.prise);', line: 2, err: "Property 'prise' does not exist on type '{ title: string; price: number; }'. Did you mean 'price'?", code: 'TS2551', js: 'const product = { title: "Чай", price: 180 };\nconsole.log(product.prise);', say: 'JS молча вернул бы `undefined`. TypeScript знает, какие свойства есть, и даже подсказывает правильное имя.' },
    { label: 'не тот аргумент', ts: 'function double(n: number): number {\n  return n * 2;\n}\ndouble("5");', line: 4, err: "Argument of type 'string' is not assignable to parameter of type 'number'.", code: 'TS2345', js: 'function double(n) {\n  return n * 2;\n}\ndouble("5");', say: 'Функция ждёт число. Строку из формы сначала превращаем через `Number()` — урок JS #2.' },
    { label: 'опечатка в методе', ts: 'const name = "айдай";\nname.toUppercase();', line: 2, err: "Property 'toUppercase' does not exist on type 'string'. Did you mean 'toUpperCase'?", code: 'TS2551', js: 'const name = "айдай";\nname.toUppercase();', say: 'В JS — «toUppercase is not a function» только при запуске. Здесь — сразу, в редакторе.' },
    { label: 'может не найтись', ts: 'const ids = [1, 2, 3];\nconst found = ids.find((id) => id > 5);\nconsole.log(found.toFixed(2));', line: 3, err: "'found' is possibly 'undefined'.", code: 'TS18048', js: 'const ids = [1, 2, 3];\nconst found = ids.find((id) => id > 5);\nconsole.log(found.toFixed(2));', say: '`find` может вернуть `undefined` (урок JS #13). TypeScript заставляет проверить: `if (found)` или `found?.`.' },
    { label: 'всё правильно', ts: 'function formatPrice(price: number): string {\n  return price + " сом";\n}\nconsole.log(formatPrice(250));', line: 0, err: '', code: '', js: 'function formatPrice(price) {\n  return price + " сом";\n}\nconsole.log(formatPrice(250));', say: 'Ошибок нет — компилятор стирает типы, и в браузер уходит обычный JavaScript.' },
  ];

  window.LESSON = {
    track: 'ts', n: 1, title: 'Зачем TypeScript и первая настройка',
    methods: [': number', ': string', ': boolean', 'tsc', 'strict', 'unknown'],
    materials: {
      joint: { title: 'Вместе: корзина находит свои ошибки', files: ['src/main.ts', 'src/cart.js', 'package.json', 'tsconfig.json'] },
      solo: { title: 'Самостоятельно: профиль игрока', files: ['src/main.ts', 'package.json', 'tsconfig.json'] },
      homework: { title: 'Домашнее задание: типы для карточки товара', files: ['src/main.ts', 'src/product.js', 'package.json', 'tsconfig.json'] },
    },
    platform: {
      homework: `«Типы для карточки товара»

Описываем карточку товара типами: аннотации переменных и функций, параметры по умолчанию и необязательные, а потом переносим готовый JS-файл на TypeScript и исправляем ошибки, которые он находит до запуска.

Как делать:
1. Скачайте homework.zip и распакуйте. Откройте папку в VS Code.
2. В терминале VS Code один раз: npm install
3. В src/main.ts только задание в комментариях. Код пишите под каждым шагом.
4. Запуск: npm start. Проверка типов: npm run check — должно быть без ошибок.
5. После каждого шага: Ctrl+S → npm start → сверьте вывод с «Проверкой».

Что нужно сделать (10 шагов):
• аннотации string, number, boolean и массивов;
• функции с типами параметров и результата;
• параметры по умолчанию и необязательные;
• перенести product.js в product.ts и исправить 3 ошибки;
• unknown и проверка через typeof.

В конце main.ts письменно ответьте на 3 вопроса.
Если что-то забыли — презентация урока или шпаргалка SUMMARY.md в архиве.`,
    },

    cover: {
      h1: 'Ошибки —<br><span>до запуска</span>',
      sub: 'TypeScript — это JavaScript с типами. Редактор подчёркивает ошибку ещё до того, как код попадёт в браузер.',
      pills: ['let price: number', 'tsc', 'strict', 'вывод типов', 'any ✗', 'unknown ✓', 'npm run check'],
      console: [['let price: number = 250', '✓', 'number'], ['price = "дорого"', 'TS2322', 'error'], ['product.prise', 'TS2551', 'error'], ['npm run check', '0 ошибок', 'boolean']],
      input: 'function formatPrice(price: number): string',
      caption: 'tsc',
    },
    end: {
      h1: 'Типы — это<br><em>подсказки и защита.</em>',
      p: 'TypeScript проверяет код до запуска: опечатки, не те аргументы, возможный undefined. Тип часто выводится сам — пишем его для параметров функций и там, где значение ещё неизвестно. any выключает защиту, unknown — безопасный вариант.',
      tags: ['let x: number', 'function f(a: string): string', 'number[]', 'param?: string', 'unknown', 'strict: true'],
      next: 'объекты: type и interface — описываем товар, пользователя и заказ.',
    },

    views: {
      // Что видит TypeScript и что уходит в браузер
      tsc(s, st, h) {
        const i = Math.max(0, Math.min(st.pick || 0, CASES.length - 1)), c = CASES[i];
        return '<div class="tc-wrap"><div class="tc-picks"><div class="caps">Пример</div>' + CASES.map((x, k) => '<button class="conv-pick ' + (k === i ? 'on' : '') + '" data-action="conv" data-value="' + k + '">' + h.esc(x.label) + '</button>').join('') + '</div>'
          + '<div class="tc-main"><div class="tc-col ' + (c.err ? 'bad' : 'good') + '"><div class="pane-heading"><span>main.ts — в редакторе</span><span>' + (c.err ? 'tsc: ошибка' : 'tsc: ✓ 0 ошибок') + '</span></div>' + h.codeWindow(c.ts, { caption: 'main.ts', active: c.line ? [c.line] : [] })
          + (c.err ? '<div class="tc-err"><b>' + h.esc(c.code) + '</b>' + h.esc(c.err) + '</div>' : '<div class="tc-ok">✓ Типы сходятся — можно запускать</div>') + '</div>'
          + '<div class="tc-arrow">' + (c.err ? 'код не соберётся,<br>пока не исправим' : 'tsc стирает типы →') + '</div>'
          + '<div class="tc-col"><div class="pane-heading"><span>main.js — в браузер</span><span>обычный JS</span></div>' + h.codeWindow(c.js, { caption: 'main.js', active: [] }) + '</div>'
          + '<div class="mem-step tc-say">' + h.rich(c.say) + '</div></div></div>';
      },
    },

    guess: {
      main: {
        prompt: 'какой тип выведет TS?', cols: 4,
        items: [['let a = 5', 'number', 'number'], ['const b = "Ош"', '"Ош" — литерал', 'string'], ['let c = [1, 2]', 'number[]', 'array'], ['let d = ["a", 1]', '(string | number)[]', 'array'],
          ['let e = 5 > 3', 'boolean', 'boolean'], ['let f', 'any ⚠', 'undefined'], ['function g() { return "x" }', '() => string', 'string'], ['JSON.parse("{}")', 'any ⚠', 'undefined']],
      },
    },

    slides: [
      { type: 'cover', section: 'Начало', minutes: 1, notes: 'TypeScript #1. Ребята прошли JavaScript и видели, сколько ошибок находится только при запуске. Сегодня — инструмент, который находит их заранее. Проверьте ДО урока, что у всех установлен Node.js (node -v ≥ 18). План: 10 — зачем, 30 — теория и настройка, 25 — вместе, 15 — сами, 5 — итог.' },
      { type: 'quiz', tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>баги JS</em>', lead: 'Урок JS #2.', minutes: 2,
        code: 'const priceFromForm = "250";\nconst delivery = 50;\nconsole.log(priceFromForm + delivery);', question: 'Что выведется?', choices: ['300', '"25050"', 'NaN', 'Ошибка'], correct: 1,
        explain: 'Строка + число = склейка. JS не предупредил. Сегодня узнаем инструмент, который подчеркнул бы это красным ещё в редакторе.', notes: '' },
      { type: 'theory', tag: 'зачем', section: 'Зачем', title: 'Ошибки JS — <em>во время работы</em>', lead: 'JavaScript узнаёт о проблеме только когда до неё дойдёт выполнение. Иногда — у пользователя.', minutes: 3,
        code: '// всё это JS пропустит до запуска:\nproduct.prise              // опечатка → undefined\nname.toUppercase()         // → TypeError при запуске\ntotal + priceFromForm      // "25050" вместо 300\nusers.find(…).name         // → TypeError, если не нашли\n\n// а TypeScript покажет все четыре — красным,\n// сразу в редакторе',
        items: [['Ошибки у пользователя', 'Баг всплывает при клике на кнопку — в продакшене, не у вас.', 'runtime error — ошибка во время выполнения'], ['Опечатки и типы', 'Самые частые баги JS: не то имя, не тот тип, забыли про undefined.', 'type error — ошибка типов'], ['Проверка заранее', 'TypeScript находит их до запуска — пока пишете код.', 'compile time — во время компиляции']],
        notes: 'Спросите: сколько раз за курс JS вы видели undefined или TypeError в консоли? Сегодня большая часть этого исчезнет.' },
      { type: 'theory', tag: 'что это', section: 'Зачем', title: 'TypeScript = <em>JS + типы</em>', lead: 'Любой JS — уже почти правильный TS. Добавляем типы — получаем проверку.', minutes: 3,
        code: '// main.ts — пишем на TypeScript\nlet price: number = 250;\nconst title: string = "Чай";\nlet inStock: boolean = true;\n\nfunction formatPrice(p: number): string {\n  return p + " сом";\n}\n\n// tsc → main.js — типы стёрты\n// let price = 250; …',
        items: [['Надстройка', 'Весь JS остаётся. Сверху — двоеточие и тип.', 'superset — надстройка'], ['Компилятор tsc', 'Проверяет типы и превращает .ts в обычный .js.', 'compiler — компилятор'], ['Браузер не знает TS', 'В браузер и в Node уходит обычный JS — типы только для нас.', 'type erasure — стирание типов']],
        notes: 'TypeScript создал Microsoft в 2012. Сейчас на нём пишут VS Code, Slack, Airbnb, большинство React-проектов.' },
      { type: 'tsc', tag: 'компилятор', section: 'Зачем', title: 'Что видит <em>TypeScript</em>', lead: 'Слева — редактор, справа — что уйдёт в браузер.', minutes: 5, notes: 'Пройдите все шесть примеров. На каждом спрашивайте: «что было бы в JS?» Подчеркните: все эти ошибки мы реально делали на курсе JS.' },
      { type: 'theory', tag: 'аннотации', section: 'Типы', title: 'Аннотации — <em>двоеточие и тип</em>', lead: 'Пять простых типов — те же, что в JS #2.', minutes: 3,
        code: 'let title: string = "Наушники";\nlet price: number = 2500;\nlet inStock: boolean = true;\nlet phone: undefined = undefined;\nlet discount: null = null;\n\nconst tags: string[] = ["звук", "bluetooth"];\nconst scores: number[] = [10, 25, 15];\n\nprice = "дорого";     // ✗ TS2322',
        items: [['Примитивы', '`string`, `number`, `boolean`, `null`, `undefined` — с маленькой буквы.', 'type annotation — аннотация типа'], ['Массивы', '`string[]` — массив строк, `number[]` — чисел.', 'array type — тип массива'], ['Защита', 'Тип зафиксирован: в `number` строку не положить.', 'type safety — безопасность типов']],
        notes: 'String с большой буквы — это другое (обёртка). В типах всегда маленькие.' },
      { type: 'theory', tag: 'вывод типов', section: 'Типы', title: 'Вывод типов — <em>TS догадается сам</em>', lead: 'Не нужно писать тип везде. Наведите мышь — увидите, что вывел TS.', minutes: 3,
        code: 'let price = 2500;          // TS: number\nconst city = "Бишкек";     // TS: "Бишкек"\nconst tags = ["a", "b"];   // TS: string[]\n\nprice = "дорого";          // ✗ всё равно ошибка!\n\n// а здесь тип НУЖЕН — TS не знает, что придёт\nfunction double(n: number) {\n  return n * 2;            // TS: возвращает number\n}',
        items: [['Из значения', 'Сразу присвоили — TS запомнил тип.', 'type inference — вывод типов'], ['Параметры функций', 'Пишем тип всегда — TS не знает, с чем функцию вызовут.', 'parameter type — тип параметра'], ['Наведите мышь', 'VS Code показывает выведенный тип при наведении.', 'hover — подсказка']],
        notes: 'Правило: тип пишем у параметров функций и там, где значение появится позже. Остальное TS выведет.' },
      { type: 'guess', tag: 'игра', section: 'Типы', title: 'Какой тип <em>выведет TS</em>?', lead: 'Ученик отвечает — кликните по карточке.', minutes: 3, notes: 'Коварные: const даёт литеральный тип "Ош"; let без значения и JSON.parse — any.' },
      { type: 'theory', tag: 'функции', section: 'Функции', title: 'Типы в <em>функциях</em>', lead: 'Параметры обязательно, результат — по желанию.', minutes: 3,
        code: 'function finalPrice(price: number, discount: number): number {\n  return price - (price * discount) / 100;\n}\n\n// значение по умолчанию — тип выводится\nfunction delivery(city = "Бишкек"): string {\n  return "Доставка: " + city;\n}\n\n// необязательный параметр — ?\nfunction label(title: string, badge?: string): string {\n  return badge ? title + " — " + badge : title;\n}',
        items: [['Параметры', '`(price: number)` — без типа в strict-режиме ошибка «implicitly any».', 'parameter type'], ['Результат', '`): number` после скобок. Защищает от случайного `return` не того.', 'return type — тип результата'], ['? и =', '`badge?` — можно не передавать. `city = "…"` — значение по умолчанию.', 'optional · default — необязательный · по умолчанию']],
        notes: 'Стрелочные — так же: const f = (a: number): number => a * 2.' },
      { type: 'theory', tag: 'any и unknown', section: 'Функции', title: 'any — <em>выключатель</em> защиты', lead: 'Когда тип неизвестен, есть два слова. Одно опасное.', minutes: 3,
        code: 'const a: any = JSON.parse(\'{"title":"Uno"}\');\na.titel.toUpperCase();     // TS молчит → ошибка при запуске\n\nconst u: unknown = JSON.parse(\'{"title":"Uno"}\');\nu.title;                   // ✗ TS: сначала проверь!\n\nif (typeof u === "object" && u !== null && "title" in u) {\n  console.log(u.title);    // ✓ теперь можно\n}',
        items: [['any', '«Тип любой, не проверяй». TS перестаёт помогать. Избегаем.', 'any — любой'], ['unknown', '«Тип неизвестен — проверь, прежде чем использовать». Безопасно.', 'unknown — неизвестный'], ['strict', 'Режим, в котором неявный any — ошибка. Всегда включаем.', 'strict mode — строгий режим']],
        notes: 'Правило в командах: any в код-ревью не пропускают. Проверки через typeof подробно — на TS #3.' },
      { type: 'theory', tag: 'настройка', section: 'Настройка', title: 'Проект на TS — <em>за 3 команды</em>', lead: 'В практике всё уже настроено. Вот что внутри.', minutes: 3, codeTitle: 'Терминал',
        code: '# один раз в папке проекта\nnpm install          # скачать typescript и tsx\n\nnpm start            # запустить src/main.ts\nnpm run check        # проверить типы, 0 ошибок\n\n# tsconfig.json — настройки компилятора\n{ "compilerOptions": { "strict": true, "target": "ES2022" } }',
        items: [['package.json', 'Команды `start` и `check` и зависимости typescript, tsx.', 'npm scripts — команды проекта'], ['tsconfig.json', 'Настройки: `strict: true` — главная строка.', 'tsconfig — конфиг TS'], ['VS Code', 'Подчёркивает ошибки сам, без запуска. Наведите — прочтите текст.', 'language server — языковой сервер']],
        links: [['TypeScript Playground — пробовать в браузере', 'https://www.typescriptlang.org/play'], ['Документация TypeScript', 'https://www.typescriptlang.org/docs/']],
        notes: 'Покажите Playground: слева TS, справа JS — тот же эффект, что на слайде «Что видит TypeScript».' },
      { type: 'quiz', tag: 'проверка', section: 'Настройка', title: 'Где <em>ошибка</em>?', lead: 'strict включён.', minutes: 2,
        code: 'function greet(name) {\n  return "Привет, " + name;\n}', question: 'Что скажет TypeScript?', choices: ['Всё хорошо', 'Parameter \'name\' implicitly has an \'any\' type', 'name is not defined', 'Missing return type'], correct: 1,
        explain: 'В strict-режиме параметр без типа — ошибка. Нужно `name: string`. Тип результата TS выведет сам.', notes: '' },
      { type: 'bugs', tag: 'отладка', section: 'Ошибки', title: 'Почему <em>красное</em>?', lead: 'Сначала читаем текст ошибки — потом исправляем.', minutes: 4, notes: 'Учите читать сообщение TS: «Type X is not assignable to type Y» — «положили X туда, где ждут Y».' },
      { type: 'practice', practice: 'joint', tag: 'вместе', section: 'Практика', title: 'Вместе: <em>корзина находит ошибки</em>', lead: 'npm install → npm start. Берём JS-корзину и переводим на TS.', minutes: 25, notes: 'Сценарий — teacher/JOINT-GUIDE.md.' },
      { type: 'practice', practice: 'solo', tag: 'сами', section: 'Практика', title: 'Самостоятельно: <em>профиль игрока</em>', lead: 'Аннотации, функции, ? и значения по умолчанию.', minutes: 15, notes: 'Пусть после каждого шага запускают npm run check.' },
      { type: 'glossary', tag: 'словарь', section: 'Итог', title: 'Словарь <em>разработчика</em>', lead: 'Как это называют в документации, на собеседованиях и в команде.', minutes: 3, notes: 'Вы говорите русский термин — группа хором английский.' },
      { type: 'summary', part: 'concepts', tag: 'шпаргалка 1/2', section: 'Итог', title: 'Шпаргалка: <em>главное</em>', lead: 'Весь урок на одном экране.', minutes: 3, notes: 'Пусть сфотографируют или скачают.' },
      { type: 'summary', part: 'exceptions', tag: 'шпаргалка 2/2', section: 'Итог', title: 'Шпаргалка: <em>ловушки</em>', lead: 'Именно эти случаи дают ошибки в домашке.', minutes: 2, notes: 'Спросите 2–3 пункта: «почему так?»' },
      { type: 'end', section: 'Итог', minutes: 1, notes: 'Домашнее задание: типы для карточки товара. npm install один раз, потом npm start и npm run check.' },
    ],

    bugs: [
      { title: 'Тип с большой буквы', problem: 'Код работает, но тип строки записан так, как в команде не пишут.', ask: 'Чем String отличается от string?', bad: 'let title: String = "Чай";\n// работает, но неправильно', good: 'let title: string = "Чай";', why: '`String` — объект-обёртка. Типы примитивов — с маленькой буквы.' },
      { title: 'Параметр без типа', problem: 'Хотели функцию сложения, а TS подчеркнул параметры: «implicitly has an \'any\' type».', ask: 'Чего не хватает параметрам?', bad: 'function sum(a, b) {\n  return a + b;\n}\n// TS7006: implicitly has an \'any\' type', good: 'function sum(a: number, b: number) {\n  return a + b;\n}', why: 'В strict-режиме у параметров тип обязателен — TS не знает, с чем их вызовут.' },
      { title: 'Строка из формы', problem: 'Хотели взять количество из поля, а TS пишет: string нельзя положить в number.', ask: 'Что лежит в input.value?', bad: 'const qty: number = input.value;\n// TS2322: string → number', good: 'const qty: number = Number(input.value);', why: 'value у поля — всегда строка. Превращаем явно.' },
      { title: 'Возможно undefined', problem: 'Хотели вывести название найденного товара, а TS пишет: «possibly undefined».', ask: 'Что вернёт find, если товара нет?', bad: 'const p = products.find((p) => p.id === 9);\nconsole.log(p.title);\n// TS18048', good: 'const p = products.find((p) => p.id === 9);\nconsole.log(p?.title ?? "не найдено");', why: '`find` может ничего не найти. TS заставляет обработать этот случай.' },
      { title: 'any ради тишины', problem: 'TS молчит, а при запуске программа падает на data.prise.', ask: 'Почему TS не заметил опечатку?', bad: 'const data: any = JSON.parse(text);\ndata.prise.toFixed();\n// TS молчит, падает при запуске', good: 'const data: unknown = JSON.parse(text);\n// сначала проверить, потом использовать', why: 'any выключает проверку — ошибка вернётся к пользователю. unknown требует проверки.' },
      { title: 'Типы в .js файле', problem: 'Хотели проверить цену в браузере, а получили SyntaxError в main.js.', ask: 'Кто понимает запись price: number?', bad: '// main.js\nlet price: number = 5;\n// SyntaxError в браузере', good: '// main.ts\nlet price: number = 5;', why: 'Типы понимает только TypeScript — расширение `.ts` и запуск через tsc/tsx.' },
    ],

    practice: {
      joint: {
        title: 'Корзина находит свои ошибки', files: 'src/main.ts · src/cart.js',
        tasks: [
          ['Цена', 'let price: number', 'НОВОЕ: аннотация'],
          ['Вывод типов', 'наведите мышь', 'НОВОЕ'],
          ['Защита', 'TS2322', 'НОВОЕ: ошибка'],
          ['Функция', '(price: number): string', 'НОВОЕ'],
          ['Перенос', 'cart.js → cart.ts', '3 ошибки'],
          ['Название', 'toUpperCase', 'исправили'],
          ['Не найдено', 'possibly undefined', 'НОВОЕ'],
          ['unknown', 'typeof-проверка', 'НОВОЕ'],
        ],
      },
      solo: {
        title: 'Профиль игрока', files: 'src/main.ts',
        tasks: [
          ['Ник', ': string', 'аннотация'],
          ['Уровень', ': number', 'аннотация'],
          ['Онлайн', ': boolean', 'аннотация'],
          ['Приветствие', 'function (): string', 'функция'],
          ['Уровень +', 'add = 1', 'по умолчанию'],
          ['Значок', 'clan?: string', 'необязательный'],
          ['Очки', 'number[]', 'массив'],
          ['Сумма', 'вывод типа', 'reduce'],
        ],
      },
    },

    glossary: [
      ['TypeScript', 'TypeScript · TS', '«тайпскрипт», «тээс»', 'main.ts'],
      ['Тип', 'type', '«тип»', 'number'],
      ['Аннотация типа', 'type annotation', '«аннотация»', 'let a: number'],
      ['Вывод типов', 'type inference', '«инференс»', 'let a = 5'],
      ['Компилятор', 'compiler · tsc', '«ти-эс-си»', 'npm run check'],
      ['Строгий режим', 'strict mode', '«стрикт»', '"strict": true'],
      ['Ошибка типов', 'type error', '«тайп эррор»', 'TS2322'],
      ['Любой тип', 'any', '«эни»', 'let a: any'],
      ['Неизвестный тип', 'unknown', '«анноун»', 'let u: unknown'],
      ['Тип массива', 'array type', '«массив чисел»', 'number[]'],
      ['Необязательный параметр', 'optional parameter', '«опциональный»', 'badge?: string'],
      ['Тип результата', 'return type', '«ретёрн тайп»', '(): string'],
      ['Стирание типов', 'type erasure', '«типы стираются»', '.ts → .js'],
      ['Конфиг', 'tsconfig.json', '«тээс конфиг»', 'compilerOptions'],
    ],

    summary: [
      ['Зачем TS', 'TypeScript', ['JS + типы. Ошибки видны до запуска.', 'Опечатки, не тот тип, возможный undefined.', 'В браузер уходит обычный JS.']],
      ['Аннотации', 'annotations', ['`let price: number = 250`.', '`string`, `number`, `boolean`, `null`, `undefined`.', 'Массивы: `string[]`, `number[]`.']],
      ['Вывод типов', 'inference', ['`let a = 5` — TS сам понял `number`.', 'Наведите мышь — увидите тип.', 'Пишем тип там, где TS не может догадаться.']],
      ['Функции', 'functions', ['`(a: number, b: number): number`.', '`badge?: string` — необязательный.', '`city = "Бишкек"` — по умолчанию.']],
      ['any и unknown', 'safety', ['`any` — проверка выключена. Избегаем.', '`unknown` — сначала проверь `typeof`.', '`strict: true` — всегда.']],
      ['Команды', 'npm', ['`npm install` — один раз.', '`npm start` — запустить.', '`npm run check` — 0 ошибок типов.']],
    ],
    exceptions: [
      'Типы с маленькой буквы: `string`, не `String`.',
      'В strict-режиме параметр без типа — ошибка TS7006.',
      '`const city = "Ош"` — тип не string, а литерал `"Ош"`.',
      '`let x;` без значения и `JSON.parse(…)` — это `any`.',
      'Значение `input.value` — всегда `string`.',
      '`find` возвращает `T | undefined` — нужна проверка.',
      'TS проверяет до запуска, но не меняет поведение JS.',
      'Ошибка типов не мешает tsx запустить код — проверяйте `npm run check`.',
      'Типы в `.js`-файле — синтаксическая ошибка.',
      'Читайте ошибку: «Type A is not assignable to type B» — положили A туда, где ждут B.',
    ],
  };
})();
