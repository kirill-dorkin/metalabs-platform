/* Node.js #1. Node.js и TypeScript на сервере
   Переделан 27.11 ночью по образцу TypeScript #1 и порядку слайдов docs/STANDARD.md §2.6.0: цели и главное для итога, две разминки
   голосованием, «без кода» шаблоном движка, у каждой темы вопрос до объяснения и действие после.
   23.12 (Кирилл: «чтобы темы понятно разбирались даже для новичка… к каждому уроку минимум 5 нужных кусков кода»; «особенно на
   этапе объяснения с картинкой, что бы ясно было»): пять тем с кодом из практики и домашнего задания (запуск и process,
   встроенные модули и path, readJson с ENOENT, writeJson и addTodo, команды из argv с exitCode), у каждой «Как думаете» до
   и действие после; первой теме вопросом служит «без кода» (кофейня: зал, кухня со складом, заказ запиской).
   «Память и диск» по шагам необязательный: движок покажет его, если в 40 минутах останется время.
   Исправлено по проверке в npm 11: слова после `npm start` без «--» тоже доходят до программы, «--» нужен, чтобы npm не забрал
   себе слова с минусом (--done). Весь код тем скомпилирован tsc с @types/node и выполнен через tsx, вывод на слайдах настоящий.
   01.01.2027: сценарии практики и дополнительного начинаются с copyFile, повторный запуск даёт тот же вывод; проект урока «Чек за дружбу», домашнее по ступени 2 (docs/PRACTICE.md).
   23.12, вторая проверка: в темах «Модули», «Запись» и «Команды» подсветка строк совпадает с пунктом справа; сказано, что
   writeFile создаёт файл; у кода разминок, проверок и ошибок подпись main.ts вместо server.ts. */
