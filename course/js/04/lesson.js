/* JavaScript #4. Сравнения и логика */
window.LESSON = {
  standard: 2, // слайды по правилу «ничего необъявленного и непройденного» — scripts/lint-slides.mjs
  track: 'js', n: 4, title: 'Сравнения и логика',
  materials: {
    joint: { title: 'Вместе: кинотеатр — кого пускаем', files: ['script.js', 'index.html'] },
    solo: { title: 'Самостоятельно: можно ли доставить', files: ['script.js', 'index.html'] },
    homework: { title: 'Домашнее задание: проверка доступа', files: ['script.js', 'index.html'] },
  },
  platform: {
    homework: `«Проверка доступа»

Онлайн-школа решает, пускать ли ученика к урокам: возраст, оплата, оставшиеся дни, роль и попытки входа. Каждое правило — сравнение или логическое выражение, результат — true или false.

Как делать:
1. Скачайте homework.zip и распакуйте.
2. Откройте папку в VS Code, а index.html — в браузере. Консоль: F12 → Console.
3. В script.js только задание в комментариях. Код пишите под каждым шагом.
4. После каждого шага: Ctrl+S → F5 → сверьте вывод с «Проверкой».

Что нужно сделать (10 шагов):
• сравнения > < >= <= и строгое ===;
• несколько условий сразу через && и ||;
• отрицание через !;
• значение по умолчанию через || и ??;
• разница между == и ===.

В конце файла письменно ответьте на 3 вопроса.
Если что-то забыли — презентация урока или шпаргалка SUMMARY.md в архиве.`,
  },

  cover: {
    h1: 'Да<br><span>или нет?</span>',
    sub: 'Сравнения и логика: как JS отвечает на вопросы «больше?», «равно?», «оба условия выполнены?».',
    pills: ['> < >= <=', '===  !==', 'true / false', '&& и', '|| или', '! не', '|| и ?? по умолчанию'],
    console: [['18 >= 18', 'true', 'boolean'], ['"5" === 5', 'false', 'boolean'], ['true && false', 'false', 'boolean'], ['NaN === NaN', 'false', 'boolean']],
    input: 'console.log(age >= 18 && hasTicket);',
  },
  end: {
    h1: 'Каждый вопрос —<br><em>true или false.</em>',
    p: 'Сравнения отвечают «да / нет», && требует всё, || — хотя бы одно, ! переворачивает. Сравниваем всегда строго: ===.',
    tags: ['age >= 18', 'a === b', 'A && B', 'A || B', '!isPaid', 'name || "Гость"'],
    next: 'условия: if, else if, else и switch — программа начнёт выбирать, что делать.',
  },

  run: {
    access: {
      code: 'const age = 16;\nconst hasTicket = true;\nconst rating = 16;\nconst isVip = false;\n\nconst oldEnough = age >= rating;\nconst canEnter = oldEnough && hasTicket;\nconst fastLane = isVip || age < 7;\n\nconsole.log(oldEnough);\nconsole.log(canEnter);\nconsole.log(fastLane);',
      steps: (() => {
        const base = [['age', '16', 'number'], ['hasTicket', 'true', 'boolean'], ['rating', '16', 'number'], ['isVip', 'false', 'boolean']];
        const o = ['oldEnough', 'true', 'boolean'], c = ['canEnter', 'true', 'boolean'], f = ['fastLane', 'false', 'boolean'];
        return [
          { line: [1, 2, 3, 4], vars: base.map((v) => [...v, 'new']), logs: [], label: 'Данные зрителя: 16 лет, билет есть, фильм 16+, не VIP.' },
          { line: 6, vars: [...base, [...o, 'new']], logs: [], label: '`age >= rating` → 16 ≥ 16 → `true`. Результат сравнения — всегда `boolean`.', term: 'comparison — сравнение' },
          { line: 7, vars: [...base, o, [...c, 'new']], logs: [], label: '`&&` — «И»: `true` только если оба `true`. Возраст подходит И билет есть → `true`.', term: 'logical AND — логическое И' },
          { line: 8, vars: [...base, o, c, [...f, 'new']], logs: [], label: '`||` — «ИЛИ»: хватит одного `true`. Не VIP и не младше 7 → `false`.', term: 'logical OR — логическое ИЛИ' },
          { line: 10, vars: [...base, o, c, f], logs: [['true', 'boolean']], label: 'В консоли `true` и `false` — без кавычек, это не строки.' },
          { line: 11, vars: [...base, o, c, f], logs: [['true', 'boolean'], ['true', 'boolean']], label: 'Пускаем в зал.' },
          { line: 12, vars: [...base, o, c, f], logs: [['true', 'boolean'], ['true', 'boolean'], ['false', 'boolean']], label: 'Без очереди — нет. Имена переменных-«вопросов» начинаем с `is`, `has`, `can`.' },
        ];
      })(),
    },
    defaults: {
      code: 'const input = "";\nconst userName = input || "Гость";\n\nconst bonus = 0;\nconst shown = bonus || 100;\nconst real = bonus ?? 100;\n\nconsole.log(userName);\nconsole.log(shown);\nconsole.log(real);',
      steps: [
          {"line":1,"vars":[["input","\"\"","string","new"]],"logs":[],"label":"Пользователь ничего не ввёл — пустая строка. Она «ложная» (falsy)."},
          {"line":2,"vars":[["input","\"\"","string"],["userName","\"Гость\"","string","new"]],"logs":[],"label":"`||` возвращает первое «истинное» значение. `\"\"` ложное → берём `\"Гость\"`.","term":"default value — значение по умолчанию"},
          {"line":4,"vars":[["input","\"\"","string"],["userName","\"Гость\"","string"],["bonus","0","number","new"]],"logs":[],"label":"Бонусов ровно 0 — это настоящее число."},
          {"line":5,"vars":[["input","\"\"","string"],["userName","\"Гость\"","string"],["bonus","0","number"],["shown","100","number","new"]],"logs":[],"label":"Ловушка: `0` — тоже falsy, и `||` его заменил на 100. Бонусы потерялись!"},
          {"line":6,"vars":[["input","\"\"","string"],["userName","\"Гость\"","string"],["bonus","0","number"],["shown","100","number"],["real","0","number","new"]],"logs":[],"label":"`??` заменяет ТОЛЬКО `null` и `undefined`. Ноль остаётся нулём.","term":"nullish coalescing — оператор ??"},
          {"line":8,"vars":[["input","\"\"","string"],["userName","\"Гость\"","string"],["bonus","0","number"],["shown","100","number"],["real","0","number"]],"logs":[["Гость","string"]],"label":"Имя по умолчанию."},
          {"line":9,"vars":[["input","\"\"","string"],["userName","\"Гость\"","string"],["bonus","0","number"],["shown","100","number"],["real","0","number"]],"logs":[["Гость","string"],["100","number"]],"label":"`shown` — 100: `||` заменил ноль, и бонусы потерялись."},
          {"line":10,"vars":[["input","\"\"","string"],["userName","\"Гость\"","string"],["bonus","0","number"],["shown","100","number"],["real","0","number"]],"logs":[["Гость","string"],["100","number"],["0","number"]],"label":"Правило: для текста — `||`, для чисел, где 0 — нормальное значение, — `??`."},
        ],
    },
  },

  lab: {
    main: {
      var: 'x',
      picks: [['18', 18], ['"18"', '18'], ['17', 17], ['21', 21], ['0', 0], ['""', ''], ['null', null]],
      rows: [
        ['x === 18', (v) => [String(v === 18), 'boolean', 'строго: и тип, и значение']],
        ['x == 18', (v) => [String(v == 18), 'boolean', 'нестрого: сначала приводит тип']], // eslint-disable-line eqeqeq
        ['x >= 18', (v) => [String(v >= 18), 'boolean', 'больше или равно']],
        ['x !== 18', (v) => [String(v !== 18), 'boolean', 'строго НЕ равно']],
        ['Boolean(x)', (v) => [String(Boolean(v)), 'boolean', Boolean(v) ? 'truthy — истинное' : 'falsy — ложное']],
      ],
    },
  },

  guess: {
    main: {
      prompt: 'true или false?', cols: 4,
      items: [['5 > 3', 'true', 'boolean'], ['"5" === 5', 'false', 'boolean'], ['"5" == 5', 'true ⚠ приведение', 'boolean'], ['10 >= 10', 'true', 'boolean'],
        ['true && false', 'false', 'boolean'], ['true || false', 'true', 'boolean'], ['!true', 'false', 'boolean'], ['"10" < "9"', 'true ⚠ строки', 'boolean'],
        ['NaN === NaN', 'false ⚠', 'boolean'], ['0 || "гость"', '"гость"', 'string'], ['0 ?? "гость"', '0', 'number'], ['!""', 'true — "" ложное', 'boolean']],
    },
  },

  views: {
    // Выключатели: A и B → лампы A && B, A || B, !A + таблица истинности
    logic(s, st, h) {
      const A = st.A ?? true, B = st.B ?? false;
      const sw = (key, val, label) => '<button class="lg-sw ' + (val ? 'on' : '') + '" data-action="lg-' + key + '"><span class="lg-knob"></span><b>' + key + '</b><em>' + h.esc(label) + '</em><code>' + val + '</code></button>';
      const lamp = (expr, val, say) => '<div class="lg-lamp ' + (val ? 'on' : '') + '"><i></i><code>' + h.hlJS(expr) + '</code><b>' + val + '</b><span>' + h.esc(say) + '</span></div>';
      const rows = [[true, true], [true, false], [false, true], [false, false]];
      return '<div class="lg-wrap"><div class="lg-left"><div class="caps">Условия — кликните, чтобы переключить</div>' + sw('A', A, s.a) + sw('B', B, s.b)
        + '<table class="lg-table"><tr><th>A</th><th>B</th><th>A && B</th><th>A || B</th><th>!A</th></tr>' + rows.map(([a, b]) => '<tr class="' + (a === A && b === B ? 'now' : '') + '"><td>' + a + '</td><td>' + b + '</td><td class="' + (a && b) + '">' + (a && b) + '</td><td class="' + (a || b) + '">' + (a || b) + '</td><td class="' + !a + '">' + !a + '</td></tr>').join('') + '</table></div>'
        + '<div class="lg-right">' + lamp('A && B', A && B, 'И: нужны ОБА') + lamp('A || B', A || B, 'ИЛИ: хватит ОДНОГО') + lamp('!A', !A, 'НЕ: переворачивает') + '</div></div>';
    },
  },
  actions: {
    'lg-A': (st) => { st.A = !(st.A ?? true); },
    'lg-B': (st) => { st.B = !(st.B ?? false); },
  },

  slides: [
    { type: 'cover', section: 'Начало', minutes: 1, notes: 'Урок 4. Главная мысль: программа постоянно задаёт вопросы — «хватает денег?», «есть 18?». Ответ — boolean. Сегодня только вопросы и ответы; действия по ответу (if) — на следующем уроке. План: 5 — разминка, 40 — теория, 25 — вместе, 15 — сами, 5 — шпаргалка.' },
    { type: 'quiz', tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>%=</em>', lead: 'Прошлый урок: короткие операторы и остаток.', minutes: 2,
      code: 'let x = 10;\nx %= 3;\nconsole.log(x);', question: 'Что выведется?', choices: ['3', '1', '0', '30'], correct: 1,
      explain: '`x %= 3` — это `x = x % 3`. 10 = 3 · 3 + 1 → остаток `1`.', notes: '' },
    { type: 'theory', tag: 'сравнения', section: 'Сравнения', title: 'Сравнение — это <em>вопрос</em>', lead: 'Ответ всегда один из двух: true или false.', minutes: 3,
      code: 'const age = 16;\n\nage > 18     // false  больше?\nage < 18     // true   меньше?\nage >= 16    // true   больше или равно?\nage <= 15    // false  меньше или равно?\nage === 16   // true   равно?\nage !== 16   // false  не равно?',
      items: [['Шесть операторов', '`>` `<` `>=` `<=` `===` `!==`. Пишутся слитно: `>=`, а не `> =`.', 'comparison operators — операторы сравнения'], ['Результат — boolean', 'Сравнение ничего не меняет, а отвечает: `true` или `false`.', 'boolean — логическое значение'], ['Можно сохранить', '`const isAdult = age >= 18;` — ответ в переменной.', 'boolean variable — флаг']],
      notes: 'Частая ошибка: = вместо ===. Одно = кладёт значение, три — сравнивают.' },
    { type: 'run', demo: 'access', tag: 'по шагам', section: 'Сравнения', title: 'Кинотеатр — <em>кого пускаем</em>', lead: 'Слева код, справа — переменные и консоль.', minutes: 4, notes: 'Перед каждым шагом спрашивайте: true или false? Обратите внимание на имена: is/has/can — так называют флаги.' },
    { type: 'theory', tag: '=== и ==', section: 'Строгое равенство', title: 'Всегда <em>===</em>, никогда <em>==</em>', lead: 'Двойное равно тайком приводит типы. Тройное — сравнивает честно.', minutes: 3,
      code: '5 === 5        // true\n"5" === 5      // false — разные типы\n\n"5" == 5       // true  — "5" стало числом\n0 == ""        // true  — оба стали 0 😬\nnull == undefined // true\n\n// правило: всегда ===  и  !==',
      items: [['=== строгое', 'Сравнивает и тип, и значение. Без сюрпризов.', 'strict equality — строгое равенство'], ['== нестрогое', 'Перед сравнением приводит типы (урок 2). Отсюда странные `true`.', 'loose equality — нестрогое равенство'], ['Правило команды', 'В рабочем коде `==` почти не встречается. Линтеры его подчёркивают.', 'linter — проверка стиля кода']],
      notes: 'Связь с уроком 2: неявное приведение типов. == делает его молча.' },
    { type: 'lab', tag: 'лаборатория', section: 'Строгое равенство', title: 'Лаборатория <em>сравнений</em>', lead: 'Выберите значение — посмотрите, что ответит каждое сравнение.', minutes: 3, notes: 'Самое важное: "18" — x === 18 даёт false, а x == 18 — true. 0 и "" — falsy. null >= 18 → false.' },
    { type: 'quiz', tag: 'проверка', section: 'Строгое равенство', title: 'Строка <em>или число</em>?', lead: 'Возраст пришёл из формы.', minutes: 1,
      code: 'const ageText = "18";\nconsole.log(ageText === 18);', question: 'Что выведется?', choices: ['true', 'false', '"18"', 'Ошибка'], correct: 1,
      explain: '`"18"` — строка, `18` — число. `===` сравнивает и тип → `false`. Нужно `Number(ageText) === 18`.', notes: '' },
    { type: 'theory', tag: 'и · или · не', section: 'Логика', title: '<em>&&</em>, <em>||</em> и <em>!</em>', lead: 'Соединяем несколько вопросов в один.', minutes: 3,
      code: 'const hasTicket = true;\nconst isAdult = false;\n\nhasTicket && isAdult   // false — нужны ОБА\nhasTicket || isAdult   // true  — хватит ОДНОГО\n!isAdult               // true  — наоборот\n\n// диапазон: от 7 до 17 включительно\nconst age = 12;\nage >= 7 && age <= 17  // true',
      items: [['&& — И', '`true` только если ВСЕ условия `true`. Как «и паспорт, и билет».', 'logical AND — логическое И'], ['|| — ИЛИ', '`true`, если хотя бы одно `true`. Как «наличными или картой».', 'logical OR — логическое ИЛИ'], ['! — НЕ', 'Переворачивает: `!true` → `false`.', 'logical NOT — отрицание']],
      notes: 'Диапазон «от 7 до 17» — частый вопрос. В JS нельзя писать 7 <= age <= 17 — работает не так, как в математике.' },
    { type: 'logic', tag: 'выключатели', section: 'Логика', title: 'Логика <em>наглядно</em>', lead: 'Включайте и выключайте условия — смотрите, какие лампы горят.', minutes: 3, a: 'есть билет', b: 'есть 18 лет',
      notes: 'Пройдите все 4 строки таблицы. Спросите: «когда горит &&?» — только в одной строке. «Когда НЕ горит ||?» — тоже только в одной.' },
    { type: 'quiz', tag: 'проверка', section: 'Логика', title: 'В <em>диапазоне</em>?', lead: 'Проверяем, что число от 3 до 10.', minutes: 1,
      code: 'const a = 5;\nconsole.log(a > 3 && a < 10);', question: 'Что выведется?', choices: ['true', 'false', '5', 'Ошибка'], correct: 0,
      explain: '`5 > 3` → `true`, `5 < 10` → `true`. `true && true` → `true`.', notes: '' },
    { type: 'theory', tag: 'truthy · falsy', section: 'По умолчанию', title: 'Ложные значения и <em>||</em>', lead: 'Шесть значений JS считает «ложью». Всё остальное — «истина».', minutes: 3,
      code: '// falsy — ложные (урок 2):\n// false  0  ""  null  undefined  NaN\n\n// || вернёт первое истинное\nconst name = "" || "Гость";       // "Гость"\nconst city = "Ош" || "Бишкек";    // "Ош"\n\n// ?? заменяет только null и undefined\nconst bonus = 0 ?? 100;           // 0',
      items: [['falsy', 'Ровно шесть: `false`, `0`, `""`, `null`, `undefined`, `NaN`.', 'falsy — ложное значение'], ['|| по умолчанию', 'Если слева пусто — берём справа. Удобно для имён и текстов.', 'default value — значение по умолчанию'], ['?? для чисел', 'Не трогает `0` и `""`. Заменяет только «ничего»: `null` и `undefined`.', 'nullish coalescing — оператор ??']],
      notes: 'Список falsy был на уроке 2 — сегодня он пригодился. На следующем уроке if будет работать с ним же.' },
    { type: 'run', demo: 'defaults', tag: 'ловушка', section: 'По умолчанию', title: '<em>||</em> или <em>??</em> — по шагам', lead: 'Почему бонусы потерялись.', minutes: 3, notes: 'Главный вывод на шаге 4: ноль — falsy, || его съедает.' },
    { type: 'theory', tag: 'строки', section: 'Строки и ловушки', title: 'Сравнение <em>строк</em> и ловушки', lead: 'Строки сравниваются по алфавиту — посимвольно.', minutes: 3,
      code: '"Аня" < "Борис"   // true  — по алфавиту\n"Ош" === "ош"     // false — регистр важен\n"Z" < "a"         // true  — заглавные раньше\n"10" < "9"        // true  — сравнили "1" и "9"!\n10 < 9            // false — числа сравнивать числами\n\nNaN === NaN       // false — NaN не равен ничему\nNumber.isNaN(NaN) // true  — так проверяем',
      items: [['По алфавиту', 'Строки сравниваются символ за символом, как слова в словаре.', 'lexicographic — лексикографически'], ['Числа в строках', '`"10" < "9"` — `true`. Сначала `Number()`, потом сравнение.', 'string comparison — сравнение строк'], ['NaN', 'Не равен даже себе. Проверка — `Number.isNaN(x)`.', 'NaN — не число']],
      notes: 'Регистр: "Ош" и "ош" — разные строки. Как приводить к одному регистру — урок про строки (toLowerCase).' },
    { type: 'guess', tag: 'игра', section: 'Закрепление', title: 'true или <em>false</em>?', lead: 'Ученик отвечает — кликните по карточке, чтобы проверить.', minutes: 4, notes: 'Коварные: "5" == 5, "10" < "9", NaN === NaN, 0 || "гость" против 0 ?? "гость", !!"0" (непустая строка — истина).' },
    { type: 'quiz', tag: 'проверка', section: 'Закрепление', title: 'Кто <em>первый</em>?', lead: '&& выполняется раньше ||, как * раньше +.', minutes: 1,
      code: 'console.log(true || false && false);', question: 'Что выведется?', choices: ['true', 'false', 'undefined', 'Ошибка'], correct: 0,
      explain: 'Сначала `false && false` → `false`. Потом `true || false` → `true`. Сомневаетесь — скобки.', notes: 'Приоритет: ! → сравнения → && → ||.' },
    { type: 'bugs', tag: 'отладка', section: 'Ошибки', title: 'Почему <em>не так</em>?', lead: 'Сначала группа объясняет причину. Потом откройте исправление.', minutes: 4, notes: 'Требуйте называть причину: «одно равно», «строки, а не числа», «0 — falsy».' },
    { type: 'practice', practice: 'joint', tag: 'вместе', section: 'Практика', title: 'Вместе: <em>кинотеатр</em>', lead: 'Каркас готов, в script.js — ТЗ. Отвечаем на вопросы кассира с помощью true и false.', minutes: 25, notes: 'Сценарий — teacher/JOINT-GUIDE.md. После каждого шага: Ctrl+S → F5 → сверить с «Проверкой».' },
    { type: 'practice', practice: 'solo', tag: 'сами', section: 'Практика', title: 'Самостоятельно: <em>доставка</em>', lead: 'Можно ли доставить заказ? Те же приёмы, другие данные.', minutes: 15, notes: 'Спрашивайте: «тут нужно оба условия или хватит одного?».' },
    { type: 'glossary', tag: 'словарь', section: 'Итог', title: 'Словарь <em>разработчика</em>', lead: 'Как это называют в документации, на собеседованиях и в команде.', minutes: 3, notes: 'Вы говорите русский термин — группа хором английский.' },
    { type: 'summary', part: 'concepts', tag: 'шпаргалка 1/2', section: 'Итог', title: 'Шпаргалка: <em>главное</em>', lead: 'Весь урок на одном экране.', minutes: 3, notes: 'Пусть сфотографируют или скачают.' },
    { type: 'summary', part: 'exceptions', tag: 'шпаргалка 2/2', section: 'Итог', title: 'Шпаргалка: <em>ловушки</em>', lead: 'Именно эти случаи дают ошибки в домашке.', minutes: 2, notes: 'Спросите 2–3 пункта: «почему так?»' },
    { type: 'end', section: 'Итог', minutes: 1, notes: 'Домашнее задание: проверка доступа. ТЗ в комментариях script.js.' },
  ],

  bugs: [
    { title: 'Взрослый в 16', problem: 'Хотели узнать, взрослый ли человек в 16 лет — false. А вывелось 18, и age сам стал 18.', ask: 'Что сделал одиночный знак =?', task: 'Узнать, взрослый ли (18+): false.', got: 'Вывелось 18, а age стал 18.', bad: 'let age = 16;\nconst isAdult = age = 18;\nconsole.log(isAdult);\n// 18', good: 'let age = 16;\nconst isAdult = age === 18;\nconsole.log(isAdult);\n// false', why: '`=` — присваивание: положили 18 в `age`. Сравнение — `===`.' },
    { title: 'Ноль не равен нулю', problem: 'Хотели проверить, что товаров ноль, — true. А вывелось false.', ask: 'Почему "0" не равен 0?', task: 'Проверить, что товаров ноль: true.', got: 'false.', bad: 'const count = "0";\nconsole.log(count === 0);\n// false', good: 'const count = Number("0");\nconsole.log(count === 0);\n// true', why: 'Текст из формы — строка. Перед строгим сравнением превращаем в число.' },
    { title: '100 меньше 25', problem: 'Хотели сравнить цены: 100 больше 25 — true. А вывелось false.', ask: 'Как JS сравнивает строки?', task: 'Сравнить цены: 100 больше 25 — true.', got: 'false.', bad: 'console.log("100" > "25");\n// false', good: 'console.log(100 > 25);\n// true', why: 'Строки сравниваются посимвольно: `"1" < "2"`. Числа — числами.' },
    { title: '18 лет не пустили', problem: 'Вход разрешён с 18 лет. Человеку 18, а проверка выдала false.', ask: 'Какой знак сравнения нужен?', task: 'С 18 лет — можно: true.', got: 'false.', bad: 'const age = 18;\nconsole.log(age > 18);\n// false', good: 'const age = 18;\nconsole.log(age >= 18);\n// true', why: '«С 18 лет» включает 18. `>` — строго больше, нужно `>=`.' },
    { title: '25 лет — ребёнок', problem: 'Детский билет — от 7 до 17 лет. Человеку 25, а проверка выдала true.', ask: 'Как JS читает запись 7 <= age <= 17?', task: 'Возраст 7–17 — детский билет. 25 лет — нет.', got: 'true — 25 лет попал в детский.', bad: 'const age = 25;\nconsole.log(7 <= age <= 17);\n// true 😬', good: 'const age = 25;\nconsole.log(age >= 7 && age <= 17);\n// false', why: 'JS считает слева: `7 <= 25` → `true`, потом `true <= 17` → `1 <= 17` → `true`. Два сравнения соединяем через `&&`.' },
    { title: 'Бонусы пропали', problem: 'Бонус равен 0 — хотели вывести 0, а вывелось «нет данных».', ask: 'Почему || заменил ноль?', task: 'Бонус 0 — вывести 0.', got: 'Вывелось «нет данных».', bad: 'const bonus = 0;\nconsole.log(bonus || "нет данных");\n// "нет данных"', good: 'const bonus = 0;\nconsole.log(bonus ?? "нет данных");\n// 0', why: '`0` — falsy, `||` его заменяет. `??` заменяет только `null` и `undefined`.' },
  ],

  practice: {
    joint: {
      title: 'Кинотеатр — кого пускаем', files: 'index.html · script.js',
      tasks: [
        ['Возраст подходит', 'age >= rating', 'НОВОЕ: >='],
        ['Билеты из формы', 'Number(ticketText) === 0', 'урок 2 + ==='],
        ['Пускаем в зал', 'oldEnough && hasTicket', 'НОВОЕ: &&'],
        ['Хватает денег', 'balance >= price', 'урок 3: числа'],
        ['Нужна помощь', '!canBuy', 'НОВОЕ: !'],
        ['Без очереди', 'isVip || age < 7', 'НОВОЕ: ||'],
        ['Имя и бонусы', 'name || "Гость"', 'НОВОЕ: || и ??'],
        ['Сравниваем строки', '"10" < "9"', 'ловушка'],
      ],
    },
    solo: {
      title: 'Можно ли доставить', files: 'index.html · script.js',
      tasks: [
        ['Вес', 'weight <= maxWeight', '<='],
        ['Город', 'city === "Бишкек"', '==='],
        ['Далеко ли', 'distance > 30', '>'],
        ['Доставляем', 'A && B', '&&'],
        ['Доплата', 'A || B', '||'],
        ['Не оплачено', '!isPaid', '!'],
        ['Промокод', 'promo || "без промокода"', '||'],
        ['Регистр', '"Ош" === "ош"', 'строки'],
      ],
    },
  },

  glossary: [
    ['Оператор сравнения', 'comparison operator', '«сравнение»', 'age >= 18'],
    ['Логическое значение', 'boolean', '«булеан»', 'true'],
    ['Строгое равенство', 'strict equality', '«три равно»', 'a === b'],
    ['Нестрогое равенство', 'loose equality', '«два равно»', 'a == b'],
    ['Не равно', 'strict inequality', '«не равно»', 'a !== b'],
    ['Логическое И', 'logical AND', '«энд», «и»', 'a && b'],
    ['Логическое ИЛИ', 'logical OR', '«ор», «или»', 'a || b'],
    ['Отрицание', 'logical NOT', '«не», «восклицательный»', '!isPaid'],
    ['Ложное значение', 'falsy', '«фолси»', '0, "", null'],
    ['Истинное значение', 'truthy', '«трузи»', '"0", 1'],
    ['Значение по умолчанию', 'default value', '«дефолт»', 'name || "Гость"'],
    ['Оператор ??', 'nullish coalescing', '«нулиш»', 'bonus ?? 100'],
    ['Флаг', 'boolean flag', '«флаг»', 'isLoggedIn'],
    ['Таблица истинности', 'truth table', '«таблица истинности»', 'A && B'],
  ],

  summary: [
    ['Сравнения', 'comparison', ['`>` `<` `>=` `<=` — больше / меньше.', '`===` равно, `!==` не равно.', 'Результат — `true` или `false`.']],
    ['Строгое равенство', '=== vs ==', ['`===` сравнивает тип и значение.', '`==` приводит типы: `"5" == 5` → `true`.', 'Правило: всегда `===` и `!==`.']],
    ['Логика', '&& || !', ['`&&` — нужны ВСЕ условия.', '`||` — хватит ОДНОГО.', '`!` — переворачивает: `!true` → `false`.']],
    ['Диапазон', 'range', ['`age >= 7 && age <= 17` — от 7 до 17.', '`7 <= age <= 17` — НЕ работает как в математике.', 'Сомневаетесь в порядке — скобки.']],
    ['По умолчанию', '|| и ??', ['Falsy: `false` `0` `""` `null` `undefined` `NaN`.', '`name || "Гость"` — если пусто.', '`bonus ?? 0` — только для `null` / `undefined`.']],
    ['Строки', 'strings', ['Сравниваются по алфавиту, посимвольно.', 'Регистр важен: `"Ош" !== "ош"`.', 'Числа из строк — сначала `Number()`.']],
  ],
  exceptions: [
    '`=` кладёт значение, `===` сравнивает. Перепутать — частая ошибка.',
    '`"5" == 5` → `true`, но `"5" === 5` → `false`.',
    '`0 == ""` → `true` — ещё одна причина не использовать `==`.',
    '`"10" < "9"` → `true`: строки сравниваются посимвольно.',
    '`NaN === NaN` → `false`. Проверка — `Number.isNaN(x)`.',
    '`7 <= age <= 17` всегда `true` — нужно `age >= 7 && age <= 17`.',
    '`0 || 100` → `100`: ноль — falsy. Для чисел — `??`.',
    '`!!"0"` → `true`: непустая строка — истина, даже `"0"` и `"false"`.',
    '`&&` выполняется раньше `||`: `true || false && false` → `true`.',
    '`"Ош" === "ош"` → `false`: заглавные и строчные — разные символы.',
  ],
};
