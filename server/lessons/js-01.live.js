/* JavaScript #1. Первая команда и переменные */
window.LESSON = {
  standard: 2, // слайды по правилу «ничего необъявленного и непройденного» — scripts/lint-slides.mjs
  track: 'js', n: 1, title: 'Первая команда и переменные',
  methods: ['console.log', 'let', 'const'],
  materials: {
    joint: { title: 'Вместе: знакомство', files: ['script.js', 'index.html'] },
    solo: { title: 'Самостоятельно: мой питомец', files: ['script.js', 'index.html'] },
    homework: { title: 'Домашнее задание: визитка в консоли', files: ['script.js', 'index.html'] },
  },
  platform: {
    homework: `«Визитка в консоли»

Первая программа на JavaScript: выводим в консоль визитку о себе. Имя и фамилия — в const, возраст и хобби — в let, и меняем их по ходу.

Как делать:
1. Скачайте homework.zip и распакуйте.
2. Откройте папку в VS Code, а index.html — в браузере. Консоль: F12 → Console.
3. В script.js только задание в комментариях. Код пишите под каждым шагом.
4. После каждого шага: Ctrl+S → F5 → сверьте вывод с «Проверкой».

Что нужно сделать (10 шагов):
• console.log — вывести текст и числа;
• const — значения, которые не меняются;
• let — значения, которые меняются;
• вывести несколько значений одной командой через запятую.

В конце файла письменно ответьте на 3 вопроса.
Если что-то забыли — презентация урока или шпаргалка SUMMARY.md в архиве.`,
  },

  cover: {
    h1: 'Привет,<br><span>JavaScript</span>',
    sub: 'Первая команда, первая переменная. HTML — скелет страницы, CSS — внешний вид, а JavaScript — то, что заставляет её работать.',
    pills: ['F12 → Console', 'console.log', 'let', 'const', 'camelCase', '// комментарий'],
    console: [['console.log("Привет!")', 'Привет!', 'string'], ['console.log(2026)', '2026', 'number'], ['console.log("Мне", 15)', 'Мне 15', 'string'], ['console.log("JS")', 'JS', 'string']],
    input: 'console.log("Привет, мир!");',
  },
  end: {
    h1: 'Первая программа —<br><em>уже написана.</em>',
    p: 'console.log выводит в консоль всё, что ему дали. Переменная — подписанная коробка для значения. const — не меняется, let — можно перезаписать. Имена — camelCase, понятные и без пробелов.',
    tags: ['console.log("…")', 'const name = "…"', 'let age = 15', 'age = 16', 'camelCase', '// комментарий'],
    next: 'типы данных — почему "5" + 2 это "52", а не 7.',
  },

  run: {
    vars: {
      code: 'const name = "Айдай";\nlet age = 15;\n\nconsole.log(name);\nconsole.log(age);\n\nage = 16;\nconsole.log("Возраст:", age);\n\nname = "Эмир";',
      steps: [
        { line: 1, vars: [['name', '"Айдай"', 'string', 'new']], logs: [], label: 'Создали коробку с подписью `name` и положили туда текст. `const` — крышка заклеена.', term: 'variable — переменная' },
        { line: 2, vars: [['name', '"Айдай"', 'string'], ['age', '15', 'number', 'new']], logs: [], label: '`let` — коробка, в которую потом можно положить другое значение.', term: 'let — изменяемая переменная' },
        { line: 4, vars: [['name', '"Айдай"', 'string'], ['age', '15', 'number']], logs: [['Айдай', 'string']], label: '`console.log(name)` — заглянули в коробку и вывели содержимое. Без кавычек — значит переменная!' },
        { line: 5, vars: [['name', '"Айдай"', 'string'], ['age', '15', 'number']], logs: [['Айдай', 'string'], ['15', 'number']], label: 'Числа в консоли — синим, текст — обычным цветом.' },
        { line: 7, vars: [['name', '"Айдай"', 'string'], ['age', '16', 'number', 'changed']], logs: [['Айдай', 'string'], ['15', 'number']], label: 'Новое значение в ту же коробку. Слово `let` второй раз НЕ пишем.', term: 'reassignment — перезапись' },
        { line: 8, vars: [['name', '"Айдай"', 'string'], ['age', '16', 'number']], logs: [['Айдай', 'string'], ['15', 'number'], ['Возраст: 16', 'string']], label: 'Через запятую можно вывести несколько значений — консоль поставит между ними пробел.' },
        { line: 10, vars: [['name', '"Айдай"', 'string'], ['age', '16', 'number']], logs: [['Айдай', 'string'], ['15', 'number'], ['Возраст: 16', 'string'], ['TypeError: Assignment to constant variable.', 'error']], label: '`const` поменять нельзя — красная ошибка. Это защита: важное значение не испортится случайно.', term: 'const — постоянная' },
      ],
    },
  },

  guess: {
    main: {
      prompt: 'можно так назвать?', cols: 4,
      items: [['let firstName', "", ""], ['let 1place', "", ""], ['let my-name', "", ""], ['let user name', "", ""],
        ['let let', "", ""], ['let _count', "", ""], ['let x', "", ""], ['let Age и let age', "", ""]],
    },
  },

  slides: [
    { type: 'cover', section: 'Начало', minutes: 1, notes: "" },
    { type: 'quiz', tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>HTML</em>', lead: 'Где подключают файл со скриптом?', minutes: 2, lang: 'html',
      code: '<head>\n  <link rel="stylesheet" href="style.css">\n  ???\n</head>', question: 'Что поставить вместо ???', choices: ['<style src="script.js">', '<script src="script.js" defer></script>', '<js href="script.js">', '<link href="script.js">'], correct: -1,
      explain: "", notes: "" },
    { type: 'theory', tag: 'зачем', section: 'Что такое JS', title: 'Третий язык <em>веба</em>', lead: 'HTML — скелет, CSS — внешний вид, JavaScript — действие.', minutes: 3, lang: 'html',
      code: '<!-- HTML: что есть на странице -->\n<button>Купить</button>\n\n<!-- CSS: как выглядит -->\n<style> button { background: green; } </style>\n\n<!-- JavaScript: что происходит -->\n<script>\n  // нажали — добавили в корзину,\n  // посчитали сумму, показали сообщение\n</script>',
      items: [['Логика', 'Считать, проверять, решать: «хватает ли денег?», «правильный ли пароль?».', 'logic — логика'], ['Реакция', 'Клики, ввод текста, прокрутка — страница отвечает.', 'interactivity — интерактивность'], ['Везде', 'Браузер, сервер (Node.js), телефоны (React Native). Один язык — весь путь курса.', 'JavaScript · JS']],
      notes: "" },
    { type: 'theory', tag: 'консоль', section: 'Консоль', title: 'Консоль — <em>пульт</em> разработчика', lead: 'Место, куда программа пишет сообщения. Видят только разработчики.', minutes: 3,
      code: '// открыть: F12 → вкладка Console\n// (Mac: Cmd + Option + J)\n\nconsole.log("Привет, мир!");\nconsole.log(2026);\nconsole.log("Мне", 15, "лет");\n\n// Привет, мир!\n// 2026\n// Мне 15 лет',
      items: [['console.log', '«Выведи в консоль». То, что в скобках, появится в Console.', 'console.log — вывод'], ['Текст — в кавычках', '`"Привет"` — текст. Без кавычек JS считает слово именем переменной — о них следующий слайд.', 'string — строка'], ['Через запятую', 'Несколько значений одной командой — консоль ставит пробелы.', 'arguments — аргументы']],
      notes: "" },
    { type: 'theory', tag: 'переменные', section: 'Переменные', title: 'Переменная — <em>коробка с подписью</em>', lead: 'Сохраняем значение под именем, чтобы использовать много раз.', minutes: 3,
      code: 'const name = "Айдай";   // не меняется\nlet age = 15;           // будет меняться\n\nconsole.log(name);      // Айдай\nconsole.log(age);       // 15\n\nage = 16;               // let — можно\nconsole.log(age);       // 16',
      items: [['Объявление', '`const` или `let`, имя, `=`, значение. `=` значит «положить», а не «равно».', 'declaration — объявление'], ['const', 'Значение не меняется: имя, дата рождения, адрес сайта.', 'const — постоянная'], ['let', 'Значение меняется: возраст, счёт в игре, количество в корзине.', 'let — переменная']],
      notes: "" },
    { type: 'run', demo: 'vars', tag: 'по шагам', section: 'Переменные', title: 'Переменные — <em>по шагам</em>', lead: 'Слева код, справа — коробки и консоль.', minutes: 4, notes: "" },
    { type: 'quiz', tag: 'проверка', section: 'Переменные', title: 'Поменять <em>const</em>?', lead: 'Цена объявлена через const.', minutes: 2,
      code: 'const price = 100;\nprice = 120;\nconsole.log(price);', question: 'Что произойдёт?', choices: ['Выведется 120', 'Выведется 100', 'Ошибка: const нельзя перезаписать', 'Выведется 0'], correct: -1,
      explain: "", notes: "" },
    { type: 'quiz', tag: 'проверка', section: 'Переменные', title: 'Кавычки или <em>нет</em>?', lead: 'Почти одинаковые строки.', minutes: 2,
      code: 'const city = "Бишкек";\nconsole.log("city");\nconsole.log(city);', question: 'Что выведется?', choices: ['Бишкек, Бишкек', 'city, Бишкек', 'city, city', 'Ошибка'], correct: -1,
      explain: "", notes: "" },
    { type: 'theory', tag: 'имена', section: 'Имена', title: 'Как <em>называть</em> переменные', lead: 'Хорошее имя объясняет, что лежит внутри.', minutes: 3,
      code: '// ✓ хорошо — camelCase, понятно\nconst firstName = "Айдай";\nlet cartTotal = 0;\nlet clickCount = 0;\n\n// ✗ нельзя — будет ошибка:\n// let 1place;      с цифры\n// let my-name;     дефис — это минус\n// let user name;   пробел\n// let const;       занятое слово\n\n// ✗ можно, но плохо\nlet x = "Айдай";    // что такое x?',
      items: [['camelCase', 'Слова слитно, каждое новое — с большой буквы: `firstName`, `cartTotal`.', 'camelCase — «верблюжий» стиль'], ['Правила', 'Буквы, цифры, `_`, `$`. Не с цифры, без пробелов и дефисов.', 'identifier — идентификатор'], ['Регистр важен', '`age` и `Age` — две разные переменные.', 'case-sensitive — регистр']],
      notes: "" },
    { type: 'guess', tag: 'игра', section: 'Имена', title: 'Можно <em>так назвать</em>?', lead: 'Ученик отвечает — кликните по карточке.', minutes: 3, notes: "" },
    { type: 'theory', tag: 'комментарии', section: 'Комментарии', title: 'Комментарии — <em>заметки</em> в коде', lead: 'JS их пропускает. Они для людей.', minutes: 2,
      code: '// однострочный комментарий\nconsole.log("Видно");\n\n// console.log("Не видно");  ← строка выключена\n\n/*\n  многострочный:\n  удобно для длинных пояснений\n*/\n\n// горячая клавиша: Ctrl + /  (Mac: Cmd + /)',
      items: [['//', 'Всё после `//` до конца строки — комментарий.', 'comment — комментарий'], ['Выключить строку', 'Закомментировать, чтобы временно не выполнять.', 'comment out — закомментировать'], ['Наши ТЗ', 'Задания в практике написаны комментариями — код пишете под ними.', 'spec — техзадание']],
      notes: "" },
    { type: 'bugs', tag: 'отладка', section: 'Ошибки', title: 'Почему <em>не так</em>?', lead: 'Сначала группа объясняет причину. Потом откройте исправление.', minutes: 4, notes: "" },
    { type: 'practice', practice: 'joint', tag: 'вместе', section: 'Практика', title: 'Вместе: <em>знакомство</em>', lead: 'Каркас готов, в script.js — ТЗ. Первые команды и переменные.', minutes: 25, notes: "" },
    { type: 'practice', practice: 'solo', tag: 'сами', section: 'Практика', title: 'Самостоятельно: <em>мой питомец</em>', lead: 'То же самое — про питомца.', minutes: 15, notes: "" },
    { type: 'glossary', tag: 'словарь', section: 'Итог', title: 'Словарь <em>разработчика</em>', lead: 'Как это называют в документации, на собеседованиях и в команде.', minutes: 3, notes: "" },
    { type: 'summary', part: 'concepts', tag: 'шпаргалка 1/2', section: 'Итог', title: 'Шпаргалка: <em>главное</em>', lead: 'Весь урок на одном экране.', minutes: 3, notes: "" },
    { type: 'summary', part: 'exceptions', tag: 'шпаргалка 2/2', section: 'Итог', title: 'Шпаргалка: <em>ловушки</em>', lead: 'Именно эти случаи дают ошибки в домашке.', minutes: 2, notes: "" },
    { type: 'end', section: 'Итог', minutes: 1, notes: "" },
  ],

  bugs: [
    { title: 'Красная ошибка вместо текста', problem: 'Хотели вывести в консоль слово «Привет», а получили красную ошибку ReferenceError.', ask: 'Почему JS ищет переменную вместо текста?', task: 'Вывести в консоль слово «Привет».', got: 'ReferenceError: Привет is not defined.', lint: { allow: ['Привет'] }, bad: 'console.log(Привет);\n// ReferenceError: Привет is not defined', good: "", why: "" },
    { title: 'Переменная «не найдена»', problem: 'Переменная userName есть, а консоль пишет ReferenceError: username is not defined.', ask: 'Чем username отличается от userName?', task: 'Вывести имя из переменной userName.', got: 'ReferenceError, хотя переменная есть.', lint: { allow: ['username'] }, bad: 'const userName = "Айдай";\nconsole.log(username);\n// ReferenceError', good: "", why: "" },
    { title: 'Возраст не обновился', problem: 'Хотели поменять возраст с 15 на 16, а код не запустился: SyntaxError.', ask: 'Что лишнее во второй строке?', task: 'Возраст был 15, стал 16.', got: 'SyntaxError: already declared — код не запустился.', bad: 'let age = 15;\nlet age = 16;\n// SyntaxError: already declared', good: "", why: "" },
    { title: 'Счёт не меняется', problem: 'Хотели поменять счёт с 0 на 10, а получили TypeError.', ask: 'Почему значение нельзя поменять?', task: 'Счёт был 0, стал 10.', got: 'TypeError — значение поменять нельзя.', bad: 'const score = 0;\nscore = 10;\n// TypeError', good: "", why: "" },
    { title: 'Город «не найден»', problem: 'Хотели вывести город «Ош», а получили ReferenceError, хотя city в коде есть.', ask: 'Что не так с порядком строк?', task: 'Вывести город «Ош».', got: 'ReferenceError, хотя city есть в коде.', bad: 'console.log(city);\nconst city = "Ош";\n// ReferenceError', good: "", why: "" },
    { title: 'Код не запускается', problem: 'Хотели вывести «Привет», а код вообще не запустился: SyntaxError.', ask: 'Что не так с кавычками?', task: 'Вывести «Привет».', got: 'SyntaxError — код вообще не запустился.', bad: 'console.log("Привет\');\n// SyntaxError', good: "", why: "" },
  ],

  practice: {
    joint: {
      title: 'Знакомство', files: 'index.html · script.js',
      tasks: [
        ['Первая команда', 'console.log("…")', 'НОВОЕ'],
        ['Число', 'console.log(2026)', 'без кавычек'],
        ['Имя', 'const name', 'НОВОЕ: const'],
        ['Возраст', 'let age', 'НОВОЕ: let'],
        ['День рождения', 'age = 16', 'перезапись'],
        ['Анкета', 'log("Имя:", name)', 'через запятую'],
        ['Город и лайки', 'const + let', 'два вида'],
        ['Школа', 'const school', 'итог'],
      ],
    },
    solo: {
      title: 'Мой питомец', files: 'index.html · script.js',
      tasks: [
        ['Заголовок', 'console.log', 'текст'],
        ['Кличка', 'const', 'не меняется'],
        ['Возраст', 'let', 'меняется'],
        ['Вырос', 'petAge = 4', 'перезапись'],
        ['Вид', 'const', 'не меняется'],
        ['Карточка', 'через запятую', 'вывод'],
        ['Еда', 'let + перезапись', 'меняется'],
        ['Любит', 'через запятую', 'итог'],
      ],
    },
  },

  glossary: [
    ['Язык программирования', 'JavaScript · JS', '«джаваскрипт», «джээс»', 'console.log()'],
    ['Консоль', 'console', '«консоль»', 'F12 → Console'],
    ['Вывести', 'log', '«залогировать»', 'console.log("…")'],
    ['Переменная', 'variable', '«переменная»', 'let age = 15'],
    ['Постоянная', 'constant', '«констант», «конст»', 'const name = "…"'],
    ['Объявить', 'declare', '«объявить»', 'let score'],
    ['Присвоить', 'assign', '«присвоить»', 'age = 16'],
    ['Значение', 'value', '«значение»', '15, "Айдай"'],
    ['Строка', 'string', '«строка»', '"Привет"'],
    ['Число', 'number', '«число»', '2026'],
    ['Комментарий', 'comment', '«коммент»', '// заметка'],
    ['Верблюжий стиль', 'camelCase', '«кэмел кейс»', 'firstName'],
    ['Ошибка', 'error', '«ошибка», «эррор»', 'ReferenceError'],
    ['Скрипт', 'script', '«скрипт»', '<script src="…">'],
  ],

  summary: [
    ['Что такое JS', 'JavaScript', ['HTML — скелет, CSS — вид, JS — действие.', 'Подключаем: `<script src="script.js" defer>`.', 'Работает в браузере и на сервере.']],
    ['Консоль', 'console', ['Открыть: F12 → Console.', '`console.log(…)` — вывести значение.', 'Через запятую — несколько значений.']],
    ['Переменные', 'variables', ['`const name = "Айдай"` — не меняется.', '`let age = 15` — меняется.', 'По умолчанию — `const`.']],
    ['Перезапись', 'assign', ['`age = 16` — без `let`.', '`=` значит «положить», а не «равно».', 'const перезаписать нельзя.']],
    ['Имена', 'camelCase', ['`firstName`, `cartTotal`, `isOnline`.', 'Не с цифры, без пробелов и дефисов.', '`age` и `Age` — разные.']],
    ['Комментарии', 'comments', ['`//` — до конца строки.', '`/* … */` — несколько строк.', 'Ctrl + / — закомментировать строку.']],
  ],
  exceptions: [
    'Текст без кавычек — JS ищет переменную: ReferenceError.',
    '`"city"` в кавычках — просто слово, `city` без кавычек — значение переменной.',
    '`let` пишем только при создании, повторно — SyntaxError.',
    'const перезаписать нельзя — TypeError.',
    'Сначала создать переменную, потом использовать.',
    '`userName` и `username` — разные имена.',
    'Имя не может начинаться с цифры и содержать пробел или дефис.',
    'Занятые слова (`let`, `const`, `if`) нельзя брать как имена.',
    'Кавычки: открыли двойной — закрываем двойной.',
    'Ошибка в консоли показывает файл и номер строки: `script.js:3`.',
  ],
};
