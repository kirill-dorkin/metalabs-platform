/* JavaScript #7. Стрелочные функции и область видимости */
window.LESSON = {
  track: 'js', n: 7, title: 'Стрелочные функции и область видимости',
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
    pills: ['=>', '() => …', 'x => x * 2', '{ return }', 'функция как значение', 'область видимости'],
    console: [['sum(2, 3)', '5', 'number'], ['double(4)', '8', 'number'], ['typeof sum', '"function"', 'string'], ['secret', 'ReferenceError', 'error']],
    input: 'const sum = (a, b) => a + b;',
  },
  end: {
    h1: 'Изнутри видно наружу.<br><em>Снаружи внутрь — нет.</em>',
    p: 'Стрелочная функция — короткая запись: одно выражение возвращается само, с { } нужен return. Переменная живёт в своих фигурных скобках и видна только там и глубже.',
    tags: ['(a, b) => a + b', 'x => x * 2', '() => { return … }', 'функция — значение', '{ блок } — своя область'],
    next: 'строки — длина, поиск, регистр и шаблонные строки.',
  },

  run: {
    arrows: {
      code: 'const double = (n) => n * 2;\nconst sum = (a, b) => a + b;\nconst greet = () => "Привет!";\nconst tax = (price) => {\n  const t = price * 0.12;\n  return price + t;\n};\n\nconsole.log(double(21));\nconsole.log(sum(2, 3));\nconsole.log(greet());\nconsole.log(tax(1000));',
      steps: [
        { line: 1, vars: [['double', 'ƒ', 'function', 'new']], logs: [], label: 'Стрелочная функция — это ЗНАЧЕНИЕ. Кладём её в переменную, как число или строку.', term: 'arrow function — стрелочная функция' },
        { line: 2, vars: [['double', 'ƒ', 'function'], ['sum', 'ƒ', 'function', 'new']], logs: [], label: 'Справа от `=>` одно выражение — оно возвращается само, без слова `return`.', term: 'implicit return — неявный возврат' },
        { line: 3, vars: [['double', 'ƒ', 'function'], ['sum', 'ƒ', 'function'], ['greet', 'ƒ', 'function', 'new']], logs: [], label: 'Без параметров — пустые скобки `()`.' },
        { line: [4, 5, 6, 7], vars: [['double', 'ƒ', 'function'], ['sum', 'ƒ', 'function'], ['greet', 'ƒ', 'function'], ['tax', 'ƒ', 'function', 'new']], logs: [], label: 'Несколько строк — тело в `{ }`, и тогда `return` обязателен.', term: 'function body — тело функции' },
        { line: 9, vars: [['double', 'ƒ', 'function'], ['sum', 'ƒ', 'function'], ['greet', 'ƒ', 'function'], ['tax', 'ƒ', 'function']], logs: [['42', 'number']], label: 'Вызываем как обычную функцию.' },
        { line: 12, vars: [['double', 'ƒ', 'function'], ['sum', 'ƒ', 'function'], ['greet', 'ƒ', 'function'], ['tax', 'ƒ', 'function']], logs: [['42', 'number'], ['5', 'number'], ['Привет!', 'string'], ['1120', 'number']], label: 'Все четыре формы работают одинаково — разница только в записи.' },
      ],
    },
    scope: {
      code: 'const city = "Бишкек";\n\nfunction order() {\n  const product = "Чай";\n  console.log(city);\n  console.log(product);\n}\n\norder();\nconsole.log(city);\nconsole.log(product);',
      steps: [
        { line: 1, vars: [['city', '"Бишкек"', 'string', 'new']], logs: [], label: '`city` объявлена снаружи всех функций — глобальная. Видна везде.', term: 'global scope — глобальная область' },
        { line: 4, vars: [['city', '"Бишкек"', 'string'], ['product', '"Чай"', 'string', 'new']], logs: [], label: 'Внутри функции появилась `product` — она живёт только внутри `order`.', term: 'local scope — локальная область' },
        { line: 5, vars: [['city', '"Бишкек"', 'string'], ['product', '"Чай"', 'string']], logs: [['Бишкек', 'string']], label: 'Изнутри функции видна внешняя `city`.' },
        { line: 6, vars: [['city', '"Бишкек"', 'string'], ['product', '"Чай"', 'string']], logs: [['Бишкек', 'string'], ['Чай', 'string']], label: 'И своя `product`.' },
        { line: 10, vars: [['city', '"Бишкек"', 'string']], logs: [['Бишкек', 'string'], ['Чай', 'string'], ['Бишкек', 'string']], label: 'Функция закончилась — её переменные исчезли. Снаружи остаётся только `city`.' },
        { line: 11, vars: [['city', '"Бишкек"', 'string']], logs: [['Бишкек', 'string'], ['Чай', 'string'], ['Бишкек', 'string'], ["ReferenceError: product is not defined", 'error']], label: 'Снаружи `product` не существует — ошибка ReferenceError.', term: 'ReferenceError — нет такой переменной' },
      ],
    },
    counter: {
      code: 'let clicks = 0;\n\nconst click = () => {\n  clicks++;\n  return clicks;\n};\n\nclick();\nclick();\nconsole.log(click());\nconsole.log(clicks);',
      steps: [
        { line: 1, vars: [['clicks', '0', 'number', 'new']], logs: [], label: 'Счётчик снаружи функции.' },
        { line: 8, vars: [['clicks', '1', 'number', 'changed']], logs: [], label: 'Функция видит внешнюю `clicks` и МЕНЯЕТ её.' },
        { line: 9, vars: [['clicks', '2', 'number', 'changed']], logs: [], label: 'Второй вызов — значение сохранилось и выросло.' },
        { line: 10, vars: [['clicks', '3', 'number', 'changed']], logs: [['3', 'number']], label: 'Третий вызов возвращает 3.' },
        { line: 11, vars: [['clicks', '3', 'number']], logs: [['3', 'number'], ['3', 'number']], label: 'Если бы `let clicks = 0` было внутри функции — каждый вызов начинал бы с нуля (как в уроке 16 с кликами).', term: 'outer variable — внешняя переменная' },
      ],
    },
  },

  views: {
    // Матрёшка видимости: global → function → block, точки A / B / C
    scope(s, st, h) {
      const pts = { A: 2, B: 1, C: 0 };
      const keys = ['A', 'B', 'C'], cur = keys[st.pick ?? 0], depth = pts[cur];
      const levels = [['global', 'глобальная', ['city']], ['function', 'функция order()', ['product']], ['block', 'блок if { }', ['price']]];
      const chip = (name, lvl) => '<span class="sc-chip ' + (lvl <= depth ? 'ok' : 'no') + '"><code>' + name + '</code>' + (lvl <= depth ? '✓' : '✗') + '</span>';
      const build = (lvl) => {
        if (lvl > 2) return '';
        const [cls, title, vars] = levels[lvl];
        return '<div class="sc-box sc-' + cls + ' ' + (lvl <= depth ? 'lit' : 'dim') + '"><div class="sc-title">' + title + '</div><div class="sc-vars">' + vars.map((v) => chip(v, lvl)).join('') + (lvl === depth ? '<b class="sc-here">● точка ' + cur + '</b>' : '') + '</div>' + build(lvl + 1) + '</div>';
      };
      const code = 'const city = "Бишкек";\n\nfunction order() {\n  const product = "Чай";\n  if (true) {\n    const price = 180;\n    // ● точка A\n  }\n  // ● точка B\n}\n// ● точка C';
      const lineOf = { A: 7, B: 9, C: 11 };
      const visible = levels.slice(0, depth + 1).map((l) => l[2][0]);
      return '<div class="sc-wrap"><div class="sc-left"><div class="conv-picks"><span class="caps">Где мы?</span>' + keys.map((k, i) => '<button class="conv-pick ' + (k === cur ? 'on' : '') + '" data-action="conv" data-value="' + i + '">точка ' + k + '</button>').join('') + '</div>' + h.codeWindow(code, { active: [lineOf[cur]] })
        + '<div class="sc-say">Из точки ' + cur + ' видно: ' + visible.map((v) => h.inlineCode(v)).join(' ') + '</div></div><div class="sc-right">' + build(0) + '</div></div>';
    },
  },

  guess: {
    main: {
      prompt: 'что выведется?', cols: 4,
      items: [['((x) => x * 3)(4)', '12', 'number'], ['(() => { 5 })()', 'undefined — нет return', 'undefined'], ['typeof (() => 1)', '"function"', 'string'], ['((a, b = 2) => a + b)(3)', '5', 'number'],
        ['переменная из функции снаружи', 'ReferenceError', 'error'], ['typeof внутреннейПеременной', '"undefined"', 'string'], ['let в if, снаружи', 'ReferenceError', 'error'], ['внешняя внутри функции', 'видна ✓', 'boolean']],
    },
  },

  slides: [
    { type: 'cover', section: 'Начало', minutes: 1, notes: 'Урок 7. Две темы: короткая запись функций и область видимости. Обе понадобятся в методах массивов (map, filter) и в событиях. План: 5 — разминка, 40 — теория с демо, 25 — вместе, 15 — сами, 5 — шпаргалка.' },
    { type: 'quiz', tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>return</em>', lead: 'Прошлый урок.', minutes: 2,
      code: 'function half(n) {\n  n / 2;\n}\nconsole.log(half(10));', question: 'Что выведется?', choices: ['5', 'undefined', '10', 'NaN'], correct: 1,
      explain: 'Без `return` результат теряется — функция возвращает `undefined`.', notes: '' },
    { type: 'theory', tag: 'стрелка', section: 'Стрелочные функции', title: 'Стрелочная функция — <em>=></em>', lead: 'Та же функция, только короче. Её кладут в переменную.', minutes: 3,
      code: '// обычная\nfunction double(n) {\n  return n * 2;\n}\n\n// стрелочная\nconst double = (n) => n * 2;\n\n// вызов одинаковый\ndouble(21);  // 42',
      items: [['Запись', '`(параметры) => результат`. Слово `function` и фигурные скобки не нужны.', 'arrow function — стрелочная функция'], ['Сама возвращает', 'Одно выражение после `=>` возвращается автоматически.', 'implicit return — неявный возврат'], ['В переменной', 'Обычно `const имя = (…) => …`. Вызывать — после объявления.', 'function expression — функциональное выражение']],
      notes: 'Стрелочные — стандарт современного JS: React, обработчики, методы массивов. Обычные function тоже живы — оба вида нужно читать.' },
    { type: 'cards', tag: 'формы', section: 'Стрелочные функции', title: 'Четыре <em>формы</em> записи', lead: 'Все — одна и та же стрелочная функция.', minutes: 2,
      cards: [['()', 'без параметров', '() => 42', 'Пустые скобки обязательны.', '`greet()`', '#7b45d6'], ['x', 'один параметр', 'x => x * 2', 'Скобки можно не писать.', '`double(4)`', '#3f8a12'], ['(a, b)', 'несколько', '(a, b) => a + b', 'Скобки обязательны.', '`sum(2, 3)`', '#c2531d'], ['{ }', 'тело', '(p) => { … return p; }', 'Несколько строк — нужен `return`.', '`tax(1000)`', '#1d7fb8']],
      notes: 'Prettier и линтеры обычно ставят скобки и для одного параметра: (x) => … — так единообразнее.' },
    { type: 'run', demo: 'arrows', tag: 'по шагам', section: 'Стрелочные функции', title: 'Стрелки — <em>по шагам</em>', lead: 'Объявляем четыре функции и вызываем.', minutes: 3, notes: 'Обратите внимание: в таблице переменных — функции (ƒ). Функция — такое же значение, как число.' },
    { type: 'quiz', tag: 'проверка', section: 'Стрелочные функции', title: 'Скобки и <em>return</em>', lead: 'Тело в фигурных скобках.', minutes: 1,
      code: 'const square = (n) => {\n  n * n;\n};\nconsole.log(square(4));', question: 'Что выведется?', choices: ['16', 'undefined', '4', 'Ошибка'], correct: 1,
      explain: 'С `{ }` неявного возврата нет — нужен `return n * n`. Или без скобок: `(n) => n * n`.', notes: 'Это самая частая ошибка со стрелками.' },
    { type: 'theory', tag: 'как значение', section: 'Функция — значение', title: 'Функцию можно <em>передать</em>', lead: 'Функция — значение. Её передают в другие функции, как число.', minutes: 3,
      code: 'const sum = (a, b) => a + b;\nconst mul = (a, b) => a * b;\n\nconst calc = (a, b, operation) => operation(a, b);\n\ncalc(10, 5, sum);              // 15\ncalc(10, 5, mul);              // 50\ncalc(10, 5, (a, b) => a - b);  // 5\n\n// вы уже так делали:\nbtn.addEventListener("click", () => …);',
      items: [['Функция — значение', 'Её можно положить в переменную, передать аргументом, вернуть из функции.', 'first-class function — функция первого класса'], ['Колбэк', 'Функция, которую передали другой функции, чтобы та её вызвала.', 'callback — функция обратного вызова'], ['Где встретите', '`addEventListener`, `forEach`, `map`, `filter` — все принимают функцию.', 'higher-order function — функция высшего порядка']],
      notes: 'Это подготовка к урокам 11–12: forEach, map, filter — функции, которые принимают функции.' },
    { type: 'theory', tag: 'видимость', section: 'Область видимости', title: 'Где <em>живёт</em> переменная', lead: 'Переменная видна внутри своих фигурных скобок — и во всех вложенных.', minutes: 3,
      code: 'const city = "Бишкек";        // глобальная\n\nfunction order() {\n  const product = "Чай";      // в функции\n  if (true) {\n    const price = 180;        // в блоке\n    console.log(city, product, price); // ✓\n  }\n  console.log(price);          // ✗ ошибка\n}\nconsole.log(product);          // ✗ ошибка',
      items: [['Глобальная', 'Объявлена вне функций — видна везде. Злоупотреблять нельзя.', 'global scope — глобальная область'], ['Функции и блока', 'Внутри `{ }` — живёт только там. `let` и `const` уважают любые фигурные скобки.', 'block scope — блочная область'], ['Правило', 'Изнутри видно наружу. Снаружи внутрь — нет.', 'scope chain — цепочка областей']],
      notes: 'var не уважает блоки — поэтому его больше не используют. Если встретите в старом коде — знайте, что это «старый let».' },
    { type: 'scope', tag: 'матрёшка', section: 'Область видимости', title: 'Матрёшка <em>видимости</em>', lead: 'Выберите точку в коде — увидите, какие переменные оттуда доступны.', minutes: 4, notes: 'Точка A — внутри всего, видно всё. Точка C — снаружи, видна только city. Попросите детей объяснить правило своими словами.' },
    { type: 'run', demo: 'scope', tag: 'по шагам', section: 'Область видимости', title: 'Почему <em>ReferenceError</em>', lead: 'Переменная функции снаружи не существует.', minutes: 3, notes: 'ReferenceError: X is not defined — значит, в этом месте такой переменной нет. Проверьте, где она объявлена.' },
    { type: 'quiz', tag: 'проверка', section: 'Область видимости', title: 'Видна ли <em>снаружи</em>?', lead: 'Переменная объявлена в блоке if.', minutes: 1,
      code: 'if (true) {\n  const msg = "Привет";\n}\nconsole.log(msg);', question: 'Что выведется?', choices: ['Привет', 'undefined', 'ReferenceError', 'null'], correct: 2,
      explain: '`const` и `let` живут внутри своих `{ }`. Снаружи блока `msg` не существует → ReferenceError.', notes: '' },
    { type: 'theory', tag: 'внешние', section: 'Внешние переменные', title: 'Функция видит <em>внешние</em> переменные', lead: 'И может их менять. Так работают счётчики.', minutes: 3,
      code: 'let clicks = 0;\nconst click = () => {\n  clicks++;        // меняем внешнюю\n  return clicks;\n};\n\n// одно имя внутри и снаружи\nconst name = "Глобальное";\nconst show = () => {\n  const name = "Внутри";   // своя, «закрыла» внешнюю\n  return name;\n};',
      items: [['Видна изнутри', 'Функция пользуется переменными, объявленными снаружи.', 'outer scope — внешняя область'], ['Состояние снаружи', 'Счётчик храним снаружи — иначе каждый вызов начинает с нуля.', 'state — состояние'], ['Одноимённая внутри', 'Своя переменная с тем же именем «закрывает» внешнюю. Путает — избегайте.', 'shadowing — затенение']],
      notes: 'Это предвестник замыканий (closures). Слово можно назвать, но не углубляться.' },
    { type: 'run', demo: 'counter', tag: 'по шагам', section: 'Внешние переменные', title: 'Счётчик — <em>по шагам</em>', lead: 'Функция меняет переменную снаружи.', minutes: 2, notes: 'Свяжите с уроком 16: let count снаружи обработчика — тот же приём.' },
    { type: 'guess', tag: 'игра', section: 'Закрепление', title: 'Что <em>выведется</em>?', lead: 'Ученик отвечает — кликните по карточке.', minutes: 4, notes: 'Главное: { } без return — undefined; typeof неизвестной переменной не падает, а console.log — падает.' },
    { type: 'bugs', tag: 'отладка', section: 'Ошибки', title: 'Почему <em>не так</em>?', lead: 'Сначала группа объясняет причину. Потом откройте исправление.', minutes: 4, notes: 'Требуйте называть причину словами.' },
    { type: 'practice', practice: 'joint', tag: 'вместе', section: 'Практика', title: 'Вместе: <em>мини-калькулятор</em>', lead: 'Каркас готов, в script.js — ТЗ. Стрелки, функции как аргументы и область видимости.', minutes: 25, notes: 'Сценарий — teacher/JOINT-GUIDE.md.' },
    { type: 'practice', practice: 'solo', tag: 'сами', section: 'Практика', title: 'Самостоятельно: <em>игровой счёт</em>', lead: 'Очки, уровни и счётчик раундов.', minutes: 15, notes: 'Спрашивайте: «где объявить total, чтобы он копился?».' },
    { type: 'glossary', tag: 'словарь', section: 'Итог', title: 'Словарь <em>разработчика</em>', lead: 'Как это называют в документации, на собеседованиях и в команде.', minutes: 3, notes: 'Вы говорите русский термин — группа хором английский.' },
    { type: 'summary', part: 'concepts', tag: 'шпаргалка 1/2', section: 'Итог', title: 'Шпаргалка: <em>главное</em>', lead: 'Весь урок на одном экране.', minutes: 3, notes: 'Пусть сфотографируют или скачают.' },
    { type: 'summary', part: 'exceptions', tag: 'шпаргалка 2/2', section: 'Итог', title: 'Шпаргалка: <em>ловушки</em>', lead: 'Именно эти случаи дают ошибки в домашке.', minutes: 2, notes: 'Спросите 2–3 пункта: «почему так?»' },
    { type: 'end', section: 'Итог', minutes: 1, notes: 'Домашнее задание: счётчики и скидки. ТЗ в комментариях script.js.' },
  ],

  bugs: [
    { title: '{ } без return', bad: 'const square = (n) => {\n  n * n;\n};\nsquare(4);\n// undefined', good: 'const square = (n) => n * n;\n// или { return n * n; }', why: 'С фигурными скобками неявного возврата нет. Либо убрать `{ }`, либо написать `return`.' },
    { title: 'Вызов до объявления', bad: 'console.log(double(2));\nconst double = (n) => n * 2;\n// ReferenceError', good: 'const double = (n) => n * 2;\nconsole.log(double(2));', why: 'Стрелочная функция в `const` существует только ПОСЛЕ своей строки. (`function`-объявление можно вызвать раньше.)' },
    { title: 'Переменная из блока', bad: 'if (isVip) {\n  const discount = 20;\n}\nconsole.log(discount);\n// ReferenceError', good: 'let discount = 0;\nif (isVip) {\n  discount = 20;\n}\nconsole.log(discount);', why: '`const` в блоке живёт только в нём. Нужна снаружи — объявляем снаружи.' },
    { title: 'Счётчик внутри', bad: 'const click = () => {\n  let count = 0;\n  count++;\n  return count;\n};\n// всегда 1', good: 'let count = 0;\nconst click = () => {\n  count++;\n  return count;\n};', why: 'Переменная внутри создаётся заново при каждом вызове. Состояние — снаружи.' },
    { title: 'Скобки у параметров', bad: 'const sum = a, b => a + b;\n// SyntaxError', good: 'const sum = (a, b) => a + b;', why: 'Без скобок можно только ОДИН параметр. Два и больше — в скобках.' },
    { title: 'Затенили имя', bad: 'let total = 100;\nconst add = (x) => {\n  let total = 0;\n  total += x;\n};\nadd(50);\n// total снаружи — всё ещё 100', good: 'let total = 100;\nconst add = (x) => {\n  total += x;\n};\nadd(50);\n// 150', why: '`let total` внутри создал НОВУЮ переменную с тем же именем. Внешняя не изменилась.' },
  ],

  practice: {
    joint: {
      title: 'Мини-калькулятор', files: 'index.html · script.js',
      tasks: [
        ['Удвоить', 'n => n * 2', 'НОВОЕ: =>'],
        ['Сложить', '(a, b) => a + b', 'НОВОЕ'],
        ['Без параметров', '() => "Привет!"', 'НОВОЕ'],
        ['С телом', '(p) => { return … }', 'НОВОЕ: { } + return'],
        ['Функция-аргумент', 'calc(10, 5, sum)', 'НОВОЕ: колбэк'],
        ['Из функции', 'typeof secret', 'НОВОЕ: видимость'],
        ['Из блока', 'typeof inside', 'НОВОЕ: блок'],
        ['Счётчик', 'clicks++ снаружи', 'урок 16'],
      ],
    },
    solo: {
      title: 'Игровой счёт', files: 'index.html · script.js',
      tasks: [
        ['Очки', '(score, p) => …', 'стрелка'],
        ['Победа?', 'score => score >= 100', 'boolean'],
        ['Бонус', '() => 50', 'без параметров'],
        ['Уровень', '{ if … return }', 'тело'],
        ['Дважды', 'fn(fn(x))', 'колбэк'],
        ['Раунды', 'total += pts', 'внешняя'],
        ['Итог', 'isWinner(total)', 'вызов'],
        ['Видимость', 'typeof temp', 'область'],
      ],
    },
  },

  glossary: [
    ['Стрелочная функция', 'arrow function', '«стрелка», «эрроу»', '(a, b) => a + b'],
    ['Неявный возврат', 'implicit return', '«без return»', 'x => x * 2'],
    ['Функциональное выражение', 'function expression', '«функция в переменной»', 'const f = () => {}'],
    ['Функция первого класса', 'first-class function', '«функция как значение»', 'calc(1, 2, sum)'],
    ['Колбэк', 'callback', '«колбэк»', 'operation(a, b)'],
    ['Функция высшего порядка', 'higher-order function', '«принимает функцию»', 'forEach(fn)'],
    ['Область видимости', 'scope', '«скоуп»', '{ const x }'],
    ['Глобальная область', 'global scope', '«глобалка»', 'const city'],
    ['Локальная область', 'local scope', '«локальная»', 'внутри function'],
    ['Блочная область', 'block scope', '«блок»', 'if { let x }'],
    ['Цепочка областей', 'scope chain', '«изнутри наружу»', 'внутри видна city'],
    ['Затенение', 'shadowing', '«перекрыть имя»', 'const name внутри'],
    ['Ошибка ссылки', 'ReferenceError', '«is not defined»', 'console.log(secret)'],
    ['Замыкание', 'closure', '«замыкание»', 'count++ снаружи'],
  ],

  summary: [
    ['Стрелочная', 'arrow function', ['`const f = (a, b) => a + b;`.', 'Одно выражение — возвращается само.', 'С `{ }` — нужен `return`.']],
    ['Формы', 'syntax', ['`() => …` — без параметров.', '`x => …` — один (скобки можно опустить).', '`(a, b) => …` — несколько.']],
    ['Функция — значение', 'first-class', ['Можно положить в переменную.', 'Можно передать в другую функцию: `calc(1, 2, sum)`.', 'Так работают `addEventListener`, `forEach`, `map`.']],
    ['Область видимости', 'scope', ['Переменная живёт в своих `{ }`.', 'Изнутри видно наружу, снаружи внутрь — нет.', 'Нет переменной → ReferenceError.']],
    ['Внешние переменные', 'outer scope', ['Функция видит и меняет внешние.', 'Состояние (счётчик) храним снаружи.', 'Одно имя внутри «закрывает» внешнее.']],
    ['Правила команды', 'style', ['Стрелки — для коротких функций и колбэков.', '`const` для функций в переменных.', 'Глобальных переменных — как можно меньше.']],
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
    '`var` не уважает блоки — не используем его.',
  ],
};
