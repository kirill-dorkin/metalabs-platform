/* Node.js #1. Node.js и TypeScript на сервере
   Переделан 27.11 ночью по образцу TypeScript #1 и порядку слайдов docs/STANDARD.md §2.6.0: цели и главное для итога, две разминки
   голосованием, «без кода» шаблоном движка (зал и кухня), у каждой темы вопрос до объяснения и действие после.
   Свои виды «браузер и Node.js» и «память и диск» оставлены внутри тем. Задания практики и домашнее задание прежние. */
(() => {
  const CODE = 'import { readFile, writeFile } from "node:fs/promises";\n\nconst text = await readFile("todos.json", "utf8");\nconst todos: Todo[] = JSON.parse(text);\n\ntodos.push({ id: 3, text: "Позвонить маме", done: false });\nconsole.log("В памяти: " + todos.length);\n\nawait writeFile("todos.json", JSON.stringify(todos, null, 2));\nconsole.log("Сохранено");';
  // mem — переменные программы, disk — файл, out — терминал
  const F = [
    { line: [1], mem: [], disk: 2, out: ['$ npm start'], arrow: null,
      say: '`tsx src/main.ts` запускает TypeScript в Node.js. Браузера нет — зато есть файлы, процессы, сеть. Модули Node подключаются с префиксом `node:`.', term: 'runtime — среда выполнения' },
    { line: [3], mem: [['text', '…ждём'], ['todos', '—']], disk: 2, out: ['$ npm start'], arrow: 'read', wait: true,
      say: '`readFile` просит операционную систему прочитать файл. Это долго (диск!) — поэтому await: программа ждёт, не блокируя Node.', term: 'async I/O' },
    { line: [3], mem: [['text', '"[{\\"id\\":1,…}]"'], ['todos', '—']], disk: 2, out: ['$ npm start'], arrow: 'read',
      say: 'С диска пришла СТРОКА. Это ещё не массив — просто текст из файла.', term: 'string — строка' },
    { line: [4], mem: [['text', '"[…]"'], ['todos', 'Todo[] · 2 шт.']], disk: 2, out: ['$ npm start'], arrow: null,
      say: '`JSON.parse` превратил текст в массив объектов (JS #23). Теперь с ним можно работать.', term: 'parse — разбор' },
    { line: [6, 7], mem: [['text', '"[…]"'], ['todos', 'Todo[] · 3 шт.']], disk: 2, out: ['$ npm start', 'В памяти: 3'], arrow: null, diff: true,
      say: 'push изменил массив в ПАМЯТИ. Файл на диске всё ещё старый — 2 задачи. Закроем программу — третья пропадёт.', term: 'memory ≠ disk' },
    { line: [9, 10], mem: [['text', '"[…]"'], ['todos', 'Todo[] · 3 шт.']], disk: 3, out: ['$ npm start', 'В памяти: 3', 'Сохранено'], arrow: 'write',
      say: '`writeFile` записал JSON.stringify(todos) на диск. null, 2 — отступы: файл удобно читать глазами.', term: 'persist — сохранить' },
    { line: [3], mem: [['text', '…'], ['todos', 'Todo[] · 3 шт.']], disk: 3, out: ['$ npm start', 'В памяти: 3', 'Сохранено', '$ npm start', 'В памяти: 4'], arrow: 'read',
      say: 'Следующий запуск прочитал уже 3 задачи из файла. Память живёт пока работает программа, файл — всегда.', term: 'persistence' },
  ];

  window.LESSON = {
    track: 'node', n: 1, title: 'Node.js и TypeScript на сервере', standard: 2,
    methods: ['readFile', 'writeFile', 'copyFile', 'basename', 'extname', 'parse', 'stringify', 'slice', 'reduce', 'find', 'filter'],
    materials: {
      joint: { title: 'Практика: список дел в файле', files: ['src/main.ts', 'todos.json', 'package.json'] },
      solo: { title: 'Дополнительно: журнал расходов', files: ['src/main.ts', 'expenses.json', 'package.json'] },
      homework: { title: 'Домашнее задание: утилита для JSON-файлов', files: ['src/main.ts', 'products.json', 'package.json'] },
    },
    platform: {
      homework: `«Утилита для JSON-файлов»

Программа для терминала на Node.js и TypeScript, которая управляет товарами в products.json: справка, статистика, поиск, фильтр по цене, добавление, изменение цены, удаление, резервная копия и экспорт в CSV. Команды передаются аргументами: npm start -- stats.

Как делать:
1. Скачайте homework.zip и распакуйте. Откройте папку в VS Code.
2. В терминале один раз: npm install
3. Запуск: npm start — выполнится сценарий; с аргументами: npm start -- add Колонка 3200
4. Код пишите в src/main.ts под каждым шагом ТЗ.
5. Проверка типов: npm run check — 0 ошибок.

Что нужно сделать (10 шагов):
• readJson / writeJson с обработкой «файла нет»;
• команды help, stats, find, cheap;
• add, price, remove с проверкой ввода и process.exitCode;
• backup через copyFile и экспорт в CSV;
• разбор process.argv и итоговый list.

В конце main.ts письменно ответьте на 3 вопроса.
Если что-то забыли — презентация урока или шпаргалка SUMMARY.md в архиве.`,
    },

    cover: {
      goals: [
        // третье значение — главное по теме одной строкой: его учитель открывает в итоге урока (docs/STANDARD.md §2.6.3)
        ['Запустить TypeScript на сервере через Node.js', 'env', 'Node.js это язык без браузера: нет document, есть файлы'],
        ['Подключить встроенные модули Node', 'modules', '`node:fs/promises` для файлов, `node:path` для путей'],
        ['Сохранить данные в JSON-файл', 'files', '`readFile` с "utf8", ENOENT значит файла нет, `writeFile` с отступами'],
        ['Принять команду из терминала', 'cli', '`process.argv.slice(2)`: команда и слова, `exitCode` при ошибке'],
      ],
    },
    end: {
      next: 'Node.js #2: HTTP и свой сервер на чистом Node.js.',
    },

    // «Без кода» (шаблон движка scene): браузер как зал, Node.js как кухня со складом
    scene: { main: { steps: [{ art: 'board', label: 'Браузер: зал', screen: true, title: 'ЗАЛ', rows: [['Меню', 'видно'], ['Кнопки', 'жмут']], say: 'Браузер как зал кофейни: гости видят меню и нажимают кнопки. Склада в зале нет.' }, { art: 'form', label: 'Node.js: кухня', title: 'СКЛАД', rows: [['Молоко', '20 л'], ['Зёрна', '5 кг'], ['Стаканы', '300']], say: 'Node.js как кухня: гостей не видно, зато есть склад. Здесь читают и записывают файлы.' }, { art: 'editor', label: 'Node.js', ok: true, lines: ['await readFile(', '  "todos.json", "utf8");'], bad: [2, 2, 14], tip: 'файл с диска', say: 'Язык тот же, TypeScript. Но в Node.js нет document, зато есть файлы, терминал и сеть.' }], sum: 'Node.js это тот же язык без браузера: файлы вместо страницы.', term: 'runtime — среда выполнения' } },

    views: {
      // Память программы ↔ файл на диске
      disk(s, st, h) {
        const i = Math.max(0, Math.min(st.step || 0, F.length - 1)), t = F[i];
        const mem = t.mem.length ? t.mem.map(([k, v]) => '<div class="nd-var"><code>' + k + '</code><b class="' + (v.startsWith('…') ? 'wait' : '') + '">' + h.esc(v) + '</b></div>').join('') : '<em>пусто — программа только начинает</em>';
        const rows = ['{ id: 1, "Купить хлеб" }', '{ id: 2, "Сделать ДЗ" }', '{ id: 3, "Позвонить маме" }'].slice(0, t.disk).map((r, k) => '<div class="nd-row' + (k === 2 && t.arrow === 'write' ? ' new' : '') + '">' + h.esc(r) + '</div>').join('');
        return '<div class="pair nd-pair"><div class="pane left"><div class="pane-heading"><span>src/main.ts</span><span>ШАГ ' + (i + 1) + ' / ' + F.length + '</span></div>' + h.codeWindow(CODE, { active: t.line }) + h.stepButtons(i, F.length) + '</div>'
          + '<div class="pane right"><div class="mem-step">' + h.rich(t.say) + h.term(t.term) + '</div>'
          + '<div class="nd-grid"><div class="nd-box mem' + (t.diff ? ' diff' : '') + '"><span class="caps">память программы</span>' + mem + '</div>'
          + '<div class="nd-arrow ' + (t.arrow || '') + '">' + (t.arrow === 'read' ? '← readFile' : t.arrow === 'write' ? 'writeFile →' : '') + '</div>'
          + '<div class="nd-box disk' + (t.diff ? ' diff' : '') + '"><span class="caps">диск · todos.json</span>' + rows + '</div></div>'
          + '<div class="nd-term"><span class="caps">терминал</span>' + t.out.map((x) => '<code class="' + (x.startsWith('$') ? 'cmd' : '') + '">' + h.esc(x) + '</code>').join('') + '</div></div></div>';
      },
    },

    slides: [
      { self: 'Тема урока: TypeScript на сервере. Чем Node.js отличается от браузера, какие у него модули, как сохранить данные в файл и принять команду из терминала.\n\nНа обложке четыре умения: в конце урока проверьте по ним себя.',
        type: 'cover', section: 'Начало', minutes: 1, notes: 'Прочитайте вслух четыре пункта. Начало блока Node.js: тот же TypeScript, но без браузера.' },
      { self: 'Разминка по уроку JS #23: JSON.parse превращает текст в объект или массив. До разбора это просто строка.\n\nСегодня так будем читать данные из файла.',
        type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>JSON</em>', lead: 'Урок JS #23: текст и данные.', minutes: 2,
        code: 'const text = \'[{"id":1},{"id":2}]\';\nconsole.log(typeof text, text.length);\nconst list = JSON.parse(text);\nconsole.log(typeof list, list.length);',
        question: 'Что выведется во второй строке?', choices: ['string 2', 'object 2', 'object 19', 'string 19'], correct: 1,
        explain: 'После разбора это массив из двух объектов: typeof даёт object, length равен 2. Файл с диска тоже придёт строкой, и её разбирают.',
        notes: 'Голосование.' },
      { self: 'Разминка по уроку TS #4: дженерик принимает тип снаружи, в угловых скобках.\n\nСегодня так скажем, какой тип у данных из файла: readJson<Todo[]>.',
        type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>дженерик</em>', lead: 'Урок TS #4: тип в угловых скобках.',
        minutes: 2, code: 'function first<T>(list: T[]): T {\n  return list[0];\n}\nconst a = first<string>(["латте", "чай"]);', question: 'Какой тип у a?',
        choices: ['string', 'T', 'any', 'string[]'], correct: 0,
        explain: 'T стал string, и функция возвращает string. readJson<Todo[]> так же вернёт список задач с подсказками полей.', notes: 'Голосование.' },
      { self: 'Node.js похож на кухню кофейни: гостей не видно, зато есть склад. Браузер как зал: меню и кнопки, а склада нет.\n\nЯзык один, TypeScript, но в Node.js нет document, зато есть файлы, терминал и сеть.\n\nЛистайте шаги кнопкой «Следующий шаг».',
        type: 'scene', demo: 'main', id: 'life', tag: 'без кода', section: 'Идея', title: 'Node.js: <em>кухня, а не зал</em>',
        lead: 'Тот же язык, другая среда.', minutes: 2, notes: 'Без кода. Спросите: «где в кофейне хранят запасы: в зале или на кухне?» Так и данные сервера.' },
      { self: 'Один язык, две среды. Слева браузер: страница, кнопки, document. Справа Node.js: страницы нет, зато есть файлы, терминал и сеть.\n\nСравните, что есть в каждой среде.', id: 'env', type: 'cards', tag: 'тема 1 из 4', section: 'Node.js', title: 'Браузер и <em>Node.js</em>', lead: 'Один язык — две разные среды.', minutes: 3,
        cards: [
          ['Браузер', 'страница', 'document · window · localStorage', 'Показывает интерфейс пользователю. Файлы компьютера недоступны.', 'React #1–18', '#61dafb'],
          ['Node.js', 'компьютер / сервер', 'fs · path · process · http', 'Нет окна и страницы. Есть файлы, процессы, сеть.', 'сегодня', '#5fa04e'],
          ['Общее', 'язык', 'JS · TS · fetch · Promise · JSON', 'Синтаксис, async/await, массивы и объекты — те же.', 'всё, что знаем', '#7956f7'],
        ],
        notes: 'Спросите: «что выведет console.log(document) в Node?» — ReferenceError.' },
      { self: 'Проверьте себя: что из этого есть в Node.js?', type: 'quiz', vote: true, tag: 'проверка', section: 'Node.js',
        title: 'Что есть <em>в Node.js</em>?', lead: 'Четыре инструмента.', minutes: 2, question: 'Что из этого есть в Node.js?',
        choices: ['readFile из node:fs', 'document.querySelector', 'window.alert', 'localStorage'], correct: 0,
        explain: 'В Node.js нет страницы: нет document, alert и localStorage. Зато есть файлы, терминал и сеть.', notes: 'Голосование.' },
      { self: 'Проверьте себя до объяснения: нужен путь к файлу data/todos.json, который будет работать и на Windows. Как его собрать?', type: 'quiz',
        vote: true, tag: 'как думаете', section: 'Модули', title: 'Путь <em>к файлу</em>', lead: 'И на Windows, и на Mac.', minutes: 2,
        question: 'Как собрать путь data/todos.json для любой системы?',
        choices: ['path.join("data", "todos.json")', '"data" + "/" + "todos.json"', 'document.path', 'new URL("todos.json")'], correct: 0,
        explain: 'На Windows папки разделяет обратная черта. path.join поставит правильную на любой системе.', notes: 'Голосование до объяснения.' },
      { self: 'Модули Node подключают через import с приставкой node:.\n\n`node:fs/promises` работает с файлами через await: читать, писать, копировать. `node:path` собирает и разбирает пути правильно на любой системе.\n\n`process` это сама программа: аргументы из терминала, папка запуска, код выхода.',
        id: 'modules', focus: [[1, 1], [2, 6], [8, 10]], type: 'theory', tag: 'тема 2 из 4', section: 'Модули', title: 'Модули <em>Node</em>',
        lead: 'Файлы, пути и сама программа.', minutes: 3, file: 'main.ts',
        code: 'import { readFile, writeFile } from "node:fs/promises";\nimport path from "node:path";\n\npath.basename("data/todos.json");   // "todos.json"\npath.extname("data/todos.json");    // ".json"\npath.join("data", "todos.json");    // data/todos.json\n\nprocess.argv;   // ["…/node", "…/main.ts", "add"]\nprocess.cwd();   // папка, откуда запустили\nprocess.exitCode = 1;   // завершится с ошибкой',
        items: [['node:fs/promises', 'Файлы: читать, писать, копировать через await.', 'file system — файловая система'], ['node:path', 'Пути к файлам правильно на любой системе.', 'path — путь'], ['process', 'Аргументы, папка запуска, код выхода.', 'process — процесс']],
        notes: 'Приставка node: показывает, что модуль встроенный, ставить его не нужно.' },
      { self: 'Попробуйте сами: подключите чтение файлов и соберите путь к файлу задач.', type: 'try', tag: 'пропуски', section: 'Модули',
        title: 'Подключите <em>модули</em>', lead: 'Скажите, что вписать вместо ___. Потом откроем решение.', minutes: 2,
        code: [['задача', '// подключить:\n//   readFile из модуля файлов\n//   path для путей\n// путь: папка data, файл todos.json']], file: 'main.ts',
        task: 'Что вписать вместо каждого ___?',
        how: 'import { ___ } from "node:fs/promises";\nimport path from "node:path";\n\nconst file = path.___("data", "todos.json");',
        answer: 'import { readFile } from "node:fs/promises";\nimport path from "node:path";\n\nconst file = path.join("data", "todos.json");',
        lines: [['{ readFile }', 'чтение файла из модуля fs/promises.'], ['path.join', 'путь с правильной чертой на любой системе.']],
        notes: 'Доп. вопрос: «а расширение файла?» path.extname(file).' },
      { self: 'Проверьте себя до объяснения: прочитали файл через readFile без второго аргумента. Что придёт?', type: 'quiz', vote: true, tag: 'как думаете',
        section: 'Файлы', title: 'Без <em>"utf8"</em>', lead: 'readFile("todos.json")', minutes: 2,
        code: 'const data = await readFile("todos.json");\nconsole.log(data);', question: 'Что выведется?',
        choices: ['Buffer: байты, а не текст', 'Строка с JSON', 'Массив задач', 'Ошибка'], correct: 0,
        explain: 'Без кодировки файл приходит байтами (Buffer). С "utf8" придёт строка, её разбирают через JSON.parse.', notes: 'Голосование до объяснения.' },
      { self: 'readFile с "utf8" даёт строку, JSON.parse делает из неё данные. Если файла ещё нет, Node бросает ошибку с кодом ENOENT: это не беда, возвращаем пустое значение.\n\nОстальные ошибки пропускаем дальше: о них надо знать.\n\nwriteFile с JSON.stringify(data, null, 2) пишет файл с отступами: его удобно читать глазами.',
        id: 'files', focus: [[3, 3], [5, 6], [11, 13]], type: 'theory', tag: 'тема 3 из 4', section: 'Файлы', title: 'Читать и <em>писать</em> JSON',
        lead: 'Файл как память программы.', minutes: 3, file: 'store.ts',
        code: 'async function readJson<T>(file: string, empty: T) {\n  try {\n    return JSON.parse(await readFile(file, "utf8")) as T;\n  } catch (e) {\n    const code = (e as NodeJS.ErrnoException).code;\n    if (code === "ENOENT") return empty;   // файла ещё нет\n    throw e;   // остальные ошибки дальше\n  }\n}\n\nasync function writeJson(file: string, data: unknown) {\n  await writeFile(file, JSON.stringify(data, null, 2));\n}\nconst todos = await readJson<Todo[]>("todos.json", []);',
        items: [['"utf8"', 'Без кодировки придут байты, Buffer.', 'encoding — кодировка'], ['ENOENT', 'Код ошибки «нет такого файла».', 'error code — код ошибки'], ['null, 2', 'Отступы: файл читается глазами.', 'pretty JSON — JSON с отступами']],
        notes: 'Связь с JS #24: localStorage в браузере, файл на сервере.' },
      { self: 'Пройдите по шагам, где сейчас данные: в памяти программы или в файле на диске. Смотрите, что остаётся после того, как программа закончилась.', type: 'disk', tag: 'память и диск', section: 'Файлы', title: 'Память <em>и диск</em>', lead: 'Нажимайте «Следующий шаг»: где сейчас данные.', minutes: 3, steps: F.length, notes: 'Главное: изменить массив ≠ изменить файл. Нужен writeFile.' },
      { self: 'Проверьте себя: файла todos.json ещё нет, программа запущена первый раз. Что вернёт readJson?', type: 'quiz', vote: true, tag: 'проверка',
        section: 'Файлы', title: 'Первый <em>запуск</em>', lead: 'Файла ещё нет.', minutes: 2, code: 'const todos = await readJson<Todo[]>("todos.json", []);',
        question: 'Что будет в todos?', choices: ['Пустой список: ошибка ENOENT поймана', 'Программа упадёт', 'readJson создаст файл', 'null'], correct: 0,
        explain: 'Нет файла, и readFile бросает ENOENT. readJson ловит её и возвращает значение по умолчанию, пустой список.', notes: 'Голосование.' },
      { self: 'Проверьте себя до объяснения: запустили программу так: npm start -- add Хлеб. Что лежит в process.argv.slice(2)?', type: 'quiz', vote: true,
        tag: 'как думаете', section: 'Терминал', title: 'Что <em>в argv</em>?', lead: 'npm start -- add Хлеб', minutes: 2,
        question: 'Что в process.argv.slice(2)?', choices: ['["add", "Хлеб"]', '["npm", "start"]', '"add Хлеб"', '["--", "add", "Хлеб"]'], correct: 0,
        explain: 'Первые два элемента это путь к node и к файлу программы. Всё после «--» npm отдаёт программе словами.', notes: 'Голосование до объяснения.' },
      { self: 'Программа для терминала получает слова после «--»: `process.argv.slice(2)`. Первое слово это команда, остальные её аргументы.\n\nswitch выбирает, что делать по команде.\n\nНеизвестная команда: сообщение и `process.exitCode = 1`. Код выхода 0 значит успех, другой значит ошибку: это понимают скрипты и проверки.',
        id: 'cli', focus: [[1, 1], [2, 3], [11, 13]], type: 'theory', tag: 'тема 4 из 4', section: 'Терминал', title: 'Программа для <em>терминала</em>',
        lead: 'Команды и код выхода.', minutes: 3, file: 'main.ts',
        code: '// npm start -- add Позвонить маме\nconst [command, ...rest] = process.argv.slice(2);\n// command = "add", rest = ["Позвонить", "маме"]\nswitch (command) {\n  case "add":\n    await add(rest.join(" "));\n    break;\n  case "list":\n    await list();\n    break;\n  default:\n    console.log("Неизвестная команда: " + command);\n    process.exitCode = 1;\n}',
        items: [['--', 'Всё после «--» npm отдаёт программе.', 'npm args — аргументы npm'], ['slice(2)', 'Первые два это путь к node и к файлу.', 'argv — аргументы'], ['exitCode', '0 значит успех, другой значит ошибку.', 'exit code — код выхода']],
        notes: 'Связь с JS #20: деструктуризация с ...rest.' },
      { self: 'Попробуйте сами: возьмите команду и остальные слова из аргументов.', type: 'try', tag: 'пропуски', section: 'Терминал',
        title: 'Разберите <em>команду</em>', lead: 'Скажите, что вписать вместо ___. Потом откроем решение.', minutes: 2,
        code: [['задача', '// npm start -- add Купить хлеб\n//   command: первое слово\n//   rest: остальные слова\n//   путь к node и файлу пропустить']],
        file: 'main.ts', task: 'Что вписать вместо каждого ___?', how: 'const [command, ___rest] = process.argv.___(2);',
        answer: 'const [command, ...rest] = process.argv.slice(2);',
        lines: [['...rest', 'все остальные слова массивом, как в JS #20.'], ['slice(2)', 'пропустить путь к node и к файлу.']],
        notes: 'Доп. вопрос: «как склеить rest в задачу?» rest.join(" ").' },
      { self: 'Типичные ошибки. Прочитайте, что хотели и что получилось, и ответьте на вопрос до того, как откроете исправление.', type: 'bugs', tag: 'отладка',
        section: 'Ошибки', title: 'Почему <em>не так</em>?', lead: 'Сначала читаем ошибку в терминале, потом исправляем.', minutes: 3,
        notes: 'Каждый раз спрашивайте: «что написано в терминале? какой код ошибки?»' },
      { type: 'type', tag: 'на время', section: 'Практика', title: 'Печатаем <em>код</em>', lead: 'Код из тем урока: наберите его сами и сравните с прошлым разом.', minutes: 5, self: "Нажмите на код и печатайте прямо по нему, пока идёт время. Ещё не набранное — бледное, набранное верно — ярким цветом, ошибка — красным. Раскладка — английская. Отступы в начале строк можно не ставить. Результат — знаков в минуту: в следующий раз сравните с собой.", notes: 'Выберите время на код (− и +) и нажмите «Старт» — у всех пойдёт время; самим печатать не нужно. Под кодом видно, кто сколько набрал. «Закончить» — остановить раньше, «Следующий код» — дальше. Цель — привычка печатать код быстро, а не соревнование: результат каждый видит только свой.' },
      { self: 'В классе эту практику каждый делает сам, шаг за шагом, а преподаватель помогает. Сделайте так же.\n\nСкачайте ZIP, распакуйте и откройте папку в VS Code. В терминале: npm install (один раз), потом npm start. В конце npm run check: 0 ошибок.',
        type: 'practice', practice: 'joint', tag: 'каждый сам', section: 'Практика', title: 'Практика: <em>список дел в файле</em>',
        lead: 'path, readFile, ENOENT, writeFile, команды, process.argv.', minutes: 35, notes: 'Каждый делает сам по шагам ТЗ, вы ходите по классу и помогаете; где многие застряли, покажите шаг на экране. Сценарий: teacher/JOINT-GUIDE.md.' },
      { self: 'Проверьте себя: это те же пункты, что были на обложке. Получится сделать каждый без подсказки? Если не уверены, нажмите «К слайду» и вернитесь к теме.\n\nПотом пройдите тест урока. Дальше самостоятельная работа и домашнее задание.',
        type: 'end', section: 'Итог', minutes: 3, notes: 'Откройте пункты по одному: группа говорит своими словами, вы открываете главное. Потом тест урока.' },
      { self: 'Весь урок на одном экране. Если какая-то строка непонятна, вернитесь к слайду с этой темой (кнопка «Слайды» внизу справа или клавиша G).',
        type: 'summary', part: 'concepts', tag: 'шпаргалка', section: 'Итог', title: 'Весь урок <em>на одном экране</em>',
        lead: 'Сфотографируйте или скачайте: она есть в архиве.', minutes: 1, notes: 'Не читайте: покажите и скажите, что она есть в архиве (SUMMARY.md).' },
      { self: 'Дополнительное задание: журнал расходов. readJson<T>, итоги по категориям, проверка ввода и отчёт в файл.\n\nПосле каждого шага запускайте программу. В конце npm run check: 0 ошибок.',
        type: 'practice', practice: 'solo', tag: 'по желанию', section: 'Практика', title: 'Дополнительно: <em>журнал расходов</em>',
        lead: 'readJson<T>, итоги, категории, проверка ввода, отчёт в файл.', minutes: 15, notes: 'Для тех, кто сделал практику урока раньше. Не успели: по желанию дома.' },
    ],

    bugs: [
      { title: 'Promise вместо текста', problem: 'Хотели прочитать задачи из файла, а JSON.parse упал: «[object Promise]».', ask: 'Что вернул readFile без await?', bad: 'const text = readFile("todos.json", "utf8");\nJSON.parse(text);\n// SyntaxError: "[object Promise]"', good: 'const text = await readFile("todos.json", "utf8");', why: 'readFile асинхронный — без await придёт Promise.' },
      { title: 'Buffer вместо строки', problem: 'Хотели вывести текст файла, а в консоли «<Buffer 5b 7b …>».', ask: 'Чего не хватает при чтении?', bad: 'const text = await readFile("todos.json");\nconsole.log(text);   // <Buffer 5b 7b …>', good: 'await readFile("todos.json", "utf8");', why: 'Без кодировки Node отдаёт сырые байты.' },
      { title: 'Задача пропала', problem: 'Добавили задачу, а после перезапуска её нет.', ask: 'Куда пропала задача?', bad: 'todos.push(newTodo);\nconsole.log("Добавлено");\n// перезапуск — задачи нет', good: 'todos.push(newTodo);\nawait writeFile("todos.json", JSON.stringify(todos, null, 2));', why: 'Память живёт до конца программы. Сохранять — writeFile.' },
      { title: 'ENOENT', problem: 'Хотели прочитать todos.json, а получили ENOENT.', ask: 'От какой папки считается путь?', bad: 'await readFile("todo.json", "utf8");\n// Error: ENOENT: no such file or directory', good: '// проверьте имя и папку запуска\nprocess.cwd();\n// или readJson(file, []) с запасным значением', why: 'Путь считается от папки, откуда запустили программу.' },
      { title: 'Аргументы не дошли', problem: 'Запустили npm start add Хлеб, а process.argv.slice(2) пустой.', ask: 'Как передать аргументы через npm?', bad: 'npm start add Хлеб\n// process.argv.slice(2) → []', good: 'npm start -- add Хлеб', why: 'npm забирает аргументы себе. «--» — «дальше для программы».' },
      { title: 'document в Node', problem: 'Хотели найти элемент страницы в Node, а получили «document is not defined».', ask: 'Есть ли страница у Node?', bad: 'document.querySelector("#list");\n// ReferenceError: document is not defined', good: '// в Node — только терминал и файлы\nconsole.log(list.join("\\n"));', why: 'В Node нет страницы. DOM — только в браузере.' },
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
          ['Категории', 'Record', 'reduce'],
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
      ['Встроенный модуль', 'built-in module', '«билт-ин»', 'node:fs'],
      ['Файловая система', 'file system', '«эф-эс»', 'readFile, writeFile'],
      ['Путь', 'path', '«пас»', 'node:path'],
      ['Кодировка', 'encoding', '«энкодинг»', '"utf8"'],
      ['Процесс', 'process', '«процесс»', 'process.argv'],
      ['Аргументы', 'arguments', '«аргументы»', 'npm start -- add'],
      ['Код выхода', 'exit code', '«эксит код»', 'process.exitCode'],
      ['Интерфейс командной строки', 'CLI', '«си-эл-ай»', 'команды в терминале'],
      ['Ввод-вывод', 'I/O', '«ай-оу»', 'диск, сеть'],
      ['Нет файла', 'ENOENT', '«и-ноу-энт»', 'no such file'],
      ['Сохранить надолго', 'persist', '«персист»', 'writeFile'],
      ['Сырые байты', 'Buffer', '«буфер»', 'без "utf8"'],
      ['Типы Node', '@types/node', '«тайпс нод»', 'devDependencies'],
    ],

    summary: [
      ['Node.js', 'runtime', ['JS/TS вне браузера.', 'Нет document и window.', 'Есть fs, path, process.']],
      ['Модули', 'node:', ['`import { readFile } from "node:fs/promises"`.', '`import path from "node:path"`.', 'Типы — @types/node.']],
      ['Читать', 'read', ['`await readFile(f, "utf8")` → строка.', '`JSON.parse` → объект.', 'ENOENT → запасное значение.']],
      ['Писать', 'write', ['`JSON.stringify(x, null, 2)`.', '`await writeFile(f, text)`.', '`copyFile` — резервная копия.']],
      ['Терминал', 'CLI', ['`process.argv.slice(2)` — аргументы.', '`npm start -- команда`.', '`process.exitCode = 1` при ошибке.']],
      ['Память', 'state', ['Переменные — до конца программы.', 'Файл — навсегда.', 'Изменили — сохраните.']],
    ],
    exceptions: [
      'readFile без await — Promise, а не текст.',
      'readFile без "utf8" — Buffer.',
      'Изменили массив — файл сам не изменится.',
      'Путь считается от папки запуска (process.cwd()).',
      'Нет файла — ошибка ENOENT; ловите и возвращайте запасное значение.',
      'npm start без «--» не передаст аргументы.',
      'process.argv: первые два элемента — не ваши аргументы.',
      'document и window в Node не существуют.',
      'path.join на Windows ставит «\\» — не склеивайте пути руками.',
      'Код выхода 0 — успех, остальные — ошибка.',
    ],
  };
})();
