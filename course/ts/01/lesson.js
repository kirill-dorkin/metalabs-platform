/* TypeScript #1. Зачем TypeScript и первая настройка
   Переделан 26.11 по эталону JavaScript #20–21 (Кирилл: «первый урок ts по старым принципам собран, а нужно как 20–21 уроки
   по js… прям максимально понятно ученикам»): цели на обложке, разминки голосованием, слайд без кода, у каждой темы
   «Как думаете» → объяснение с подсветкой строк → действие класса; объясняющих слайдов подряд не больше двух. */
(() => {
  // Что видит TypeScript и что уходит в браузер: живой пример компилятора
  const CASES = [
    { label: 'строка в число', ts: 'let price: number = 250;\nprice = "дорого";', line: 2, err: "Type 'string' is not assignable to type 'number'.", code: 'TS2322', js: 'let price = 250;\nprice = "дорого";', say: 'Объявили число: положить строку не дадут. В JS это стало бы багом «"дорого" * 2 = NaN» где-то через неделю.' },
    { label: 'опечатка в свойстве', ts: 'const product = { title: "Чай", price: 180 };\nconsole.log(product.prise);', line: 2, err: "Property 'prise' does not exist on type '{ title: string; price: number; }'. Did you mean 'price'?", code: 'TS2551', js: 'const product = { title: "Чай", price: 180 };\nconsole.log(product.prise);', say: 'JS молча вернул бы `undefined`. TypeScript знает, какие свойства есть, и даже подсказывает правильное имя.' },
    { label: 'не тот аргумент', ts: 'function double(n: number): number {\n  return n * 2;\n}\ndouble("5");', line: 4, err: "Argument of type 'string' is not assignable to parameter of type 'number'.", code: 'TS2345', js: 'function double(n) {\n  return n * 2;\n}\ndouble("5");', say: 'Функция ждёт число. Строку из формы сначала превращаем через `Number()`: урок JS #2.' },
    { label: 'опечатка в методе', ts: 'const name = "айдай";\nname.toUppercase();', line: 2, err: "Property 'toUppercase' does not exist on type 'string'. Did you mean 'toUpperCase'?", code: 'TS2551', js: 'const name = "айдай";\nname.toUppercase();', say: 'В JS ошибка «toUppercase is not a function» появится только при запуске. Здесь сразу, в редакторе.' },
    { label: 'может не найтись', ts: 'const ids = [1, 2, 3];\nconst found = ids.find((id) => id > 5);\nconsole.log(found.toFixed(2));', line: 3, err: "'found' is possibly 'undefined'.", code: 'TS18048', js: 'const ids = [1, 2, 3];\nconst found = ids.find((id) => id > 5);\nconsole.log(found.toFixed(2));', say: '`find` может вернуть `undefined` (урок JS #13). TypeScript заставляет это проверить: `if (found)` или `found?.`.' },
    { label: 'всё правильно', ts: 'function formatPrice(price: number): string {\n  return price + " сом";\n}\nconsole.log(formatPrice(250));', line: 0, err: '', code: '', js: 'function formatPrice(price) {\n  return price + " сом";\n}\nconsole.log(formatPrice(250));', say: 'Ошибок нет. Компилятор стирает типы, и в браузер уходит обычный JavaScript.' },
  ];

  // Без кода: две картинки из жизни
  const LIFE = [
    ['✍️', 'Проверка орфографии', 'Телефон подчёркивает слово с ошибкой, пока вы его пишете. Исправили до отправки, и никто ошибку не увидел.', 'ошибка видна до запуска', 'spell'],
    ['📦', 'Подписанные коробки', 'На коробке написано «Только книги». Кастрюлю в неё не положат: видно сразу, что внутри должно лежать.', 'let price: number', 'box'],
  ];
  const LIFE_CSS = '<style>.rf-cols{flex:1;min-height:0;display:grid;grid-template-columns:1fr 1fr;gap:24px}'
    + '.rf{--c:var(--warn);display:flex;flex-direction:column;justify-content:center;gap:16px;padding:26px 30px;border-radius:22px;border:2.5px solid var(--c);background:color-mix(in srgb,var(--c) 7%,var(--surface))}.rf.box{--c:var(--good)}'
    + '.rf i{font-style:normal;font-size:64px}.rf b{font-size:34px}.rf p{margin:0;font-size:25px;line-height:1.4}.rf code{align-self:flex-start;font:700 26px var(--mono,monospace);padding:6px 16px;border-radius:12px;background:var(--surface);border:2px solid var(--c)}</style>';

  window.LESSON = {
    track: 'ts', n: 1, title: 'Зачем TypeScript и первая настройка', standard: 2,
    methods: [': number', ': string', ': boolean', 'number[]', 'tsc', 'strict', 'unknown'],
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
2. Нужен Node.js (18 или новее): в терминале node -v. Нет его: nodejs.org, кнопка LTS.
3. В терминале VS Code один раз: npm install
4. В src/main.ts только задание в комментариях. Код пишите под каждым шагом.
5. Запуск: npm start. Проверка типов: npm run check, должно быть 0 ошибок.
6. После каждого шага: Ctrl+S → npm start → сверьте вывод с «Проверкой».

Что нужно сделать (10 шагов):
• аннотации string, number, boolean и массивов;
• функции с типами параметров и результата;
• параметры по умолчанию и необязательные;
• перенести product.js в product.ts и исправить 3 ошибки;
• unknown и проверка через typeof.

В конце main.ts письменно ответьте на 3 вопроса.
Если что-то забыли: презентация урока или шпаргалка SUMMARY.md в архиве.`,
    },

    cover: {
      h1: 'Ошибки<br><span>до запуска</span>',
      sub: 'TypeScript это JavaScript с типами. Редактор подчёркивает ошибку ещё до того, как код попадёт в браузер.',
      goals: [
        ['Объяснить, зачем TypeScript: ошибка видна в редакторе, а не у пользователя', 'why'],
        ['Подписать тип переменной и массива и понять, где TypeScript выведет его сам', 'annot'],
        ['Описать функцию: типы параметров и результата, `?` и значение по умолчанию', 'funcs'],
        ['Выбрать `unknown` вместо `any`, когда тип заранее неизвестен', 'any'],
        ['Запустить проект: `npm install`, `npm start`, `npm run check`', 'setup'],
      ],
    },
    end: {
      next: 'объекты: type и interface. Описываем товар, пользователя и заказ.',
    },

    views: {
      // Без кода: пример из жизни
      life(s, st, h) {
        return LIFE_CSS + '<div class="rf-cols">' + LIFE.map(([i, b, p, code, cls]) => '<div class="rf ' + cls + '"><i>' + i + '</i><b>' + h.esc(b) + '</b><p>' + h.esc(p) + '</p><code>' + h.esc(code) + '</code></div>').join('') + '</div>'
          + '<div class="mem-step">' + h.rich('TypeScript делает с кодом то же самое: у каждой переменной подписано, что в ней лежит, и ошибка подчёркнута, пока вы пишете.') + h.term('type checking — проверка типов') + '</div>';
      },
      // Что видит TypeScript и что уходит в браузер
      tsc(s, st, h) {
        const i = Math.max(0, Math.min(st.pick || 0, CASES.length - 1)), c = CASES[i];
        return '<div class="tc-wrap"><div class="tc-picks"><div class="caps">Пример</div>' + CASES.map((x, k) => '<button class="conv-pick ' + (k === i ? 'on' : '') + '" data-action="conv" data-value="' + k + '">' + h.esc(x.label) + '</button>').join('') + '</div>'
          + '<div class="tc-main"><div class="tc-col ' + (c.err ? 'bad' : 'good') + '"><div class="pane-heading"><span>main.ts: в редакторе</span><span>' + (c.err ? 'tsc: ошибка' : 'tsc: ✓ 0 ошибок') + '</span></div>' + h.codeWindow(c.ts, { caption: 'main.ts', active: c.line ? [c.line] : [] })
          + (c.err ? '<div class="tc-err"><b>' + h.esc(c.code) + '</b>' + h.esc(c.err) + '</div>' : '<div class="tc-ok">✓ Типы сходятся, можно запускать</div>') + '</div>'
          + '<div class="tc-arrow">' + (c.err ? 'код не соберётся,<br>пока не исправим' : 'tsc стирает типы →') + '</div>'
          + '<div class="tc-col"><div class="pane-heading"><span>main.js: в браузер</span><span>обычный JS</span></div>' + h.codeWindow(c.js, { caption: 'main.js', active: [] }) + '</div>'
          + '<div class="mem-step tc-say">' + h.rich(c.say) + '</div></div></div>';
      },
    },

    guess: {
      // думаем ДО объяснения: у каждой карточки вопрос и пояснение «почему»
      annot: {
        prompt: 'будет ошибка?', cols: 2,
        items: [
          ['let price: number = 250;\nprice = 300;', 'нет', 'boolean', 'Будет ли ошибка?', 'В переменную для числа положили число: всё сходится.'],
          ['let price: number = 250;\nprice = "дорого";', 'ошибка', 'error', 'Будет ли ошибка?', 'Тип `number` закреплён за переменной: строку туда положить нельзя.'],
          ['let title: string = 180;', 'ошибка', 'error', 'Будет ли ошибка?', 'Ждём строку, а кладём число. Нужно `"180"` или тип `number`.'],
          ['const tags: string[] = ["чай", "кофе"];', 'нет', 'boolean', 'Будет ли ошибка?', '`string[]` это массив строк. В нём две строки: всё верно.'],
        ],
      },
      infer: {
        prompt: 'какой тип выведет TS?', cols: 4,
        items: [
          ['let a = 5', 'number', 'number', 'Какой тип у a?', 'Значение 5 это число, тип `number`.'],
          ['const b = "Ош"', '"Ош"', 'string', 'Какой тип у b?', '`const` не меняется, поэтому тип точнее, чем string: ровно строка "Ош".'],
          ['let c = [1, 2]', 'number[]', 'array', 'Какой тип у c?', 'Массив чисел: `number[]`.'],
          ['let d = ["a", 1]', '(string | number)[]', 'array', 'Какой тип у d?', 'В массиве и строки, и числа. Знак `|` значит «или»: подробно на уроке 3.'],
          ['let e = 5 > 3', 'boolean', 'boolean', 'Какой тип у e?', 'Сравнение даёт true или false: `boolean`.'],
          ['let f', 'any ⚠', 'undefined', 'Какой тип у f?', 'Значения нет, тип неизвестен: `any`. Лучше сразу написать тип: `let f: number`.'],
          ['function g() { return "x" }', '() => string', 'string', 'Что вернёт g?', 'Функция возвращает строку: тип результата TS выводит сам.'],
          ['JSON.parse("{}")', 'any ⚠', 'undefined', 'Какой тип у результата?', 'TS не знает, что придёт в тексте: `any`. Для таких данных берут `unknown`, это тема 4.'],
        ],
      },
      fn: {
        prompt: 'что скажет TS?', cols: 2,
        items: [
          ['function double(n) {\n  return n * 2;\n}', 'ошибка', 'error', 'Что скажет TS?', 'У параметра нет типа. В строгом режиме это ошибка: TS не знает, что придёт снаружи.'],
          ['function double(n: number) {\n  return n * 2;\n}', 'всё верно', 'boolean', 'Что скажет TS?', 'Тип параметра есть. Тип результата `number` TS выведет сам.'],
          ['function double(n: number) {\n  return n * 2;\n}\ndouble("5");', 'ошибка', 'error', 'Что скажет TS?', 'Функция ждёт число, а ей дали строку "5". Сначала `Number("5")`.'],
          ['function hi(name: string): number {\n  return "Привет, " + name;\n}', 'ошибка', 'error', 'Что скажет TS?', 'Обещали вернуть `number`, а возвращаем строку. TS ловит не тот `return`.'],
        ],
      },
    },

    slides: [
      { self: 'Тема урока: TypeScript. Это тот же JavaScript, только у переменных и функций подписан тип, и редактор показывает ошибку до запуска.\n\nНа обложке то, что вы сможете после урока. В конце вернётесь к этому списку и проверите себя.\n\nДля практики нужен Node.js. Проверьте в терминале: node -v. Если команды нет, скачайте его с nodejs.org (кнопка LTS).', type: 'cover', section: 'Начало', minutes: 1,
        notes: 'Прочитайте вслух 5 пунктов «вы сможете». Ребята прошли JavaScript и сами видели, сколько ошибок находится только при запуске. Проверьте ДО урока, что у всех установлен Node.js: node -v, 18 или новее.' },
      { self: 'Разминка по уроку JS #2: значение из поля формы всегда строка. Строка плюс число склеиваются: "250" + 50 = "25050".\n\nJavaScript ничего не сказал. Покупатель увидит счёт на 25050 сом, и только тогда ошибку найдут.', type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>склейку</em>', lead: 'Урок JS #2: значение из формы.', minutes: 2,
        code: 'const priceFromForm = "250";\nconst delivery = 50;\nconsole.log(priceFromForm + delivery);', question: 'Что выведется?', choices: ['300', '25050', 'NaN', 'Ошибка'], correct: 1,
        explain: 'Строка плюс число дают склейку строк: 25050. JavaScript промолчал, ошибку увидит покупатель в счёте. Сегодня узнаем инструмент, который подчеркнул бы это ещё в редакторе.', notes: 'Голосование с устройств. Спросите: «кто встречал такое в своих проектах?»' },
      { self: 'Разминка по уроку JS #11: в слове prise опечатка. Такого свойства у объекта нет, поэтому получаем undefined, а undefined * 2 даёт NaN.\n\nJavaScript снова промолчал. Найти такую опечатку в большом проекте трудно.', type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>опечатку</em>', lead: 'Урок JS #11: объекты.', minutes: 2,
        code: 'const product = { title: "Чай", price: 180 };\nconsole.log(product.prise * 2);', question: 'Что выведется?', choices: ['360', 'NaN', 'undefined', 'Ошибка'], correct: 1,
        explain: 'Свойства prise нет, получили undefined, а undefined * 2 это NaN. Ни слова об опечатке. TypeScript здесь подсказал бы: «может быть, вы имели в виду price?»', notes: 'Если ошиблись: «undefined умножить на число даёт NaN». Обе разминки про одно: JS молчит, ошибку находим поздно.' },

      // ── без кода
      { self: 'Прежде чем писать код, две картинки из жизни.\n\nТелефон подчёркивает слово с ошибкой, пока вы его пишете: исправляете до отправки.\n\nНа коробке написано, что в ней лежит: положить туда не то не получится. TypeScript делает с кодом то же самое.', type: 'life', id: 'life', tag: 'без кода', section: 'Идея', title: 'Подчеркнуть <em>заранее</em>', lead: 'Ошибку лучше увидеть до отправки, а не после.', minutes: 2,
        notes: 'Без кода. Спросите: «что лучше: исправить слово до отправки или извиняться после?» Так и с кодом: до запуска или у пользователя.' },

      { self: 'TypeScript это тот же JavaScript, только после имени переменной можно написать тип: `let price: number`.\n\nРедактор следит за типами и подчёркивает ошибку красным сразу, ещё до запуска.\n\nБраузер TypeScript не понимает. Компилятор tsc проверяет типы и стирает их: в браузер уходит обычный JavaScript.', id: 'why', focus: [[1, 2], [3, 3], [5, 7]], type: 'theory', tag: 'тема 1 из 4', section: 'Зачем', title: 'TypeScript = <em>JS + типы</em>', lead: 'Тот же код, только у значений подписан тип.', minutes: 3,
        file: 'main.ts', code: '// main.ts: JavaScript и типы\nlet price: number = 250;\nprice = "дорого";   // ✗ подчёркнуто красным\n\n// tsc проверяет типы и стирает их:\n// в браузер уходит обычный main.js\nlet total = price * 2;',
        items: [['JS и типы', 'Весь JavaScript остаётся как был. Добавляется только `: тип` после имени.', 'superset — надстройка над JavaScript'], ['Ошибка до запуска', 'Редактор подчёркивает ошибку сразу. Не нужно ждать, пока программа сломается у пользователя.', 'type error — ошибка типа'], ['Типы только для нас', 'Компилятор `tsc` проверяет типы и стирает их. Браузер получает обычный JavaScript.', 'compiler — компилятор']],
        notes: 'TypeScript создали в Microsoft в 2012 году. На нём написан VS Code, его используют в большинстве проектов на React и NestJS: это ваши следующие блоки.' },
      { self: 'Проверьте себя: файл main.ts, код ещё не запускали. В слове prise опечатка. Когда TypeScript её покажет?', type: 'quiz', vote: true, tag: 'проверка', section: 'Зачем', title: 'Когда <em>заметим</em>?', lead: 'Файл main.ts, код ещё не запускали.', minutes: 2,
        code: 'const product = { title: "Чай", price: 180 };\nconsole.log(product.prise);', question: 'Когда TypeScript покажет ошибку?', choices: ['Сразу, пока пишем код', 'Только после запуска', 'Не покажет: будет undefined', 'Когда откроем страницу'], correct: 0,
        explain: 'TypeScript знает, какие свойства есть у product, и подчёркивает prise сразу: «Property prise does not exist… Did you mean price?». Он даже подсказывает правильное имя.', notes: 'Голосование. Это главная мысль урока: ошибку видно до запуска.' },
      { self: 'Слева то, что вы видите в редакторе, справа то, что уйдёт в браузер. Переключайте примеры и на каждом спрашивайте себя: «а что было бы в обычном JS?»\n\nЭти ошибки вы делали на курсе JavaScript: TypeScript ловит их заранее.', id: 'tsc', type: 'tsc', tag: 'компилятор', section: 'Зачем', title: 'Что видит <em>TypeScript</em>', lead: 'Слева редактор, справа файл для браузера.', minutes: 3,
        notes: 'Пройдите примеры. На каждом спрашивайте: «что было бы в JS?» Последний пример без ошибок: типы стёрты, в браузер уходит обычный JS.' },

      { self: 'Это новая запись, её ещё не объясняли. Подумайте над каждой карточкой и только потом откройте её: под ответом объяснение.\n\nОшибиться не страшно: когда сначала думаешь сам, объяснение запоминается лучше.', type: 'guess', demo: 'annot', tag: 'как думаете', section: 'Типы', title: 'Будет <em>ошибка</em>?', lead: 'Запись с двоеточием ещё не объясняли. Скажите свой вариант, потом откроем.', minutes: 2,
        notes: 'Карточки не открывайте сразу: пусть 2–3 человека скажут версии. Потом откройте и прочитайте строку «почему». Подробно на следующем слайде.' },
      { self: 'Тип пишут после имени через двоеточие: `let price: number`. Простые типы те же, что в JavaScript: `string`, `number`, `boolean`. Пишутся с маленькой буквы.\n\nМассив строк это `string[]`, массив чисел `number[]`.\n\nЧасто тип писать не нужно: если сразу дали значение, TypeScript сам понял тип и всё равно не даст положить другое. Наведите мышь на переменную в VS Code: он покажет, какой тип понял.', id: 'annot', focus: [[1, 3], [4, 4], [6, 7]], type: 'theory', tag: 'тема 2 из 4', section: 'Типы', title: 'Тип <em>переменной</em>', lead: 'Двоеточие и тип. А часто TypeScript понимает его сам.', minutes: 3,
        file: 'main.ts', code: 'let title: string = "Наушники";\nlet price: number = 2500;\nlet inStock: boolean = true;\nconst tags: string[] = ["звук", "bluetooth"];\n\nlet total = 2500;     // TS понял сам: number\ntotal = "дорого";     // ✗ всё равно ошибка',
        items: [['Аннотация', 'После имени двоеточие и тип: `string`, `number`, `boolean`. С маленькой буквы.', 'type annotation — аннотация типа'], ['Массив', '`string[]` это массив строк, `number[]` массив чисел.', 'array type — тип массива'], ['Вывод типа', 'Сразу дали значение: TS сам запомнил тип. Наведите мышь в VS Code, он покажет, что понял.', 'type inference — вывод типов']],
        notes: 'Правило на всю жизнь: тип пишем у параметров функций и там, где значение появится позже. Остальное TS выведет сам. String с большой буквы это другое, в типах всегда маленькие.' },
      { self: 'Игра: у каждой переменной сразу есть значение. Какой тип поймёт TypeScript? Сначала ответьте сами, потом откройте карточку.\n\nОбратите внимание на `const` и на переменную без значения: там ответ неожиданный.', id: 'infer', type: 'guess', demo: 'infer', tag: 'игра', section: 'Типы', title: 'Какой тип <em>выведет TS</em>?', lead: 'Сначала свой вариант, потом открываем карточку.', minutes: 3,
        notes: 'Коварные карточки: const даёт тип "Ош", а не string; let без значения и JSON.parse дают any. Про any подробно в теме 4.' },
      { self: 'Попробуйте сами: подпишите тип каждой переменной. Ник это текст, уровень число, онлайн да или нет, очки массив чисел.\n\nПотом откройте решение и сравните.', type: 'try', tag: 'пропуски', section: 'Типы', title: 'Подпишите <em>тип</em>', lead: 'Скажите, что вписать вместо каждого ___. Потом откроем решение.', minutes: 2,
        code: [['задача', '// профиль игрока:\n// ник: текст\n// уровень: число\n// онлайн: да или нет\n// очки: несколько чисел']], file: 'main.ts', task: 'Профиль игрока. Что вписать вместо каждого пропуска?',
        how: 'let nick: ___ = "Айдай";\nlet level: ___ = 12;\nlet online: ___ = true;\nconst scores: ___ = [10, 25, 15];',
        answer: 'let nick: string = "Айдай";\nlet level: number = 12;\nlet online: boolean = true;\nconst scores: number[] = [10, 25, 15];',
        lines: [['nick: string', 'ник это текст: строка.'], ['level: number', 'уровень это число: его можно прибавлять.'], ['online: boolean', 'онлайн или нет: true или false.'], ['scores: number[]', 'массив чисел: квадратные скобки после типа.']],
        notes: 'Спросите 2–3 человек. Доп. вопрос: «а здесь тип можно было не писать?» Да: значения есть, TS понял бы сам. Тренируем запись, в практике она понадобится.' },

      { self: 'Новая запись: типы у параметров функции. Подумайте над каждой карточкой и только потом откройте её.', type: 'guess', demo: 'fn', tag: 'как думаете', section: 'Функции', title: 'Что скажет <em>TypeScript</em>?', lead: 'Типы у функций ещё не объясняли. Сначала свой вариант, потом ответ.', minutes: 2,
        notes: 'Ключевые вопросы: «есть ли тип у параметра?» и «то ли возвращает функция, что обещала?»' },
      { self: 'У параметров функции тип пишут всегда: TypeScript не знает, с чем функцию вызовут. Без типа в строгом режиме ошибка «implicitly has an any type».\n\nТип результата пишут после скобок: `): number`. Он защищает от `return` не того типа.\n\n`city = "Бишкек"`: значение по умолчанию, тип выводится из него. `badge?`: параметр можно не передавать.', id: 'funcs', focus: [[1, 1], [1, 3], [5, 12]], type: 'theory', tag: 'тема 3 из 4', section: 'Функции', title: 'Типы <em>в функциях</em>', lead: 'Параметрам тип нужен всегда. Результат TS часто выведет сам.', minutes: 3,
        file: 'main.ts', code: 'function total(price: number, qty: number): number {\n  return price * qty;\n}\n\nfunction delivery(city = "Бишкек"): string {\n  return "Доставка: " + city;\n}\n\n// ? значит «можно не передавать»\nfunction label(title: string, badge?: string): string {\n  return badge ? title + " · " + badge : title;\n}',
        items: [['Параметры', '`(price: number)`: без типа в строгом режиме ошибка «implicitly has an any type».', 'parameter type — тип параметра'], ['Результат', '`): number` после скобок. Защищает от случайного `return` не того типа.', 'return type — тип результата'], ['= и ?', '`city = "Бишкек"`: значение по умолчанию. `badge?`: параметр можно не передавать.', 'default · optional — по умолчанию · необязательный']],
        notes: 'Стрелочные функции так же: const f = (a: number): number => a * 2.' },
      { self: 'Попробуйте сами: функция собирает строку карточки товара. Какие типы у названия, цены и результата?\n\nПотом откройте решение и сравните.', type: 'try', tag: 'пропуски', section: 'Функции', title: 'Подпишите <em>функцию</em>', lead: 'Скажите, что вписать вместо каждого ___. Потом откроем решение.', minutes: 2,
        code: [['вызов', 'console.log(card("Чай", 180));\n// Чай: 180 сом']], file: 'main.ts', task: 'Функция `card` получает название и цену и возвращает строку. Что вписать вместо пропусков?',
        how: 'function card(title: ___, price: ___): ___ {\n  return title + ": " + price + " сом";\n}',
        answer: 'function card(title: string, price: number): string {\n  return title + ": " + price + " сом";\n}',
        lines: [['title: string', 'название это текст.'], ['price: number', 'цена это число: её можно умножать и сравнивать.'], ['): string', 'функция возвращает строку «Чай: 180 сом».']],
        notes: 'Доп. вопрос: «что скажет TS на card(180, "Чай")?» Перепутали аргументы: ошибка сразу в редакторе.' },

      { self: 'Иногда тип заранее неизвестен: например, данные пришли текстом из сети. Есть два слова.\n\n`any`: «любой тип, не проверяй». TypeScript перестаёт помогать, и ошибка вернётся к пользователю.\n\n`unknown`: «тип неизвестен». Пользоваться значением можно только после проверки через `typeof`, как в уроке JS #2. Выбираем `unknown`.', id: 'any', focus: [[1, 2], [4, 5], [7, 9]], type: 'theory', tag: 'тема 4 из 4', section: 'unknown', title: 'any и <em>unknown</em>', lead: 'Когда тип неизвестен, есть два слова. Одно выключает защиту.', minutes: 3,
        file: 'main.ts', code: 'const a: any = JSON.parse(text);\na.titel.toUpperCase();   // TS молчит\n\nconst u: unknown = JSON.parse(text);\nu.toUpperCase();         // ✗ сначала проверь\n\nif (typeof u === "string") {\n  u.toUpperCase();       // ✓ это строка\n}',
        items: [['any', '«Любой тип, не проверяй». TypeScript перестаёт помогать: ошибка вернётся к пользователю.', 'any — любой'], ['unknown', '«Тип неизвестен». Пользоваться значением можно только после проверки.', 'unknown — неизвестный'], ['Проверка', '`typeof` из урока JS #2: проверили тип, и TypeScript разрешает.', 'type guard — проверка типа']],
        notes: 'Правило в командах: any на проверке кода не пропускают. Проверки типов подробно на TS #3.' },
      { self: 'Проверьте себя: данные из сети записали в переменную с типом `any`, а в слове prise опечатка. Что произойдёт?', type: 'quiz', vote: true, tag: 'проверка', section: 'unknown', title: 'Кто <em>заметит</em>?', lead: 'Данные пришли из сети, тип any.', minutes: 2,
        code: 'const data: any = JSON.parse(text);\nconsole.log(data.prise.toFixed(2));', question: 'Что будет?', choices: ['TS подчеркнёт prise сразу', 'TS промолчит, упадёт при запуске', 'Выведется 0.00', 'Выведется undefined'], correct: 1,
        explain: '`any` выключает проверку: TS не знает, что внутри, и молчит. При запуске `data.prise` это undefined, и `toFixed` ломает программу. С `unknown` TS заставил бы сначала проверить.', notes: 'Голосование. Если разброс: минута с соседом и переголосовать.' },

      { self: 'Перед практикой три команды. Всё остальное в архиве уже настроено.\n\nНужен Node.js 18 или новее: проверьте в терминале `node -v`. Нет его: скачайте с nodejs.org (кнопка LTS) и перезапустите VS Code.\n\n`npm install` один раз в папке проекта. `npm start` запускает код. `npm run check` проверяет типы: перед сдачей должно быть 0 ошибок.', id: 'setup', focus: [[1, 1], [3, 3], [4, 5]], type: 'theory', tag: 'перед практикой', section: 'Запуск', title: 'Три <em>команды</em>', lead: 'В архиве всё настроено. Нужен только Node.js.', minutes: 2, codeTitle: 'Терминал',
        code: 'node -v           # Node.js: 18 или новее\n\nnpm install       # один раз: скачать typescript\nnpm start         # запустить src/main.ts\nnpm run check     # проверить типы: 0 ошибок',
        items: [['Node.js', 'Запускает TypeScript на компьютере. Нет его: nodejs.org, кнопка LTS.', 'Node.js — среда запуска'], ['npm install', 'Один раз в папке проекта: скачивает TypeScript для этого проекта.', 'dependencies — зависимости'], ['start и check', '`npm start` запускает, `npm run check` проверяет типы. Перед сдачей 0 ошибок.', 'npm scripts — команды проекта']],
        links: [['Скачать Node.js (кнопка LTS)', 'https://nodejs.org/'], ['TypeScript Playground: попробовать в браузере', 'https://www.typescriptlang.org/play']],
        notes: 'Попросите всех прямо сейчас набрать node -v. У кого нет Node.js: ставят в перерыве. Покажите Playground: слева TS, справа JS, тот же эффект, что на слайде «Что видит TypeScript».' },

      { self: 'Шесть типичных ошибок. Прочитайте, что хотели и что получилось, и ответьте на вопрос до того, как откроете исправление.\n\nИменно эти ошибки чаще всего встречаются в практике и домашке.', type: 'bugs', tag: 'отладка', section: 'Ошибки', title: 'Почему <em>красное</em>?', lead: 'Сначала читаем текст ошибки, потом исправляем.', minutes: 3,
        notes: 'Учите читать сообщение TS: «Type X is not assignable to type Y» значит «положили X туда, где ждут Y».' },
      { self: 'В классе этот код пишет преподаватель на экране, а группа подсказывает. Сделайте его сами.\n\nСкачайте ZIP, распакуйте и откройте папку в VS Code. В терминале: npm install (один раз), потом npm start.\n\nПосле каждого шага: Ctrl+S → npm start → сверьте вывод со строкой «Проверка». В конце npm run check: 0 ошибок.', type: 'practice', practice: 'joint', tag: 'вместе', section: 'Практика', title: 'Корзина <em>находит ошибки</em>', lead: 'Переводим готовый JavaScript на TypeScript и смотрим, что он найдёт.', minutes: 25,
        notes: 'Сценарий: teacher/JOINT-GUIDE.md. Перед каждым шагом: «какой тип?», «что подчеркнёт TS?».' },
      { self: 'Проверьте себя: это те же пункты, что были на обложке. Получится сделать каждый без подсказки? Если не уверены, нажмите «К слайду» и вернитесь к теме.\n\nПотом пройдите тест урока: так преподаватель увидит, что тема закрыта. Дальше самостоятельная работа и домашнее задание.', type: 'end', section: 'Итог', minutes: 3,
        notes: 'Пусть каждый про себя ответит на 5 пунктов. Потом тест урока. Домашка: типы для карточки товара. Напомните: npm install один раз, потом npm start и npm run check.' },
      { self: 'Весь урок на одном экране. Если какая-то строка непонятна, вернитесь к слайду с этой темой (кнопка «Слайды» внизу справа или клавиша G).', type: 'summary', part: 'concepts', tag: 'шпаргалка', section: 'Итог', title: 'Весь урок <em>на одном экране</em>', lead: 'Сфотографируйте или скачайте: она есть в архиве.', minutes: 1,
        notes: 'Не читайте: покажите и скажите, что она есть в архиве (SUMMARY.md).' },
      { self: 'Самостоятельная практика: профиль игрока. Аннотации, функции, `?` и значения по умолчанию.\n\nПосле каждого шага запускайте npm run check: 0 ошибок. Подсказки «Как:» есть только в первых шагах, дальше пишете сами.', type: 'practice', practice: 'solo', tag: 'сами', section: 'Практика', title: 'Самостоятельно: <em>профиль игрока</em>', lead: 'Аннотации, функции, ? и значения по умолчанию.', minutes: 15,
        notes: 'После теста до конца урока. Ходите по классу, спрашивайте: «какой тип у этого значения?» Не успели: доделывают дома.' },
    ],

    bugs: [
      { title: 'Тип с большой буквы', problem: 'Код работает, но тип строки записан так, как в команде не пишут.', ask: 'Чем String отличается от string?', bad: 'let title: String = "Чай";\n// работает, но неправильно', good: 'let title: string = "Чай";', why: '`String` это объект-обёртка. Типы простых значений пишут с маленькой буквы.' },
      { title: 'Параметр без типа', problem: 'Хотели функцию сложения, а TS подчеркнул параметры: «implicitly has an \'any\' type».', ask: 'Чего не хватает параметрам?', bad: 'function sum(a, b) {\n  return a + b;\n}\n// TS7006: implicitly has an \'any\' type', good: 'function sum(a: number, b: number) {\n  return a + b;\n}', why: 'В строгом режиме у параметров тип обязателен: TS не знает, с чем их вызовут.' },
      { title: 'Строка из формы', problem: 'Хотели взять количество из поля, а TS пишет: string нельзя положить в number.', ask: 'Что лежит в input.value?', bad: 'const qty: number = input.value;\n// TS2322: string → number', good: 'const qty: number = Number(input.value);', why: 'value у поля всегда строка. Превращаем явно.' },
      { title: 'Возможно undefined', problem: 'Хотели вывести название найденного товара, а TS пишет: «possibly undefined».', ask: 'Что вернёт find, если товара нет?', bad: 'const p = products.find((p) => p.id === 9);\nconsole.log(p.title);\n// TS18048', good: 'const p = products.find((p) => p.id === 9);\nconsole.log(p?.title ?? "не найдено");', why: '`find` может ничего не найти. TS заставляет обработать этот случай.' },
      { title: 'any ради тишины', problem: 'TS молчит, а при запуске программа падает на data.prise.', ask: 'Почему TS не заметил опечатку?', bad: 'const data: any = JSON.parse(text);\ndata.prise.toFixed();\n// TS молчит, падает при запуске', good: 'const data: unknown = JSON.parse(text);\n// сначала проверить, потом использовать', why: 'any выключает проверку: ошибка вернётся к пользователю. unknown требует проверки.' },
      { title: 'Типы в .js файле', problem: 'Хотели проверить цену в браузере, а получили SyntaxError в main.js.', ask: 'Кто понимает запись price: number?', bad: '// main.js\nlet price: number = 5;\n// SyntaxError в браузере', good: '// main.ts\nlet price: number = 5;', why: 'Типы понимает только TypeScript: расширение `.ts` и запуск через tsc или tsx.' },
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
      ['Зачем TS', 'TypeScript', ['JS и типы. Ошибки видны до запуска.', 'Опечатки, не тот тип, возможный undefined.', 'В браузер уходит обычный JS.']],
      ['Тип переменной', 'annotation', ['`let price: number = 250`.', '`string`, `number`, `boolean`: с маленькой буквы.', 'Массивы: `string[]`, `number[]`.']],
      ['Вывод типов', 'inference', ['`let a = 5`: TS сам понял `number`.', 'Наведите мышь: увидите тип.', 'Пишем тип там, где TS не догадается.']],
      ['Функции', 'functions', ['`(a: number, b: number): number`.', '`badge?: string`: можно не передавать.', '`city = "Бишкек"`: по умолчанию.']],
      ['any и unknown', 'safety', ['`any`: проверка выключена. Избегаем.', '`unknown`: сначала проверь `typeof`.', '`strict: true`: всегда.']],
      ['Команды', 'npm', ['`npm install`: один раз.', '`npm start`: запустить.', '`npm run check`: 0 ошибок типов.']],
    ],
    exceptions: [
      'Типы с маленькой буквы: `string`, не `String`.',
      'В строгом режиме параметр без типа это ошибка TS7006.',
      '`const city = "Ош"`: тип не string, а ровно `"Ош"`.',
      '`let x;` без значения и `JSON.parse(…)` дают `any`.',
      'Значение `input.value` всегда `string`.',
      '`find` может вернуть `undefined`: нужна проверка.',
      'TS проверяет до запуска, но не меняет поведение JS.',
      'Ошибка типов не мешает `npm start` запустить код: проверяйте `npm run check`.',
      'Типы в `.js`-файле дают синтаксическую ошибку.',
      'Читайте ошибку: «Type A is not assignable to type B» значит «положили A туда, где ждут B».',
    ],
  };
})();
