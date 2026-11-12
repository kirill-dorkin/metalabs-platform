/* JavaScript #6. Функции */
window.LESSON = {
  standard: 2, // слайды по правилу «ничего необъявленного и непройденного» — scripts/lint-slides.mjs
  track: 'js', n: 6, title: 'Функции',
  materials: {
    joint: { title: 'Вместе: касса кофейни', files: ['script.js', 'index.html'] },
    solo: { title: 'Самостоятельно: конвертер', files: ['script.js', 'index.html'] },
    homework: { title: 'Домашнее задание: набор функций магазина', files: ['script.js', 'index.html'] },
  },
  platform: {
    homework: `«Набор функций магазина»

Соберите маленькую «библиотеку» магазина: каждая функция решает одну задачу, а вместе они считают заказ — сумма, скидка, доставка и итог.

Как делать:
1. Скачайте homework.zip и распакуйте.
2. Откройте папку в VS Code, а index.html — в браузере. Консоль: F12 → Console.
3. В script.js только задание в комментариях. Код пишите под каждым шагом.
4. После каждого шага: Ctrl+S → F5 → сверьте вывод с «Проверкой».

Что нужно сделать (8 шагов):
• объявить функции с параметрами и return;
• параметр по умолчанию;
• ранний return внутри if;
• функция, которая вызывает другие функции;
• функция-проверка, которая возвращает true / false.

В конце файла письменно ответьте на 3 вопроса.
Если что-то забыли — презентация урока или шпаргалка SUMMARY.md в архиве.`,
  },

  cover: {
    h1: 'Код<br><span>с именем</span>',
    sub: 'Функции: упаковываем код в «машинку» с входом и выходом. Параметры, аргументы, return и вызов.',
    pills: ['function', 'параметры', 'аргументы', 'return', 'вызов ()', 'по умолчанию'],
    console: [['greet("Айдай")', '"Привет, Айдай!"', 'string'], ['sum(2, 3)', '5', 'number'], ['isEven(7)', 'false', 'boolean'], ['logOnly(5)', 'undefined', 'undefined']],
    input: 'function sum(a, b) { return a + b; }',
  },
  end: {
    h1: 'Вход → машинка →<br><em>выход.</em>',
    p: 'Функцию объявляем один раз и вызываем сколько угодно. Параметры — входы, аргументы — что передали, return — что вернули. Нет return — вернётся undefined.',
    tags: ['function name(a, b) { }', 'name(1, 2)', 'return a + b;', 'b = 10', 'return раньше — выход'],
    next: 'стрелочные функции и область видимости — короткая запись и где «живут» переменные.',
  },

  run: {
    call: {
      code: 'function greet(name) {\n  const text = "Привет, " + name + "!";\n  return text;\n}\n\nconst a = greet("Айдай");\nconst b = greet("Бека");\n\nconsole.log(a);\nconsole.log(b);',
      steps: [
          {"line":1,"vars":[],"logs":[],"label":"Объявление: JS запомнил функцию `greet`, но код внутри ещё НЕ выполнялся.","term":"function declaration — объявление функции"},
          {"line":6,"vars":[["name","\"Айдай\"","string","new"]],"logs":[],"label":"Вызов `greet(\"Айдай\")`: аргумент `\"Айдай\"` кладётся в параметр `name`.","term":"call — вызов"},
          {"line":2,"vars":[["name","\"Айдай\"","string"],["text","\"Привет, Айдай!\"","string","new"]],"logs":[],"label":"Внутри функции появляется своя переменная `text`."},
          {"line":3,"vars":[["name","\"Айдай\"","string"],["text","\"Привет, Айдай!\"","string"]],"logs":[],"label":"`return` отдаёт значение наружу и ЗАКАНЧИВАЕТ функцию.","term":"return — вернуть результат"},
          {"line":6,"vars":[["a","\"Привет, Айдай!\"","string","new"]],"logs":[],"label":"Результат попал в `a`. Переменные функции (`name`, `text`) исчезли — функция закончилась."},
          {"line":7,"vars":[["a","\"Привет, Айдай!\"","string"],["b","\"Привет, Бека!\"","string","new"]],"logs":[],"label":"Второй вызов — тот же код, другой аргумент, другой результат. Ради этого и нужны функции."},
          {"line":9,"vars":[["a","\"Привет, Айдай!\"","string"],["b","\"Привет, Бека!\"","string"]],"logs":[["Привет, Айдай!","string"]],"label":"Выводим `a` — результат первого вызова: «Привет, Айдай!»."},
          {"line":10,"vars":[["a","\"Привет, Айдай!\"","string"],["b","\"Привет, Бека!\"","string"]],"logs":[["Привет, Айдай!","string"],["Привет, Бека!","string"]],"label":"Один раз написали — используем сколько угодно.","term":"DRY — не повторяйся"},
        ],
    },
    ret: {
      code: 'function double(n) {\n  return n * 2;\n}\n\nfunction logDouble(n) {\n  console.log(n * 2);\n}\n\nconst x = double(5) + 1;\nconst y = logDouble(5);\nconsole.log(x, y);',
      steps: [
          {"line":9,"vars":[["x","11","number","new"]],"logs":[],"label":"`double(5)` вернул 10 — с результатом можно считать дальше: 10 + 1."},
          {"line":[10,6],"vars":[["x","11","number"],["y","undefined","undefined","new"]],"logs":[["10","number"]],"label":"`logDouble` только ПЕЧАТАЕТ 10, но ничего не возвращает. В `y` — `undefined`.","term":"undefined — нет значения"},
          {"line":11,"vars":[["x","11","number"],["y","undefined","undefined"]],"logs":[["10","number"],["11 undefined","string"]],"label":"Правило: функция, которая что-то считает, — возвращает через `return`. `console.log` — только чтобы посмотреть."},
        ],
    },
    early: {
      code: 'function canBuy(age, money) {\n  if (age < 18) {\n    return "Нельзя: возраст";\n  }\n  if (money < 500) {\n    return "Нельзя: мало денег";\n  }\n  return "Можно";\n}\n\nconsole.log(canBuy(16, 1000));\nconsole.log(canBuy(20, 300));\nconsole.log(canBuy(20, 900));',
      steps: [
          {"line":11,"vars":[["age","16","number","new"],["money","1000","number","new"]],"logs":[],"label":"Вызов с возрастом 16."},
          {"line":3,"vars":[["age","16","number"],["money","1000","number"]],"logs":[["Нельзя: возраст","string"]],"label":"Первое же условие `true` → `return` сразу выходит из функции. Дальше код не идёт.","term":"early return — ранний выход"},
          {"line":[12,6],"vars":[["age","20","number","new"],["money","300","number","new"]],"logs":[["Нельзя: возраст","string"],["Нельзя: мало денег","string"]],"label":"Возраст подходит — проверяем деньги. 300 < 500 → выход."},
          {"line":[13,8],"vars":[["age","20","number","new"],["money","900","number","new"]],"logs":[["Нельзя: возраст","string"],["Нельзя: мало денег","string"],["Можно","string"]],"label":"Все проверки пройдены — дошли до конца. Так пишут «охранные» проверки в начале функции.","term":"guard clause — охранное условие"},
        ],
    },
  },

  guess: {
    main: {
      prompt: 'что выведется?', cols: 4,
      items: [
        ['function sum(a, b) {\n  return a + b;\n}\nsum(2)', 'NaN — b = undefined', 'number'],
        ['function hi(n = "гость") {\n  return "Привет, " + n;\n}\nhi()', '"Привет, гость"', 'string'],
        ['function f() {}\ntypeof f', '"function"', 'string'],
        ['function f() {}\nconsole.log(f);', 'ƒ f() {} — сама функция', 'element'],
        ['function noRet(n) {\n  n * 2;\n}\nnoRet(5)', 'undefined — нет return', 'undefined'],
        ['function double(n) {\n  return n * 2;\n}\ndouble(double(3))', '12', 'number'],
        ['function isAdult(age) {\n  return age >= 18;\n}\nisAdult(18)', 'true', 'boolean'],
        ['function sum(a, b) {\n  return a + b;\n}\nsum("2", 3)', '"23" — склейка', 'string'],
      ],
    },
  },

  slides: [
    { type: 'cover', section: 'Начало', minutes: 1, notes: 'Урок 6. Функции — главный инструмент программиста. Метафора урока — машинка: вход, обработка, выход. План: 5 — разминка, 40 — теория с демо, 25 — вместе, 15 — сами, 5 — шпаргалка.' },
    { type: 'quiz', tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>тернарный</em>', lead: 'Прошлый урок: условия.', minutes: 2,
      code: 'const score = 72;\nconst result = score >= 75 ? "4" : "3";\nconsole.log(result);', question: 'Что выведется?', choices: ['4', '3', 'true', '72'], correct: 1,
      explain: '`72 >= 75` → `false`, поэтому берётся значение после двоеточия — `"3"`.', notes: 'Сегодня такие проверки будем упаковывать в функции.' },
    { type: 'theory', tag: 'зачем', section: 'Объявление', title: 'Функция — это <em>машинка</em>', lead: 'Код с именем, который можно запускать много раз с разными данными.', minutes: 3,
      code: '// без функции — копируем одно и то же\nconsole.log(180 * 3 - 180 * 3 * 10 / 100);\nconsole.log(250 * 2 - 250 * 2 * 10 / 100);\n\n// с функцией — пишем один раз\nfunction getPrice(price, count) {\n  const sum = price * count;\n  return sum - sum * 10 / 100;\n}\nconsole.log(getPrice(180, 3));\nconsole.log(getPrice(250, 2));',
      items: [['Объявление', '`function имя(параметры) { тело }` — описали один раз.', 'function declaration — объявление функции'], ['Вызов', '`имя(аргументы)` — запустили. Скобки обязательны.', 'call / invoke — вызов'], ['Не повторяйся', 'Нашли ошибку — исправили в ОДНОМ месте, а не в десяти.', 'DRY — Don\'t Repeat Yourself']],
      notes: 'Вы уже вызывали функции: console.log(), Number(), Math.round() — их написали создатели JS. Сегодня пишем свои.' },
    { type: 'run', demo: 'call', tag: 'по шагам', section: 'Объявление', title: 'Вызов — <em>по шагам</em>', lead: 'Смотрим, когда выполняется код функции и куда исчезают её переменные.', minutes: 4, notes: 'Главные моменты: объявление не выполняет код; при вызове аргумент копируется в параметр; после return переменные функции пропадают.' },
    { type: 'theory', tag: 'параметры', section: 'Параметры', title: 'Параметры и <em>аргументы</em>', lead: 'Параметр — пустая «ячейка» в объявлении. Аргумент — значение при вызове.', minutes: 3,
      code: 'function getPrice(price, discount) {  // параметры\n  return price - price * discount / 100;\n}\n\nconsole.log(getPrice(1000, 10)); // 900\nconsole.log(getPrice(500, 0));   // 500\n\n// порядок важен!\nconsole.log(getPrice(10, 1000)); // -90',
      items: [['Параметр', 'Имя в скобках объявления. Внутри функции — как обычная переменная.', 'parameter — параметр'], ['Аргумент', 'Значение, которое передали при вызове. Попадает в параметр по ПОРЯДКУ.', 'argument — аргумент'], ['Не передали', 'Параметр будет `undefined` — и расчёт даст `NaN`.', 'undefined — нет значения']],
      notes: 'Частая путаница слов на собеседованиях: параметр — в объявлении, аргумент — при вызове.' },
    { type: 'machine', tag: 'машинка', section: 'Параметры', title: 'Функция-<em>машинка</em>', lead: 'Выберите вызов — смотрите, какие значения попадают в параметры и что выходит.', minutes: 3,
      fn: { name: 'getPrice', params: ['price', 'discount'], body: ['const sum = price - price * discount / 100;', 'return sum;'], calls: [[1000, 10], [250, 20], [500, 0], [10, 1000], [700]], run: (p, d) => { const r = p - p * d / 100; return [Number.isNaN(r) ? 'NaN' : String(r), 'number']; } },
      notes: 'Последний вызов getPrice(700) — без второго аргумента: discount = undefined → NaN. getPrice(10, 1000) — перепутан порядок.' },
    { type: 'quiz', tag: 'проверка', section: 'Параметры', title: 'Забыли <em>аргумент</em>', lead: 'Функция ждёт два числа.', minutes: 1,
      code: 'function sum(a, b) {\n  return a + b;\n}\nconsole.log(sum(5));', question: 'Что выведется?', choices: ['5', 'NaN', 'undefined', 'Ошибка'], correct: 1,
      explain: '`b` не передали → `undefined`. `5 + undefined` → `NaN`. Ошибки JS не покажет — поэтому важно передавать все аргументы.', notes: '' },
    { type: 'theory', tag: 'return', section: 'return', title: '<em>return</em> — результат наружу', lead: 'return отдаёт значение и сразу заканчивает функцию.', minutes: 3,
      code: 'function double(n) {\n  return n * 2;\n  // ниже return ничего не выполнится\n}\nconst x = double(5) + 1;\nconsole.log(x);              // 11\n\nfunction logDouble(n) {\n  console.log(n * 2);        // 10 — только печать\n}\nconst y = logDouble(5);\nconsole.log(y);              // undefined',
      items: [['Вернуть значение', 'Результат функции можно сохранить, сложить, передать в другую функцию.', 'return value — возвращаемое значение'], ['Конец функции', 'После `return` код внутри функции не выполняется.', 'unreachable code — недостижимый код'], ['Без return', 'Функция вернёт `undefined`. `console.log` — это НЕ возврат.', 'side effect — побочное действие']],
      notes: 'Главная ошибка новичков: писать console.log вместо return. Проверка: можно ли результат положить в переменную?' },
    { type: 'run', demo: 'ret', tag: 'по шагам', section: 'return', title: 'return или <em>console.log</em>', lead: 'Две похожие функции — разный результат.', minutes: 3, notes: 'Спросите: «что лежит в y?» — многие скажут 10.' },
    { type: 'quiz', tag: 'проверка', section: 'return', title: 'Что <em>напечатается</em>?', lead: 'Функция без return.', minutes: 1,
      code: 'function show(x) {\n  console.log(x);\n}\nconsole.log(show(7));', question: 'Что будет в консоли?', choices: ['7', '7 и undefined', 'undefined', '7 и 7'], correct: 1,
      explain: 'Сначала функция печатает `7`. Потом внешний `console.log` печатает то, что она ВЕРНУЛА — а она ничего не вернула: `undefined`.', notes: '' },
    { type: 'theory', tag: 'по умолчанию', section: 'Приёмы', title: 'Значения <em>по умолчанию</em> и ранний выход', lead: 'Два приёма, которые делают функции удобными и надёжными.', minutes: 3,
      code: 'function greet(name = "гость") {\n  return "Привет, " + name + "!";\n}\nconsole.log(greet());        // Привет, гость!\nconsole.log(greet("Айдай")); // Привет, Айдай!\n\nfunction canBuy(age) {\n  if (age < 18) {\n    return "нельзя";\n  }\n  return "можно";\n}\nconsole.log(canBuy(15));     // нельзя',
      items: [['= значение', 'Если аргумент не передали — параметр возьмёт значение по умолчанию.', 'default parameter — параметр по умолчанию'], ['Ранний return', 'Проверили плохой случай — сразу вышли. Без вложенных else.', 'early return — ранний выход'], ['Охранные условия', 'Проверки в начале функции: «если данных нет — выходим».', 'guard clause — охранное условие']],
      notes: 'Ранний return делает код плоским: вместо if-else-if-else — несколько коротких if с return.' },
    { type: 'run', demo: 'early', tag: 'по шагам', section: 'Приёмы', title: 'Ранний выход — <em>по шагам</em>', lead: 'Три вызова — три разных пути через функцию.', minutes: 3, notes: 'Покажите, что после return код ниже не выполняется.' },
    { type: 'theory', tag: 'вместе', section: 'Приёмы', title: 'Функции <em>вызывают функции</em>', lead: 'Большая задача = несколько маленьких функций.', minutes: 2,
      code: 'function getTotal(price, count) {\n  return price * count;\n}\nfunction applyDiscount(sum, percent) {\n  return sum - sum * percent / 100;\n}\nfunction formatPrice(n) {\n  return n + " сом";\n}\n\nconst result = formatPrice(\n  applyDiscount(getTotal(250, 2), 20)\n);\nconsole.log(result); // 400 сом',
      items: [['Одна функция — одна задача', 'Короткие функции легко читать, проверять и переиспользовать.', 'single responsibility — единственная ответственность'], ['Вложенный вызов', 'Результат одной функции — аргумент другой. Считается изнутри наружу.', 'composition — композиция'], ['Имя — глагол', '`getTotal`, `applyDiscount`, `isEven`. По имени понятно, что делает.', 'naming — именование']],
      notes: 'Имена: get… — получить, is… / has… — вопрос (вернёт true/false), format… — оформить.' },
    { type: 'guess', tag: 'игра', section: 'Закрепление', title: 'Что <em>выведется</em>?', lead: 'Ученик отвечает — кликните по карточке. Последняя строка — что получится.', minutes: 4, notes: 'Коварные: sum(2) → NaN; sum без скобок — сама функция; noReturn → undefined.' },
    { type: 'bugs', tag: 'отладка', section: 'Ошибки', title: 'Почему <em>не работает</em>?', lead: 'Сначала группа объясняет причину. Потом откройте исправление.', minutes: 4, notes: 'Требуйте называть причину словами.' },
    { type: 'practice', practice: 'joint', tag: 'вместе', section: 'Практика', title: 'Вместе: <em>касса кофейни</em>', lead: 'Каркас готов, в script.js — ТЗ. Пишем функции и собираем из них расчёт заказа.', minutes: 25, notes: 'Сценарий — teacher/JOINT-GUIDE.md.' },
    { type: 'practice', practice: 'solo', tag: 'сами', section: 'Практика', title: 'Самостоятельно: <em>конвертер</em>', lead: 'Градусы, километры, валюта и время — каждая функция делает одно.', minutes: 15, notes: 'Спрашивайте: «какие параметры?», «что возвращает?».' },
    { type: 'glossary', tag: 'словарь', section: 'Итог', title: 'Словарь <em>разработчика</em>', lead: 'Как это называют в документации, на собеседованиях и в команде.', minutes: 3, notes: 'Вы говорите русский термин — группа хором английский.' },
    { type: 'summary', part: 'concepts', tag: 'шпаргалка 1/2', section: 'Итог', title: 'Шпаргалка: <em>главное</em>', lead: 'Весь урок на одном экране.', minutes: 3, notes: 'Пусть сфотографируют или скачают.' },
    { type: 'summary', part: 'exceptions', tag: 'шпаргалка 2/2', section: 'Итог', title: 'Шпаргалка: <em>ловушки</em>', lead: 'Именно эти случаи дают ошибки в домашке.', minutes: 2, notes: 'Спросите 2–3 пункта: «почему так?»' },
    { type: 'end', section: 'Итог', minutes: 1, notes: 'Домашнее задание: набор функций магазина. ТЗ в комментариях script.js.' },
  ],

  bugs: [
    { title: 'Сумма — undefined', problem: 'Хотели сумму заказа 300, а функция вернула undefined.', ask: 'Чего не хватает в функции?', task: 'Сумма заказа: 300.', got: 'undefined.', bad: 'function getTotal(price, count) {\n  price * count;\n}\nconsole.log(getTotal(100, 3));\n// undefined', good: 'function getTotal(price, count) {\n  return price * count;\n}\nconsole.log(getTotal(100, 3)); // 300', why: 'Без `return` результат вычисления теряется — функция возвращает `undefined`.' },
    { title: 'NaN вместо 9', problem: 'Хотели удвоить 4 и прибавить 1 — это 9. А в консоли сначала 8, потом NaN.', ask: 'Что функция вернула на самом деле?', task: 'Удвоить 4 и прибавить 1 — 9.', got: 'Сначала 8, потом NaN.', bad: 'function double(n) {\n  console.log(n * 2);\n}\nconst x = double(4) + 1;\nconsole.log(x);\n// 8, потом NaN', good: 'function double(n) {\n  return n * 2;\n}\nconst x = double(4) + 1;\nconsole.log(x); // 9', why: '`console.log` только печатает. Чтобы использовать результат дальше — `return`.' },
    { title: 'Странный вывод', problem: 'Хотели вывести «Привет», а в консоли «ƒ hello() {…}».', ask: 'Что забыли при вызове?', task: 'Вывести «Привет».', got: 'В консоли «ƒ hello() {…}».', bad: 'function hello() {\n  return "Привет";\n}\nconsole.log(hello);\n// ƒ hello() {…}', good: 'function hello() {\n  return "Привет";\n}\nconsole.log(hello()); // Привет', why: 'Без `()` — это сама функция, а не её результат. Вызов — со скобками.' },
    { title: 'Сообщение не выводится', problem: 'Функция должна писать «проверили», а это сообщение не появляется никогда.', ask: 'Почему строка не выполняется?', task: 'Проверка пишет «проверили».', got: '«проверили» не появляется никогда.', bad: 'function check(n) {\n  return n > 0;\n  console.log("проверили");\n}\n// «проверили» — никогда', good: 'function check(n) {\n  console.log("проверили");\n  return n > 0;\n}', why: '`return` сразу заканчивает функцию. Всё, что ниже, не выполняется.' },
    { title: 'Цена минусовая', problem: 'Хотели цену 1000 со скидкой 10% — это 900. А вывелось -90.', ask: 'Что перепутали при вызове?', task: 'Цена 1000 со скидкой 10% — 900.', got: 'Вывелось -90.', bad: 'function getPrice(price, discount) {\n  return price - price * discount / 100;\n}\nconsole.log(getPrice(10, 1000));\n// -90', good: 'function getPrice(price, discount) {\n  return price - price * discount / 100;\n}\nconsole.log(getPrice(1000, 10)); // 900', why: 'Аргументы попадают в параметры по порядку: первый → первый.' },
    { title: 'Сумма склеилась', problem: 'Хотели сложить 2 и 3 — это 5, а вывелось 23.', ask: 'Почему функция склеила?', task: '2 + 3 — это 5.', got: 'Вывелось 23.', bad: 'function sum(a, b) {\n  return a + b;\n}\nconsole.log(sum("2", 3));\n// 23 — склейка', good: 'function sum(a, b) {\n  return a + b;\n}\nconsole.log(sum(Number("2"), 3)); // 5', why: 'Функция не меняет типы сама. Строка + число — склейка (урок 2).' },
  ],

  practice: {
    joint: {
      title: 'Касса кофейни', files: 'index.html · script.js',
      tasks: [
        ['Приветствие', 'function greet(name)', 'НОВОЕ: function'],
        ['Сумма', 'return price * count', 'НОВОЕ: return'],
        ['Скидка', 'applyDiscount(sum, %)', 'урок 3: проценты'],
        ['Вложенный вызов', 'f(g(…))', 'НОВОЕ'],
        ['Доставка', 'distance = 1', 'НОВОЕ: по умолчанию'],
        ['Возраст', 'if (…) return', 'урок 5 + ранний return'],
        ['log или return', 'const r = print(…)', 'undefined'],
        ['Чек', 'formatCheck(…)', 'всё вместе'],
      ],
    },
    solo: {
      title: 'Конвертер', files: 'index.html · script.js',
      tasks: [
        ['°C → °F', 'c * 9 / 5 + 32', 'return'],
        ['км → мили', 'Math.round(…)', 'урок 3'],
        ['сом → $', 'rate = 87', 'по умолчанию'],
        ['Минуты → время', 'Math.floor, %', 'урок 3'],
        ['Жарко?', 'return c >= 30', 'boolean'],
        ['Описание', 'if / else if', 'урок 5'],
        ['°F → описание', 'f(g(…))', 'вложенный'],
        ['log или return', 'undefined', 'ловушка'],
      ],
    },
  },

  glossary: [
    ['Функция', 'function', '«функция», «метод»', 'function sum() {}'],
    ['Объявление функции', 'function declaration', '«объявить»', 'function getPrice(…)'],
    ['Вызов', 'call · invoke', '«вызвать», «запустить»', 'getPrice(100, 10)'],
    ['Параметр', 'parameter', '«параметр»', '(price, discount)'],
    ['Аргумент', 'argument', '«аргумент»', 'getPrice(1000, 10)'],
    ['Возвращаемое значение', 'return value', '«ретёрн»', 'return a + b;'],
    ['Тело функции', 'function body', '«тело»', '{ … }'],
    ['Значение по умолчанию', 'default parameter', '«дефолтный параметр»', 'name = "гость"'],
    ['Ранний выход', 'early return', '«ранний ретёрн»', 'if (!x) return;'],
    ['Охранное условие', 'guard clause', '«гард»', 'if (age < 18) return'],
    ['Побочное действие', 'side effect', '«сайд-эффект»', 'console.log()'],
    ['Композиция', 'composition', '«вложенный вызов»', 'f(g(x))'],
    ['Не повторяйся', 'DRY', '«драй»', 'одна функция — много вызовов'],
    ['Единственная ответственность', 'single responsibility', '«одна задача»', 'formatPrice(n)'],
  ],

  summary: [
    ['Объявление', 'declaration', ['`function имя(параметры) { тело }`.', 'Код внутри НЕ выполняется при объявлении.', 'Имя — глагол: `getTotal`, `isEven`.']],
    ['Вызов', 'call', ['`имя(аргументы)` — со скобками.', 'Без скобок — сама функция, а не результат.', 'Вызывать можно сколько угодно раз.']],
    ['Параметры', 'parameters', ['Параметр — в объявлении, аргумент — при вызове.', 'Попадают по порядку.', 'Не передали — `undefined`.']],
    ['return', 'return value', ['Отдаёт результат и заканчивает функцию.', 'Нет `return` → `undefined`.', '`console.log` — не возврат.']],
    ['Приёмы', 'patterns', ['`name = "гость"` — по умолчанию.', '`if (плохо) return …` — ранний выход.', 'Одна функция — одна задача.']],
    ['Вместе', 'composition', ['Результат одной функции — аргумент другой.', '`f(g(x))` считается изнутри наружу.', 'Большая задача = маленькие функции.']],
  ],
  exceptions: [
    'Без `return` функция возвращает `undefined`.',
    '`console.log` внутри — не то же самое, что `return`.',
    '`hello` без скобок — это функция, `hello()` — её результат.',
    'Код после `return` никогда не выполнится.',
    'Не передали аргумент — параметр `undefined`, расчёт — `NaN`.',
    'Аргументы идут по порядку: `getPrice(10, 1000)` ≠ `getPrice(1000, 10)`.',
    'Функция не приводит типы: `sum("2", 3)` → `"23"`.',
    'Переменные внутри функции не видны снаружи (подробно — урок 7).',
    'Объявленную через `function` можно вызвать даже выше объявления.',
    'Параметр по умолчанию срабатывает только для `undefined`, не для `0` или `""`.',
  ],
};
