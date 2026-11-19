/* JavaScript #6. Функции. Стандарт 2 (как js/22): цели, пример из жизни, «Как думаете», пропуски — ответы проверяются по консоли. */
(() => {
// Без кода, один экран: соковыжималка и касса
const LIFE = [
  ['🧃', 'Соковыжималка', 'Положили яблоки — получили сок. Собрали один раз, пользуемся каждый день с разными фруктами.', 'getJuice("яблоко")', 'juice'],
  ['🧾', 'Касса', 'Вбили цену и количество — касса выдала сумму на чек. С суммой можно работать дальше.', 'return price * count', 'till'],
];
const LIFE_CSS = '<style>.rf-cols{flex:1;min-height:0;display:grid;grid-template-columns:1fr 1fr;gap:24px}'
  + '.rf{--c:var(--warn);display:flex;flex-direction:column;justify-content:center;gap:16px;padding:26px 30px;border-radius:22px;border:2.5px solid var(--c);background:color-mix(in srgb,var(--c) 7%,var(--surface))}.rf.till{--c:var(--good)}'
  + '.rf i{font-style:normal;font-size:64px}.rf b{font-size:34px}.rf p{margin:0;font-size:25px;line-height:1.4}.rf code{align-self:flex-start;font:700 26px var(--mono,monospace);padding:6px 16px;border-radius:12px;background:var(--surface);border:2px solid var(--c)}</style>';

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
    h1: 'Функция —<br><span>машинка</span>',
    sub: 'Упаковываем код в функцию с именем и вызываем сколько угодно раз.',
    goals: [
      ['Объявить функцию и вызвать её — `function`, `()`', 'func'],
      ['Передать значения внутрь — параметры и аргументы', 'params'],
      ['Получить результат наружу — `return`', 'return'],
      ['Подставить значение по умолчанию и выйти раньше — `= …`, ранний `return`', 'defaults'],
    ],
  },
  end: {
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

  views: {
    // Без кода: соковыжималка и касса
    life(s, st, h) {
      return LIFE_CSS + '<div class="rf-cols">' + LIFE.map(([i, b, p, code, cls]) => '<div class="rf ' + cls + '"><i>' + i + '</i><b>' + h.esc(b) + '</b><p>' + h.esc(p) + '</p><code>' + h.esc(code) + '</code></div>').join('') + '</div>'
        + '<div class="mem-step">' + h.rich('Функция — машинка: собрали один раз, пользуемся сколько угодно. Что положили — параметры, что выдала — результат `return`.') + h.term('function — функция') + '</div>';
    },
  },

  guess: {
    // угадываем ДО объяснения: у каждой карточки свой вопрос и «почему»
    func: {
      prompt: 'что выведется?', cols: 2,
      items: [
        ['function hello() {\n  console.log("Привет!");\n}', 'ничего', 'string', 'Что выведется?', 'Функцию объявили, но не вызвали — код внутри ждёт.'],
        ['function hello() {\n  console.log("Привет!");\n}\nhello();', 'Привет!', 'string', 'Что выведется?', '`hello()` — вызов: выполнился код внутри.'],
        ['function hello() { console.log("Привет!"); }\nhello();\nhello();', 'Привет! — дважды', 'string', 'Что выведется?', 'Сколько вызовов — столько раз выполнится.'],
        ['function hello() { console.log("Привет!"); }\nhello;', 'ничего', 'error', 'Что выведется?', 'Без скобок — не вызов. Нужны `()`.'],
      ],
    },
    params: {
      prompt: 'что выведется?', cols: 2,
      items: [
        ['function greet(name) {\n  console.log("Привет, " + name);\n}\ngreet("Айдай");', 'Привет, Айдай', 'string', 'Что выведется?', '"Айдай" попало в параметр `name`.'],
        ['function sum(a, b) {\n  console.log(a + b);\n}\nsum(2, 3);', '5', 'number', 'Что выведется?', '2 попало в `a`, 3 — в `b`.'],
        ['function sum(a, b) {\n  console.log(a + b);\n}\nsum(5);', 'NaN', 'number', 'Что выведется?', '`b` не передали — `undefined`. 5 + undefined = NaN.'],
        ['function minus(a, b) {\n  console.log(a - b);\n}\nminus(3, 10);', '-7', 'number', 'Что выведется?', 'Порядок важен: `a` = 3, `b` = 10.'],
      ],
    },
    ret: {
      prompt: 'что выведется?', cols: 2,
      items: [
        ['function double(n) {\n  return n * 2;\n}\nconsole.log(double(5) + 1);', '11', 'number', 'Что выведется?', '`double(5)` вернула 10 — с ним можно считать дальше.'],
        ['function double(n) {\n  return n * 2;\n}\ndouble(5);', 'ничего', 'string', 'Что выведется?', '`return` отдал 10, но его никто не вывел.'],
        ['function show(x) {\n  console.log(x);\n}\nconsole.log(show(7));', '7 и undefined', 'undefined', 'Что выведется?', '`show` напечатала 7, а вернула `undefined` — его вывел второй `console.log`.'],
        ['function f() {\n  return 1;\n  console.log("после");\n}', '«после» никогда', 'error', 'Выведется ли «после»?', 'После `return` функция заканчивается — код ниже не выполняется.'],
      ],
    },
    defaults: {
      prompt: 'что выведется?', cols: 2,
      items: [
        ['function greet(name = "гость") {\n  return "Привет, " + name;\n}\nconsole.log(greet());', 'Привет, гость', 'string', 'Что выведется?', 'Аргумент не передали — взялось значение по умолчанию.'],
        ['function greet(name = "гость") {\n  return "Привет, " + name;\n}\nconsole.log(greet("Айдай"));', 'Привет, Айдай', 'string', 'Что выведется?', 'Передали — значение по умолчанию не нужно.'],
        ['function canBuy(age) {\n  if (age < 18) { return "нельзя"; }\n  return "можно";\n}', 'нельзя', 'string', 'Что вернёт canBuy(15)?', 'Ранний `return` — функция закончилась, до «можно» не дошли.'],
        ['function total(price, count) {\n  return price * count;\n}\nconsole.log(total(250, 2) + 100);', '600', 'number', 'Что выведется?', 'Результат функции — обычное число: прибавили доставку.'],
      ],
    },
  },

  slides: [
    { self: "Тема урока — функции. Код, который повторяется, упаковываем в «машинку» с именем и вызываем сколько угодно раз.\n\nНа обложке — что вы сможете после урока. В конце вернётесь к этому списку и проверите себя.", type: 'cover', section: 'Начало', minutes: 1, notes: 'Главная мысль: функция — машинка: вход → действие → результат. Прочитайте 4 пункта «вы сможете».' },
    { self: "Разминка по уроку 5: 72 меньше 75 — короткий выбор взял то, что после двоеточия.", type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>? :</em>', lead: 'Урок 5: короткий выбор.', minutes: 2,
      code: 'const score = 72;\nconst result = score >= 75 ? "4" : "3";\nconsole.log(result);', question: 'Что выведется?', choices: ['4', '3', 'true', 'Ошибка'], correct: 1,
      explain: '72 >= 75 — неверно, берётся то, что после `:` → «3». Сегодня такие проверки спрячем внутрь функций.', notes: 'Голосование с устройств (кнопка на слайде).' },
    { self: "Разминка по уроку 5: «вс» совпал с `case \"вс\"` — общий код с субботой, потом `break`.", type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>switch</em>', lead: 'Урок 5: два case — один код.', minutes: 2,
      code: 'const day = "вс";\nswitch (day) {\n  case "сб":\n  case "вс":\n    console.log("выходной");\n    break;\n  default:\n    console.log("рабочий");\n}', question: 'Что выведется?', choices: ['выходной', 'рабочий', 'выходной и рабочий', 'ничего'], correct: 0,
      explain: '«вс» совпал — выполнили общий код субботы и воскресенья, `break` остановил. До `default` не дошли.', notes: '' },

    // ── без кода
    { self: "Прежде чем писать код — машинки из жизни. Соковыжималка: положили яблоки — получили сок. Собрали её один раз, пользуемся каждый день с разными фруктами.\n\nКасса: вбили цену и количество — она выдала сумму на чек. С этой суммой можно работать дальше.", type: 'life', id: 'life', tag: 'без кода', section: 'Идея', title: 'Соковыжималка <em>и касса</em>', lead: 'Положили — получили результат.', minutes: 2, notes: 'Без кода. Спросите: «что в соковыжималке вход, а что выход?».' },

    // ── тема 1: функция и вызов
    { self: "Это новое — его ещё не объясняли. Подумайте, что выведется, и только потом откройте карточку — под ответом будет объяснение. Ошибиться не страшно: когда сначала думаешь сам, объяснение запоминается лучше.", type: 'guess', demo: 'func', tag: 'как думаете', section: 'Функция', title: 'Выполнится <em>или ждёт</em>?', lead: 'Новое: function и вызов ().', minutes: 2, notes: 'Главное — первая карточка: объявить ≠ вызвать.' },
    { id: 'func', focus: [[6, 9], [10, 11], [2, 3]], self: "Функция — кусок кода с именем. `function getPrice(…) { … }` — собрали машинку, но она пока ждёт.\n\n`getPrice(180, 3)` — вызов: скобки запускают код внутри. Вызывать можно сколько угодно раз с разными значениями.\n\nЗачем: без функции одно и то же копируют много раз, а с ней пишут один раз — и исправляют в одном месте.", type: 'theory', tag: 'тема 1 из 4', section: 'Функция', title: 'Функция — <em>это машинка</em>', lead: 'Как соковыжималка: собрали один раз.', minutes: 3,
      code: '// без функции — копируем одно и то же\nconsole.log(180 * 3 - 180 * 3 * 10 / 100);\nconsole.log(250 * 2 - 250 * 2 * 10 / 100);\n\n// с функцией — пишем один раз\nfunction getPrice(price, count) {\n  const sum = price * count;\n  return sum - sum * 10 / 100;\n}\nconsole.log(getPrice(180, 3));\nconsole.log(getPrice(250, 2));',
      items: [['Как читать', '`function getPrice(price, count) { … }` — «машинка getPrice: принимает цену и количество».', 'function declaration — объявление функции'], ['Вызов', '`getPrice(180, 3)` — скобки запускают. Без скобок — не вызов.', 'call — вызов'], ['Зачем', 'Без функции — копии. С ней — один раз, исправляем в одном месте.', 'DRY — не повторяйся']],
      notes: 'Имя функции — глагол: getPrice, showMenu, countTotal.' },
    { self: "Слева код, справа — переменные и консоль. Нажимайте «Дальше» и следите: куда «прыгает» выполнение при вызове.", type: 'run', demo: 'call', tag: 'по шагам', section: 'Функция', title: 'Вызов — <em>в работе</em>', lead: 'Куда прыгает выполнение, когда функцию запускают.', minutes: 3, notes: 'Главное: при вызове JS идёт внутрь функции, потом возвращается.' },
    { self: "Откройте VS Code и напишите сами. Справа: что сделать и заготовка, где вместо ___ впишите своё. Сверьте консоль с «Проверкой», только потом откройте решение.", type: 'try', tag: 'заполните пропуски', section: 'Функция', title: 'Первая <em>функция</em>', lead: 'Как назвать и как вызвать?', minutes: 2,
      code: '// данных нет — пишем с нуля', task: 'Объявите функцию `sayHi`, которая выводит «Привет, MetaLabs!», и вызовите её два раза.',
      how: 'function ___() {\n  console.log("Привет, MetaLabs!");\n}\nsayHi___;\nsayHi();', answer: 'function sayHi() {\n  console.log("Привет, MetaLabs!");\n}\nsayHi();\nsayHi();', expect: ['Привет, MetaLabs!', 'Привет, MetaLabs!'],
      lines: [['function sayHi()', 'собрали машинку.'], ['sayHi();', 'вызов — скобки обязательны.']], notes: 'Спросите: «а если вызвать до объявления?» → тоже сработает, но так не пишем.' },

    // ── тема 2: параметры
    { self: "Новое: что положить в машинку. Подумайте, что выведется, и только потом откройте карточку.", type: 'guess', demo: 'params', tag: 'как думаете', section: 'Параметры', title: 'Что <em>попало внутрь</em>?', lead: 'Новое: параметры и аргументы.', minutes: 2, notes: 'Третья карточка — забыли аргумент.' },
    { id: 'params', focus: [[1, 1], [5, 6], [8, 9]], self: "Параметры — имена в скобках при объявлении: `price`, `discount`. Это «отверстия» машинки.\n\nАргументы — значения при вызове: `getPrice(1000, 10)`. Первое попадает в первый параметр, второе — во второй. Порядок важен!\n\nНе передали аргумент — в параметре `undefined`, и расчёт сломается: `NaN`.", type: 'theory', tag: 'тема 2 из 4', section: 'Параметры', title: 'Параметры <em>и аргументы</em>', lead: 'Как соковыжималка: что положили, то и выжали.', minutes: 3,
      code: 'function getPrice(price, discount) {  // параметры\n  return price - price * discount / 100;\n}\n\nconsole.log(getPrice(1000, 10)); // 900\nconsole.log(getPrice(500, 0));   // 500\n\n// порядок важен!\nconsole.log(getPrice(10, 1000)); // -90',
      items: [['Как читать', '`getPrice(price, discount)` — «машинка ждёт цену и скидку».', 'parameter — параметр'], ['Аргументы', '`getPrice(1000, 10)` — значения по порядку: 1000 → price, 10 → discount.', 'argument — аргумент'], ['Порядок', 'Перепутали — `getPrice(10, 1000)` → −90.', 'order — порядок']],
      notes: 'Параметры живут только внутри функции.' },
    { self: "Выберите вызов сверху и смотрите, какие значения попадают в параметры и что выходит из машинки.", type: 'machine', tag: 'машинка', section: 'Параметры', title: 'Что <em>входит и выходит</em>', lead: 'Выберите вызов — какие значения попадут в параметры и какой будет результат.', minutes: 3,
      fn: { name: 'getPrice', params: ['price', 'discount'], body: ['const sum = price - price * discount / 100;', 'return sum;'], calls: [[1000, 10], [250, 20], [500, 0], [10, 1000], [700]], run: (p, d) => { const r = p - p * d / 100; return [Number.isNaN(r) ? 'NaN' : String(r), 'number']; } },
      notes: 'Последний вызов getPrice(700) — без второго аргумента: discount = undefined → NaN. getPrice(10, 1000) — перепутан порядок.' },
    { self: "Проверьте себя: функция ждёт два числа, а передали одно.", type: 'quiz', vote: true, tag: 'проверка', section: 'Параметры', title: 'Забыли <em>аргумент</em>', lead: 'Функция ждёт два числа.', minutes: 1,
      code: 'function sum(a, b) {\n  return a + b;\n}\nconsole.log(sum(5));', question: 'Что выведется?', choices: ['5', 'NaN', 'undefined', 'Ошибка'], correct: 1,
      explain: '`b` не передали — там `undefined`. `5 + undefined` → `NaN`. Поможет значение по умолчанию (тема 4).', notes: '' },
    { self: "Откройте VS Code и напишите сами: заполните заготовку и сверьте консоль с «Проверкой».", type: 'try', tag: 'заполните пропуски', section: 'Параметры', title: 'Откуда <em>гость</em>?', lead: 'Какой параметр и какой аргумент вписать?', minutes: 2,
      code: '// данных нет — пишем с нуля', task: 'Функция `greet(name, city)` выводит «Айдай из Оша». Вызовите её для Айдай из Оша и для Бекзата из Бишкека.',
      how: 'function greet(name, ___) {\n  console.log(name + " из " + city);\n}\ngreet("Айдай", "Оша");\ngreet(___, "Бишкека");', answer: 'function greet(name, city) {\n  console.log(name + " из " + city);\n}\ngreet("Айдай", "Оша");\ngreet("Бекзат", "Бишкека");', expect: ['Айдай из Оша', 'Бекзат из Бишкека'],
      lines: [['greet(name, city)', 'два параметра.'], ['greet("Бекзат", "Бишкека")', 'аргументы по порядку: имя, город.']], notes: 'Спросите: «а если поменять аргументы местами?» → «Бишкека из Бекзат».' },

    // ── тема 3: return
    { self: "Новое: как получить результат из машинки. Подумайте, что выведется, и только потом откройте карточку.", type: 'guess', demo: 'ret', tag: 'как думаете', section: 'return', title: 'Вернула <em>или напечатала</em>?', lead: 'Новое: return — результат наружу.', minutes: 2, notes: 'Третья карточка — главная путаница: console.log ≠ return.' },
    { id: 'return', focus: [[2, 2], [5, 6], [8, 12]], self: "`return` — «отдай результат наружу». Результат можно положить в переменную, сложить, передать дальше: `double(5) + 1`.\n\nПосле `return` функция заканчивается — код ниже не выполняется.\n\n`console.log` внутри функции только печатает. Такая функция ничего не возвращает — снаружи получаем `undefined`.", type: 'theory', tag: 'тема 3 из 4', section: 'return', title: 'return — <em>результат наружу</em>', lead: 'Как касса: выдала сумму на чек.', minutes: 3,
      code: 'function double(n) {\n  return n * 2;\n  // ниже return ничего не выполнится\n}\nconst x = double(5) + 1;\nconsole.log(x);              // 11\n\nfunction logDouble(n) {\n  console.log(n * 2);        // 10 — только печать\n}\nconst y = logDouble(5);\nconsole.log(y);              // undefined',
      items: [['Как читать', '`return n * 2` — «отдай наружу n, умноженное на 2».', 'return — вернуть'], ['Результат — значение', '`double(5) + 1` → 11: с результатом можно считать.', 'return value — возвращаемое значение'], ['Печать ≠ return', '`console.log` только показывает. Без `return` снаружи — `undefined`.', 'side effect — побочное действие']],
      notes: 'Правило: функция считает — return; выводит — тот, кто её вызвал.' },
    { self: "Слева код, справа — переменные и консоль. Нажимайте «Дальше» и до нажатия угадывайте, что окажется в переменной.", type: 'run', demo: 'ret', tag: 'по шагам', section: 'return', title: 'return или <em>console.log</em>', lead: 'Что окажется в переменной?', minutes: 3, notes: 'Главный шаг — y = undefined.' },
    { self: "Проверьте себя: функция печатает, но ничего не возвращает.", type: 'quiz', vote: true, tag: 'проверка', section: 'return', title: 'Что <em>напечатается</em>?', lead: 'Печать внутри и снаружи.', minutes: 1,
      code: 'function show(x) {\n  console.log(x);\n}\nconsole.log(show(7));', question: 'Что выведется?', choices: ['7', '7 и undefined', 'undefined', '7 и 7'], correct: 1,
      explain: 'Внутри `show` напечатала 7. Вернула она `undefined` — его и вывел внешний `console.log`.', notes: '' },
    { self: "Откройте VS Code и напишите сами: заполните заготовку и сверьте консоль с «Проверкой».", type: 'try', tag: 'заполните пропуски', section: 'return', title: 'Сумма <em>двух заказов</em>', lead: 'Как отдать результат и что с ним сделать?', minutes: 2,
      code: '// данных нет — пишем с нуля', task: 'Функция `getTotal(price, count)` возвращает сумму. Выведите сумму двух заказов: 250 × 2 и 180 × 3.',
      how: 'function getTotal(price, count) {\n  ___ price * count;\n}\nconsole.log(getTotal(250, 2) ___ getTotal(180, 3));', answer: 'function getTotal(price, count) {\n  return price * count;\n}\nconsole.log(getTotal(250, 2) + getTotal(180, 3));', expect: ['1040'],
      lines: [['return price * count', 'функция отдаёт сумму наружу.'], ['getTotal(250, 2) + getTotal(180, 3)', '500 + 540 = 1040.']], notes: 'Спросите: «а если вместо return — console.log?» → NaN.' },

    // ── тема 4: по умолчанию и ранний выход
    { self: "Новое: значение по умолчанию и ранний выход. Подумайте, что выведется, и только потом откройте карточку.", type: 'guess', demo: 'defaults', tag: 'как думаете', section: 'По умолчанию', title: 'Если <em>не передали</em>?', lead: 'Новое: name = "гость" и ранний return.', minutes: 2, notes: 'Третья карточка — ранний выход.' },
    { id: 'defaults', focus: [[1, 1], [8, 10], [4, 5]], self: "Значение по умолчанию: `function greet(name = \"гость\")` — если аргумент не передали, в `name` будет «гость».\n\nРанний выход: проверяем плохой случай в начале и сразу `return`. Дальше код пишем для хорошего случая — без лишних `else`.\n\nФункции можно вызывать друг из друга: результат одной — аргумент другой.", type: 'theory', tag: 'тема 4 из 4', section: 'По умолчанию', title: 'По умолчанию <em>и ранний выход</em>', lead: 'Как касса: нет скидки — значит 0.', minutes: 3,
      code: 'function greet(name = "гость") {\n  return "Привет, " + name + "!";\n}\nconsole.log(greet());        // Привет, гость!\nconsole.log(greet("Айдай")); // Привет, Айдай!\n\nfunction canBuy(age) {\n  if (age < 18) {\n    return "нельзя";\n  }\n  return "можно";\n}\nconsole.log(canBuy(15));     // нельзя',
      items: [['Как читать', '`name = "гость"` — «если имя не передали, возьми гость».', 'default parameter — значение по умолчанию'], ['Ранний выход', 'Плохой случай — сразу `return`, дальше код для хорошего.', 'guard clause — охранное условие'], ['Без аргумента', '`greet()` — сработало значение по умолчанию.', 'optional — необязательный']],
      notes: 'Функции вызывают функции: formatPrice(applyDiscount(getTotal(250, 2), 20)).' },
    { self: "Слева код, справа — переменные и консоль. Нажимайте «Дальше» и следите: где функция заканчивается.", type: 'run', demo: 'early', tag: 'по шагам', section: 'По умолчанию', title: 'Ранний выход — <em>в работе</em>', lead: 'Где функция заканчивается?', minutes: 2, notes: 'Покажите: после return строчки не подсвечиваются.' },
    { self: "Откройте VS Code и напишите сами: заполните заготовку и сверьте консоль с «Проверкой».", type: 'try', tag: 'заполните пропуски', section: 'По умолчанию', title: 'Цена <em>со скидкой</em>', lead: 'Какой знак у значения по умолчанию и как выйти раньше?', minutes: 2,
      code: '// данных нет — пишем с нуля', task: 'Функция `discount(price, percent)` возвращает цену со скидкой; скидка по умолчанию — 10%. Если цена меньше 0 — сразу вернуть 0.',
      how: 'function discount(price, percent ___ 10) {\n  if (price < 0) {\n    ___ 0;\n  }\n  return price - price * percent / 100;\n}\nconsole.log(discount(500));\nconsole.log(discount(500, 20));\nconsole.log(discount(-5));', answer: 'function discount(price, percent = 10) {\n  if (price < 0) {\n    return 0;\n  }\n  return price - price * percent / 100;\n}\nconsole.log(discount(500));\nconsole.log(discount(500, 20));\nconsole.log(discount(-5));', expect: ['450', '400', '0'],
      lines: [['percent = 10', 'скидку не передали — 10%.'], ['return 0', 'ранний выход для плохой цены.'], ['discount(500, 20)', 'передали 20 — по умолчанию не нужно.']], notes: 'Спросите: «discount(500, 0)?» → 500: 0 — переданное значение, а не «пусто».' },

    { id: 'debug', self: "Шесть типичных ошибок с функциями. Прочитайте, что хотели и что получилось, и ответьте на вопрос до того, как откроете исправление.", type: 'bugs', tag: 'отладка', section: 'Ошибки', title: 'Почему <em>не работает</em>?', lead: 'Сначала причина — словами. Потом исправление.', minutes: 3, notes: 'Требуйте называть причину словами.' },
    { self: "В классе этот код пишет преподаватель на экране, а группа подсказывает. Сделайте его сами.\n\nСкачайте ZIP, распакуйте и откройте папку в VS Code, а `index.html` — в браузере. Консоль: F12 → Console. Задание — комментариями в `script.js`, код пишите под каждым шагом. «Как:» — заготовка: вместо ___ впишите своё.\n\nПосле каждого шага: Ctrl+S → F5 → сверьте консоль с «Проверкой».", type: 'practice', practice: 'joint', tag: 'вместе', section: 'Практика', title: 'Касса <em>кофейни</em>', lead: 'Пишет преподаватель, вы подсказываете: какие параметры и что вернуть.', minutes: 22, notes: 'Пишете вы, группа подсказывает. Сценарий — teacher/JOINT-GUIDE.md.' },
    { self: "Проверьте себя: это те же пункты, что были на обложке. Получится сделать каждый без подсказки? Если не уверены — нажмите «К слайду» и вернитесь к теме.\n\nПотом пройдите тест урока — так преподаватель увидит, что тема закрыта. Дальше — самостоятельная работа и домашнее задание.", type: 'end', section: 'Итог', minutes: 2, notes: 'Пусть каждый про себя ответит на 4 пункта. Потом тест урока.' },
    { self: "Весь урок на одном экране. Если какая-то строка непонятна — вернитесь к слайду с этой темой (кнопка «Слайды» внизу справа или клавиша G).", type: 'summary', part: 'concepts', tag: 'шпаргалка', section: 'Итог', title: 'Весь урок <em>на одном экране</em>', lead: 'Сфотографируйте или скачайте — она есть в архиве.', minutes: 1, notes: 'Не читайте — покажите и скажите, что она есть в архиве (SUMMARY.md).' },
    { self: "Самостоятельная практика: конвертер. Перед каждым шагом спросите себя: что функция принимает? что возвращает?\n\nПодсказка «Как:» есть только в первых шагах — дальше пишите сами.", type: 'practice', practice: 'solo', tag: 'сами', section: 'Практика', title: 'Конвертер', lead: 'Сомы, градусы, минуты — функциями.', minutes: 14, notes: 'Спрашивайте: «что принимает? что возвращает?».' },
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
})();
