/* JavaScript #7. Стрелочные функции и область видимости */
window.LESSON = {
  track: 'js', n: 7, title: 'Стрелочные функции и область видимости',
  standard: 2, // слайды по правилу «ничего необъявленного и непройденного» — scripts/lint-slides.mjs
  materials: {
    joint: { title: 'Вместе: мини-калькулятор на стрелках', files: ['script.js', 'index.html'] },
    solo: { title: 'Самостоятельно: игровой счёт', files: ['script.js', 'index.html'] },
    homework: { title: 'Домашнее задание: счётчики и скидки', files: ['script.js', 'index.html'] },
  },
  platform: {
    homework: `«Счётчики и скидки»

Перепишите расчёты магазина на стрелочные функции: скидки, форматирование цены, счётчик просмотров. Отдельно разберитесь, где «живут» переменные и почему одни видны, а другие — нет.

Как делать:
1. Скачайте homework.zip и распакуйте.
2. Откройте папку в VS Code, а index.html — в браузере. Консоль: F12 → Console.
3. В script.js только задание в комментариях. Код пишите под каждым шагом.
4. После каждого шага: Ctrl+S → F5 → сверьте вывод с «Проверкой».

Что нужно сделать (8 шагов):
• стрелочные функции в короткой форме и с телом в { };
• параметр по умолчанию;
• функция как аргумент другой функции;
• счётчик на внешней переменной;
• область видимости: что видно внутри функции и снаружи.

В конце файла письменно ответьте на 3 вопроса.
Если что-то забыли — презентация урока или шпаргалка SUMMARY.md в архиве.`,
  },

  cover: {
    h1: 'Короче<br><span>и точнее</span>',
    sub: 'Стрелочные функции — короткая запись. Область видимости — где «живёт» переменная и кто её видит.',
    pills: ['=>', '() => …', '(x) => x * 2', '{ return }', 'функция как значение', 'область видимости'],
    console: [['sum(2, 3)', '5', 'number'], ['sum(10, 5)', '15', 'number'], ['typeof sum', '"function"', 'string'], ['typeof secret', '"undefined"', 'string']],
    input: 'const sum = (a, b) => a + b;',
  },
  end: {
    h1: 'Изнутри видно наружу.<br><em>Снаружи внутрь — нет.</em>',
    p: 'Стрелочная функция — короткая запись: одно выражение возвращается само, с { } нужен return. Функцию можно передать в другую функцию. Переменная живёт в своих { } и видна только там и глубже.',
    tags: ['(a, b) => a + b', '(x) => x * 2', '() => { return … }', 'calc(10, 5, sum)', '{ блок } — своя область'],
    next: 'строки — длина, поиск, регистр и шаблонные строки.',
  },

  run: {
    arrows: {
      code: 'const double = (n) => n * 2;\nconst sum = (a, b) => a + b;\nconst greet = () => "Привет!";\nconst tax = (price) => {\n  const t = price * 0.12;\n  return price + t;\n};\n\nconsole.log(double(21));\nconsole.log(sum(2, 3));\nconsole.log(greet());\nconsole.log(tax(1000));',
      steps: [
          {"line":1,"vars":[["double","ƒ","function","new"]],"logs":[],"label":"Стрелочная функция — это ЗНАЧЕНИЕ. Кладём её в переменную, как число или строку.","term":"arrow function — стрелочная функция"},
          {"line":2,"vars":[["double","ƒ","function"],["sum","ƒ","function","new"]],"logs":[],"label":"Справа от `=>` одно выражение — оно возвращается само, без слова `return`.","term":"implicit return — неявный возврат"},
          {"line":3,"vars":[["double","ƒ","function"],["sum","ƒ","function"],["greet","ƒ","function","new"]],"logs":[],"label":"Без параметров — пустые скобки `()`."},
          {"line":[4,5,6,7],"vars":[["double","ƒ","function"],["sum","ƒ","function"],["greet","ƒ","function"],["tax","ƒ","function","new"]],"logs":[],"label":"Несколько строк — тело в `{ }`, и тогда `return` обязателен.","term":"function body — тело функции"},
          {"line":9,"vars":[["double","ƒ","function"],["sum","ƒ","function"],["greet","ƒ","function"],["tax","ƒ","function"]],"logs":[["42","number"]],"label":"Вызываем как обычную функцию: имя и скобки с аргументом. 21 × 2 = 42."},
          {"line":10,"vars":[["double","ƒ","function"],["sum","ƒ","function"],["greet","ƒ","function"],["tax","ƒ","function"]],"logs":[["42","number"],["5","number"]],"label":"`sum(2, 3)` — два параметра: 2 + 3 = 5."},
          {"line":11,"vars":[["double","ƒ","function"],["sum","ƒ","function"],["greet","ƒ","function"],["tax","ƒ","function"]],"logs":[["42","number"],["5","number"],["Привет!","string"]],"label":"`greet()` — без аргументов: функция просто вернула «Привет!»."},
          {"line":12,"vars":[["double","ƒ","function"],["sum","ƒ","function"],["greet","ƒ","function"],["tax","ƒ","function"]],"logs":[["42","number"],["5","number"],["Привет!","string"],["1120","number"]],"label":"Все четыре формы работают одинаково — разница только в записи. 1000 + 12% = 1120."},
        ],
    },
    scope: {
      code: 'const city = "Бишкек";\n\nfunction order() {\n  const drink = "чай";\n  console.log(city);\n  console.log(drink);\n}\n\norder();\nconsole.log(city);\nconsole.log(drink);',
      steps: [
        { line: 1, vars: [['city', '"Бишкек"', 'string', 'new']], logs: [], label: '`city` объявлена снаружи всех функций — глобальная. Видна везде в файле.', term: 'global scope — глобальная область' },
        { line: 4, vars: [['city', '"Бишкек"', 'string'], ['drink', '"чай"', 'string', 'new']], logs: [], label: 'Вызвали `order()` — внутри появилась `drink`. Она живёт только внутри `order`.', term: 'local scope — локальная область' },
        { line: 5, vars: [['city', '"Бишкек"', 'string'], ['drink', '"чай"', 'string']], logs: [['Бишкек', 'string']], label: 'Изнутри функции видна внешняя `city`.' },
        { line: 6, vars: [['city', '"Бишкек"', 'string'], ['drink', '"чай"', 'string']], logs: [['Бишкек', 'string'], ['чай', 'string']], label: 'И своя `drink`.' },
        { line: 10, vars: [['city', '"Бишкек"', 'string']], logs: [['Бишкек', 'string'], ['чай', 'string'], ['Бишкек', 'string']], label: 'Функция закончилась — её переменные исчезли. Снаружи осталась только `city`.' },
        { line: 11, vars: [['city', '"Бишкек"', 'string']], logs: [['Бишкек', 'string'], ['чай', 'string'], ['Бишкек', 'string'], ['ReferenceError: drink is not defined', 'error']], label: 'Снаружи `drink` не существует. Ошибка ReferenceError — «нет такой переменной», программа дальше не идёт.', term: 'ReferenceError — ошибка ссылки' },
      ],
    },
    counter: {
      code: 'let clicks = 0;\n\nconst click = () => {\n  clicks++;\n  return clicks;\n};\n\nclick();\nclick();\nconsole.log(click());\nconsole.log(clicks);',
      steps: [
        { line: 1, vars: [['clicks', '0', 'number', 'new']], logs: [], label: 'Счётчик объявлен снаружи функции.' },
        { line: 8, vars: [['clicks', '1', 'number', 'changed']], logs: [], label: 'Функция видит внешнюю `clicks` и МЕНЯЕТ её: `clicks++` — плюс один (урок 3).' },
        { line: 9, vars: [['clicks', '2', 'number', 'changed']], logs: [], label: 'Второй вызов — значение сохранилось и выросло.' },
        { line: 10, vars: [['clicks', '3', 'number', 'changed']], logs: [['3', 'number']], label: 'Третий вызов возвращает 3.' },
        { line: 11, vars: [['clicks', '3', 'number']], logs: [['3', 'number'], ['3', 'number']], label: 'Если бы `let clicks = 0` стояло ВНУТРИ функции — каждый вызов начинал бы с нуля. Эту ошибку разберём дальше.', term: 'outer variable — внешняя переменная' },
      ],
    },
  },

  views: {
    // Матрёшка видимости: снаружи → функция → блок, точки A / B / C
    scope(s, st, h) {
      const pts = { A: 2, B: 1, C: 0 };
      const keys = ['A', 'B', 'C'], cur = keys[st.pick ?? 0], depth = pts[cur];
      const levels = [['global', 'снаружи всего', ['city']], ['function', 'функция order()', ['drink']], ['block', 'блок if { }', ['temp']]];
      const chip = (name, lvl) => '<span class="sc-chip ' + (lvl <= depth ? 'ok' : 'no') + '"><code>' + name + '</code>' + (lvl <= depth ? '✓' : '✗') + '</span>';
      const build = (lvl) => {
        if (lvl > 2) return '';
        const [cls, title, vars] = levels[lvl];
        return '<div class="sc-box sc-' + cls + ' ' + (lvl <= depth ? 'lit' : 'dim') + '"><div class="sc-title">' + title + '</div><div class="sc-vars">' + vars.map((v) => chip(v, lvl)).join('') + (lvl === depth ? '<b class="sc-here">● точка ' + cur + '</b>' : '') + '</div>' + build(lvl + 1) + '</div>';
      };
      const code = 'const city = "Бишкек";\n\nfunction order(isHot) {\n  const drink = "чай";\n  if (isHot) {\n    const temp = 80;\n    // ● точка A\n  }\n  // ● точка B\n}\n// ● точка C';
      const lineOf = { A: 7, B: 9, C: 11 };
      const visible = levels.slice(0, depth + 1).map((l) => l[2][0]);
      return '<div class="sc-wrap"><div class="sc-left"><div class="conv-picks"><span class="caps">Где мы?</span>' + keys.map((k, i) => '<button class="conv-pick ' + (k === cur ? 'on' : '') + '" data-action="conv" data-value="' + i + '">точка ' + k + '</button>').join('') + '</div>' + h.codeWindow(code, { active: [lineOf[cur]] })
        + '<div class="sc-say">Из точки ' + cur + ' видно: ' + visible.map((v) => h.inlineCode(v)).join(' ') + '</div></div><div class="sc-right">' + build(0) + '</div></div>';
    },
  },

  guess: {
    main: {
      prompt: 'что выведется?', cols: 4,
      items: [
        ['const f = (x) => x * 3;\nf(4)', '12', 'number'],
        ['const g = () => { 5 };\ng()', 'undefined — нет return', 'undefined'],
        ['const h = () => 1;\ntypeof h', '"function"', 'string'],
        ['const add = (a, b = 2) =>\n  a + b;\nadd(3)', '5 — b по умолчанию', 'number'],
        ['const k = () => {\n  const s = 1;\n};\ntypeof s', '"undefined" — s внутри', 'string'],
        ['const k = () => {\n  const s = 1;\n};\ns', 'ReferenceError', 'error'],
        ['const t = 5;\nconst m = () => t * 2;\nm()', '10 — внешняя видна', 'number'],
        ['let c = 0;\nconst up = () => c++;\nup(); up();\nc', '2', 'number'],
      ],
    },
  },

  slides: [
    { type: 'cover', section: 'Начало', minutes: 1, notes: 'Урок 7. Две темы: короткая запись функций и область видимости. Обе понадобятся в методах массивов (урок 12) и в событиях (урок 16) — но сегодня их не показываем. План: 5 — разминка, 40 — теория с демо, 25 — вместе, 15 — сами, 5 — шпаргалка.' },
    { type: 'quiz', tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>return</em>', lead: 'Прошлый урок.', minutes: 2,
      code: 'function half(n) {\n  n / 2;\n}\nconsole.log(half(10));', question: 'Что выведется?', choices: ['5', 'undefined', '10', 'NaN'], correct: 1,
      explain: 'Без `return` результат теряется — функция возвращает `undefined`. Запомните: сегодня это вернётся в новой записи.', notes: '' },
    { type: 'theory', tag: 'стрелка', section: 'Стрелочные функции', title: 'Стрелочная функция — <em>=></em>', lead: 'Та же функция, только короче. Её кладут в переменную.', minutes: 3,
      code: '// урок 6 — обычная функция\nfunction addTip(sum) {\n  return sum + 50;\n}\n\n// сегодня — то же самое стрелкой\nconst addTipArrow = (sum) => sum + 50;\n\nconsole.log(addTip(300));       // 350\nconsole.log(addTipArrow(300));  // 350',
      items: [['Запись', '`(sum) => sum + 50` читаем так: «берём sum — получаем sum + 50». Слов `function` и `return` нет.', 'arrow function — стрелочная функция'], ['Сама возвращает', 'Одно выражение справа от `=>` функция возвращает сама.', 'implicit return — неявный возврат'], ['В переменной', 'Стрелку кладём в `const` и вызываем по имени, как обычную. Вызывать — только ниже объявления.', 'function expression — функциональное выражение']],
      notes: 'Стрелочные — стандарт современного JS. Обычные function тоже живы — оба вида нужно читать. Спросите: «что общего у двух функций?» — один параметр, один результат.' },
    { type: 'cards', tag: 'формы', section: 'Стрелочные функции', title: 'Четыре <em>формы</em> записи', lead: 'Все — одна и та же стрелочная функция. Меняется только то, что в скобках и после =>.', minutes: 2,
      cols: 2,
      cards: [['()', 'без параметров', 'const greet = () => "Привет!";', 'Пустые скобки обязательны.', '`greet()` → "Привет!"', '#7b45d6'], ['x', 'один параметр', 'const double = x => x * 2;', 'Скобки можно не писать. В команде обычно пишут `(x)`.', '`double(4)` → 8', '#3f8a12'], ['(a, b)', 'несколько', 'const sum = (a, b) => a + b;', 'Скобки обязательны.', '`sum(2, 3)` → 5', '#c2531d'], ['{ }', 'тело', 'const tax = (p) => { return p + 100; };', 'Несколько строк — фигурные скобки, и тогда нужен `return`.', '`tax(1000)` → 1100', '#1d7fb8']],
      notes: 'Prettier и линтеры обычно ставят скобки и для одного параметра: (x) => … — так единообразнее.' },
    { type: 'run', demo: 'arrows', tag: 'по шагам', section: 'Стрелочные функции', title: 'Стрелки — <em>по шагам</em>', lead: 'Объявляем четыре функции и вызываем.', minutes: 3, notes: 'Обратите внимание: в таблице переменных — функции (ƒ). Функция — такое же значение, как число.' },
    { type: 'quiz', tag: 'проверка', section: 'Стрелочные функции', title: 'Скобки и <em>return</em>', lead: 'Тело в фигурных скобках.', minutes: 1,
      code: 'const square = (n) => {\n  n * n;\n};\nconsole.log(square(4));', question: 'Что выведется?', choices: ['16', 'undefined', '4', 'Ошибка'], correct: 1,
      explain: 'С `{ }` неявного возврата нет — нужен `return n * n`. Или без скобок: `(n) => n * n`. Та же ошибка, что в разминке.', notes: 'Это самая частая ошибка со стрелками.' },
    { type: 'theory', tag: 'как значение', section: 'Функция — значение', title: 'Функцию можно <em>передать</em>', lead: 'Функция — значение, как число. Её можно передать в другую функцию.', minutes: 3,
      code: 'const sum = (a, b) => a + b;\nconst mul = (a, b) => a * b;\n\n// operation — параметр, в него придёт функция\nconst calc = (a, b, operation) => operation(a, b);\n\nconsole.log(calc(10, 5, sum));  // 15\nconsole.log(calc(10, 5, mul));  // 50\nconsole.log(calc(10, 5, (a, b) => a - b)); // 5',
      items: [['Функция — значение', '`sum` без скобок — сама функция, её можно передать. `sum(2, 3)` со скобками — уже результат, 5.', 'function as value — функция как значение'], ['Колбэк', 'Функция, которую передали в другую, чтобы та её вызвала: `operation(a, b)` вызывает `sum`.', 'callback — функция обратного вызова'], ['Сразу в скобках', 'Третий вызов: функцию написали прямо в аргументе, без имени.', 'anonymous function — анонимная функция']],
      notes: 'Проговорите третий вызов медленно: в calc передали функцию (a, b) => a - b, calc вызвал её с 10 и 5. Дальше в курсе так будет почти везде (методы массивов, события) — сегодня только читаем и пишем такие вызовы.' },
    { type: 'quiz', tag: 'колбэк', section: 'Функция — значение', title: 'Кто кого <em>вызвал</em>?', lead: 'Функция передана как аргумент.', minutes: 1,
      code: 'const shout = (text) => text + "!";\nconst apply = (value, fn) => fn(value);\n\nconsole.log(apply("Кофе", shout));', question: 'Что выведется?', choices: ['Кофе!', 'shout', 'Кофе', 'Ошибка'], correct: 0,
      explain: '`shout` передали без скобок — как значение. Внутри `apply` её вызвали: `fn(value)` → `shout("Кофе")` → `"Кофе!"`.', notes: 'Попросите проговорить цепочку вслух: apply получил "Кофе" и shout → вызвал shout("Кофе").' },
    { type: 'theory', tag: 'видимость', section: 'Область видимости', title: 'Где <em>живёт</em> переменная', lead: 'Переменная видна внутри своих фигурных скобок — и во всех вложенных.', minutes: 3,
      code: 'const city = "Бишкек";          // снаружи всего\n\nfunction order(isHot) {\n  const drink = "чай";          // внутри функции\n  if (isHot) {\n    const temp = 80;            // внутри блока if\n    console.log(city, drink, temp); // ✓ видно всё\n  }\n  console.log(temp);            // ✗ ReferenceError\n}\n\norder(true);',
      items: [['Снаружи всего', 'Объявлена вне функций и блоков — видна везде в файле.', 'global scope — глобальная область'], ['Внутри { }', 'Объявлена в фигурных скобках функции или `if` — живёт только там.', 'block scope — блочная область'], ['Правило', 'Изнутри видно наружу. Снаружи внутрь — нет: ReferenceError, «нет такой переменной».', 'scope chain — цепочка областей']],
      notes: 'Сначала спросите: что выведет первая строка внутри if? (Бишкек чай 80.) Потом — что будет на console.log(temp)? Ошибка: temp живёт только в блоке if.' },
    { type: 'scope', tag: 'матрёшка', section: 'Область видимости', title: 'Матрёшка <em>видимости</em>', lead: 'Выберите точку в коде — увидите, какие переменные оттуда доступны.', minutes: 4, notes: 'Тот же код, что на прошлом слайде. Точка A — внутри всего, видно всё. Точка C — снаружи, видна только city. Попросите объяснить правило своими словами.' },
    { type: 'run', demo: 'scope', tag: 'по шагам', section: 'Область видимости', title: 'Почему <em>ReferenceError</em>', lead: 'Переменная функции снаружи не существует.', minutes: 3, notes: 'ReferenceError: X is not defined — значит, в этом месте такой переменной нет. Проверьте, где она объявлена.' },
    { type: 'theory', tag: 'typeof', section: 'Область видимости', title: 'Проверить, не сломав: <em>typeof</em>', lead: 'Как узнать, видна ли переменная, и не уронить программу.', minutes: 2,
      code: 'const hide = () => {\n  const secret = 42;\n};\nhide();\n\nconsole.log(typeof secret);  // undefined\nconsole.log(secret);         // ✗ ReferenceError',
      items: [['typeof не падает', 'Если переменной здесь нет, `typeof` отвечает строкой "undefined" — без ошибки. `typeof` знаем с урока 2.', 'typeof — оператор типа'], ['Обращение падает', '`console.log(secret)` — ReferenceError, строки ниже уже не выполнятся.', 'ReferenceError — ошибка ссылки'], ['Зачем нам', 'В практике так проверяем видимость: `typeof` показывает, видна ли переменная, и код идёт дальше.', 'scope check — проверка видимости']],
      notes: 'Покажите в консоли: typeof secret → "undefined", потом secret → красная ошибка. Это пригодится на шагах 6–7 совместной практики.' },
    { type: 'quiz', tag: 'проверка', section: 'Область видимости', title: 'Видна ли <em>снаружи</em>?', lead: 'Переменная объявлена в блоке if.', minutes: 1,
      code: 'const isVip = true;\n\nif (isVip) {\n  const msg = "Скидка 20%";\n}\nconsole.log(msg);', question: 'Что выведется?', choices: ['Скидка 20%', 'undefined', 'ReferenceError', 'null'], correct: 2,
      explain: '`const` и `let` живут внутри своих `{ }`. Блок выполнился, но после `}` переменной `msg` уже нет → ReferenceError.', notes: '' },
    { type: 'theory', tag: 'внешние', section: 'Внешние переменные', title: 'Функция видит <em>внешние</em> переменные', lead: 'И может их менять. Так работают счётчики.', minutes: 3,
      code: 'let clicks = 0;\nconst click = () => {\n  clicks++;               // меняем внешнюю\n  return clicks;\n};\nclick();\nconsole.log(click());     // 2\n\nconst name = "Зерно";\nconst show = () => {\n  const name = "Гость";   // своя, закрыла внешнюю\n  return name;\n};\nconsole.log(show(), name); // Гость Зерно',
      items: [['Видна изнутри', 'Функция пользуется переменными, объявленными снаружи, и может их менять.', 'outer scope — внешняя область'], ['Состояние снаружи', 'Счётчик храним снаружи — иначе каждый вызов начинает с нуля.', 'state — состояние'], ['Одно имя внутри', 'Своя переменная с тем же именем «закрывает» внешнюю, а внешняя не меняется. Путает — избегайте.', 'shadowing — затенение']],
      notes: 'Два примера: вверху счётчик (2 вызова → 2), внизу одно имя внутри и снаружи. Спросите, почему name снаружи осталось «Зерно».' },
    { type: 'run', demo: 'counter', tag: 'счётчик', section: 'Внешние переменные', title: 'Счётчик — <em>по шагам</em>', lead: 'Функция меняет переменную снаружи.', minutes: 2, notes: 'Тот же приём понадобится в уроке 16 — счётчик кликов. Сейчас не показываем, просто запомните.' },
    { type: 'guess', tag: 'игра', section: 'Закрепление', title: 'Что <em>выведется</em>?', lead: 'Ученик отвечает — кликните по карточке. В консоли последняя строка показывает свой результат.', minutes: 3, notes: 'Главное: { } без return — undefined; typeof неизвестной переменной не падает, а обращение — падает.' },
    { type: 'bugs', tag: 'отладка', section: 'Ошибки', title: 'Почему <em>не так</em>?', lead: 'Сначала группа объясняет причину. Потом откройте исправление.', minutes: 4, notes: 'Требуйте называть причину словами.' },
    { type: 'practice', practice: 'joint', tag: 'вместе', section: 'Практика', title: 'Вместе: <em>мини-калькулятор</em>', lead: 'Каркас готов, в script.js — ТЗ. Стрелки, функции как аргументы и область видимости.', minutes: 25, notes: 'Сценарий — teacher/JOINT-GUIDE.md.' },
    { type: 'practice', practice: 'solo', tag: 'сами', section: 'Практика', title: 'Самостоятельно: <em>игровой счёт</em>', lead: 'Очки, уровни и счётчик раундов.', minutes: 15, notes: 'Спрашивайте: «где объявить total, чтобы он копился?».' },
    { type: 'glossary', tag: 'словарь', section: 'Итог', title: 'Словарь <em>разработчика</em>', lead: 'Как это называют в документации, на собеседованиях и в команде.', minutes: 3, notes: 'Вы говорите русский термин — группа хором английский.' },
    { type: 'summary', part: 'concepts', tag: 'шпаргалка 1/2', section: 'Итог', title: 'Шпаргалка: <em>главное</em>', lead: 'Весь урок на одном экране.', minutes: 3, notes: 'Пусть сфотографируют или скачают.' },
    { type: 'summary', part: 'exceptions', tag: 'шпаргалка 2/2', section: 'Итог', title: 'Шпаргалка: <em>ловушки</em>', lead: 'Именно эти случаи дают ошибки в домашке.', minutes: 2, notes: 'Спросите 2–3 пункта: «почему так?»' },
    { type: 'end', section: 'Итог', minutes: 1, notes: 'Домашнее задание: счётчики и скидки. ТЗ в комментариях script.js.' },
  ],

  bugs: [
    { title: 'Квадрат — undefined', problem: 'Хотели квадрат 4 — это 16, а функция вернула undefined.', ask: 'Почему стрелка ничего не вернула?', task: 'Квадрат 4 — это 16.', got: 'undefined.', bad: 'const square = (n) => {\n  n * n;\n};\nconsole.log(square(4));\n// undefined', good: 'const square = (n) => n * n;\nconsole.log(square(4)); // 16', why: 'С фигурными скобками неявного возврата нет. Либо убрать `{ }`, либо написать `return n * n`.' },
    { title: 'Функция «не найдена»', problem: 'Хотели удвоить 2 — это 4, а получили ReferenceError.', ask: 'Почему функция «не найдена»?', task: 'Удвоить 2 — это 4.', got: 'ReferenceError.', bad: 'console.log(double(2));\nconst double = (n) => n * 2;\n// ReferenceError', good: 'const double = (n) => n * 2;\nconsole.log(double(2)); // 4', why: 'Стрелочная функция в `const` существует только ПОСЛЕ своей строки. Сначала объявляем, потом вызываем.' },
    { title: 'Скидка «не найдена»', problem: 'Хотели вывести VIP-скидку 20, а получили ReferenceError.', ask: 'Где живёт переменная discount?', task: 'VIP-скидка 20 — вывести 20.', got: 'ReferenceError.', bad: 'const isVip = true;\nif (isVip) {\n  const discount = 20;\n}\nconsole.log(discount);\n// ReferenceError', good: 'const isVip = true;\nlet discount = 0;\nif (isVip) {\n  discount = 20;\n}\nconsole.log(discount); // 20', why: '`const` в блоке живёт только в нём. Нужна снаружи — объявляем снаружи через `let`, в блоке только меняем.' },
    { title: 'Счётчик застыл', problem: 'Хотели, чтобы второй клик дал счётчик 2, а всегда 1.', ask: 'Почему счётчик каждый раз с нуля?', task: 'Второй клик — счётчик 2.', got: 'Всегда 1.', bad: 'const click = () => {\n  let count = 0;\n  count++;\n  return count;\n};\nclick();\nconsole.log(click());\n// 1', good: 'let count = 0;\nconst click = () => {\n  count++;\n  return count;\n};\nclick();\nconsole.log(click()); // 2', why: 'Переменная внутри создаётся заново при каждом вызове. Состояние — снаружи.' },
    { title: 'Код не запускается', problem: 'Хотели функцию сложения двух чисел, а код не запустился: SyntaxError.', ask: 'Чего не хватает параметрам?', task: 'Функция сложения двух чисел.', got: 'SyntaxError.', bad: 'const sum = a, b => a + b;\n// SyntaxError', good: 'const sum = (a, b) => a + b;\nconsole.log(sum(2, 3)); // 5', why: 'Без скобок можно только ОДИН параметр. Два и больше — в скобках.', lint: { allow: ['a'] } },
    { title: 'Сумма не выросла', problem: 'Было 100, прибавили 50 — хотели 150, а осталось 100.', ask: 'Какую переменную на самом деле поменяла функция?', task: 'Было 100, прибавили 50 — 150.', got: 'Осталось 100.', bad: 'let total = 100;\nconst add = (x) => {\n  let total = 0;\n  total += x;\n};\nadd(50);\nconsole.log(total);\n// 100', good: 'let total = 100;\nconst add = (x) => {\n  total += x;\n};\nadd(50);\nconsole.log(total); // 150', why: '`let total` внутри создал НОВУЮ переменную с тем же именем. Внешняя не изменилась.' },
  ],

  practice: {
    joint: {
      title: 'Мини-калькулятор', files: 'index.html · script.js',
      tasks: [
        ['Удвоить', '(n) => n * 2', 'НОВОЕ: =>'],
        ['Сложить', '(a, b) => a + b', 'НОВОЕ'],
        ['Без параметров', '() => "Привет!"', 'НОВОЕ'],
        ['С телом', '(p) => { return … }', 'НОВОЕ: { } + return'],
        ['Функция-аргумент', 'calc(10, 5, sum)', 'НОВОЕ: колбэк'],
        ['Из функции', 'typeof secret', 'НОВОЕ: видимость'],
        ['Из блока', 'typeof inside', 'НОВОЕ: блок'],
        ['Счётчик', 'clicks++ снаружи', 'НОВОЕ: внешняя'],
      ],
    },
    solo: {
      title: 'Игровой счёт', files: 'index.html · script.js',
      tasks: [
        ['Очки', '(score, p) => …', 'стрелка'],
        ['Победа?', '(score) => score >= 100', 'урок 4'],
        ['Бонус', '() => 50', 'без параметров'],
        ['Уровень', '{ if … return }', 'тело + урок 5'],
        ['Дважды', 'fn(fn(x))', 'колбэк'],
        ['Раунды', 'total += pts', 'внешняя'],
        ['Итог', 'isWinner(total)', 'вызов'],
        ['Видимость', 'typeof temp', 'область'],
      ],
    },
  },

  glossary: [
    ['Стрелочная функция', 'arrow function', '«стрелка», «эрроу»', '(a, b) => a + b'],
    ['Неявный возврат', 'implicit return', '«без return»', '(x) => x * 2'],
    ['Тело функции', 'function body', '«тело»', '(p) => { return p; }'],
    ['Функциональное выражение', 'function expression', '«функция в переменной»', 'const f = () => 1'],
    ['Функция как значение', 'function as value', '«передать функцию»', 'calc(10, 5, sum)'],
    ['Колбэк', 'callback', '«колбэк»', 'operation(a, b)'],
    ['Анонимная функция', 'anonymous function', '«без имени»', '(a, b) => a - b'],
    ['Область видимости', 'scope', '«скоуп»', '{ const x = 1; }'],
    ['Глобальная область', 'global scope', '«глобалка»', 'const city'],
    ['Блочная область', 'block scope', '«блок»', 'if (ok) { let x }'],
    ['Ошибка ссылки', 'ReferenceError', '«is not defined»', 'console.log(secret)'],
    ['Внешняя переменная', 'outer variable', '«снаружи»', 'let clicks = 0'],
    ['Состояние', 'state', '«стейт»', 'clicks++'],
    ['Затенение', 'shadowing', '«перекрыть имя»', 'const name внутри'],
  ],

  summary: [
    ['Стрелочная', 'arrow function', ['`const f = (a, b) => a + b;`', 'Одно выражение — возвращается само.', 'С `{ }` — нужен `return`.']],
    ['Формы', 'syntax', ['`() => …` — без параметров.', '`x => …` — один (скобки можно опустить).', '`(a, b) => …` — несколько.']],
    ['Функция — значение', 'callback', ['`sum` — функция, `sum(2, 3)` — её результат.', 'Передаём без скобок: `calc(10, 5, sum)`.', 'Внутри её вызывают: `operation(a, b)`.']],
    ['Область видимости', 'scope', ['Переменная живёт в своих `{ }`.', 'Изнутри видно наружу, снаружи внутрь — нет.', 'Нет переменной → ReferenceError, `typeof` → "undefined".']],
    ['Внешние переменные', 'outer scope', ['Функция видит и меняет внешние.', 'Состояние (счётчик) храним снаружи.', 'Одно имя внутри «закрывает» внешнее.']],
    ['Правила команды', 'style', ['Стрелки — для коротких функций и колбэков.', '`const` для функций в переменных.', 'Переменных снаружи всего — как можно меньше.']],
  ],
  exceptions: [
    '`(n) => { n * 2 }` вернёт `undefined` — с `{ }` нужен `return`.',
    'Стрелку в `const` нельзя вызвать выше её объявления.',
    '`a, b => …` без скобок — синтаксическая ошибка.',
    '`const` и `let` в `if { }` не видны после блока.',
    'Переменные функции исчезают после её завершения.',
    '`console.log(неизвестная)` — ReferenceError, а `typeof неизвестная` — `"undefined"`.',
    '`let x` внутри функции создаёт новую переменную, внешняя не меняется.',
    'Счётчик внутри функции сбрасывается при каждом вызове.',
    'Функция без скобок `f` — значение, `f()` — вызов.',
    'Колбэк передают без скобок: `calc(1, 2, sum)`, а не `calc(1, 2, sum())`.',
  ],
};
