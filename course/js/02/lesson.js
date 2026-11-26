/* JavaScript #2. Типы данных. Стандарт 2 (как js/22): цели, пример из жизни, «Как думаете», пропуски — ответы проверяются по консоли. */
(() => {
  // Без кода, один экран: номер телефона и деньги
  const LIFE = [
    ['📞', 'Номер телефона', 'Цифры, но складывать номера никто не станет. Это текст — его пишут и читают.', '"0555123456"', 'phone'],
    ['💵', 'Деньги в кошельке', '100 сом и 50 сом складывают — получается 150. Это число — с ним считают.', '100 + 50', 'money'],
  ];
  const LIFE_CSS = '<style>.rf-cols{flex:1;min-height:0;display:grid;grid-template-columns:1fr 1fr;gap:24px}'
    + '.rf{--c:var(--warn);display:flex;flex-direction:column;justify-content:center;gap:16px;padding:26px 30px;border-radius:22px;border:2.5px solid var(--c);background:color-mix(in srgb,var(--c) 7%,var(--surface))}.rf.money{--c:var(--good)}'
    + '.rf i{font-style:normal;font-size:64px}.rf b{font-size:34px}.rf p{margin:0;font-size:25px;line-height:1.4}.rf code{align-self:flex-start;font:700 26px var(--mono,monospace);padding:6px 16px;border-radius:12px;background:var(--surface);border:2px solid var(--c)}</style>';
  window.LESSON = {
    track: 'js', n: 2, title: 'Типы данных',
    standard: 2, // слайды по правилу «ничего необъявленного и непройденного» — scripts/lint-slides.mjs
    methods: ['typeof', 'Number', 'String', 'Boolean'],
    materials: {
      joint: { title: 'Вместе: анкета ученика', files: ['script.js', 'index.html'] },
      solo: { title: 'Самостоятельно: карточка товара', files: ['script.js', 'index.html'] },
      homework: { title: 'Домашнее задание: чек в кафе', files: ['script.js', 'index.html'] },
    },
    platform: {
      homework: `«Чек в кафе»

Считаем чек в кафе: цены приходят строками, как из формы на сайте. Нужно узнать их тип, превратить в числа, посчитать сумму и собрать красивую строку чека.

Как делать:
1. Скачайте homework.zip и распакуйте.
2. Откройте папку в VS Code, а index.html — в браузере. Консоль: F12 → Console.
3. В script.js только задание в комментариях. Код пишите под каждым шагом.
4. После каждого шага: Ctrl+S → F5 → сверьте вывод с «Проверкой».

Что нужно сделать:
• переменные разных типов и typeof;
• склейка строк и ловушка "10" + 5;
• Number, String, Boolean — приведение типов;
• NaN и ложные значения (falsy);
• итоговая строка чека.

В конце файла письменно ответьте на вопросы.
Если что-то забыли — презентация урока или шпаргалка SUMMARY.md в архиве.`,
    },

    cover: {
      h1: '"5" + 2<br><span>= "52"?</span>',
      sub: 'Типы данных: почему JavaScript склеивает, а не складывает — и как этим управлять.',
      goals: [
        ['Узнать тип значения', 'types', "`typeof` говорит тип: строка, число, boolean, undefined"],
        ['Предсказать, где плюс склеит строки, а где сложит числа', 'mix', "`+` со строкой склеивает, остальные знаки считают"],
        ['Превратить значение в число, строку или логический тип', 'convert', "`Number`, `String`, `Boolean` превращают значение в нужный тип"],
      ],
    },
    end: {
      next: 'операторы и математика — считаем доставку, скидки и остатки.',
    },

    run: {
    "typeof": {
      "code": "const name = \"Айдай\";\nlet age = 15;\nconst isStudent = true;\nlet phone;\nlet city = null;\n\nconsole.log(typeof name);\nconsole.log(typeof age);\nconsole.log(typeof isStudent);\nconsole.log(typeof phone);\nconsole.log(typeof city);",
      "steps": [
        {
          "line": 1,
          "vars": [
            [
              "name",
              "\"Айдай\"",
              "string",
              "new"
            ]
          ],
          "logs": [],
          "label": "Текст в кавычках — тип `string`, строка.",
          "term": "string — строка"
        },
        {
          "line": 2,
          "vars": [
            [
              "name",
              "\"Айдай\"",
              "string"
            ],
            [
              "age",
              "15",
              "number",
              "new"
            ]
          ],
          "logs": [],
          "label": "Число без кавычек — `number`. Целое или дробное — неважно.",
          "term": "number — число"
        },
        {
          "line": 3,
          "vars": [
            [
              "name",
              "\"Айдай\"",
              "string"
            ],
            [
              "age",
              "15",
              "number"
            ],
            [
              "isStudent",
              "true",
              "boolean",
              "new"
            ]
          ],
          "logs": [],
          "label": "`true` или `false` — тип `boolean`: да или нет.",
          "term": "boolean — логический тип"
        },
        {
          "line": 4,
          "vars": [
            [
              "name",
              "\"Айдай\"",
              "string"
            ],
            [
              "age",
              "15",
              "number"
            ],
            [
              "isStudent",
              "true",
              "boolean"
            ],
            [
              "phone",
              "undefined",
              "undefined",
              "new"
            ]
          ],
          "logs": [],
          "label": "Объявили, но значение не положили — JS сам ставит `undefined`: «ещё не задано».",
          "term": "undefined — не определено"
        },
        {
          "line": 5,
          "vars": [
            [
              "name",
              "\"Айдай\"",
              "string"
            ],
            [
              "age",
              "15",
              "number"
            ],
            [
              "isStudent",
              "true",
              "boolean"
            ],
            [
              "phone",
              "undefined",
              "undefined"
            ],
            [
              "city",
              "null",
              "null",
              "new"
            ]
          ],
          "logs": [],
          "label": "`null` кладём сами: «значения нет, и это специально».",
          "term": "null — пустое значение"
        },
        {
          "line": 7,
          "vars": [
            [
              "name",
              "\"Айдай\"",
              "string"
            ],
            [
              "age",
              "15",
              "number"
            ],
            [
              "isStudent",
              "true",
              "boolean"
            ],
            [
              "phone",
              "undefined",
              "undefined"
            ],
            [
              "city",
              "null",
              "null"
            ]
          ],
          "logs": [
            [
              "string",
              "string"
            ]
          ],
          "label": "`typeof` говорит тип значения — строкой.",
          "term": "typeof — оператор типа"
        },
        {
          "line": 8,
          "vars": [
            [
              "name",
              "\"Айдай\"",
              "string"
            ],
            [
              "age",
              "15",
              "number"
            ],
            [
              "isStudent",
              "true",
              "boolean"
            ],
            [
              "phone",
              "undefined",
              "undefined"
            ],
            [
              "city",
              "null",
              "null"
            ]
          ],
          "logs": [
            [
              "string",
              "string"
            ],
            [
              "number",
              "string"
            ]
          ],
          "label": "`typeof age` → `\"number\"`."
        },
        {
          "line": 9,
          "vars": [
            [
              "name",
              "\"Айдай\"",
              "string"
            ],
            [
              "age",
              "15",
              "number"
            ],
            [
              "isStudent",
              "true",
              "boolean"
            ],
            [
              "phone",
              "undefined",
              "undefined"
            ],
            [
              "city",
              "null",
              "null"
            ]
          ],
          "logs": [
            [
              "string",
              "string"
            ],
            [
              "number",
              "string"
            ],
            [
              "boolean",
              "string"
            ]
          ],
          "label": "`typeof isStudent` → `\"boolean\"`."
        },
        {
          "line": 10,
          "vars": [
            [
              "name",
              "\"Айдай\"",
              "string"
            ],
            [
              "age",
              "15",
              "number"
            ],
            [
              "isStudent",
              "true",
              "boolean"
            ],
            [
              "phone",
              "undefined",
              "undefined"
            ],
            [
              "city",
              "null",
              "null"
            ]
          ],
          "logs": [
            [
              "string",
              "string"
            ],
            [
              "number",
              "string"
            ],
            [
              "boolean",
              "string"
            ],
            [
              "undefined",
              "string"
            ]
          ],
          "label": "У `undefined` и тип называется так же — `\"undefined\"`."
        },
        {
          "line": 11,
          "vars": [
            [
              "name",
              "\"Айдай\"",
              "string"
            ],
            [
              "age",
              "15",
              "number"
            ],
            [
              "isStudent",
              "true",
              "boolean"
            ],
            [
              "phone",
              "undefined",
              "undefined"
            ],
            [
              "city",
              "null",
              "null"
            ]
          ],
          "logs": [
            [
              "string",
              "string"
            ],
            [
              "number",
              "string"
            ],
            [
              "boolean",
              "string"
            ],
            [
              "undefined",
              "string"
            ],
            [
              "object",
              "string"
            ]
          ],
          "label": "Ловушка! `typeof null` → `\"object\"`. Это старая ошибка языка — её не исправили, чтобы не сломать старые сайты.",
          "term": "legacy bug — историческая ошибка"
        }
      ]
    },
    "coercion": {
      "code": "const a = \"5\";\nconst b = 2;\n\nconsole.log(a + b);\nconsole.log(a - b);\nconsole.log(a * b);\nconsole.log(\"5\" + 2 + 3);\nconsole.log(2 + 3 + \"5\");",
      "steps": [
        {
          "line": 1,
          "vars": [
            [
              "a",
              "\"5\"",
              "string",
              "new"
            ]
          ],
          "logs": [],
          "label": "В кавычках — значит строка, даже если внутри цифра."
        },
        {
          "line": 2,
          "vars": [
            [
              "a",
              "\"5\"",
              "string"
            ],
            [
              "b",
              "2",
              "number",
              "new"
            ]
          ],
          "logs": [],
          "label": "`b` — настоящее число."
        },
        {
          "line": 4,
          "vars": [
            [
              "a",
              "\"5\"",
              "string"
            ],
            [
              "b",
              "2",
              "number"
            ]
          ],
          "logs": [
            [
              "52",
              "string"
            ]
          ],
          "label": "`+` со строкой — склейка. Число превращается в строку: `\"5\" + 2` → `\"52\"`.",
          "term": "concatenation — склейка строк"
        },
        {
          "line": 5,
          "vars": [
            [
              "a",
              "\"5\"",
              "string"
            ],
            [
              "b",
              "2",
              "number"
            ]
          ],
          "logs": [
            [
              "52",
              "string"
            ],
            [
              "3",
              "number"
            ]
          ],
          "label": "Минуса у строк нет, поэтому JS превращает `\"5\"` в число: `\"5\" - 2` → `3`.",
          "term": "type coercion — неявное приведение типов"
        },
        {
          "line": 6,
          "vars": [
            [
              "a",
              "\"5\"",
              "string"
            ],
            [
              "b",
              "2",
              "number"
            ]
          ],
          "logs": [
            [
              "52",
              "string"
            ],
            [
              "3",
              "number"
            ],
            [
              "10",
              "number"
            ]
          ],
          "label": "`*` и `/` тоже работают только с числами → `10`."
        },
        {
          "line": 7,
          "vars": [
            [
              "a",
              "\"5\"",
              "string"
            ],
            [
              "b",
              "2",
              "number"
            ]
          ],
          "logs": [
            [
              "52",
              "string"
            ],
            [
              "3",
              "number"
            ],
            [
              "10",
              "number"
            ],
            [
              "523",
              "string"
            ]
          ],
          "label": "Считаем слева направо: `\"5\" + 2` = `\"52\"`, потом `\"52\" + 3` = `\"523\"`.",
          "term": "left to right — слева направо"
        },
        {
          "line": 8,
          "vars": [
            [
              "a",
              "\"5\"",
              "string"
            ],
            [
              "b",
              "2",
              "number"
            ]
          ],
          "logs": [
            [
              "52",
              "string"
            ],
            [
              "3",
              "number"
            ],
            [
              "10",
              "number"
            ],
            [
              "523",
              "string"
            ],
            [
              "55",
              "string"
            ]
          ],
          "label": "Слева направо: `2 + 3` = `5` (числа!), потом `5 + \"5\"` = `\"55\"`."
        }
      ]
    }
  },

    views: {
      // Без кода: номер телефона и деньги
      life(s, st, h) {
        return LIFE_CSS + '<div class="rf-cols">' + LIFE.map(([i, b, p, code, cls]) => '<div class="rf ' + cls + '"><i>' + i + '</i><b>' + h.esc(b) + '</b><p>' + h.esc(p) + '</p><code>' + h.esc(code) + '</code></div>').join('') + '</div>'
          + '<div class="mem-step">' + h.rich('Цифры бывают текстом, а бывают числом. Что с ними можно делать — склеить или сложить — решает тип.') + h.term('data type — тип данных') + '</div>';
      },
    },

    guess: {
      // угадываем ДО объяснения: у каждой карточки свой вопрос и «почему»; код — не длиннее 4 строк
      types: {
        prompt: 'какой тип?', cols: 2,
        items: [
          ['console.log(typeof "привет");', 'string', 'string', 'Какой тип?', 'Текст в кавычках — строка, `string`.'],
          ['console.log(typeof 42);', 'number', 'number', 'Какой тип?', 'Число без кавычек — `number`.'],
          ['console.log(typeof "42");', 'string', 'string', 'Какой тип?', 'Цифры в кавычках — всё равно строка.'],
          ['let phone;\nconsole.log(phone);', 'undefined', 'undefined', 'Что выведется?', 'Значение не положили — JS сам ставит `undefined`.'],
        ],
      },
      mix: {
        prompt: 'что выведется?', cols: 2,
        items: [
          ['console.log("5" + 2);', '52', 'string', 'Что выведется?', '`+` со строкой склеивает: "5" и "2" — "52".'],
          ['console.log("5" - 2);', '3', 'number', 'Что выведется?', 'Минус делает из строки число: 5 − 2.'],
          ['console.log(2 + 3 + "5");', '55', 'string', 'Что выведется?', 'Слева направо: 2 + 3 = 5, потом 5 + "5" = "55".'],
          ['console.log("abc" * 2);', 'NaN', 'number', 'Что выведется?', 'Из "abc" число не получилось — `NaN`, «не число».'],
        ],
      },
      convert: {
        prompt: 'что выведется?', cols: 2,
        items: [
          ['console.log(Number("42") + 1);', '43', 'number', 'Что выведется?', '`Number` сделал из строки число — теперь складываем.'],
          ['console.log(Number("12px"));', 'NaN', 'number', 'Что выведется?', 'С буквами число не получится — `NaN`.'],
          ['console.log(String(42) + 1);', '421', 'string', 'Что выведется?', '`String` сделал из числа строку — и `+` склеил.'],
          ['console.log(Boolean(""), Boolean("0"));', 'false true', 'boolean', 'Что выведется?', 'Пустая строка — ложь. А "0" — непустая строка, значит `true`.'],
        ],
      },
    },

    slides: [
      { self: "Тема урока — типы данных. Почему `\"5\" + 2` даёт «52», а не 7 — и как этим управлять.\n\nНа обложке — что вы сможете после урока. В конце вернётесь к этому списку и проверите себя.", type: 'cover', section: 'Начало', minutes: 1, notes: 'Главная мысль: у каждого значения есть тип, и от типа зависит результат. Прочитайте 3 пункта «вы сможете».' },
      { self: "Разминка по уроку 1: `const` перезаписать нельзя — будет ошибка TypeError. Если значение будет меняться — `let`.", type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>const</em>', lead: 'Урок 1: заклеенная коробка.', minutes: 2,
        code: 'const price = 100;\nprice = 120;\nconsole.log(price);', question: 'Что произойдёт?', choices: ['Выведется 120', 'Выведется 100', 'Ошибка: const нельзя перезаписать', 'Выведется 0'], correct: 2,
        explain: '`const` — постоянная: положили значение один раз — менять нельзя. Если значение будет меняться — `let`.', notes: 'Голосование с устройств (кнопка на слайде).' },
      { self: "Разминка по уроку 1: в кавычках — просто слово, без кавычек — значение переменной.", type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>кавычки</em>', lead: 'Урок 1: слово или переменная?', minutes: 2,
        code: 'const city = "Ош";\nconsole.log("city", city);', question: 'Что выведется?', choices: ['city Ош', 'Ош Ош', 'city city', 'Ошибка'], correct: 0,
        explain: '`"city"` — текст, `city` — значение переменной. Сегодня кавычки станут ещё важнее: от них зависит тип.', notes: '' },

      // ── без кода
      { self: "Прежде чем писать код — два вида цифр в жизни. Номер телефона — цифры, но складывать номера никто не станет: это текст. Деньги в кошельке складывают: это число.\n\nВ JavaScript так же: `\"0555\"` в кавычках — текст, `100` без кавычек — число.", type: 'life', id: 'life', tag: 'без кода', section: 'Идея', title: 'Номер <em>и деньги</em>', lead: 'Цифры бывают текстом, а бывают числом.', minutes: 2, notes: 'Без кода. Спросите: «сложим два номера телефона — что получится?» Ерунда. А две суммы денег — нормально.' },

      // ── тема 1: типы и typeof
      { self: "Это новое — его ещё не объясняли. Подумайте, какой тип, и только потом откройте карточку — под ответом будет объяснение. Ошибиться не страшно: когда сначала думаешь сам, объяснение запоминается лучше.", type: 'guess', demo: 'types', tag: 'как думаете', section: 'Типы', title: 'Какой <em>тип</em>?', lead: 'Новое: typeof называет тип.', minutes: 2, notes: 'Главное — третья карточка: "42" в кавычках — строка.' },
      { id: 'types', focus: [[7, 7], [8, 8], [3, 5]], self: "У каждого значения есть тип. Сегодня пять простых: строка `string` — текст в кавычках; число `number` — целые, дроби через точку, минус; `boolean` — только `true` или `false`; `undefined` — значения ещё нет; `null` — пусто специально.\n\n`typeof` называет тип: `typeof 42` → `\"number\"`. Цифры в кавычках — строка, с ней нельзя считать как с числом.", type: 'theory', tag: 'тема 1 из 3', section: 'Типы', title: 'У каждого значения <em>есть тип</em>', lead: 'Как номер телефона и деньги: цифры разные по смыслу.', minutes: 3,
        code: 'const name = "Айдай";      // string — текст\nconst age = 15;            // number — число\nconst isStudent = true;    // boolean — да / нет\nlet phone;                 // undefined — ещё не задано\nconst avatar = null;       // null — пусто специально\n\nconsole.log(typeof name);  // string\nconsole.log(typeof "15");  // string\nconsole.log(typeof age);   // number',
        items: [['Как читать', '`typeof name` — «какого типа то, что в name?» → "string".', 'typeof — оператор типа'], ['Строка или число', '`"15"` — строка, `15` — число. Цифры в кавычках — текст.', 'string · number — строка · число'], ['Да, нет, пусто', '`boolean` — `true` / `false`. `undefined` — ещё не задано, `null` — пусто специально.', 'boolean · undefined · null']],
        notes: 'Имена boolean-переменных — вопросом: isOpen, hasDiscount.' },
      { self: "Слева код, справа — переменные и консоль. Нажимайте «Дальше» и до нажатия угадывайте тип.", type: 'run', demo: 'typeof', tag: 'по шагам', section: 'Типы', title: 'typeof — <em>в работе</em>', lead: 'Каждая переменная — свой тип.', minutes: 3, notes: 'Последний шаг — typeof null даёт "object". Это старая ошибка языка, её просто запоминают.' },
      { self: "Проверьте себя: у `null` есть известная ловушка.", type: 'quiz', vote: true, tag: 'проверка', section: 'Типы', title: 'Ловушка <em>null</em>', lead: 'Старая ошибка языка.', minutes: 1,
        code: 'const avatar = null;\nconsole.log(typeof avatar);', question: 'Что выведется?', choices: ['null', 'object', 'undefined', 'string'], correct: 1,
        explain: '`typeof null` — `"object"`. Это ошибка самого JavaScript из 1995 года, её не исправили. Просто запомните.', notes: '' },
      { self: "Откройте VS Code и напишите сами. Слева данные — перепишите их в script.js. Справа: что сделать и заготовка, где вместо ___ впишите своё. Сверьте консоль с «Проверкой», только потом откройте решение.", type: 'try', tag: 'заполните пропуски', section: 'Типы', title: 'Типы <em>товара</em>', lead: 'Что написать перед переменной?', minutes: 2,
        code: 'const price = "250";\nconst count = 3;\nconst inStock = true;', task: 'Выведите тип каждой переменной.',
        how: 'console.log(___ price);\nconsole.log(typeof ___);\nconsole.log(typeof inStock);', answer: 'console.log(typeof price);\nconsole.log(typeof count);\nconsole.log(typeof inStock);', expect: ['string', 'number', 'boolean'],
        lines: [['typeof price', '"250" в кавычках — строка.'], ['typeof count', '3 без кавычек — число.'], ['typeof inStock', 'true — да / нет.']], notes: 'Спросите: «цена — строка. Чем это опасно?» → следующая тема.' },

      // ── тема 2: смешиваем
      { self: "Новое: что будет, если смешать строку и число. Подумайте, что выведется, и только потом откройте карточку.", type: 'guess', demo: 'mix', tag: 'как думаете', section: 'Смешиваем', title: 'Склеит <em>или сложит</em>?', lead: 'Новое: + со строкой и без.', minutes: 2, notes: 'Третья карточка — слева направо.' },
      { id: 'mix', focus: [[1, 1], [2, 4], [6, 6]], self: "Если хоть с одной стороны `+` стоит строка — `+` склеивает: `\"5\" + 2` → `\"52\"`.\n\nМинус, умножение и деление строки не склеивают — они пытаются сделать числа: `\"5\" - 2` → `3`. Не получилось — `NaN`, «не число».\n\nСчитают слева направо: `2 + 3 + \"5\"` — сначала 5, потом склейка «55». Не надейтесь на автопревращение — превращайте сами (тема 3).", type: 'theory', tag: 'тема 2 из 3', section: 'Смешиваем', title: '+ склеивает, <em>остальные считают</em>', lead: 'Как номер и деньги: смешали — получили странное.', minutes: 3,
        code: 'console.log("5" + 2);       // 52  — + со строкой склеивает\nconsole.log("5" - 2);       // 3   — минус делает число\nconsole.log("5" * "2");     // 10\nconsole.log("abc" - 1);     // NaN — не получилось\n\nconsole.log(2 + 3 + "5");   // 55  — слева направо',
        items: [['Как читать', '`"5" + 2` — «склей "5" и 2» → "52".', 'concatenation — склейка'], ['- * / считают', 'Превращают строки в числа. Не получилось — `NaN`.', 'type coercion — неявное приведение'], ['Слева направо', '2 + 3 = 5 (числа), потом 5 + "5" — склейка.', 'order — порядок']],
        notes: 'NaN — «Not a Number». При этом typeof NaN — "number". Ещё одна странность.' },
      { self: "Слева код, справа — переменные и консоль. Нажимайте «Дальше» и до нажатия угадывайте: склеит или сложит?", type: 'run', demo: 'coercion', tag: 'по шагам', section: 'Смешиваем', title: 'Строка + число = <em>?</em>', lead: 'Где склейка, а где счёт.', minutes: 3, notes: 'Перед каждым шагом — голосование руками: «склеит или сложит?».' },
      { self: "Проверьте себя: покупатель ввёл количество в поле на сайте — из формы всё приходит строкой.", type: 'quiz', vote: true, tag: 'проверка', section: 'Смешиваем', title: 'Цена <em>из формы</em>', lead: 'Покупатель ввёл в поле «10».', minutes: 1,
        code: 'const qty = "10";   // из поля ввода\nconsole.log(qty + 5);', question: 'Что выведется?', choices: ['15', '105', 'NaN', 'Ошибка'], correct: 1,
        explain: '`"10" + 5` — склейка, «105». Данные из форм — строки. Нужно `Number(qty) + 5` (тема 3).', notes: '' },
      { self: "Откройте VS Code и напишите сами: перепишите данные, заполните заготовку и сверьте консоль с «Проверкой».", type: 'try', tag: 'заполните пропуски', section: 'Смешиваем', title: 'Где <em>склейка</em>?', lead: 'Какой знак склеит, а какой посчитает?', minutes: 2,
        code: 'const a = "10";\nconst b = 5;', task: 'Выведите `a + b`, `a - b` и `a * b` — посмотрите, где получится склейка.',
        how: 'console.log(a ___ b);\nconsole.log(a - b);\nconsole.log(a * ___);', answer: 'console.log(a + b);\nconsole.log(a - b);\nconsole.log(a * b);', expect: ['105', '5', '50'],
        lines: [['a + b', 'строка с + — склейка «105».'], ['a - b', 'минус посчитал: 5.'], ['a * b', 'умножение посчитало: 50.']], notes: 'Спросите: «как получить 15 из a + b?» → следующая тема: Number(a).' },

      // ── тема 3: превращаем сами
      { self: "Новое: превращаем тип сами. Подумайте, что выведется, и только потом откройте карточку.", type: 'guess', demo: 'convert', tag: 'как думаете', section: 'Превращаем', title: 'Что <em>получится</em>?', lead: 'Новое: Number, String, Boolean.', minutes: 2, notes: 'Последняя карточка: "0" — непустая строка, значит true.' },
      { id: 'convert', focus: [[1, 1], [4, 4], [8, 10]], self: "Не надеемся на автопревращение — превращаем сами.\n\n`Number(x)` делает число: `Number(\"42\")` → 42. С буквами не получится — `NaN`, пустая строка — 0. `String(x)` делает строку. `Boolean(x)` — «да или нет»: ложь только у `0`, `\"\"`, `null`, `undefined`, `NaN` и `false`. Всё остальное — `true`.\n\nДанные из форм на сайте всегда строки: прежде чем считать — `Number()`.", type: 'theory', tag: 'тема 3 из 3', section: 'Превращаем', title: 'Number, String, <em>Boolean</em>', lead: 'Как кассир: переписал номер чека в сумму — теперь считает.', minutes: 3,
        code: 'console.log(Number("42"));       // 42\nconsole.log(Number("3.5"));      // 3.5\nconsole.log(Number(""));         // 0\nconsole.log(Number("12px"));     // NaN\n\nconsole.log(String(42) + 1);     // 421\n\nconsole.log(Boolean(0));         // false\nconsole.log(Boolean("привет"));  // true\nconsole.log(Boolean("0"));       // true',
        items: [['Как читать', '`Number("42")` — «сделай из строки "42" число 42».', 'type conversion — приведение типа'], ['Не получилось', 'С буквами — `NaN`. Пустая строка — 0.', 'NaN — не число'], ['Boolean', 'Ложь только у 0, "", null, undefined, NaN, false. Остальное — true.', 'falsy / truthy — ложные / истинные']],
        notes: 'Boolean пригодится в уроке 5 (условия): if сам делает такое превращение.' },
      { self: "Проверьте себя: в строке есть буквы.", type: 'quiz', vote: true, tag: 'проверка', section: 'Превращаем', title: 'Число <em>с буквами</em>', lead: 'Ширина из CSS: «12px».', minutes: 1,
        code: 'const width = "12px";\nconsole.log(Number(width));', question: 'Что выведется?', choices: ['12', 'NaN', '"12px"', '0'], correct: 1,
        explain: '`Number` превращает только строку из одних цифр. «12px» — с буквами, поэтому `NaN`.', notes: '' },
      { self: "Откройте VS Code и напишите сами: перепишите данные, заполните заготовку и сверьте консоль с «Проверкой».", type: 'try', tag: 'заполните пропуски', section: 'Превращаем', title: 'Итог <em>с доставкой</em>', lead: 'Что сделать с ценой из формы?', minutes: 2,
        code: 'const price = "250";   // из формы — строка\nconst delivery = 100;', task: 'Посчитайте сумму с доставкой — 350, а не «250100». Выведите «Итого: 350 сом» склейкой.',
        how: 'const total = ___(price) + delivery;\nconsole.log("Итого: " + ___ + " сом");', answer: 'const total = Number(price) + delivery;\nconsole.log("Итого: " + total + " сом");', expect: ['Итого: 350 сом'],
        lines: [['Number(price)', '"250" → 250.'], ['+ delivery', 'теперь сложение: 350.'], ['"Итого: " + total', 'а тут склейка нужна — получаем фразу.']], notes: 'Спросите: «что будет без Number?» → «Итого: 250100 сом».' },

      { id: 'debug', self: "Шесть типичных ошибок с типами. Прочитайте, что хотели и что получилось, и ответьте на вопрос до того, как откроете исправление.", type: 'bugs', tag: 'отладка', section: 'Ошибки', title: 'Почему <em>не так</em>?', lead: 'Сначала причина — словами. Потом исправление.', minutes: 4, notes: 'Требуйте называть причину словами.' },
      { self: "В классе этот код пишет преподаватель на экране, а группа подсказывает. Сделайте его сами.\n\nСкачайте ZIP, распакуйте и откройте папку в VS Code, а `index.html` — в браузере. Консоль: F12 → Console. Задание — комментариями в `script.js`, код пишите под каждым шагом. «Как:» — заготовка: вместо ___ впишите своё.\n\nПосле каждого шага: Ctrl+S → F5 → сверьте консоль с «Проверкой».", type: 'practice', practice: 'joint', tag: 'вместе', section: 'Практика', title: 'Анкета <em>ученика</em>', lead: 'Пишет преподаватель, вы подсказываете: какой тип, склеит или сложит.', minutes: 28, notes: 'Пишете вы, группа подсказывает. Сценарий — teacher/JOINT-GUIDE.md.' },
      { self: "Проверьте себя: это те же пункты, что были на обложке. Получится сделать каждый без подсказки? Если не уверены — нажмите «К слайду» и вернитесь к теме.\n\nПотом пройдите тест урока — так преподаватель увидит, что тема закрыта. Дальше — самостоятельная работа и домашнее задание.", type: 'end', section: 'Итог', minutes: 3, notes: 'Пусть каждый про себя ответит на 3 пункта. Потом тест урока. Домашка: чек в кафе.' },
      { self: "Весь урок на одном экране. Если какая-то строка непонятна — вернитесь к слайду с этой темой (кнопка «Слайды» внизу справа или клавиша G).", type: 'summary', part: 'concepts', tag: 'шпаргалка', section: 'Итог', title: 'Весь урок <em>на одном экране</em>', lead: 'Сфотографируйте или скачайте — она есть в архиве.', minutes: 1, notes: 'Не читайте — покажите и скажите, что она есть в архиве (SUMMARY.md).' },
      { self: "Самостоятельная практика: карточка товара. Те же приёмы на другой странице. Перед каждым шагом спросите себя: это строка или число? склеится или сложится?\n\nПодсказка «Как:» есть только в первых шагах — дальше пишите сами.", type: 'practice', practice: 'solo', tag: 'сами', section: 'Практика', title: 'Карточка <em>товара</em>', lead: 'Цена, количество, наличие — с правильными типами.', minutes: 17, notes: 'Спрашивайте: «это строка или число?».' },
    ],

    bugs: [
    {
      "title": "Возраст склеился", "problem": "Хотели узнать возраст через год — 16, а в консоли 151.", "ask": "Почему вместо сложения получилась склейка?", "task": "Через год — 16.", "got": "В консоли 151.",
      "bad": "let age = \"15\";\nconsole.log(age + 1);\n// 151",
      "good": "let age = Number(\"15\");\nconsole.log(age + 1);\n// 16",
      "why": "В кавычках — строка, и `+` её склеивает. Сначала превращаем: `Number(\"15\")`."
    },
    {
      "title": "Слова слиплись", "problem": "Хотели «Привет, Айдай», а вывелось «Привет,Айдай» — без пробела.", "ask": "Откуда должен взяться пробел?", "task": "«Привет, Айдай».", "got": "«Привет,Айдай» — без пробела.",
      "bad": "const name = \"Айдай\";\nconsole.log(\"Привет,\" + name);\n// Привет,Айдай",
      "good": "const name = \"Айдай\";\nconsole.log(\"Привет, \" + name);\n// Привет, Айдай",
      "why": "Склейка не добавляет пробел — ставим его сами внутри кавычек."
    },
    {
      "title": "NaN вместо цены", "problem": "Хотели цену числом 250, а получили NaN.", "ask": "Почему Number не смог превратить строку?", "task": "Цена числом: 250.", "got": "NaN.",
      "bad": "const price = Number(\"250 сом\");\nconsole.log(price);\n// NaN",
      "good": "const price = Number(\"250\");\nconsole.log(price);\n// 250",
      "why": "`Number` работает, только если вся строка — число. Лишние буквы → `NaN`."
    },
    {
      "title": "Код не запускается", "problem": "Хотели положить «Бишкек» в переменную, а код не запустился: SyntaxError.", "ask": "Что не так с кавычками?", "task": "Город «Бишкек» в переменной.", "got": "SyntaxError — код не запустился.",
      "bad": "const city = \"Бишкек';",
      "good": "const city = \"Бишкек\";",
      "why": "Открыли двойной кавычкой — закрываем двойной. Иначе SyntaxError: строка не закрыта."
    },
    {
      "title": "Рейтинг не тот", "problem": "Хотели рейтинг 4.8, а код не запустился: SyntaxError.", "ask": "Как в JS пишут дробные числа?", "task": "Рейтинг 4.8.", "got": "SyntaxError — код не запустился.",
      "bad": "const rating = 4,8;",
      "good": "const rating = 4.8;",
      "why": "Дробная часть — через точку. Запятая в JS разделяет значения → SyntaxError."
    },
    {
      "title": "Тип «undefined»", "problem": "Переменная total есть, а typeof показывает \"undefined\".", "ask": "Что не так в имени?", "task": "Узнать тип суммы: number.", "got": "Вывелось \"undefined\", хотя total есть.",
      "lint": { "allow": ["totl"] },
      "bad": "let total = 100;\nconsole.log(typeof totl);\n// \"undefined\"",
      "good": "let total = 100;\nconsole.log(typeof total);\n// \"number\"",
      "why": "`typeof` не ругается на опечатку в имени — просто вернёт `\"undefined\"`. Проверьте имя переменной."
    }
  ],

    practice: {
    "joint": {
      "title": "Анкета ученика",
      "files": "index.html · script.js",
      "tasks": [
        [
          "Переменные",
          "const firstName = …",
          "урок 1: let / const"
        ],
        [
          "Типы всех",
          "typeof firstName",
          "НОВОЕ: typeof"
        ],
        [
          "Склейка",
          "firstName + \", \" + age",
          "НОВОЕ: + со строкой"
        ],
        [
          "Данные из формы",
          "Number(ageFromForm)",
          "НОВОЕ: Number()"
        ],
        [
          "Плохой ввод",
          "Number(\"15 лет\")",
          "НОВОЕ: NaN"
        ],
        [
          "Число в строку",
          "String(age)",
          "НОВОЕ: String()"
        ],
        [
          "Да или нет",
          "Boolean(\"\")",
          "НОВОЕ: falsy"
        ],
        [
          "Итог",
          "age + 1",
          "всё вместе"
        ]
      ]
    },
    "solo": {
      "title": "Карточка товара",
      "files": "index.html · script.js",
      "tasks": [
        [
          "Переменные",
          "const productName = …",
          "как в анкете"
        ],
        [
          "Типы всех",
          "typeof priceText",
          "как в анкете"
        ],
        [
          "Ошибка склейки",
          "priceText + countText",
          "что получилось?"
        ],
        [
          "Превращаем",
          "Number(priceText)",
          "как в анкете"
        ],
        [
          "Сумма",
          "price * count",
          "number * number"
        ],
        [
          "Плохая цена",
          "Number(\"1500 сом\")",
          "NaN"
        ],
        [
          "Да или нет",
          "Boolean(discount)",
          "falsy"
        ],
        [
          "Итог",
          "\"Итого: \" + total",
          "склейка"
        ]
      ]
    }
  },

    glossary: [
    [
      "Тип данных",
      "data type",
      "«тип»",
      "typeof 42"
    ],
    [
      "Примитив",
      "primitive",
      "«простой тип»",
      "\"текст\", 7, true"
    ],
    [
      "Строка",
      "string",
      "«стринга», «строка»",
      "\"Айдай\""
    ],
    [
      "Число",
      "number",
      "«намбер», «число»",
      "4.8"
    ],
    [
      "Логический тип",
      "boolean",
      "«булеан», «буль»",
      "true"
    ],
    [
      "Не определено",
      "undefined",
      "«андефайнд»",
      "let phone;"
    ],
    [
      "Пустое значение",
      "null",
      "«нал»",
      "let avatar = null;"
    ],
    [
      "Оператор typeof",
      "typeof",
      "«тайпоф»",
      "typeof \"15\""
    ],
    [
      "Склейка строк",
      "concatenation",
      "«конкатенация»",
      "\"a\" + \"b\""
    ],
    [
      "Неявное приведение",
      "type coercion",
      "«само привелось»",
      "\"5\" - 2"
    ],
    [
      "Явное приведение",
      "type conversion",
      "«привести к числу»",
      "Number(\"42\")"
    ],
    [
      "Не число",
      "NaN",
      "«нан»",
      "Number(\"abc\")"
    ],
    [
      "Ложные значения",
      "falsy",
      "«фолси»",
      "Boolean(0)"
    ],
    [
      "Литерал",
      "literal",
      "«значение прямо в коде»",
      "\"Бишкек\""
    ]
  ],

    summary: [
    [
      "Пять типов",
      "primitives",
      [
        "`string` — текст в кавычках: `\"Айдай\"`.",
        "`number` — любые числа: `15`, `4.8`, `-5`.",
        "`boolean` — `true` / `false`. `undefined` — не задано. `null` — пусто специально."
      ]
    ],
    [
      "typeof",
      "operator",
      [
        "`typeof x` — тип значения строкой.",
        "`typeof \"15\"` → `\"string\"`, `typeof 15` → `\"number\"`.",
        "Ловушка: `typeof null` → `\"object\"`."
      ]
    ],
    [
      "Строки",
      "string",
      [
        "Кавычки любые, но одинаковые с двух сторон.",
        "Цифры в кавычках — строка: `\"15\"`.",
        "Склейка: `\"Привет, \" + name` — пробелы ставим сами."
      ]
    ],
    [
      "Числа",
      "number",
      [
        "Дробь — через точку: `4.8`.",
        "`NaN` — «не число», но тип `number`.",
        "`0.1 + 0.2` — не ровно `0.3`."
      ]
    ],
    [
      "Само приводится",
      "coercion",
      [
        "`+` со строкой склеивает: `\"5\" + 2` → `\"52\"`.",
        "`-` `*` `/` делают числа: `\"5\" - 2` → `3`.",
        "Считается слева направо: `2 + 3 + \"5\"` → `\"55\"`."
      ]
    ],
    [
      "Приводим сами",
      "conversion",
      [
        "`Number(\"42\")` → `42`, не вышло → `NaN`.",
        "`String(42)` → `\"42\"`.",
        "`Boolean(x)`: ложь у `0` `\"\"` `null` `undefined` `NaN` `false`."
      ]
    ]
  ],
    exceptions: [
    "`\"15\"` — строка, а не число. Данные из форм всегда приходят строками.",
    "`\"10\" + 5` → `\"105\"`. Сначала `Number()`, потом складываем.",
    "`typeof null` → `\"object\"` — историческая ошибка JS.",
    "`typeof NaN` → `\"number\"`. «Не число» — числового типа.",
    "`Number(\"\")` → `0`, а `Number(\"abc\")` → `NaN`.",
    "`Number(\"  7  \")` → `7` — пробелы по краям не мешают. `Number(\"12px\")` → `NaN`.",
    "`Number(null)` → `0`, а `Number(undefined)` → `NaN`.",
    "`Boolean(\"0\")` и `Boolean(\"false\")` → `true`: непустая строка всегда истина.",
    "Дробь — через точку: `4.8`. `4,8` — ошибка.",
    "`typeof` с опечаткой в имени не ругается — вернёт `\"undefined\"`."
  ],
  };
})();
