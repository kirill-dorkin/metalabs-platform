/* Node.js #1. Node.js и TypeScript на сервере */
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
    track: 'node', n: 1, title: 'Node.js и TypeScript на сервере',
    methods: ['readFile', 'writeFile', 'copyFile', 'basename', 'extname', 'parse', 'stringify', 'slice', 'reduce', 'find', 'filter'],
    materials: {
      joint: { title: 'Вместе: список дел в файле', files: ['src/main.ts', 'todos.json', 'package.json'] },
      solo: { title: 'Самостоятельно: журнал расходов', files: ['src/main.ts', 'expenses.json', 'package.json'] },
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
      h1: 'JavaScript<br><span>без браузера</span>',
      sub: 'Node.js запускает JS и TypeScript прямо на компьютере: файлы, терминал, а скоро — свой сервер вместо учебного server.ts.',
      pills: ['node:fs', 'node:path', 'await', 'JSON', 'process.argv', 'tsx'],
      console: [['typeof window', '"undefined"', 'string'], ['typeof process', '"object"', 'string'], ['readFile(…)', 'строка', 'string'], ['exitCode', '1', 'number']],
      input: 'npm start -- add Молоко',
      caption: 'node.js',
    },
    end: {
      h1: 'Программа читает,<br><em>файл помнит.</em>',
      p: 'Node.js — JavaScript на компьютере: модули node:fs и node:path, await для чтения и записи, JSON.parse и stringify, аргументы process.argv. Данные в памяти живут до конца программы, в файле — всегда.',
      tags: ['import { readFile } from "node:fs/promises"', 'await readFile(f, "utf8")', 'JSON.stringify(x, null, 2)', 'process.argv.slice(2)', 'process.exitCode = 1'],
      next: 'HTTP и свой сервер на чистом Node.js.',
    },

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

    guess: {
      main: {
        prompt: 'что будет?', cols: 4,
        items: [['document.querySelector в Node', '✗ ReferenceError', 'error'], ['readFile без await', 'Promise, а не текст', 'element'], ['readFile без "utf8"', 'Buffer, а не строка', 'element'], ['JSON.parse(текст файла)', 'массив / объект', 'element'],
          ['push без writeFile', 'файл не изменился', 'error'], ['readFile("nope.json")', '✗ ошибка ENOENT', 'error'], ['process.argv.slice(2)', 'аргументы команды', 'element'], ['npm start add Хлеб', '✗ нужно «--»', 'error']],
      },
    },

    slides: [
      { type: 'cover', section: 'Начало', minutes: 1, notes: 'Node.js #1. Весь React мы жили с учебным server.ts. Сегодня начинаем путь к настоящему серверу: JavaScript вне браузера. План: 5 — разминка, 30 — теория и схема, 35 — вместе, 15 — сами, 5 — итог.' },
      { type: 'quiz', tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>JSON</em>', lead: 'JS #23.', minutes: 2,
        code: 'const text = \'[{"id":1},{"id":2}]\';\nconsole.log(typeof text, text.length);\nconst list = JSON.parse(text);\nconsole.log(typeof list, list.length);', question: 'Что выведется во второй строке?', choices: ['string 2', 'object 2', 'object 19', 'string 19'], correct: 1,
        explain: 'Пока это строка — у неё 19 символов. После JSON.parse — массив из 2 объектов. Файл с диска — тоже строка, пока его не разобрать.', notes: 'Это пригодится через 5 минут: readFile отдаёт строку.' },
      { type: 'cards', tag: 'среда', section: 'Node.js', title: 'Браузер и <em>Node.js</em>', lead: 'Один язык — две разные среды.', minutes: 3,
        cards: [
          ['Браузер', 'страница', 'document · window · localStorage', 'Показывает интерфейс пользователю. Файлы компьютера недоступны.', 'React #1–18', '#61dafb'],
          ['Node.js', 'компьютер / сервер', 'fs · path · process · http', 'Нет окна и страницы. Есть файлы, процессы, сеть.', 'сегодня', '#5fa04e'],
          ['Общее', 'язык', 'JS · TS · fetch · Promise · JSON', 'Синтаксис, async/await, массивы и объекты — те же.', 'всё, что знаем', '#7956f7'],
        ],
        notes: 'Спросите: «что выведет console.log(document) в Node?» — ReferenceError.' },
      { type: 'theory', tag: 'модули', section: 'Node.js', title: 'Модули <em>Node</em>', lead: 'Встроенные модули — с префиксом node:. Устанавливать не нужно.', minutes: 4,
        code: 'import { readFile, writeFile, copyFile } from "node:fs/promises";\nimport path from "node:path";\n\npath.basename("data/todos.json");   // "todos.json"\npath.extname("data/todos.json");    // ".json"\npath.join("data", "todos.json");    // "data/todos.json" (на Windows — \\)\n\nprocess.argv;       // ["…/node", "…/main.ts", "add", "Хлеб"]\nprocess.exitCode = 1;   // программа завершится с ошибкой\nprocess.cwd();      // папка, откуда запустили',
        items: [['node:fs/promises', 'Файлы: читать, писать, копировать — через await.', 'file system'], ['node:path', 'Пути к файлам — правильно на любой ОС.', 'paths'], ['process', 'Сама программа: аргументы, папка, код выхода.', 'process']],
        notes: 'Типы для Node — пакет @types/node, он уже в package.json.' },
      { type: 'disk', tag: 'память и диск', section: 'Файлы', title: 'Память <em>и диск</em>', lead: 'Нажимайте «Следующий шаг»: где сейчас данные.', minutes: 5, steps: F.length, notes: 'Главное: изменить массив ≠ изменить файл. Нужен writeFile.' },
      { type: 'theory', tag: 'файлы', section: 'Файлы', title: 'Читать и <em>писать</em> JSON', lead: 'Два помощника на весь проект.', minutes: 5,
        code: 'async function readJson<T>(file: string, fallback: T): Promise<T> {\n  try {\n    return JSON.parse(await readFile(file, "utf8"));\n  } catch (e) {\n    // файла ещё нет — не беда\n    if ((e as NodeJS.ErrnoException).code === "ENOENT") return fallback;\n    throw e;                       // остальные ошибки — дальше\n  }\n}\n\nasync function writeJson(file: string, data: unknown) {\n  await writeFile(file, JSON.stringify(data, null, 2));\n}\n\nconst todos = await readJson<Todo[]>("todos.json", []);',
        items: [['"utf8"', 'Без кодировки придёт Buffer — байты.', 'encoding'], ['ENOENT', 'Код ошибки «нет такого файла».', 'error code'], ['null, 2', 'Отступы — файл читается глазами.', 'pretty JSON']],
        notes: 'Generic <T> (TS #4): readJson<Todo[]> — тип результата снаружи.' },
      { type: 'theory', tag: 'терминал', section: 'Терминал', title: 'Программа для <em>терминала</em>', lead: 'Аргументы, команды и код выхода.', minutes: 4,
        code: '// npm start -- add Позвонить маме\nconst args = process.argv.slice(2);   // ["add", "Позвонить", "маме"]\nconst [command, ...rest] = args;\n\nswitch (command) {\n  case "add":\n    await add(rest.join(" "));\n    break;\n  case "list":\n    await list();\n    break;\n  default:\n    console.log("Неизвестная команда: " + command);\n    process.exitCode = 1;            // для скриптов и CI\n}',
        items: [['--', 'Всё после «--» npm отдаёт программе.', 'npm args'], ['slice(2)', 'Первые два — путь к node и к файлу.', 'argv'], ['exitCode', '0 — успех, не 0 — ошибка.', 'exit code']],
        notes: 'Попробуйте в терминале: npm start -- list; echo $? (или $LASTEXITCODE в PowerShell).' },
      { type: 'guess', tag: 'игра', section: 'Закрепление', title: 'Что <em>будет</em>?', lead: 'Ученик отвечает — кликните по карточке.', minutes: 4, notes: 'Главные: readFile без await, push без writeFile, npm start без --.' },
      { type: 'bugs', tag: 'отладка', section: 'Ошибки', title: 'Почему <em>не так</em>?', lead: 'Ошибки с файлами и терминалом.', minutes: 4, notes: 'Учите читать сообщения Node: код ошибки и путь к файлу.' },
      { type: 'practice', practice: 'joint', tag: 'вместе', section: 'Практика', title: 'Вместе: <em>список дел в файле</em>', lead: 'path, readFile, ENOENT, writeFile, команды, process.argv.', minutes: 35, notes: 'Сценарий — teacher/JOINT-GUIDE.md.' },
      { type: 'practice', practice: 'solo', tag: 'сами', section: 'Практика', title: 'Самостоятельно: <em>журнал расходов</em>', lead: 'readJson&lt;T&gt;, итоги, категории, проверка ввода, отчёт в файл.', minutes: 15, notes: 'Спрашивайте: «где сейчас данные — в памяти или на диске?»' },
      { type: 'glossary', tag: 'словарь', section: 'Итог', title: 'Словарь <em>разработчика</em>', lead: 'Как это называют в документации, на собеседованиях и в команде.', minutes: 3, notes: 'Вы говорите русский термин — группа хором английский.' },
      { type: 'summary', part: 'concepts', tag: 'шпаргалка 1/2', section: 'Итог', title: 'Шпаргалка: <em>главное</em>', lead: 'Весь урок на одном экране.', minutes: 3, notes: 'Пусть сфотографируют или скачают.' },
      { type: 'summary', part: 'exceptions', tag: 'шпаргалка 2/2', section: 'Итог', title: 'Шпаргалка: <em>ловушки</em>', lead: 'Именно эти случаи дают ошибки в домашке.', minutes: 2, notes: 'Спросите 2–3 пункта: «почему так?»' },
      { type: 'end', section: 'Итог', minutes: 1, notes: 'Домашнее задание: утилита для JSON-файлов.' },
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