(() => {
  const CODE = 'import { readFile, writeFile } from "node:fs/promises";\n\nconst text = await readFile("todos.json", "utf8");\nconst todos: Todo[] = JSON.parse(text);\n\ntodos.push({ id: 3, text: "Позвонить маме", done: false });\nconsole.log("В памяти: " + todos.length);\n\nawait writeFile("todos.json", JSON.stringify(todos, null, 2));\nconsole.log("Сохранено");';
  // mem — переменные программы, disk — сколько задач в файле, out — терминал
  const F = [
    { line: [1], mem: [], disk: 2, out: ['$ npm start'], arrow: null,
      say: 'Программа запустилась. `import` подключает чтение и запись файлов из встроенного модуля `node:fs/promises`.', term: 'built-in module — встроенный модуль' },
    { line: [3], mem: [['text', '…ждём'], ['todos', '—']], disk: 2, out: ['$ npm start'], arrow: 'read', wait: true,
      say: '`readFile` просит систему прочитать файл с диска. На это нужно время, поэтому `await`: программа ждёт ответа.', term: 'await — дождаться результата' },
    { line: [3], mem: [['text', '"[{\\"id\\":1,…}]"'], ['todos', '—']], disk: 2, out: ['$ npm start'], arrow: 'read',
      say: 'С диска пришла строка. Это ещё не массив, просто текст из файла.', term: 'string — строка' },
    { line: [4], mem: [['text', '"[…]"'], ['todos', 'Todo[] · 2 шт.']], disk: 2, out: ['$ npm start'], arrow: null,
      say: '`JSON.parse` превратил текст в массив из двух задач (JS #23). Теперь с ним можно работать.', term: 'parse — разбор текста в данные' },
    { line: [6, 7], mem: [['text', '"[…]"'], ['todos', 'Todo[] · 3 шт.']], disk: 2, out: ['$ npm start', 'В памяти: 3'], arrow: null, diff: true,
      say: '`push` изменил массив в памяти: задач 3. В файле на диске всё ещё 2. Закроем программу сейчас, и третья пропадёт.', term: 'memory — память программы' },
    { line: [9, 10], mem: [['text', '"[…]"'], ['todos', 'Todo[] · 3 шт.']], disk: 3, out: ['$ npm start', 'В памяти: 3', 'Сохранено'], arrow: 'write',
      say: '`writeFile` записал список на диск. `null, 2` ставит отступы, поэтому файл можно открыть и прочитать глазами.', term: 'persist — сохранить на диск' },
    { line: [3], mem: [['text', '…ждём'], ['todos', '—']], disk: 3, out: ['$ npm start', 'В памяти: 3', 'Сохранено', '$ npm start'], arrow: 'read', wait: true,
      say: 'Запустили снова: память пустая, а в файле уже 3 задачи. Переменные живут, пока программа работает. Файл остаётся.', term: 'persistence — данные переживают перезапуск' },
  ];

  window.LESSON = {
    track: 'node', n: 1, title: 'Node.js и TypeScript на сервере', standard: 2,
    methods: ['readFile', 'writeFile', 'copyFile', 'join', 'basename', 'extname', 'parse', 'stringify', 'push', 'slice', 'reduce', 'find', 'filter'],
    materials: {
      joint: { title: 'Практика: список дел в файле', files: ['src/main.ts', 'todos.json', 'todos.start.json', 'package.json'] },
      solo: { title: 'Дополнительно: журнал расходов', files: ['src/main.ts', 'expenses.json', 'package.json'] },
      homework: { title: 'Домашнее задание: утилита для JSON-файлов', files: ['src/main.ts', 'src/shop.ts', 'products.json', 'package.json'] },
    },
    platform: {
      homework: `«Утилита для JSON-файлов»

Программа для хозяина магазина: он печатает команду в терминале, а программа на Node.js и TypeScript показывает и меняет товары в JSON-файле. Например, npm start -- price 2 810 ставит лампе новую цену.

Как делать:
1. Скачайте homework.zip и распакуйте. Откройте папку в VS Code.
2. В терминале один раз: npm install
3. Код пишите в src/main.ts, под каждым шагом:
   «Что:» это описание, что сделать;
   «Как:» это заготовка, вместо ___ впишите своё. Она есть у трёх шагов с новой темой, остальные пишете сами;
   «Проверка:» это строки, которые шаг добавит в терминал.
4. Запуск: npm start выполнит готовый сценарий из src/shop.ts. Своя команда: npm start -- list
5. Проверка типов: npm run check, 0 ошибок.

Что нужно сделать (6 шагов):
• прочитать каталог из JSON-файла и не упасть, если файла нет;
• вывести товары командой list;
• взять команду из терминала и поставить код ошибки, если такой команды нет;
• поменять цену и записать список в файл;
• не дать испортить файл неверной командой;
• сохранить прайс в таблицу CSV.

После шага 6 письменно ответьте на 3 вопроса. Перед ними бонус по желанию: удалить товар и найти товар по слову.
Если что-то забыли: презентация урока или шпаргалка SUMMARY.md в архиве.`,
    },

    cover: {
      goals: [
        // третье значение — главное по теме одной строкой: его учитель открывает в итоге урока (docs/STANDARD.md §2.6.3)
        ['Запустить программу на TypeScript в Node.js', 'env', '`npm start` запускает main.ts в Node.js, вывод идёт в терминал'],
        ['Подключить встроенные модули Node.js', 'modules', 'Приставка `node:` значит «встроен», `path.join` собирает путь'],
        ['Прочитать данные из JSON-файла', 'files', '`readFile` с "utf8" даёт строку, ENOENT значит «файла нет»'],
        ['Сохранить данные в JSON-файл', 'save', '`push` меняет только память, на диск список пишет `writeFile`'],
        ['Принять команду из терминала', 'cli', '`process.argv.slice(2)` даёт слова команды, код 1 значит ошибку'],
      ],
    },
    end: {
      next: 'Node.js #2: HTTP и свой сервер на чистом Node.js.',
    },

    // «Без кода» (шаблон движка scene): кофейня. Браузер как зал (гость видит меню), Node.js как кухня со складом (файлы),
    // заказ запиской (команда из терминала). Рисунок склада пока полка (shelf): нужен свой рисунок, запрос в отчёте 23.12
    scene: { main: { steps: [
      { art: 'board', label: 'Браузер: зал', screen: true, title: 'МЕНЮ', rows: [['Латте', '250'], ['Капучино', '230'], ['Чай', '120']],
        say: 'Браузер похож на зал кофейни: гость видит меню на экране и нажимает кнопки. Склада в зале нет.' },
      { art: 'pantry', label: 'Node.js: склад', items: ['Молоко', 'Зёрна', 'Сахар'],
        say: 'Node.js похож на кухню: гостей не видно, зато рядом склад. Программа сама читает и записывает файлы на диске.' },
      { art: 'form', label: 'Команда: заказ', title: 'ЗАКАЗ', rows: [['Напиток', 'Латте'], ['Сколько', '2'], ['Сахар', 'нет']],
        say: 'Кухня работает по записке с заказом. Программе в Node.js заказ пишут словами в терминале.' },
    ], sum: 'Node.js запускает TypeScript без страницы: у программы есть файлы и терминал.', term: 'runtime — среда выполнения программы' } },

    // «Как думаете»: карточки до объяснения темы; у каждой свой вопрос, ответ и почему. Ответы проверены запуском через tsx
    guess: {
      path: {
        prompt: 'что вернёт?', cols: 2, file: 'main.ts',
        items: [
          ['path.basename("data/todos.json")', '"todos.json"', 'string', 'Что вернёт?', '`basename` возвращает имя файла без папок.'],
          ['path.extname("photos/cat.png")', '".png"', 'string', 'Что вернёт?', '`extname` возвращает расширение файла вместе с точкой.'],
          ['// запустили на Windows\npath.join("data", "todos.json")', '"data\\todos.json"', 'string', 'Что вернёт?', 'На Windows папки разделяет обратная черта, на Mac прямая. `join` ставит ту, что нужна системе.'],
          ['import path from "node:path";', 'не нужен', 'boolean', 'Нужен ли перед этим npm install?', 'Приставка `node:` значит «модуль встроен в Node.js». Ставить ничего не нужно.'],
        ],
      },
      read: {
        prompt: 'что придёт?', cols: 2, file: 'main.ts',
        items: [
          ['await readFile("todos.json")', 'Buffer: байты', 'object', 'Что придёт?', 'Без кодировки Node.js отдаёт сырые байты: `<Buffer 5b 0a 20 …>`. Текстом их не прочитать.'],
          ['await readFile("todos.json", "utf8")', 'строка', 'string', 'А так?', 'Кодировка `"utf8"` превращает байты в текст. Это ещё строка, не массив: нужен `JSON.parse`.'],
          ['readFile("todos.json", "utf8")', 'Promise', 'object', 'А без await?', '`readFile` возвращает обещание. Без `await` придёт `Promise`, а не текст (JS #22).'],
          ['// файла nope.json нет\nawait readFile("nope.json", "utf8")', 'ошибка ENOENT', 'error', 'Что будет?', 'Node.js бросает ошибку с кодом ENOENT: «нет такого файла». Не поймать её, и программа упадёт.'],
        ],
      },
      save: {
        prompt: 'что будет?', cols: 2, file: 'main.ts',
        items: [
          ['// в todos.json 2 задачи\ntodos.push(newTodo);\n// закрыли, запустили снова', '2', 'number', 'Сколько задач в файле?', '`push` изменил массив в памяти программы. Файл никто не трогал: в нём по-прежнему 2.'],
          ['todos.push(newTodo);\nawait writeFile("todos.json",\n  JSON.stringify(todos));', '3', 'number', 'А теперь сколько?', '`writeFile` записал новый список в файл. После перезапуска программа прочитает 3.'],
          ['JSON.stringify([{ id: 1 }, { id: 2 }])', '[{"id":1},{"id":2}]', 'string', 'Что вернёт?', 'Без отступов весь список выходит одной длинной строкой.'],
          ['JSON.stringify([{ id: 1 }], null, 2)', 'текст с отступами', 'string', 'А так?', 'Каждое поле с новой строки, отступ 2 пробела. Такой файл открывают и читают глазами.'],
        ],
      },
      argv: {
        prompt: 'что получит программа?', cols: 2, file: 'main.ts',
        items: [
          ['// терминал: npm start -- add Хлеб\nprocess.argv.slice(2)', '["add", "Хлеб"]', 'array', 'Что вернёт?', 'Первые два элемента `argv` это путь к node и к файлу программы. `slice(2)` оставляет ваши слова.'],
          ['// терминал: npm start -- add Хлеб\nprocess.argv[0]', 'путь к node', 'string', 'А это что?', '`argv[0]` это путь к самой программе node, например C:\\Program Files\\nodejs\\node.exe.'],
          ['const [command, ...words] =\n  ["add", "Позвонить", "маме"];\nwords.join(" ")', '"Позвонить маме"', 'string', 'Что вернёт?', '`command` взял первое слово, `...words` собрал остальные (JS #20). `join(" ")` склеил их через пробел.'],
          ['process.exitCode = 1;', 'с ошибкой', 'error', 'Как закончится программа?', 'Код выхода 0 значит успех, любое другое число ошибку. Его видят терминал и скрипты проверки.'],
        ],
      },
    },

    views: {
      // Память программы ↔ файл на диске
      disk(s, st, h) {
        const i = Math.max(0, Math.min(st.step || 0, F.length - 1)), t = F[i];
        const mem = t.mem.length ? t.mem.map(([k, v]) => '<div class="nd-var"><code>' + k + '</code><b class="' + (v.startsWith('…') ? 'wait' : '') + '">' + h.esc(v) + '</b></div>').join('') : '<em>пусто: программа только начинается</em>';
        const rows = ['{ id: 1, "Купить хлеб" }', '{ id: 2, "Сделать ДЗ" }', '{ id: 3, "Позвонить маме" }'].slice(0, t.disk).map((r, k) => '<div class="nd-row' + (k === 2 && t.arrow === 'write' ? ' new' : '') + '">' + h.esc(r) + '</div>').join('');
        return '<div class="pair nd-pair"><div class="pane left"><div class="pane-heading"><span>src/main.ts</span><span>ШАГ ' + (i + 1) + ' / ' + F.length + '</span></div>' + h.codeWindow(CODE, { active: t.line, caption: 'src/main.ts' }) + h.stepButtons(i, F.length) + '</div>'
          + '<div class="pane right"><div class="mem-step">' + h.rich(t.say) + h.term(t.term) + '</div>'
          + '<div class="nd-grid"><div class="nd-box mem' + (t.diff ? ' diff' : '') + '"><span class="caps">память программы</span>' + mem + '</div>'
          + '<div class="nd-arrow ' + (t.arrow || '') + '">' + (t.arrow === 'read' ? '← readFile' : t.arrow === 'write' ? 'writeFile →' : '') + '</div>'
          + '<div class="nd-box disk' + (t.diff ? ' diff' : '') + '"><span class="caps">диск · todos.json</span>' + rows + '</div></div>'
          + '<div class="nd-term"><span class="caps">терминал</span>' + t.out.map((x) => '<code class="' + (x.startsWith('$') ? 'cmd' : '') + '">' + h.esc(x) + '</code>').join('') + '</div></div></div>';
      },
    },

    slides: [
      { self: 'Тема урока: TypeScript без браузера, в Node.js. Как запустить программу, подключить встроенные модули, прочитать и сохранить JSON-файл и принять команду из терминала.\n\nНа обложке пять умений: в конце урока проверьте по ним себя.',
        type: 'cover', section: 'Начало', minutes: 1, notes: 'Прочитайте вслух пять пунктов. Начало блока Node.js: язык тот же, TypeScript, меняется место, где работает программа.' },
      { self: 'Разминка по уроку JS #23: `JSON.parse` превращает текст в массив или объект. До разбора это просто строка, и `length` у неё считает символы.\n\nСегодня так же будем читать данные из файла: с диска приходит строка.',
        type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>JSON</em>', lead: 'Урок JS #23: текст и данные.', minutes: 2, file: 'main.ts',
        code: 'const text = \'[{"id":1},{"id":2}]\';\nconsole.log(typeof text, text.length);\nconst list = JSON.parse(text);\nconsole.log(typeof list, list.length);',
        question: 'Что выведет последняя строка?', choices: ['object 2', 'string 2', 'object 19', 'string 19'], correct: 0,
        explain: 'После разбора это массив из двух объектов: typeof даёт object, length равен 2. Вторая строка вывела string 19: в тексте 19 символов.',
        notes: 'Голосование. Спросите, что вывела вторая строка: string 19. Мостик: файл с диска тоже придёт строкой, и её разбирают через JSON.parse.' },
      { self: 'Разминка по уроку TS #4: дженерик принимает тип снаружи, в угловых скобках. Функция одна, а тип результата каждый раз свой.\n\nСегодня так скажем, какой тип у данных из файла: `readJson<Todo[]>`.',
        type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>дженерик</em>', lead: 'Урок TS #4: тип в угловых скобках.',
        minutes: 2, file: 'main.ts', code: 'function first<T>(list: T[]): T {\n  return list[0];\n}\nconst a = first<string>(["латте", "чай"]);', question: 'Какой тип у a?',
        choices: ['string', 'T', 'any', 'string[]'], correct: 0,
        explain: 'T стал string, и функция возвращает string. `readJson<Todo[]>` так же вернёт список задач с подсказками полей.', notes: 'Голосование. Кто выбрал string[]: функция возвращает один элемент списка, а не весь список.' },
      { self: 'Браузер похож на зал кофейни: гость видит меню и нажимает кнопки, склада там нет. Node.js похож на кухню: гостей не видно, зато рядом склад с продуктами, то есть файлы на диске. Работает кухня по записке с заказом, а программе Node.js заказ пишут словами в терминале.\n\nЯзык тот же, TypeScript. Меняется место, где работает программа, и то, что ей доступно.\n\nЛистайте шаги кнопкой «Следующий шаг».',
        type: 'scene', demo: 'main', id: 'life', tag: 'без кода', section: 'Идея', title: 'Node.js: <em>TypeScript без браузера</em>',
        lead: 'Нет страницы, есть файлы и терминал.', minutes: 2,
        notes: 'Без кода. Спросите на втором шаге: «где в кофейне хранят запасы: в зале или на кухне?» На третьем: «как кухня узнаёт, что готовить?» Запиской. Так и наша программа получит команду из терминала в теме 5.' },

      { self: 'Node.js (нод-джей-эс) это программа, которая выполняет JavaScript и TypeScript без браузера, прямо на компьютере. Окна и страницы у неё нет, поэтому `document` здесь `undefined`.\n\nЗапускают командой `npm start` в терминале. Эта команда записана в package.json: `"start": "tsx src/main.ts"`. tsx запускает файл TypeScript в Node.js. Всё, что выводит `console.log`, появляется в терминале, а не в консоли браузера.\n\n`process` это сама работающая программа. `process.version` даёт версию Node.js (у вас может быть другая), `process.cwd()` папку, откуда программу запустили. От этой папки считаются пути к файлам.',
        id: 'env', focus: [[1, 2], [4, 5], [6, 8]], type: 'theory', tag: 'тема 1 из 5', section: 'Запуск', title: 'Запуск в <em>Node.js</em>',
        lead: 'Команда npm start, вывод в терминале.', minutes: 3, file: 'src/main.ts',
        code: '// package.json: "start": "tsx src/main.ts"\n// терминал: npm start\n\nconsole.log("Привет из Node.js");    // Привет из Node.js\nconsole.log(typeof document);        // undefined\nconsole.log(typeof process);         // object\nconsole.log(process.version);        // v22.11.0\nconsole.log(process.cwd());          // C:\\Users\\Aigerim\\todo',
        items: [['npm start', 'Запускает `tsx src/main.ts` из package.json.', 'tsx — запуск TypeScript в Node.js'], ['document', 'Страницы нет, поэтому `undefined`.', 'runtime — среда выполнения'], ['process', 'Сама программа: версия и папка запуска.', 'process — работающая программа']],
        notes: 'Покажите вживую: папка практики, в терминале VS Code npm install, потом npm start. Спросите: «где был console.log в браузере?» (F12, Console). «А здесь?» (терминал). Свяжите с «без кода»: зала нет, поэтому document undefined.' },
      { self: 'Проверьте себя: программа запущена через `npm start`, то есть в Node.js. Что появится в терминале?', type: 'quiz', vote: true, tag: 'проверка', section: 'Запуск',
        title: 'Что будет <em>в Node.js</em>?', lead: 'Запустили через npm start.', minutes: 2, file: 'src/main.ts',
        code: 'console.log("Начали");\nconst title = document.title;\nconsole.log("Готово");',
        question: 'Что появится в терминале?', choices: ['«Начали», потом ReferenceError', '«Начали» и «Готово»', 'Только «Готово»', 'Откроется окно браузера'], correct: 0,
        explain: '«Начали» выводится. Вторая строка падает: document is not defined, страницы в Node.js нет. До «Готово» программа не доходит.',
        notes: 'Голосование. Кто выбрал «Начали» и «Готово»: в браузере так и было бы. Покажите ошибку вживую: строка ReferenceError в терминале.' },

      { self: 'Новое: модуль `path` для путей к файлам. Его ещё не объясняли: подумайте над каждой карточкой и только потом откройте её.', type: 'guess', demo: 'path', tag: 'как думаете', section: 'Модули',
        title: 'Что вернёт <em>path</em>?', lead: 'Модуль path ещё не объясняли. Скажите свой вариант, потом откроем.', minutes: 2,
        notes: 'По одной карточке: класс говорит вслух, вы открываете. Главная третья: на Windows черта обратная.' },
      { self: 'В JS #21 вы подключали свои файлы: `import { formatPrice } from "./utils.js"`. В Node.js есть готовые модули, их подключают так же, только с приставкой `node:`. Приставка значит «встроен в Node.js»: ставить через npm ничего не нужно.\n\n`node:fs/promises` (fs, file system: файловая система) читает и записывает файлы. Его функции возвращают обещание, поэтому перед ними пишут `await`.\n\n`node:path` работает с путями. `path.join` собирает путь с той чертой, что нужна системе: `/` на Mac, `\\` на Windows. `basename` даёт имя файла, `extname` его расширение.',
        id: 'modules', focus: [[1, 6], [5, 5], [8, 11]], type: 'theory', tag: 'тема 2 из 5', section: 'Модули', title: 'Встроенные <em>модули</em>',
        lead: 'Файлы и пути.', minutes: 3, file: 'main.ts',
        code: '// JS #21, свой файл:\n// import { formatPrice } from "./utils.js";\n\n// встроенные модули Node.js:\nimport { readFile, writeFile } from "node:fs/promises";\nimport path from "node:path";\n\nconst file = path.join("data", "todos.json");\nconsole.log(file);                  // data/todos.json\nconsole.log(path.basename(file));   // todos.json\nconsole.log(path.extname(file));    // .json',
        items: [['node:', 'Модуль встроен, npm install не нужен.', 'built-in module — встроенный модуль'], ['fs/promises', 'readFile, writeFile, copyFile.', 'file system — файловая система'], ['path', '`join` собирает путь, `basename` и `extname` разбирают.', 'path — путь к файлу']],
        notes: 'Спросите: «почему не "data" + "/" + "todos.json"?» path.join ставит нужную черту и убирает лишние: join("data/", "/todos.json") даёт data/todos.json. Это шаг 2 практики.' },
      { self: 'Попробуйте сами: подключите чтение файлов и соберите путь к файлу задач.\n\nПотом откройте решение и сравните.', type: 'try', tag: 'пропуски', section: 'Модули',
        title: 'Подключите <em>модули</em>', lead: 'Скажите, что вписать вместо ___. Потом откроем решение.', minutes: 2,
        code: [['задача', '// подключить:\n//   readFile из модуля файлов\n//   path для путей\n// путь: папка data, файл todos.json']], file: 'main.ts',
        task: 'Что вписать вместо каждого ___?',
        how: 'import { ___ } from "node:fs/promises";\nimport path from "___:path";\n\nconst file = path.___("data", "todos.json");',
        answer: 'import { readFile } from "node:fs/promises";\nimport path from "node:path";\n\nconst file = path.join("data", "todos.json");',
        lines: [['{ readFile }', 'чтение файла из модуля fs/promises.'], ['node:path', 'приставка встроенного модуля.'], ['path.join', 'путь с нужной чертой на любой системе.']],
        notes: 'Доп. вопрос: «как узнать расширение файла?» path.extname(file) даёт ".json".' },

      { self: 'Новое: чтение файла. Подумайте, что придёт в каждой карточке, и только потом откройте её.', type: 'guess', demo: 'read', tag: 'как думаете', section: 'Чтение',
        title: 'Что придёт <em>из файла</em>?', lead: 'readFile ещё не объясняли. Скажите свой вариант, потом откроем.', minutes: 2,
        notes: 'По одной карточке. Первая удивляет: без "utf8" приходят байты. Покажите вживую, как выглядит Buffer в терминале.' },
      { self: '`readFile(file, "utf8")` читает файл и отдаёт строку. `JSON.parse` делает из строки данные, как в разминке.\n\nЕсли файла ещё нет (первый запуск), `readFile` бросает ошибку с кодом ENOENT: «нет такого файла». Мы ловим её через `try` / `catch`, как в JS #22, и возвращаем запасное значение `empty`, например пустой список. В `catch` TypeScript не знает, какая пришла ошибка. Запись `e as NodeJS.ErrnoException` говорит ему: это ошибка Node.js, у неё есть поле `code`.\n\nДругие ошибки, например сломанный JSON в файле, `throw e` пропускает дальше: о них надо узнать.\n\nTypeScript не видит, что лежит в файле. Тип данных говорим сами: `readJson<Todo[]>`.',
        id: 'files', focus: [[5, 6], [7, 10], [14, 14]], type: 'theory', tag: 'тема 3 из 5', section: 'Чтение', title: 'Прочитать <em>JSON-файл</em>',
        lead: 'Строка из файла, данные и запасной вариант.', minutes: 3, file: 'store.ts',
        code: 'type Todo = { id: number; text: string; done: boolean };\n\nasync function readJson<T>(file: string, empty: T): Promise<T> {\n  try {\n    const text = await readFile(file, "utf8");   // строка\n    return JSON.parse(text);                     // данные\n  } catch (e) {\n    const code = (e as NodeJS.ErrnoException).code;\n    if (code === "ENOENT") return empty;   // файла ещё нет\n    throw e;                               // другую ошибку не прячем\n  }\n}\n\nconst todos = await readJson<Todo[]>("todos.json", []);',
        items: [['"utf8"', 'Байты становятся текстом.', 'encoding — кодировка'], ['ENOENT', 'Код ошибки «нет такого файла».', 'error code — код ошибки'], ['readJson<Todo[]>', 'Тип данных из файла говорим сами.', 'generic — тип в угловых скобках']],
        notes: 'Связь с JS #24: в браузере данные хранили в localStorage, здесь в файле. Покажите вживую: переименуйте todos.json, запустите, получите пустой список вместо падения. Это шаги 3 и 4 практики и шаг 1 домашнего задания.' },
      { self: 'Проверьте себя: файла todos.json ещё нет, программа запущена первый раз. Что вернёт readJson?', type: 'quiz', vote: true, tag: 'проверка',
        section: 'Чтение', title: 'Первый <em>запуск</em>', lead: 'Файла ещё нет.', minutes: 2, file: 'main.ts', code: 'const todos = await readJson<Todo[]>("todos.json", []);',
        question: 'Что будет в todos?', choices: ['Пустой список: ошибка ENOENT поймана', 'Программа упадёт', 'readJson создаст файл', 'null'], correct: 0,
        explain: 'Файла нет, и readFile бросает ENOENT. readJson ловит её и возвращает запасное значение, пустой список. Файл появится, когда программа что-нибудь запишет.',
        notes: 'Голосование. Кто выбрал «создаст файл»: readJson только читает, создаёт файл writeFile (следующая тема).' },

      { self: 'Новое: запись в файл. Подумайте, сколько задач окажется в файле и что вернёт `JSON.stringify`, и только потом откройте карточку.', type: 'guess', demo: 'save', tag: 'как думаете', section: 'Запись',
        title: 'Что окажется <em>в файле</em>?', lead: 'Скажите свой вариант, потом откроем.', minutes: 2,
        notes: 'Главная карточка первая: многие думают, что push сохраняет. Спросите: «где живёт массив todos?» В памяти программы.' },
      { self: 'Пока программа работает, данные лежат в памяти, в переменных. Программа закончилась, и память очищена. На диске остаётся только то, что записали в файл.\n\n`writeJson` превращает данные в текст через `JSON.stringify` и записывает его через `writeFile`. `null, 2` ставит отступ в 2 пробела, поэтому файл можно открыть и прочитать глазами. `writeFile` перезаписывает файл целиком, а если файла ещё нет, создаёт его.\n\n`addTodo` идёт тремя шагами: прочитать список из файла, добавить задачу в память через `push`, записать список обратно. Номер новой задачи на 1 больше самого большого: так он не повторится, даже если задачи удаляли.',
        id: 'save', focus: [[2, 2], [3, 3], [6, 13]], type: 'theory', tag: 'тема 4 из 5', section: 'Запись', title: 'Записать <em>в файл</em>',
        lead: 'Память, потом диск.', minutes: 3, file: 'store.ts',
        code: 'async function writeJson(file: string, data: unknown) {\n  const text = JSON.stringify(data, null, 2);   // отступ 2 пробела\n  await writeFile(file, text);                  // файл перезаписан\n}\n\nasync function addTodo(text: string) {\n  const todos = await readJson<Todo[]>("todos.json", []);\n  const id = Math.max(0, ...todos.map((t) => t.id)) + 1;\n  todos.push({ id, text, done: false });   // изменили память\n  await writeJson("todos.json", todos);    // сохранили на диск\n}\n\nawait addTodo("Позвонить маме");   // в файле 3 задачи',
        items: [['null, 2', 'Отступ 2 пробела.', 'pretty JSON — JSON с отступами'], ['writeFile', 'Заменяет текст файла или создаёт файл.', 'persist — сохранить на диск'], ['push', 'Меняет память, на диск пишет `writeJson`.', 'memory — память программы']],
        notes: 'Строку с Math.max разберите словами: номера всех задач, самый большой, плюс 1; 0 нужен для пустого списка. Это шаги 5 и 6 практики. В домашнем задании файл копируют одной командой: copyFile(файл, копия).' },
      { optional: true, self: 'Пройдите по шагам, где сейчас данные: в памяти программы или в файле на диске. Смотрите, что остаётся после того, как программа закончилась.', type: 'disk', tag: 'по шагам', section: 'Запись', title: 'Память <em>и диск</em>', lead: 'Нажимайте «Следующий шаг»: где сейчас данные.', minutes: 3, steps: F.length,
        notes: 'Если осталось время. На шаге 5 остановитесь: «закроем программу сейчас, сколько задач будет в файле?» Два. Главное: изменить массив и изменить файл это разные действия.' },
      { self: 'Попробуйте сами: допишите функцию, которая сохраняет данные в файл с отступами.\n\nПотом откройте решение и сравните.', type: 'try', tag: 'пропуски', section: 'Запись',
        title: 'Сохраните <em>данные</em>', lead: 'Скажите, что вписать вместо ___. Потом откроем решение.', minutes: 2,
        code: [['задача', '// writeJson(file, data):\n//   данные превратить в текст, отступ 2\n//   текст записать в файл на диске']], file: 'store.ts',
        task: 'Что вписать вместо каждого ___?',
        how: 'async function writeJson(file: string, data: unknown) {\n  const text = JSON.___(data, null, 2);\n  await ___(file, text);\n}',
        answer: 'async function writeJson(file: string, data: unknown) {\n  const text = JSON.stringify(data, null, 2);\n  await writeFile(file, text);\n}',
        lines: [['JSON.stringify', 'данные превращаются в текст: в файл пишут строку.'], ['null, 2', 'отступ 2 пробела, файл читается глазами.'], ['writeFile', 'записывает текст в файл, старое содержимое заменяется.']],
        notes: 'Доп. вопрос: «что будет без await перед writeFile?» Программа может закончиться раньше, чем файл записан.' },

      { self: 'Новое: команды из терминала. Подумайте, что получит программа в каждой карточке, и только потом откройте её.', type: 'guess', demo: 'argv', tag: 'как думаете', section: 'Терминал',
        title: 'Что получит <em>программа</em>?', lead: 'process.argv ещё не объясняли. Скажите свой вариант, потом откроем.', minutes: 2,
        notes: 'По одной карточке. Вторая объясняет первую: в начале argv два чужих элемента, поэтому slice(2).' },
      { self: 'Программе для терминала команду дают словами при запуске: `npm start -- add Позвонить маме`. Всё после `--` npm передаёт программе как есть.\n\nСлова лежат в массиве `process.argv`. Первые два элемента это путь к node и к файлу main.ts, поэтому `slice(2)`. Первое слово это команда, остальные собирает `...words`, как в JS #20.\n\nНеверную команду не пропускаем молча: пишем подсказку и ставим `process.exitCode = 1`. Код выхода 0 значит успех, другое число ошибку. По нему терминал и скрипты проверки узнают, что программа закончилась с ошибкой.',
        id: 'cli', focus: [[1, 3], [5, 9], [10, 13]], type: 'theory', tag: 'тема 5 из 5', section: 'Терминал', title: 'Команды <em>из терминала</em>',
        lead: 'Слова запуска и код выхода.', minutes: 3, file: 'main.ts',
        code: '// терминал: npm start -- add Позвонить маме\nconst [command, ...words] = process.argv.slice(2);\n// command = "add", words = ["Позвонить", "маме"]\n\nif (command === "add" && words.length > 0) {\n  await addTodo(words.join(" "));\n  console.log("Добавлено: " + words.join(" "));\n} else if (command === "list") {\n  await printTodos();\n} else {\n  console.log("Команды: list, add <текст>");\n  process.exitCode = 1;   // закончили с ошибкой\n}',
        items: [['slice(2)', 'Только ваши слова, без пути к node.', 'argv — слова запуска'], ['command', 'Первое слово выбирает действие.', 'command — команда'], ['exitCode = 1', '0 успех, другое число ошибка.', 'exit code — код выхода']],
        notes: 'printTodos выводит список задач, её пишут в практике (шаг 6). Покажите вживую: npm start -- fly, потом в терминале echo $? (PowerShell: $LASTEXITCODE) покажет 1. Слова без минуса npm передаёт и без «--», но слово с минусом, например --done, заберёт себе: поэтому «--» пишем всегда.' },
      { self: 'Попробуйте сами: возьмите команду и остальные слова из аргументов и склейте задачу.\n\nПотом откройте решение и сравните.', type: 'try', tag: 'пропуски', section: 'Терминал',
        title: 'Разберите <em>команду</em>', lead: 'Скажите, что вписать вместо ___. Потом откроем решение.', minutes: 2,
        code: [['задача', '// npm start -- add Купить хлеб\n//   command: первое слово\n//   words: остальные слова\n//   путь к node и к файлу пропустить']],
        file: 'main.ts', task: 'Что вписать вместо каждого ___?',
        how: 'const [command, ___words] = process.argv.___(2);\n\nif (command === "add") {\n  await addTodo(words.___(" "));\n}',
        answer: 'const [command, ...words] = process.argv.slice(2);\n\nif (command === "add") {\n  await addTodo(words.join(" "));\n}',
        lines: [['...words', 'все остальные слова массивом, как в JS #20.'], ['slice(2)', 'пропустить путь к node и к файлу.'], ['join(" ")', 'склеить слова через пробел: «Купить хлеб».']],
        notes: 'Доп. вопрос: «что будет, если запустить npm start -- add без текста?» words пустой: в теме проверка words.length > 0 и код выхода 1.' },
      { self: 'Типичные ошибки. Прочитайте, что хотели и что получилось, и ответьте на вопрос до того, как откроете исправление.', type: 'bugs', tag: 'отладка',
        section: 'Ошибки', title: 'Почему <em>не так</em>?', lead: 'Сначала читаем ошибку в терминале, потом исправляем.', minutes: 3,
        notes: 'Каждый раз спрашивайте: «что написано в терминале? какой код ошибки?»' },
      { type: 'type', project: 'Чек за дружбу', tag: 'проект урока', section: 'Практика', title: 'Чек <em>за дружбу</em>', lead: 'Печатаете программу, и она составляет счёт на имя вашего друга.', minutes: 17, self: 'Нажмите «Собрать проект»: код печатают поверх бледного образца. После каждого шага смотрите в терминал: чек растёт строка за строкой. Вывод записан с настоящего запуска. В конце проект можно скачать и запустить у себя с именем друга: рядом появится страница с чеком, её можно показать или отправить.', notes: 'Каждый печатает в своём темпе. На слайде видно, сколько собрал каждый. Ждать всех не нужно: не успели, продолжат дома с того же места. После второго шага спросите: «почему у Айпери две услуги, а в первом чеке все пять?» В первой команде слов нет. После четвёртого: «откуда второй запуск узнал номер 42?» Из файла counter.json: переменные первого запуска уже пропали.' },
      { self: 'В классе эту практику каждый делает сам, шаг за шагом, а преподаватель помогает. Сделайте так же.\n\nСкачайте ZIP, распакуйте и откройте папку в VS Code. В терминале: npm install (один раз), потом npm start. В конце npm run check: 0 ошибок.',
        type: 'practice', practice: 'joint', tag: 'каждый сам', section: 'Практика', title: 'Практика: <em>список дел в файле</em>',
        lead: 'path, readFile, ENOENT, writeFile, команды, process.argv.', minutes: 23, notes: 'Каждый делает сам по шагам ТЗ, вы ходите по классу и помогаете; где многие застряли, покажите шаг на экране. Сценарий: teacher/JOINT-GUIDE.md.' },
      { self: 'Проверьте себя: это те же пункты, что были на обложке. Получится сделать каждый без подсказки? Если не уверены, нажмите «К слайду» и вернитесь к теме.\n\nДальше самостоятельная работа. Домашнее задание ждёт в кабинете.',
        type: 'end', section: 'Итог', minutes: 3, notes: 'Откройте пункты по одному: группа говорит своими словами, вы открываете главное.' },
      { self: 'Весь урок на одном экране. Если какая-то строка непонятна, вернитесь к слайду с этой темой (кнопка «Слайды» внизу справа или клавиша G).',
        type: 'summary', part: 'concepts', tag: 'шпаргалка', section: 'Итог', title: 'Весь урок <em>на одном экране</em>',
        lead: 'Сфотографируйте или скачайте: она есть в архиве.', minutes: 1, notes: 'Не читайте: покажите и скажите, что она есть в архиве (SUMMARY.md).' },
      { self: 'Дополнительное задание: журнал расходов. readJson<T>, итоги по категориям, проверка ввода и отчёт в файл.\n\nПосле каждого шага запускайте программу. В конце npm run check: 0 ошибок.',
        type: 'practice', practice: 'solo', tag: 'по желанию', section: 'Практика', title: 'Дополнительно: <em>журнал расходов</em>',
        lead: 'readJson<T>, итоги, категории, проверка ввода, отчёт в файл.', minutes: 15, notes: 'Для тех, кто сделал практику урока раньше. Не успели: по желанию дома.' },
    ],

    // Сообщения ошибок взяты из настоящего запуска: tsc 5.6 с @types/node и Node.js через tsx (23.12)
    bugs: [
      { file: 'main.ts', title: 'Promise вместо текста', problem: 'Хотели прочитать задачи из файла, а TypeScript подчеркнул JSON.parse(text).', ask: 'Что вернул readFile без await?', bad: 'const text = readFile("todos.json", "utf8");\nJSON.parse(text);\n// Argument of type \'Promise<string>\' is not\n// assignable to parameter of type \'string\'.', good: 'const text = await readFile("todos.json", "utf8");', why: 'readFile возвращает обещание. Без await в text лежит Promise, а не строка.' },
      { file: 'main.ts', title: 'Buffer вместо строки', problem: 'Хотели вывести текст файла, а в терминале «<Buffer 5b 0a 20 …>».', ask: 'Чего не хватает при чтении?', bad: 'const text = await readFile("todos.json");\nconsole.log(text);   // <Buffer 5b 0a 20 20 …>', good: 'await readFile("todos.json", "utf8");', why: 'Без кодировки Node.js отдаёт сырые байты.' },
      { file: 'main.ts', title: 'Задача пропала', problem: 'Добавили задачу, а после перезапуска её нет.', ask: 'Куда пропала задача?', bad: 'todos.push(newTodo);\nconsole.log("Добавлено");\n// перезапуск: задачи нет', good: 'todos.push(newTodo);\nawait writeJson("todos.json", todos);', why: 'Память живёт до конца программы. На диск список записывает writeFile.' },
      { file: 'main.ts', title: 'ENOENT', problem: 'Хотели прочитать todos.json, а получили ENOENT.', ask: 'Что не так с именем или папкой?', bad: 'await readFile("todo.json", "utf8");\n// Error: ENOENT: no such file or directory,\n// open \'todo.json\'', good: '// проверьте имя файла и папку запуска\nconsole.log(process.cwd());\nawait readFile("todos.json", "utf8");', why: 'В имени опечатка, или программу запустили из другой папки: путь считается от process.cwd().' },
      { file: 'main.ts', title: 'Команда не та', problem: 'Запустили npm start -- add Хлеб, а программа пишет «Неизвестная команда: C:\\Program Files\\nodejs\\node.exe».', ask: 'Что лежит в argv[0]?', bad: 'const command = process.argv[0];\n// путь к node, а не "add"', good: 'const [command, ...words] = process.argv.slice(2);', why: 'Первые два элемента argv это путь к node и к файлу программы. Ваши слова начинаются с индекса 2.' },
      { file: 'main.ts', title: 'document в Node.js', problem: 'Хотели найти элемент страницы, а получили «document is not defined».', ask: 'Есть ли страница у Node.js?', bad: 'document.querySelector("#list");\n// ReferenceError: document is not defined', good: '// в Node.js вывод только в терминал\nconsole.log(todos.map((t) => t.text).join("\\n"));', why: 'В Node.js нет страницы. document и DOM есть только в браузере.' },
    ],

    practice: {
      joint: {
        title: 'Список дел в файле', files: 'src/main.ts',
        tasks: [
          ['Где мы', 'window · process', 'НОВОЕ'],
          ['path', 'basename · extname', 'модуль'],
          ['Прочитать', 'readFile + parse', 'НОВОЕ'],
          ['Нет файла', 'ENOENT', 'ошибка'],
          ['Записать', 'writeFile', 'НОВОЕ'],
          ['Команды', 'list · add · done', 'switch'],
          ['Аргументы', 'process.argv', 'НОВОЕ'],
          ['Сценарий', 'run([...])', 'проверка'],
        ],
      },
      solo: {
        title: 'Журнал расходов', files: 'src/main.ts',
        tasks: [
          ['Чтение', 'readJson<T>', 'generic'],
          ['Итого', 'reduce', 'total'],
          ['Категории', 'Record + for', 'словарь'],
          ['Добавить', 'writeJson', 'add'],
          ['Проверка', 'exitCode', 'ошибка'],
          ['Максимум', 'reduce', 'max'],
          ['Отчёт', 'writeFile', 'report.txt'],
          ['Аргументы', 'argv', 'сценарий'],
        ],
      },
    },

    glossary: [
      ['Среда выполнения', 'runtime', '«рантайм»', 'Node.js'],
      ['Запуск TypeScript', 'tsx', '«ти-эс-икс»', 'npm start'],
      ['Встроенный модуль', 'built-in module', '«билт-ин»', 'node:fs'],
      ['Файловая система', 'file system', '«файл систем»', 'readFile, writeFile'],
      ['Путь', 'path', '«пас»', 'node:path'],
      ['Кодировка', 'encoding', '«энкодинг»', '"utf8"'],
      ['Процесс', 'process', '«процесс»', 'process.argv'],
      ['Аргументы', 'arguments', '«аргументы»', 'npm start -- add'],
      ['Код выхода', 'exit code', '«эксит код»', 'process.exitCode'],
      ['Интерфейс командной строки', 'CLI', '«си-эл-ай»', 'команды в терминале'],
      ['Нет файла', 'ENOENT', '«и-ноу-энт»', 'no such file'],
      ['Сохранить надолго', 'persist', '«персист»', 'writeFile'],
      ['Сырые байты', 'Buffer', '«буфер»', 'без "utf8"'],
      ['Типы Node.js', '@types/node', '«тайпс нод»', 'devDependencies'],
    ],

    summary: [
      ['Запуск', 'runtime', ['`npm start` запускает `tsx src/main.ts`.', 'Вывод в терминале.', 'Нет document и window, есть process.']],
      ['Модули', 'node:', ['`import { readFile } from "node:fs/promises"`.', '`import path from "node:path"`.', '`path.join("data", "todos.json")`.']],
      ['Читать', 'read', ['`await readFile(f, "utf8")`: строка.', '`JSON.parse`: данные.', 'ENOENT: вернуть запасное значение.']],
      ['Писать', 'write', ['`push` меняет только память.', '`JSON.stringify(x, null, 2)`: текст.', '`await writeFile(f, text)`: на диск.']],
      ['Терминал', 'CLI', ['`npm start -- add Хлеб`.', '`process.argv.slice(2)`: слова.', '`process.exitCode = 1` при ошибке.']],
      ['Память и диск', 'state', ['Переменные живут до конца программы.', 'Файл остаётся после перезапуска.', 'Изменили данные: запишите файл.']],
    ],
    exceptions: [
      'readFile без await: Promise, а не текст.',
      'readFile без "utf8": Buffer, сырые байты.',
      'Изменили массив: файл сам не изменится, нужен writeFile.',
      'Путь считается от папки запуска, её даёт process.cwd().',
      'Нет файла: ошибка ENOENT. Поймайте её и верните запасное значение.',
      'Пишите npm start -- команда: после «--» npm ничего не забирает себе.',
      'process.argv: первые два элемента это путь к node и к файлу.',
      'document и window в Node.js не существуют.',
      'path.join на Windows ставит «\\»: не склеивайте пути руками.',
      'Код выхода 0 значит успех, другое число ошибку.',
    ],
  };
})();
