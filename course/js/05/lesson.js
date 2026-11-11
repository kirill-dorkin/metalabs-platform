/* JavaScript #5. Условия: if, else if, switch */
window.LESSON = {
  standard: 2, // слайды по правилу «ничего необъявленного и непройденного» — scripts/lint-slides.mjs
  track: 'js', n: 5, title: 'Условия: if, else if, switch',
  materials: {
    joint: { title: 'Вместе: что надеть сегодня', files: ['script.js', 'index.html'] },
    solo: { title: 'Самостоятельно: оценка за тест', files: ['script.js', 'index.html'] },
    homework: { title: 'Домашнее задание: тарифы такси', files: ['script.js', 'index.html'] },
  },
  platform: {
    homework: `«Тарифы такси»

Посчитайте стоимость поездки: цена зависит от класса машины, расстояния, ночного времени и промокода. Программа должна сама выбирать правильный тариф с помощью условий.

Как делать:
1. Скачайте homework.zip и распакуйте.
2. Откройте папку в VS Code, а index.html — в браузере. Консоль: F12 → Console.
3. В script.js только задание в комментариях. Код пишите под каждым шагом.
4. После каждого шага: Ctrl+S → F5 → сверьте вывод с «Проверкой». Потом поменяйте данные и проверьте другие ветки.

Что нужно сделать (9 шагов):
• выбрать цену за километр через switch по классу машины;
• скидка за дальнюю поездку — цепочка if / else if / else;
• ночная наценка — условие с ||;
• промокод — тернарный оператор;
• минимальная цена поездки — if.

В конце файла письменно ответьте на 3 вопроса.
Если что-то забыли — презентация урока или шпаргалка SUMMARY.md в архиве.`,
  },

  cover: {
    h1: 'Если…<br><span>то…</span>',
    sub: 'Условия: программа сама выбирает, что делать, — по возрасту, сумме, дню недели. if, else if, else, switch и тернарный оператор.',
    pills: ['if', 'else', 'else if', 'switch · case', 'break', 'default', '? :'],
    console: [['age >= 18 ? "да" : "нет"', '"да"', 'string'], ['if (0) { … }', 'не выполнится', 'boolean'], ['if ("0") { … }', 'выполнится', 'boolean'], ['switch ("сб")', '"выходной"', 'string']],
    input: 'if (age >= 18) { console.log("Можно"); }',
  },
  end: {
    h1: 'Программа<br><em>выбирает сама.</em>',
    p: 'if выполняет блок, когда условие true. else if проверяет по очереди до первого true. switch сравнивает одно значение с вариантами. Тернарный — короткий выбор из двух.',
    tags: ['if (cond) { }', 'else if', 'else', 'switch (x) { case …: break; }', 'cond ? a : b'],
    next: 'функции — упакуем код с условиями в «машинки», которые можно вызывать много раз.',
  },

  run: {
    pay: {
      code: 'const balance = 450;\nconst price = 500;\n\nif (balance >= price) {\n  console.log("Оплачено");\n} else {\n  console.log("Не хватает");\n  console.log(price - balance);\n}\n\nconsole.log("Спасибо!");',
      steps: [
        { line: [1, 2], vars: [['balance', '450', 'number', 'new'], ['price', '500', 'number', 'new']], logs: [], label: 'На карте 450, покупка стоит 500.' },
        { line: 4, vars: [['balance', '450', 'number'], ['price', '500', 'number']], logs: [], label: '`if` проверяет условие в скобках: `450 >= 500` → `false`.', term: 'if — если' },
        { line: 6, vars: [['balance', '450', 'number'], ['price', '500', 'number']], logs: [], label: 'Условие `false` → блок `if` пропускаем целиком и идём в `else`.', term: 'else — иначе' },
        { line: 7, vars: [['balance', '450', 'number'], ['price', '500', 'number']], logs: [['Не хватает', 'string']], label: 'Выполняем строки внутри `else { }` по порядку.', term: 'block — блок кода { }' },
        { line: 8, vars: [['balance', '450', 'number'], ['price', '500', 'number']], logs: [['Не хватает', 'string'], ['50', 'number']], label: 'Сколько не хватает — 50.' },
        { line: 11, vars: [['balance', '450', 'number'], ['price', '500', 'number']], logs: [['Не хватает', 'string'], ['50', 'number'], ['Спасибо!', 'string']], label: 'После всего `if / else` программа идёт дальше. Эта строка выполняется всегда.' },
      ],
    },
    truthy: {
      code: 'const name = "";\nconst city = "Ош";\n\nif (name) {\n  console.log("Привет, " + name);\n} else {\n  console.log("Привет, гость");\n}\n\nif (city) {\n  console.log("Город: " + city);\n}',
      steps: [
        { line: [1, 2], vars: [['name', '""', 'string', 'new'], ['city', '"Ош"', 'string', 'new']], logs: [], label: 'В условие можно поставить не только сравнение, а любое значение.' },
        { line: 4, vars: [['name', '""', 'string'], ['city', '"Ош"', 'string']], logs: [], label: '`if (name)` — JS превращает значение в `boolean`. Пустая строка — falsy (урок 4).', term: 'truthy / falsy — истинное / ложное' },
        { line: 7, vars: [['name', '""', 'string'], ['city', '"Ош"', 'string']], logs: [['Привет, гость', 'string']], label: 'Поэтому сработал `else`.' },
        { line: [10, 11, 12], vars: [['name', '""', 'string'], ['city', '"Ош"', 'string']], logs: [['Привет, гость', 'string'], ['Город: Ош', 'string']], label: 'Непустая строка — truthy. Удобно проверять «заполнено ли поле».' },
      ],
    },
    day: {
      code: 'const day = "сб";\nlet type;\n\nswitch (day) {\n  case "сб":\n  case "вс":\n    type = "выходной";\n    break;\n  case "пт":\n    type = "короткий день";\n    break;\n  default:\n    type = "рабочий";\n}\n\nconsole.log(type);',
      steps: [
        { line: [1, 2], vars: [['day', '"сб"', 'string', 'new'], ['type', 'undefined', 'undefined', 'new']], logs: [], label: '`type` пока без значения — его выберет `switch`.' },
        { line: 4, vars: [['day', '"сб"', 'string'], ['type', 'undefined', 'undefined']], logs: [], label: '`switch` берёт значение `day` и ищет совпадающий `case` — строгим сравнением `===`.', term: 'switch — переключатель' },
        { line: 5, vars: [['day', '"сб"', 'string'], ['type', 'undefined', 'undefined']], logs: [], label: '`case "сб"` совпал — выполнение начинается отсюда.', term: 'case — вариант' },
        { line: 7, vars: [['day', '"сб"', 'string'], ['type', '"выходной"', 'string', 'changed']], logs: [], label: '`case "вс":` без кода — «проваливаемся» дальше. Так два варианта дают один результат.' },
        { line: 8, vars: [['day', '"сб"', 'string'], ['type', '"выходной"', 'string']], logs: [], label: '`break` — выйти из `switch`. Без него выполнились бы и следующие варианты!', term: 'break — прервать' },
        { line: 16, vars: [['day', '"сб"', 'string'], ['type', '"выходной"', 'string']], logs: [['выходной', 'string']], label: 'Если бы ничего не совпало — сработал бы `default`, как `else`.', term: 'default — по умолчанию' },
      ],
    },
  },

  guess: {
    main: {
      prompt: 'что выведется?', cols: 4,
      items: [
        ['if (0) {\n  console.log("да");\n}', 'ничего — 0 ложное', 'number'],
        ['if ("0") {\n  console.log("да");\n}', 'да — непустая строка', 'string'],
        ['console.log(\n  5 > 3 ? "A" : "B"\n);', 'A', 'string'],
        ['if (null) {\n  console.log("да");\n} else {\n  console.log("нет");\n}', 'нет', 'string'],
        ['switch (2) {\n  case "2":\n    console.log("два");\n}', 'ничего: 2 !== "2"', 'boolean'],
        ['if (" ") {\n  console.log("да");\n}', 'да — пробел не пусто', 'string'],
        ['if ("") {\n  console.log("есть");\n} else {\n  console.log("пусто");\n}', 'пусто', 'string'],
        ['const n = 10;\nconsole.log(n % 2 === 0\n  ? "чёт" : "нечет");', 'чёт', 'string'],
      ],
    },
  },

  views: {
    // Блок-схема цепочки else if: путь подсвечивается для выбранного значения
    flow(s, st, h) {
      const i = st.pick ?? 1, v = s.values[i];
      let found = -1;
      const rows = s.branches.map((b, k) => {
        const ok = found < 0 && b.test(v);
        const state = found >= 0 ? 'skip' : ok ? 'yes' : 'no';
        if (ok) found = k;
        return '<div class="fl-row ' + state + '"><div class="fl-cond"><code>' + h.hlJS(b.cond) + '</code><span>' + (state === 'yes' ? 'true' : state === 'no' ? 'false' : 'не проверяли') + '</span></div><div class="fl-arrow">→</div><div class="fl-res">' + h.esc(b.res) + '</div></div>';
      });
      const elseState = found < 0 ? 'yes' : 'skip';
      const code = s.branches.map((b, k) => (k ? '} else if (' : 'if (') + b.cond + ') {\n  ' + s.out + ' = "' + b.res + '";').join('\n') + '\n} else {\n  ' + s.out + ' = "' + s.otherwise + '";\n}';
      const active = found < 0 ? [s.branches.length * 2 + 1, s.branches.length * 2 + 2] : [found * 2 + 1, found * 2 + 2];
      return '<div class="fl-wrap"><div class="fl-left"><div class="conv-picks"><span class="caps">' + h.esc(s.var) + ' =</span>' + s.values.map((x, k) => '<button class="conv-pick ' + (k === i ? 'on' : '') + '" data-action="conv" data-value="' + k + '">' + x + '</button>').join('') + '</div>' + h.codeWindow(code, { active }) + '</div>'
        + '<div class="fl-chart">' + rows.join('<div class="fl-down">↓ false</div>') + '<div class="fl-down">↓ false</div><div class="fl-row ' + elseState + '"><div class="fl-cond else"><code>else</code><span>' + (elseState === 'yes' ? 'ничего не подошло' : 'не дошли') + '</span></div><div class="fl-arrow">→</div><div class="fl-res">' + h.esc(s.otherwise) + '</div></div></div></div>';
    },
  },

  slides: [
    { type: 'cover', section: 'Начало', minutes: 1, notes: 'Урок 5. На прошлом уроке задавали вопросы (true/false), сегодня — действуем по ответу. План: 5 — разминка, 40 — теория с демо, 25 — вместе, 15 — сами, 5 — шпаргалка.' },
    { type: 'quiz', tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>логику</em>', lead: 'Прошлый урок: && выполняется раньше ||.', minutes: 2,
      code: 'const age = 16;\nconst withParent = true;\nconsole.log(age >= 18 || withParent);', question: 'Что выведется?', choices: ['true', 'false', '16', 'Ошибка'], correct: 0,
      explain: '`age >= 18` → `false`, но `withParent` → `true`. Для `||` хватит одного `true`.', notes: 'Сегодня такие выражения поставим внутрь if.' },
    { type: 'theory', tag: 'if', section: 'if и else', title: '<em>if</em> — если условие верно', lead: 'Код в фигурных скобках выполняется, только если условие — true.', minutes: 3,
      code: 'const balance = 450;\nconst price = 300;\n\nif (balance >= price) {\n  console.log("Оплачено");\n}\n\nif (balance >= 500) {\n  console.log("Хватит и на десерт");\n} else {\n  console.log("На десерт не хватит");\n}',
      items: [['Условие в скобках', 'После `if` — круглые скобки с вопросом. Любое выражение из урока 4.', 'condition — условие'], ['Блок в фигурных', 'Что делать, если `true`. Внутри — сколько угодно строк.', 'block — блок кода'], ['else — иначе', 'Выполняется, если условие `false`. Ровно одна ветка из двух.', 'else — иначе']],
      notes: 'Отступ внутри блока — 2 пробела. VS Code ставит его сам. Без отступов код работает, но читать его невозможно.' },
    { type: 'run', demo: 'pay', tag: 'по шагам', section: 'if и else', title: 'Оплата — <em>по шагам</em>', lead: 'Следим, какая ветка выполнится.', minutes: 3, notes: 'Главное: блок if пропускается ЦЕЛИКОМ. После if/else программа продолжает работу.' },
    { type: 'theory', tag: 'else if', section: 'else if', title: 'Цепочка <em>else if</em>', lead: 'Когда вариантов больше двух. Проверяем по очереди — до первого true.', minutes: 3,
      code: 'const age = 12;\nlet ticket;\n\nif (age < 7) {\n  ticket = "бесплатно";\n} else if (age < 18) {\n  ticket = "детский";\n} else if (age >= 65) {\n  ticket = "пенсионный";\n} else {\n  ticket = "взрослый";\n}\n\nconsole.log(ticket); // детский',
      items: [['По очереди', 'JS проверяет условия сверху вниз. Первое `true` — его блок, остальные не проверяются.', 'else if — иначе если'], ['Порядок важен', 'От самого строгого к общему. `age < 18` выше `age < 7` — и дети 5 лет станут «детскими».', 'order of conditions — порядок условий'], ['else в конце', 'Запасной вариант — если не подошло ничего.', 'fallback — запасной вариант']],
      notes: 'Отдельные if подряд — это НЕ то же самое: проверятся все. Покажите разницу на доске.' },
    { type: 'flow', tag: 'схема', section: 'else if', title: 'Цепочка — <em>наглядно</em>', lead: 'Выберите возраст — смотрите, по какому пути пойдёт программа.', minutes: 4, var: 'age', out: 'ticket', otherwise: 'взрослый · 350 сом', values: [5, 12, 17, 18, 40, 70],
      branches: [{ cond: 'age < 7', res: 'бесплатно', test: (a) => a < 7 }, { cond: 'age < 18', res: 'детский · 150 сом', test: (a) => a < 18 }, { cond: 'age >= 65', res: 'пенсионный · 200 сом', test: (a) => a >= 65 }],
      notes: 'Для 5 лет — первое же условие. Для 40 — все false, сработал else. Обратите внимание: после первого true остальные не проверяются вообще (серые).' },
    { type: 'quiz', tag: 'проверка', section: 'else if', title: 'Почему <em>тройка</em>?', lead: 'Отличник получил 3. Найдите ошибку.', minutes: 1,
      code: 'const score = 90;\nif (score >= 50) {\n  console.log("3");\n} else if (score >= 80) {\n  console.log("5");\n}', question: 'Что выведется и почему?', choices: ['"5" — 90 больше 80', '"3" — первое true уже было', 'оба: "3" и "5"', 'ничего'], correct: 1,
      explain: '`90 >= 50` → `true` — сработала первая ветка, дальше не проверяли. Строгие условия ставим выше: сначала `>= 80`, потом `>= 50`.', notes: '' },
    { type: 'theory', tag: 'truthy', section: 'Любое значение', title: 'В <em>if</em> — любое значение', lead: 'JS сам превращает значение в true или false.', minutes: 2,
      code: 'const name = "Айдай";\nconst email = "";\nconst count = 0;\n\nif (name) { console.log("Имя есть"); } // Имя есть\nif (!email) { console.log("Пусто"); }  // Пусто\nif (count) { console.log("Товары"); }  // ничего: 0\n\n// falsy: false 0 "" null undefined NaN\n// всё остальное — truthy, даже "0" и " "',
      items: [['Проверка «заполнено?»', '`if (name)` — короче, чем `if (name !== "")`.', 'truthy check — проверка на истинность'], ['Отрицание', '`if (!email)` — «если email пустой».', 'logical NOT — отрицание'], ['Осторожно с 0', 'Если 0 — нормальное значение, проверяйте явно: `count === 0`.', 'falsy — ложное значение']],
      notes: 'Связка с уроками 2 и 4: список falsy — тот же.' },
    { type: 'run', demo: 'truthy', tag: 'по шагам', section: 'Любое значение', title: 'Пусто или <em>заполнено</em>', lead: 'Условие без сравнения.', minutes: 3, notes: 'Короткая запись без { } — только для одной строки. При двух строках будет ошибка: вторая выполнится всегда.' },
    { type: 'theory', tag: 'тернарный', section: 'Тернарный', title: 'Короткий выбор: <em>? :</em>', lead: 'Тернарный оператор — if / else в одну строку, который возвращает значение.', minutes: 3,
      code: 'const age = 20;\nconst status = age >= 18 ? "взрослый" : "ребёнок";\nconsole.log(status); // взрослый\n\n// то же самое через if:\nlet statusIf;\nif (age >= 18) {\n  statusIf = "взрослый";\n} else {\n  statusIf = "ребёнок";\n}\n\nconst isPaid = false;\nconsole.log(isPaid ? "Оплачено" : "Ждём"); // Ждём',
      items: [['Формула', '`условие ? если да : если нет`. Результат можно сразу положить в переменную.', 'ternary operator — тернарный оператор'], ['Для простого выбора', 'Из двух значений. Сложную логику — только через `if`.', 'readability — читаемость'], ['Не вкладывать', 'Тернарный в тернарном читать тяжело. В команде за это просят переписать.', 'nested ternary — вложенный тернарный']],
      notes: 'Этот оператор будет постоянно в React: {isOpen ? <Menu/> : null}.' },
    { type: 'theory', tag: 'switch', section: 'switch', title: '<em>switch</em> — много вариантов одного значения', lead: 'Когда сравниваем ОДНУ переменную с конкретными значениями.', minutes: 3,
      code: 'const day = "сб";\nlet type;\n\nswitch (day) {\n  case "сб":\n  case "вс":\n    type = "выходной";\n    break;\n  case "пт":\n    type = "короткий день";\n    break;\n  default:\n    type = "рабочий";\n}\nconsole.log(type); // выходной',
      items: [['case', 'Вариант значения. Сравнивается строго: `===`.', 'case — вариант'], ['break', 'Выход из `switch`. Забыли — выполнится и следующий case.', 'break — прервать'], ['default', 'Если ничего не совпало. Как `else`.', 'default — по умолчанию']],
      notes: 'switch не умеет диапазоны (age < 18) — для них if / else if.' },
    { type: 'run', demo: 'day', tag: 'по шагам', section: 'switch', title: 'День недели — <em>по шагам</em>', lead: 'Как switch находит нужный вариант.', minutes: 3, notes: 'Покажите, что "сб" и "вс" ведут к одному результату — это «проваливание» (fallthrough).' },
    { type: 'quiz', tag: 'проверка', section: 'switch', title: 'Забыли <em>break</em>', lead: 'Что выведет этот код?', minutes: 1,
      code: 'const size = "M";\nswitch (size) {\n  case "M":\n    console.log("средний");\n  case "L":\n    console.log("большой");\n    break;\n}', question: 'Что выведется?', choices: ['средний', 'средний и большой', 'большой', 'ничего'], correct: 1,
      explain: 'Без `break` после `case "M"` выполнение «проваливается» в `case "L"`. Выведется и «средний», и «большой».', notes: '' },
    { type: 'guess', tag: 'игра', section: 'Закрепление', title: 'Что <em>выведется</em>?', lead: 'Ученик отвечает, кликните по карточке.', minutes: 4, notes: 'Коварные: "0" — truthy, [] — truthy, switch сравнивает строго (2 !== "2").' },
    { type: 'bugs', tag: 'отладка', section: 'Ошибки', title: 'Почему <em>не так</em>?', lead: 'Сначала группа объясняет причину. Потом откройте исправление.', minutes: 4, notes: 'Требуйте называть причину словами.' },
    { type: 'practice', practice: 'joint', tag: 'вместе', section: 'Практика', title: 'Вместе: <em>что надеть сегодня</em>', lead: 'Погода → совет. Все виды условий на одной задаче.', minutes: 25, notes: 'Сценарий — teacher/JOINT-GUIDE.md. После «Проверки» меняйте данные и показывайте другие ветки.' },
    { type: 'practice', practice: 'solo', tag: 'сами', section: 'Практика', title: 'Самостоятельно: <em>оценка за тест</em>', lead: 'Баллы → оценка → комментарий.', minutes: 15, notes: 'Спрашивайте: «какое условие самое строгое?», «здесь if или switch?».' },
    { type: 'glossary', tag: 'словарь', section: 'Итог', title: 'Словарь <em>разработчика</em>', lead: 'Как это называют в документации, на собеседованиях и в команде.', minutes: 3, notes: 'Вы говорите русский термин — группа хором английский.' },
    { type: 'summary', part: 'concepts', tag: 'шпаргалка 1/2', section: 'Итог', title: 'Шпаргалка: <em>главное</em>', lead: 'Весь урок на одном экране.', minutes: 3, notes: 'Пусть сфотографируют или скачают.' },
    { type: 'summary', part: 'exceptions', tag: 'шпаргалка 2/2', section: 'Итог', title: 'Шпаргалка: <em>ловушки</em>', lead: 'Именно эти случаи дают ошибки в домашке.', minutes: 2, notes: 'Спросите 2–3 пункта: «почему так?»' },
    { type: 'end', section: 'Итог', minutes: 1, notes: 'Домашнее задание: тарифы такси. ТЗ в комментариях script.js.' },
  ],

  bugs: [
    { title: 'Доступ всем', problem: 'Доступ должен быть только у admin, а «Доступ открыт» выводится всем, даже user.', ask: 'Что делает = внутри if?', task: 'Доступ только для admin.', got: 'Всегда «Доступ открыт», даже для user.', bad: 'let role = "user";\nif (role = "admin") {\n  console.log("Доступ открыт");\n}\n// всегда «Доступ открыт»', good: 'let role = "user";\nif (role === "admin") {\n  console.log("Доступ открыт");\n}', why: '`=` положил "admin" в `role`, а непустая строка — truthy. Сравнение — `===`.' },
    { title: 'Пустили 15-летнего', problem: '«Можно» — только с 18 лет. Человеку 15, а вывелось «Можно».', ask: 'Что лишнее после if?', task: '«Можно» — только с 18 лет.', got: 'Вывелось «Можно», хотя 15.', bad: 'const age = 15;\nif (age >= 18); {\n  console.log("Можно");\n}\n// «Можно» — хотя 15', good: 'const age = 15;\nif (age >= 18) {\n  console.log("Можно");\n}\n// ничего — верно', why: '`;` закончил `if` пустой командой. Блок `{ }` стал обычным — выполняется всегда.' },
    { title: 'Отправили без оплаты', problem: 'Отправлять заказ можно только после оплаты, а «Отправляем» выводится без оплаты.', ask: 'Какие строки на самом деле внутри if?', task: 'Оплатили — сообщаем и отправляем.', got: '«Отправляем» — без оплаты.', bad: 'const isPaid = false;\nif (isPaid)\n  console.log("Оплачено");\n  console.log("Отправляем");\n// «Отправляем» — без оплаты', good: 'const isPaid = false;\nif (isPaid) {\n  console.log("Оплачено");\n  console.log("Отправляем");\n}\n// ничего — верно', why: 'Без `{ }` к `if` относится только ОДНА следующая строка. Отступ ничего не значит.' },
    { title: 'Отличнику тройка', problem: 'У ученика 90 баллов — хотели оценку 5, а вывелось 3.', ask: 'Почему сработала не та ветка?', task: '90 баллов — оценка 5.', got: 'Вывелось 3.', bad: 'const score = 90;\nlet grade;\nif (score >= 50) {\n  grade = 3;\n} else if (score >= 80) {\n  grade = 5;\n}\nconsole.log(grade); // 3', good: 'const score = 90;\nlet grade;\nif (score >= 80) {\n  grade = 5;\n} else if (score >= 50) {\n  grade = 3;\n}\nconsole.log(grade); // 5', why: 'Первое `true` останавливает цепочку. Строгие условия — выше.' },
    { title: 'Цена M как у L', problem: 'Размер M стоит 500, а вывелось 700.', ask: 'Почему выполнился и следующий case?', task: 'Размер M стоит 500.', got: 'Вывелось 700.', bad: 'const size = "M";\nlet price;\nswitch (size) {\n  case "M":\n    price = 500;\n  case "L":\n    price = 700;\n}\nconsole.log(price); // 700', good: 'const size = "M";\nlet price;\nswitch (size) {\n  case "M":\n    price = 500;\n    break;\n  case "L":\n    price = 700;\n    break;\n}\nconsole.log(price); // 500', why: 'Без `break` выполнение идёт в следующий `case` и перезаписывает цену.' },
    { title: 'Этаж не нашёлся', problem: 'Этаж 3 пришёл из формы. Хотели вывести «третий», а не вывелось ничего.', ask: 'Почему case 3 не совпал?', task: 'Этаж 3 из формы — вывести «третий».', got: 'Ничего не вывелось.', bad: 'const floor = "3"; // из формы\nswitch (floor) {\n  case 3:\n    console.log("третий");\n}\n// ничего — не совпало', good: 'const floor = Number("3");\nswitch (floor) {\n  case 3:\n    console.log("третий");\n}\n// третий', why: '`switch` сравнивает строго: `"3" === 3` → `false`. Сначала `Number()`.' },
  ],

  practice: {
    joint: {
      title: 'Что надеть сегодня', files: 'index.html · script.js',
      tasks: [
        ['Тепло или холодно', 'if / else', 'НОВОЕ: if'],
        ['Одежда по погоде', 'else if ×3', 'НОВОЕ: цепочка'],
        ['Зонт', 'if (isRaining || …)', 'урок 4: ||'],
        ['Солнцезащитный', 'if (… && …)', 'урок 4: &&'],
        ['Город указан?', 'if (!city)', 'НОВОЕ: truthy'],
        ['Тип дня', 'switch (day)', 'НОВОЕ: switch'],
        ['Кратко', 'cond ? "да" : "нет"', 'НОВОЕ: тернарный'],
        ['Итог', '"Сегодня: " + …', 'склейка'],
      ],
    },
    solo: {
      title: 'Оценка за тест', files: 'index.html · script.js',
      tasks: [
        ['Сдал или нет', 'if / else', 'if'],
        ['Оценка 2–5', 'else if', 'порядок!'],
        ['Слово оценки', 'switch (grade)', 'switch'],
        ['Отличник?', '? :', 'тернарный'],
        ['Пересдача', '&&', 'логика'],
        ['Имя', 'if (!name)', 'truthy'],
        ['Бонус', 'if', 'одна ветка'],
        ['Итог', 'склейка', 'строка'],
      ],
    },
  },

  glossary: [
    ['Условие', 'condition', '«условие», «кондишен»', 'if (age >= 18)'],
    ['Условный оператор', 'if statement', '«иф»', 'if (x) { }'],
    ['Иначе', 'else', '«элс»', '} else {'],
    ['Иначе если', 'else if', '«элс иф»', '} else if (x) {'],
    ['Блок кода', 'block', '«блок», «фигурные скобки»', '{ … }'],
    ['Ветка', 'branch', '«ветка»', 'if / else'],
    ['Переключатель', 'switch', '«свитч»', 'switch (day)'],
    ['Вариант', 'case', '«кейс»', 'case "сб":'],
    ['Прервать', 'break', '«брейк»', 'break;'],
    ['По умолчанию', 'default', '«дефолт»', 'default:'],
    ['Проваливание', 'fall-through', '«провал в следующий кейс»', 'case "сб": case "вс":'],
    ['Тернарный оператор', 'ternary operator', '«тернарник»', 'a ? b : c'],
    ['Истинное · ложное', 'truthy · falsy', '«трузи», «фолси»', 'if (name)'],
    ['Отступ', 'indentation', '«табы», «отступы»', '  console.log()'],
  ],

  summary: [
    ['if и else', 'if statement', ['`if (условие) { … }` — выполнить, если `true`.', '`else { … }` — если `false`.', 'Выполняется ровно одна ветка.']],
    ['Цепочка', 'else if', ['Проверяет сверху вниз до первого `true`.', 'Строгие условия — выше общих.', '`else` в конце — запасной вариант.']],
    ['Любое значение', 'truthy / falsy', ['`if (name)` — не пустая ли строка.', '`if (!email)` — пустой ли email.', 'Falsy: `false` `0` `""` `null` `undefined` `NaN`.']],
    ['Тернарный', '? :', ['`условие ? а : б` — выбор из двух.', 'Возвращает значение: `const s = ok ? "да" : "нет"`.', 'Для сложного — `if`.']],
    ['switch', 'switch · case', ['Одно значение — много вариантов.', 'Сравнение строгое: `===`.', 'После каждого варианта — `break`.']],
    ['Оформление', 'code style', ['Внутри блока — отступ 2 пробела.', 'Всегда `{ }`, даже для одной строки.', 'Без `;` после `if (…)`.']],
  ],
  exceptions: [
    '`if (x = 5)` присваивает, а не сравнивает — всегда `true`.',
    '`if (age >= 18);` — точка с запятой «съела» условие.',
    'Без `{ }` к `if` относится только одна строка.',
    'В `else if` первое `true` останавливает проверку — порядок важен.',
    'Несколько отдельных `if` подряд проверяются ВСЕ, в отличие от `else if`.',
    '`"0"` и `" "` — truthy: `if ("0")` выполнится.',
    'Если `0` — нормальное значение, проверяйте `x === 0`, а не `!x`.',
    '`switch` сравнивает строго: `case 3` не совпадёт со строкой `"3"`.',
    'Забытый `break` — выполнится и следующий `case`.',
    '`switch` не умеет диапазоны — для `< 18` нужен `if`.',
  ],
};
