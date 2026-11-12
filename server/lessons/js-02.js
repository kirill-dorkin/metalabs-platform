/* JavaScript #2. Типы данных — перенос урока из 16-js-02 в движок курса */
(() => {
  const CONVERT = ["\"42\"","\"3.5\"","\"\"","\"  7  \"","\"12px\"","\"abc\"","0","1","true","false","null","undefined"];
  const VALUES = ["42", "3.5", "", "  7  ", "12px", "abc", 0, 1, true, false, null, undefined];
  const repr = (v) => (typeof v === 'string' ? '"' + v + '"' : Number.isNaN(v) ? 'NaN' : String(v));
  const tname = (v) => (v === null ? 'null' : Number.isNaN(v) ? 'number' : typeof v);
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
      sub: 'Типы данных: почему JS склеивает, а не складывает — и как это контролировать.',
      pills: ['string', 'number', 'boolean', 'undefined · null', 'typeof', 'Number()'],
      console: [['typeof "15"', '"string"', 'string'], ['"5" + 2', '"52"', 'string'], ['"5" - 2', '3', 'number'], ['Number("42")', '42', 'number']],
      input: 'const age = Number("15");',
    },
    end: {
      h1: 'Тип решает —<br><em>склеить или сложить.</em>',
      p: 'У каждого значения есть тип: string, number, boolean, undefined, null. typeof называет тип. + со строкой склеивает, остальные операторы делают числа. Данные из форм — строки, поэтому сначала Number(), потом считаем.',
      tags: ['typeof x', '"5" + 2 → "52"', '"5" - 2 → 3', 'Number("42")', 'String(42)', 'Boolean(0)'],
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

    lab: {
      main: {
        var: 'x',
        picks: CONVERT.map((l, i) => [l, i]),
        rows: [
          ['typeof x', (i) => ['"' + typeof VALUES[i] + '"', 'string', 'тип значения']],
          ['Number(x)', (i) => { const r = Number(VALUES[i]); return [repr(r), 'number', Number.isNaN(r) ? 'не получилось → NaN' : 'в число']; }],
          ['String(x)', (i) => [repr(String(VALUES[i])), 'string', 'в строку']],
          ['Boolean(x)', (i) => { const r = Boolean(VALUES[i]); return [String(r), 'boolean', r ? 'истинное (truthy)' : 'ложное (falsy)']; }],
        ],
      },
    },

    guess: {
    "main": {
      "prompt": "тип?",
      "cols": 6,
      "items": [
        [
          "\"привет\"",
          "\"string\"",
          "string"
        ],
        [
          "42",
          "\"number\"",
          "number"
        ],
        [
          "\"42\"",
          "\"string\"",
          "string"
        ],
        [
          "true",
          "\"boolean\"",
          "boolean"
        ],
        [
          "\"false\"",
          "\"string\"",
          "string"
        ],
        [
          "3.14",
          "\"number\"",
          "number"
        ],
        [
          "undefined",
          "\"undefined\"",
          "undefined"
        ],
        [
          "null",
          "\"object\" ⚠",
          "null"
        ],
        [
          "\"\"",
          "\"string\"",
          "string"
        ],
        [
          "-7",
          "\"number\"",
          "number"
        ],
        [
          "NaN",
          "\"number\"",
          "number"
        ],
        [
          "false",
          "\"boolean\"",
          "boolean"
        ]
      ]
    }
  },

    slides: [
    {
      "type": "cover",
      "section": "Начало",
      "minutes": 1,
      "notes": "Урок 2. Главная мысль: у каждого значения есть тип, и от типа зависит результат. \"5\" + 2 — это \"52\", а не 7. План на 90 минут: 5 — разминка, 40 — теория с демо, 25 — вместе, 15 — сами, 5 — шпаргалка."
    },
    {
      "type": "quiz",
      "section": "Разминка",
      "title": "Вспомним <em>const</em>",
      "lead": "Прошлый урок. Сначала ответ вслух, потом кнопка.",
      "minutes": 2,
      "code": "const price = 100;\nprice = 120;\nconsole.log(price);",
      "question": "Что произойдёт?",
      "choices": [
        "Выведется 120",
        "Выведется 100",
        "Ошибка: const нельзя переприсвоить",
        "Выведется 0"
      ],
      "correct": 2,
      "explain": "`const` — постоянная: положили значение один раз — менять нельзя. Будет TypeError. Если значение будет меняться — `let`.",
      "notes": "Повторите: let — можно менять, const — нельзя. Имена: camelCase, без пробелов, не с цифры.",
      "tag": "разминка"
    },
    {
      "type": "theory",
      "section": "Что такое тип",
      "title": "У каждого значения есть <em>тип</em>",
      "lead": "Тип — это вид значения. От него зависит, что с ним можно делать.",
      "minutes": 3,
      "code": "// у каждого значения есть тип\n\"Привет\"     // string — текст\n42           // number — число\n3.14         // number — тоже число\ntrue         // boolean — да / нет\nundefined    // значения ещё нет\nnull         // значение пустое",
      "items": [
        [
          "Тип = вид значения",
          "Числа складываем, строки склеиваем. Если перепутать тип — получим странный результат.",
          "data type — тип данных"
        ],
        [
          "Примитивы",
          "Пять простых типов: `string`, `number`, `boolean`, `undefined`, `null`. Сегодня — только они.",
          "primitive — примитив"
        ],
        [
          "typeof",
          "Оператор, который называет тип: `typeof 42` → `\"number\"`.",
          "typeof — оператор типа"
        ]
      ],
      "notes": "Пример из жизни: «15» в анкете и 15 на калькуляторе — выглядят одинаково, но с первым нельзя считать. Ещё есть bigint, symbol и object — объекты пройдём на уроке 10.",
      "tag": "зачем"
    },
    {
      "type": "cards",
      "section": "Что такое тип",
      "title": "Пять <em>простых типов</em>",
      "lead": "Всё, с чем сегодня работаем. Запомните, как выглядит каждый.",
      "minutes": 3,
      "notes": "Пройдитесь по карточкам слева направо. На каждой спросите: «как отличить в коде?» — по кавычкам, по цифрам, по true/false.",
      "tag": "пять типов",
      "cards": [
        [
          "string",
          "Строка",
          "\"Привет\" · 'Бишкек' · \"15\" · \"\"",
          "Текст. Всегда в кавычках.",
          "typeof → `\"string\"`",
          "#7fd07f"
        ],
        [
          "number",
          "Число",
          "42 · 4.8 · -5 · 0",
          "Любые числа. Дробь через точку.",
          "typeof → `\"number\"`",
          "#6cc6ff"
        ],
        [
          "boolean",
          "Логический",
          "true · false",
          "Да или нет. Ровно два значения.",
          "typeof → `\"boolean\"`",
          "#c792ea"
        ],
        [
          "undefined",
          "Не задано",
          "let phone;",
          "Значения ещё нет. Ставит сам JS.",
          "typeof → `\"undefined\"`",
          "#9ca3af"
        ],
        [
          "null",
          "Пусто",
          "null",
          "Значения нет специально. Ставим мы сами. У typeof тут ловушка — разберём ниже.",
          "typeof → `\"object\"` ⚠",
          "#ff8a96"
        ]
      ]
    },
    {
      "type": "theory",
      "section": "Строки",
      "title": "Строка — это <em>текст в кавычках</em>",
      "lead": "Кавычки — главный признак строки.",
      "minutes": 3,
      "code": "const name = \"Айдай\";\nconst city = 'Бишкек';\nconst age = \"15\";      // это строка!\nconst empty = \"\";       // пустая строка\n\nconsole.log(name + \" из \" + city);\n// Айдай из Бишкек",
      "items": [
        [
          "Кавычки",
          "Двойные или одинарные — обе дают строку. Главное — одинаковые с двух сторон.",
          "string literal — строковый литерал"
        ],
        [
          "Цифры в кавычках",
          "`\"15\"` — строка, а не число. Считать с ней как с числом нельзя.",
          "string ≠ number"
        ],
        [
          "Склейка +",
          "`\"Айдай\" + \" из \" + city` — одна строка. Пробелы ставим сами.",
          "concatenation — конкатенация"
        ]
      ],
      "notes": "Обратные кавычки (шаблонные строки) подробно — на уроке 7. Сейчас достаточно знать, что это тоже строка.",
      "tag": "string"
    },
    {
      "type": "theory",
      "section": "Числа",
      "title": "Число — <em>одно на всё</em>",
      "lead": "Целые, дробные, отрицательные — один тип number.",
      "minutes": 3,
      "code": "const price = 250;\nconst rating = 4.8;     // дробь — через точку\nconst temp = -5;\n\nconsole.log(price * 2);   // 500\nconsole.log(0.1 + 0.2);   // 0.30000000000000004\nconsole.log(\"abc\" * 2);   // NaN",
      "items": [
        [
          "Один тип",
          "Целые, дробные, минус — всё `number`. Дробь через точку: `4.8`.",
          "number — число"
        ],
        [
          "NaN",
          "«Не число» — результат неудачной математики. Тип у него — `number`.",
          "NaN — не число"
        ],
        [
          "Точность",
          "`0.1 + 0.2` — не ровно 0.3. Деньги считаем в целых (тыйынах).",
          "floating point — плавающая точка"
        ]
      ],
      "notes": "Infinity можно упомянуть: 10 / 0 → Infinity, тоже number. Не углубляйтесь.",
      "tag": "number"
    },
    {
      "type": "quiz",
      "section": "Числа",
      "title": "Какой <em>тип</em>?",
      "lead": "Посмотрите на кавычки.",
      "minutes": 1,
      "code": "console.log(typeof \"42\");",
      "question": "Что выведется?",
      "choices": [
        "\"number\"",
        "\"string\"",
        "42",
        "\"text\""
      ],
      "correct": 1,
      "explain": "`\"42\"` в кавычках — значит строка. `typeof` вернёт `\"string\"`. Цифры внутри ничего не меняют.",
      "notes": "",
      "tag": "проверка"
    },
    {
      "type": "theory",
      "section": "boolean, undefined, null",
      "title": "<em>boolean</em>, <em>undefined</em> и <em>null</em>",
      "lead": "Три типа с маленьким набором значений.",
      "minutes": 3,
      "code": "const isOpen = true;\nconst hasDiscount = false;\nlet phone;            // undefined\nlet avatar = null;    // пусто специально\n\nconsole.log(isOpen);   // true\nconsole.log(phone);    // undefined\nconsole.log(avatar);   // null",
      "items": [
        [
          "boolean",
          "Только два значения: `true` и `false`. Имена — вопросом: `isOpen`, `hasDiscount`.",
          "boolean — логический тип"
        ],
        [
          "undefined",
          "«Ещё не задано». JS сам ставит его переменной без значения.",
          "undefined — не определено"
        ],
        [
          "null",
          "«Пусто — и это специально». Его кладём мы сами.",
          "null — пустое значение"
        ]
      ],
      "notes": "Аналогия: undefined — анкету ещё не заполняли; null — заполнили и поставили прочерк.",
      "tag": "да · нет · пусто"
    },
    {
      "type": "run",
      "demo": "typeof",
      "section": "typeof",
      "title": "<em>typeof</em> — по шагам",
      "lead": "Слева код, справа — что лежит в переменных и что в консоли.",
      "minutes": 4,
      "notes": "Перед каждым шагом спрашивайте: «какой будет тип?» На последнем шаге — ловушка typeof null. Её любят спрашивать на собеседованиях.",
      "tag": "typeof"
    },
    {
      "type": "guess",
      "section": "typeof",
      "title": "Угадай <em>тип</em>",
      "lead": "Ученик называет тип — кликните по карточке, чтобы проверить.",
      "minutes": 3,
      "notes": "Вызывайте по одному. Самые коварные: \"42\", \"false\", \"\", NaN, null.",
      "tag": "игра"
    },
    {
      "type": "quiz",
      "section": "typeof",
      "title": "Ловушка <em>null</em>",
      "lead": "Вспомните последний шаг демо.",
      "minutes": 1,
      "code": "let city = null;\nconsole.log(typeof city);",
      "question": "Что выведется?",
      "choices": [
        "\"null\"",
        "\"undefined\"",
        "\"object\"",
        "Ошибка"
      ],
      "correct": 2,
      "explain": "`typeof null` → `\"object\"` — историческая ошибка JS. Сам `null` — отдельный простой тип.",
      "notes": "",
      "tag": "проверка"
    },
    {
      "type": "run",
      "demo": "coercion",
      "section": "Приведение типов",
      "title": "Строка <em>+</em> число = ?",
      "lead": "Что делает JS, когда в выражении разные типы.",
      "minutes": 4,
      "notes": "Главный момент урока. Обратите внимание на консоль: в браузере числа выводятся цветом, а строки — обычным текстом. Так в консоли можно отличить \"52\" от 52.",
      "tag": "смешиваем"
    },
    {
      "type": "theory",
      "section": "Приведение типов",
      "title": "<em>+</em> склеивает, остальные <em>считают</em>",
      "lead": "Два правила неявного приведения — запомните их.",
      "minutes": 2,
      "code": "\"5\" + 2       // \"52\"  — + со строкой склеивает\n\"5\" - 2       // 3     — минус делает число\n\"5\" * \"2\"     // 10\n\"abc\" - 1     // NaN   — не получилось\ntrue + 1      // 2     — true = 1, false = 0\n2 + 3 + \"5\"   // \"55\"  — слева направо: 5 + \"5\"",
      "items": [
        [
          "+ любит строки",
          "Если хоть с одной стороны строка — `+` склеивает.",
          "concatenation — склейка"
        ],
        [
          "- * / любят числа",
          "Превращают строки в числа. Не получилось — `NaN`.",
          "type coercion — неявное приведение"
        ],
        [
          "Совет",
          "Не надейтесь на автопревращение. Превращайте типы сами — следующий слайд.",
          "explicit — явно"
        ]
      ],
      "notes": "Это неявное приведение (coercion). Оно источник багов: данные из форм всегда приходят строками.",
      "tag": "правила"
    },
    {
      "type": "quiz",
      "section": "Приведение типов",
      "title": "Цена из <em>формы</em>",
      "lead": "Покупатель ввёл в поле «10», мы прибавили доставку 5.",
      "minutes": 1,
      "code": "const fromForm = \"10\";\nconsole.log(fromForm + 5);",
      "question": "Что выведется?",
      "choices": [
        "15",
        "105",
        "Ошибка",
        "NaN"
      ],
      "correct": 1,
      "explain": "`\"10\"` — строка, `+` склеивает → `\"105\"`. Нужно `Number(fromForm) + 5` → `15`.",
      "notes": "Реальный баг интернет-магазинов: доставка 5 сом превращает 10 в 105.",
      "tag": "проверка"
    },
    {
      "type": "theory",
      "section": "Приведение типов",
      "title": "<em>Number</em>, <em>String</em>, <em>Boolean</em>",
      "lead": "Явное приведение: сами говорим, какой тип нужен.",
      "minutes": 3,
      "code": "Number(\"42\")       // 42\nNumber(\"3.5\")      // 3.5\nNumber(\"\")         // 0\nNumber(\"12px\")     // NaN\n\nString(42)         // \"42\"\n\nBoolean(0)         // false\nBoolean(\"привет\")  // true\nBoolean(\"0\")       // true  — непустая строка",
      "items": [
        [
          "Number(x)",
          "Делает число. Не получилось — `NaN`. Пустая строка → `0`.",
          "type conversion — приведение типов"
        ],
        [
          "String(x)",
          "Делает строку из чего угодно: `String(42)` → `\"42\"`.",
          "String() — в строку"
        ],
        [
          "Boolean(x)",
          "Ложь только у: `0`, `\"\"`, `null`, `undefined`, `NaN`, `false`. Всё остальное — `true`.",
          "falsy / truthy — ложные / истинные"
        ]
      ],
      "notes": "Список falsy пригодится на уроке 4 (условия). Пусть выпишут его в тетрадь.",
      "tag": "превращаем сами"
    },
    {
      "type": "lab",
      "section": "Приведение типов",
      "title": "Лаборатория <em>приведения</em>",
      "lead": "Выберите значение — увидите, во что его превращает каждая функция.",
      "minutes": 3,
      "notes": "Сначала спросите группу, потом кликайте. Самые интересные: \"\", \"  7  \" (пробелы обрезаются), \"12px\", null (Number(null) = 0!), undefined (NaN).",
      "tag": "лаборатория"
    },
    {
      "type": "quiz",
      "section": "Приведение типов",
      "title": "Число <em>с буквами</em>",
      "lead": "Number строгий.",
      "minutes": 1,
      "code": "const price = Number(\"250 сом\");\nconsole.log(price);",
      "question": "Что выведется?",
      "choices": [
        "250",
        "NaN",
        "\"250 сом\"",
        "0"
      ],
      "correct": 1,
      "explain": "`Number` превращает строку, только если она целиком — число. Лишние буквы → `NaN`.",
      "notes": "",
      "tag": "проверка"
    },
    {
      "type": "bugs",
      "section": "Ошибки",
      "title": "Почему <em>не так</em>?",
      "lead": "Сначала группа объясняет причину. Потом откройте исправление.",
      "minutes": 4,
      "notes": "Эти ошибки будут на практике у каждого. Требуйте назвать тип: «здесь строка, а нужно число».",
      "tag": "отладка"
    },
    {
      "type": "practice",
      "practice": "joint",
      "section": "Практика",
      "title": "Вместе: <em>анкета ученика</em>",
      "lead": "С нуля по ТЗ: переменные (урок 1), потом типы, typeof и приведение.",
      "minutes": 25,
      "notes": "Подробный сценарий — teacher/JOINT-GUIDE.md. VS Code слева, браузер с консолью (F12) справа. После каждого шага: Ctrl+S → F5 → сверить с «Проверкой».",
      "tag": "вместе"
    },
    {
      "type": "practice",
      "practice": "solo",
      "section": "Практика",
      "title": "Самостоятельно: <em>карточка товара</em>",
      "lead": "Те же шаги на другой задаче. Подглядывать в анкету можно.",
      "minutes": 15,
      "notes": "Не подсказывайте код — спрашивайте: «какой тип у priceText?», «как сделать из него число?».",
      "tag": "сами"
    },
    {
      "type": "glossary",
      "section": "Итог",
      "title": "Словарь <em>разработчика</em>",
      "lead": "Как это называют в документации, на собеседованиях и в команде.",
      "minutes": 3,
      "notes": "Вы говорите русский термин — группа хором английский. Гуглить лучше по-английски: «js type coercion».",
      "tag": "словарь"
    },
    {
      "type": "summary",
      "part": "concepts",
      "section": "Итог",
      "title": "Шпаргалка: <em>главные понятия</em>",
      "lead": "Весь урок на одном экране — листать презентацию не нужно.",
      "minutes": 3,
      "notes": "Пусть сфотографируют или скачают.",
      "tag": "шпаргалка 1/2"
    },
    {
      "type": "summary",
      "part": "exceptions",
      "section": "Итог",
      "title": "Шпаргалка: <em>исключения и ловушки</em>",
      "lead": "Именно эти случаи дают ошибки в домашке.",
      "minutes": 2,
      "notes": "Спросите 2–3 пункта: «почему так?»",
      "tag": "шпаргалка 2/2"
    },
    {
      "type": "end",
      "section": "Итог",
      "minutes": 1,
      "notes": "Домашнее задание: чек в кафе. ТЗ в комментариях script.js."
    }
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
