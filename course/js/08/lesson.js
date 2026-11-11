/* JavaScript #8. Строки */
window.LESSON = {
  track: 'js', n: 8, title: 'Строки',
  standard: 2, // слайды по правилу «ничего необъявленного и непройденного» — scripts/lint-slides.mjs
  methods: ['toUpperCase', 'toLowerCase', 'trim', 'startsWith', 'endsWith', 'indexOf', 'slice', 'replace', 'replaceAll', 'at', 'repeat', 'padStart'],
  materials: {
    joint: { title: 'Вместе: поиск по меню', files: ['script.js', 'index.html'] },
    solo: { title: 'Самостоятельно: имя и телефон', files: ['script.js', 'index.html'] },
    homework: { title: 'Домашнее задание: генератор никнеймов', files: ['script.js', 'index.html'] },
  },
  platform: {
    homework: `«Генератор никнеймов»

Из имени, фамилии, года и города соберите игроку инициалы, никнейм, почту и подпись. Всё — методами строк и шаблонными строками.

Как делать:
1. Скачайте homework.zip и распакуйте.
2. Откройте папку в VS Code, а index.html — в браузере. Консоль: F12 → Console.
3. В script.js только задание в комментариях. Код пишите под каждым шагом.
4. После каждого шага: Ctrl+S → F5 → сверьте вывод с «Проверкой».

Что нужно сделать (9 шагов):
• символы по индексу и длина строки;
• slice, toLowerCase / toUpperCase;
• includes, endsWith — проверки;
• repeat — маска для фамилии;
• шаблонная строка с \${…}.

В конце файла письменно ответьте на 3 вопроса.
Если что-то забыли — презентация урока или шпаргалка SUMMARY.md в архиве.`,
  },

  cover: {
    h1: 'Строки<br><span>по буквам</span>',
    sub: 'Строка — цепочка символов с номерами. Длина, поиск, регистр, вырезание кусков и шаблонные строки с ${…}.',
    pills: ['length', '[0] · at(-1)', 'toUpperCase', 'trim', 'includes', 'slice', '`${…}`'],
    console: [['"Привет".length', '6', 'number'], ['"кофе".toUpperCase()', '"КОФЕ"', 'string'], ['"Бишкек".slice(0, 3)', '"Биш"', 'string'], ['"  ок ".trim()', '"ок"', 'string']],
    input: 'console.log(`Привет, ${name}!`);',
  },
  end: {
    h1: 'Строку не меняем —<br><em>получаем новую.</em>',
    p: 'Символы нумеруются с нуля, length — сколько их. Методы строк возвращают НОВУЮ строку, исходная остаётся прежней. Шаблонные строки собирают текст без плюсов.',
    tags: ['s.length', 's[0] · s.at(-1)', 's.trim().toLowerCase()', 's.includes("…")', 's.slice(0, 3)', '`${a} и ${b}`'],
    next: 'массивы — списки значений: индексы, push и pop, изменение элементов.',
  },

  run: {
    search: {
      code: 'const menu = "Капучино, Латте, Раф";\nconst query = "  ЛАТ  ";\n\nconst clean = query.trim().toLowerCase();\nconst found = menu.toLowerCase().includes(clean);\nconst pos = menu.toLowerCase().indexOf(clean);\n\nconsole.log(clean);\nconsole.log(found, pos);\nconsole.log(menu.slice(pos, pos + 5));',
      steps: [
        { line: [1, 2], vars: [['menu', '"Капучино, Латте, Раф"', 'string', 'new'], ['query', '"  ЛАТ  "', 'string', 'new']], logs: [], label: 'Пользователь ввёл запрос с пробелами и заглавными — так бывает всегда.' },
        { line: 4, vars: [['menu', '"Капучино, Латте, Раф"', 'string'], ['query', '"  ЛАТ  "', 'string'], ['clean', '"лат"', 'string', 'new']], logs: [], label: 'Цепочка: `trim()` убрал пробелы, `toLowerCase()` сделал строчные. Каждый метод вернул НОВУЮ строку.', term: 'method chaining — цепочка методов' },
        { line: 5, vars: [['menu', '"Капучино, Латте, Раф"', 'string'], ['query', '"  ЛАТ  "', 'string'], ['clean', '"лат"', 'string'], ['found', 'true', 'boolean', 'new']], logs: [], label: 'Ищем без учёта регистра: меню тоже приводим к строчным. `includes` → `true`.', term: 'case-insensitive — без учёта регистра' },
        { line: 6, vars: [['menu', '"Капучино, Латте, Раф"', 'string'], ['clean', '"лат"', 'string'], ['found', 'true', 'boolean'], ['pos', '10', 'number', 'new']], logs: [], label: '`indexOf` — с какой позиции начинается. 10 — считаем с нуля. Не нашёл бы — `-1`.', term: 'indexOf — позиция' },
        { line: 10, vars: [['menu', '"Капучино, Латте, Раф"', 'string'], ['clean', '"лат"', 'string'], ['found', 'true', 'boolean'], ['pos', '10', 'number']], logs: [['лат', 'string'], ['true 10', 'string'], ['Латте', 'string']], label: '`slice(10, 15)` вырезал 5 символов из исходной строки — с заглавной, как в меню.', term: 'slice — вырезать кусок' },
      ],
    },
    tpl: {
      code: 'const name = "Айдай";\nconst items = 3;\nconst price = 180;\n\nconst a = "Привет, " + name + "! Товаров: " + items;\nconst b = `Привет, ${name}! Товаров: ${items}`;\nconst c = `Итого: ${items * price} сом`;\n\nconsole.log(a === b);\nconsole.log(c);',
      steps: [
        { line: 5, vars: [['a', '"Привет, Айдай! Товаров: 3"', 'string', 'new']], logs: [], label: 'Склейка плюсами: легко забыть пробел или кавычку.' },
        { line: 6, vars: [['a', '"Привет, Айдай! Товаров: 3"', 'string'], ['b', '"Привет, Айдай! Товаров: 3"', 'string', 'new']], logs: [], label: 'Обратные кавычки `` ` `` и `${…}` — значение подставляется прямо в текст.', term: 'template literal — шаблонная строка' },
        { line: 7, vars: [['a', '"Привет, Айдай! Товаров: 3"', 'string'], ['b', '"Привет, Айдай! Товаров: 3"', 'string'], ['c', '"Итого: 540 сом"', 'string', 'new']], logs: [], label: 'В `${…}` можно любое выражение: расчёт, вызов функции, тернарный оператор.', term: 'interpolation — подстановка' },
        { line: 10, vars: [['a', '"Привет, Айдай! Товаров: 3"', 'string'], ['b', '"Привет, Айдай! Товаров: 3"', 'string'], ['c', '"Итого: 540 сом"', 'string']], logs: [['true', 'boolean'], ['Итого: 540 сом', 'string']], label: 'Результат одинаковый — но шаблон читается легче. В командах пишут так.' },
      ],
    },
  },

  lab: {
    main: {
      var: 's',
      picks: [['"  Кофе Латте  "', '  Кофе Латте  '], ['"ЧАЙ"', 'ЧАЙ'], ['"какао"', 'какао'], ['""', ''], ['"Бишкек"', 'Бишкек']],
      rows: [
        ['s.length', (v) => [String(v.length), 'number', 'сколько символов (пробелы тоже)']],
        ['s.trim()', (v) => ['"' + v.trim() + '"', 'string', 'без пробелов по краям']],
        ['s.toLowerCase()', (v) => ['"' + v.toLowerCase() + '"', 'string', 'все строчные']],
        ['s.includes("ка")', (v) => [String(v.includes('ка')), 'boolean', 'есть ли кусок — регистр важен']],
        ['s.slice(0, 3)', (v) => ['"' + v.slice(0, 3) + '"', 'string', 'символы с 0 по 2']],
      ],
    },
  },

  views: {
    // Строка по буквам: ячейки с индексами, методы подсвечивают диапазон
    chars(s, st, h) {
      const word = s.word, ops = s.ops, i = st.pick ?? 0, op = ops[i];
      const [from, to] = op.range(word);
      const cells = [...word].map((ch, k) => '<div class="ch-cell ' + (k >= from && k < to ? 'hit' : '') + '"><i>' + k + '</i><b>' + (ch === ' ' ? '␣' : h.esc(ch)) + '</b><em>' + (k - word.length) + '</em></div>').join('');
      return '<div class="ch-wrap"><div class="conv-picks">' + ops.map((o, k) => '<button class="conv-pick ' + (k === i ? 'on' : '') + '" data-action="conv" data-value="' + k + '">' + h.hlJS(o.expr) + '</button>').join('') + '</div>'
        + '<div class="ch-word"><span class="caps">const s = "' + h.esc(word) + '"</span><div class="ch-row">' + cells + '</div><div class="ch-legend"><span>индекс с начала: 0, 1, 2…</span><span>с конца: −1, −2…</span></div></div>'
        + '<div class="ch-result"><code>' + h.hlJS(op.expr) + '</code><b>→</b><code class="ch-out">' + h.hlJS(op.out(word)) + '</code><p>' + h.rich(op.say) + '</p></div></div>';
    },
  },

  guess: {
    main: {
      prompt: 'что вернёт?', cols: 4,
      items: [['"Кофе".length', '4', 'number'], ['"Кофе"[0]', '"К"', 'string'], ['"Кофе"[4]', 'undefined', 'undefined'], ['"Кофе".at(-1)', '"е"', 'string'],
        ['"Чай".includes("ч")', 'false — регистр!', 'boolean'], ['"Бишкек".indexOf("Ош")', '-1', 'number'], ['"Латте".slice(1, 3)', '"ат"', 'string'], ['`2 + 2 = ${2 + 2}`', '"2 + 2 = 4"', 'string']],
    },
  },

  slides: [
    { type: 'cover', section: 'Начало', minutes: 1, notes: 'Урок 8. Строки — самый частый тип данных: имена, адреса, поиск, сообщения. Сегодня — разбирать и собирать текст. План: 5 — разминка, 40 — теория с демо, 25 — вместе, 15 — сами, 5 — шпаргалка.' },
    { type: 'quiz', tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>стрелки</em>', lead: 'Прошлый урок.', minutes: 2,
      code: 'const shout = (text) => {\n  text + "!";\n};\nconsole.log(shout("Ура"));', question: 'Что выведется?', choices: ['Ура!', 'undefined', 'Ура', 'Ошибка'], correct: 1,
      explain: 'С `{ }` нужен `return`. Без него — `undefined`. Короче: `(text) => text + "!"`.', notes: '' },
    { type: 'theory', tag: 'символы', section: 'Символы', title: 'Строка — это <em>цепочка символов</em>', lead: 'У каждого символа есть номер — индекс. Счёт идёт с нуля.', minutes: 3,
      code: 'const word = "Кофе";\n\nconsole.log(word.length);  // 4 — сколько символов\nconsole.log(word[0]);      // К — первый\nconsole.log(word[3]);      // е — последний\nconsole.log(word[4]);      // undefined — такого нет\nconsole.log(word.at(-1));  // е — последний, с конца\n\nconsole.log("Чай латте".length); // 9 — пробел тоже',
      items: [['Индекс с нуля', 'Первый символ — `[0]`, последний — `[length - 1]`.', 'index — индекс'], ['length', 'Количество символов. Свойство — без скобок!', 'length — длина'], ['at(-1)', 'Отрицательный индекс — счёт с конца. `[-1]` так не работает, только `at`.', 'at — символ по позиции']],
      notes: 'Покажите на доске: К-о-ф-е, под ними 0-1-2-3. Длина 4, но последний индекс 3 — это путает всех.' },
    { type: 'quiz', tag: 'проверка', section: 'Символы', title: 'За <em>границей</em>', lead: 'В слове 4 буквы.', minutes: 1,
      code: 'const word = "Кофе";\nconsole.log(word[4]);', question: 'Что выведется?', choices: ['"е"', 'undefined', '""', 'Ошибка'], correct: 1,
      explain: 'Индексы 0–3. Символа с индексом 4 нет — `undefined`, ошибки JS не покажет.', notes: '' },
    { type: 'theory', tag: 'методы', section: 'Методы', title: 'Регистр, пробелы и <em>поиск</em>', lead: 'Методы строки — готовые действия. Вызываются через точку и со скобками.', minutes: 3,
      code: 'console.log("Кофе".toUpperCase());   // КОФЕ\nconsole.log("ЧАЙ".toLowerCase());    // чай\nconsole.log("  Айдай  ".trim());     // Айдай\n\nconsole.log("Капучино".includes("пуч"));    // true\nconsole.log("Капучино".startsWith("Кап"));  // true\nconsole.log("photo.png".endsWith(".png"));  // true\n\n// регистр важен:\nconsole.log("Чай".includes("чай"));  // false',
      items: [['Регистр', '`toUpperCase` / `toLowerCase` — для сравнения без учёта регистра.', 'case — регистр'], ['trim', 'Пробелы по краям — главный мусор во вводе пользователя.', 'whitespace — пробельные символы'], ['includes · startsWith · endsWith', 'Вопросы к строке — ответ `true` / `false`.', 'search — поиск']],
      notes: 'Перед сравнением пользовательского ввода всегда: trim().toLowerCase().' },
    { type: 'theory', tag: 'вырезать', section: 'Методы', title: '<em>slice</em>, <em>indexOf</em>, <em>replace</em>', lead: 'Найти кусок, вырезать, заменить.', minutes: 3,
      code: 'const email = "aidai@mail.kg";\nconst at = email.indexOf("@");\n\nconsole.log(at);                  // 5\nconsole.log(email.slice(0, at));  // aidai\nconsole.log(email.slice(at + 1)); // mail.kg\n\nconst tea = "Чай с сахаром";\nconst honey = tea.replace("сахаром", "мёдом");\nconsole.log(honey);               // Чай с мёдом\n\nconst phone = "8-555-12-34";\nconsole.log(phone.replaceAll("-", "")); // 85551234',
      items: [['indexOf', 'Где начинается кусок. Нет — `-1`.', 'indexOf — позиция'], ['slice(начало, конец)', 'Конец не включается. Без конца — до конца строки.', 'slice — срез'], ['replace · replaceAll', 'Заменить первое совпадение или все. Возвращают новую строку.', 'replace — заменить']],
      notes: 'Сначала indexOf находит позицию, потом slice режет по ней. Дальше эти два метода увидим на слайде «по буквам» и в поиске по меню.' },
    { type: 'chars', tag: 'по буквам', section: 'Методы', title: 'Строка <em>по буквам</em>', lead: 'Выберите выражение — подсветятся символы, которые оно берёт.', minutes: 4, word: 'JavaScript',
      ops: [
        { expr: 's[0]', range: () => [0, 1], out: (w) => '"' + w[0] + '"', say: 'Первый символ — индекс 0.' },
        { expr: 's[4]', range: () => [4, 5], out: (w) => '"' + w[4] + '"', say: 'Пятый символ — индекс 4. Считаем с нуля!' },
        { expr: 's.at(-1)', range: (w) => [w.length - 1, w.length], out: (w) => '"' + w.at(-1) + '"', say: 'Последний — `at(-1)`.' },
        { expr: 's.length', range: (w) => [0, w.length], out: (w) => String(w.length), say: 'Все символы: 10. Последний индекс — 9.' },
        { expr: 's.slice(0, 4)', range: () => [0, 4], out: (w) => '"' + w.slice(0, 4) + '"', say: 'С 0 до 4, НЕ включая 4.' },
        { expr: 's.slice(4)', range: (w) => [4, w.length], out: (w) => '"' + w.slice(4) + '"', say: 'С 4 и до конца.' },
        { expr: 's.indexOf("S")', range: (w) => [w.indexOf('S'), w.indexOf('S') + 1], out: (w) => String(w.indexOf('S')), say: 'Позиция первой «S». Регистр важен: «s» не найдётся.' },
        { expr: 's.slice(-6)', range: (w) => [w.length - 6, w.length], out: (w) => '"' + w.slice(-6) + '"', say: 'Отрицательное — от конца: последние 6.' },
      ],
      notes: 'Главное правило slice: начало включается, конец — нет. slice(0, 4) — 4 символа.' },
    { type: 'lab', tag: 'лаборатория', section: 'Методы', title: 'Лаборатория <em>строк</em>', lead: 'Выберите строку — посмотрите, что вернёт каждый метод.', minutes: 3, notes: 'Пустая строка: length 0, slice → "". «ЧАЙ».includes("ка») → false: регистр.' },
    { type: 'run', demo: 'search', tag: 'по шагам', section: 'Методы', title: 'Поиск <em>без учёта регистра</em>', lead: 'Как работает поиск на любом сайте.', minutes: 4, notes: 'Это реальный алгоритм поиска в интернет-магазине. Цепочка методов — привычный стиль.' },
    { type: 'theory', tag: 'шаблоны', section: 'Шаблонные строки', title: 'Шаблонные строки <em>`${…}`</em>', lead: 'Обратные кавычки — и значения подставляются прямо в текст.', minutes: 3,
      code: 'const name = "Айдай";\nconst items = 3;\n\n// склейка\n"Привет, " + name + "! Товаров: " + items\n\n// шаблон\n`Привет, ${name}! Товаров: ${items}`\n`Итого: ${items * 180} сом`\n`Статус: ${items > 0 ? "есть" : "пусто"}`',
      items: [['Обратные кавычки', 'Клавиша Ё (в английской раскладке). Не путать с `\'` и `"`.', 'backtick — обратная кавычка'], ['${выражение}', 'Внутри — любое выражение: переменная, расчёт, тернарный.', 'interpolation — интерполяция'], ['Многострочные', 'В шаблоне можно переносить строки — перенос сохранится.', 'multiline string — многострочная строка']],
      notes: 'В обычных кавычках ${name} не работает — выведется как текст. Частая ошибка.' },
    { type: 'run', demo: 'tpl', tag: 'по шагам', section: 'Шаблонные строки', title: 'Склейка или <em>шаблон</em>', lead: 'Один результат — разная читаемость.', minutes: 2, notes: 'Спросите: «где легче найти ошибку с пробелом?».' },
    { type: 'quiz', tag: 'проверка', section: 'Шаблонные строки', title: 'Строка <em>изменилась</em>?', lead: 'Вызвали метод и не сохранили результат.', minutes: 1,
      code: 'let city = "бишкек";\ncity.toUpperCase();\nconsole.log(city);', question: 'Что выведется?', choices: ['БИШКЕК', 'бишкек', 'Бишкек', 'undefined'], correct: 1,
      explain: 'Методы строк НЕ меняют исходную строку — они возвращают новую. Нужно `city = city.toUpperCase()`.', notes: 'Строки неизменяемы (immutable) — термин для собеседования.' },
    { type: 'guess', tag: 'игра', section: 'Закрепление', title: 'Что <em>вернёт</em>?', lead: 'Ученик отвечает — кликните по карточке.', minutes: 4, notes: 'Коварные: "Кофе"[4] — undefined, includes с другим регистром, indexOf → -1.' },
    { type: 'bugs', tag: 'отладка', section: 'Ошибки', title: 'Почему <em>не так</em>?', lead: 'Сначала группа объясняет причину. Потом откройте исправление.', minutes: 4, notes: 'Требуйте называть причину словами.' },
    { type: 'practice', practice: 'joint', tag: 'вместе', section: 'Практика', title: 'Вместе: <em>поиск по меню</em>', lead: 'Каркас готов, в script.js — ТЗ. Разбираем строку меню и ищем по запросу.', minutes: 25, notes: 'Сценарий — teacher/JOINT-GUIDE.md.' },
    { type: 'practice', practice: 'solo', tag: 'сами', section: 'Практика', title: 'Самостоятельно: <em>имя и телефон</em>', lead: 'Приводим в порядок ввод пользователя.', minutes: 15, notes: 'Спрашивайте: «какой метод?», «с какого индекса?».' },
    { type: 'glossary', tag: 'словарь', section: 'Итог', title: 'Словарь <em>разработчика</em>', lead: 'Как это называют в документации, на собеседованиях и в команде.', minutes: 3, notes: 'Вы говорите русский термин — группа хором английский.' },
    { type: 'summary', part: 'concepts', tag: 'шпаргалка 1/2', section: 'Итог', title: 'Шпаргалка: <em>главное</em>', lead: 'Весь урок на одном экране.', minutes: 3, notes: 'Пусть сфотографируют или скачают.' },
    { type: 'summary', part: 'exceptions', tag: 'шпаргалка 2/2', section: 'Итог', title: 'Шпаргалка: <em>ловушки</em>', lead: 'Именно эти случаи дают ошибки в домашке.', minutes: 2, notes: 'Спросите 2–3 пункта: «почему так?»' },
    { type: 'end', section: 'Итог', minutes: 1, notes: 'Домашнее задание: генератор никнеймов. ТЗ в комментариях script.js.' },
  ],

  bugs: [
    { title: 'Длина — ошибка', problem: 'Хотели узнать длину слова «Кофе» — 4, а получили TypeError: not a function.', ask: 'Почему length со скобками — ошибка?', task: 'Длина слова «Кофе» — 4.', got: 'TypeError: not a function.', bad: 'const n = "Кофе".length();\n// TypeError: not a function', good: 'const n = "Кофе".length;\n// 4', why: '`length` — свойство, а не метод. Скобки не нужны.' },
    { title: 'Странный вывод', problem: 'Хотели «ЧАЙ» заглавными, а в консоли «ƒ toUpperCase()…».', ask: 'Что забыли после имени метода?', task: '«ЧАЙ» заглавными.', got: 'В консоли «ƒ toUpperCase()…».', bad: 'console.log("чай".toUpperCase);\n// ƒ toUpperCase() …', good: 'console.log("чай".toUpperCase());\n// "ЧАЙ"', why: 'Без `()` вы получаете сам метод, а не его результат.' },
    { title: 'Пробелы остались', problem: 'Хотели убрать пробелы из имени — длина 5. А длина 8, пробелы на месте.', ask: 'Почему trim не изменил строку?', task: 'Имя без пробелов — длина 5.', got: 'Длина 8 — пробелы на месте.', bad: 'let name = "  Айдай ";\nname.trim();\nconsole.log(name.length);\n// 8', good: 'let name = "  Айдай ";\nname = name.trim();\nconsole.log(name.length);\n// 5', why: 'Методы возвращают НОВУЮ строку. Результат нужно сохранить.' },
    { title: 'Имя не подставилось', problem: 'Хотели «Привет, Айдай!», а вывелось «Привет, ${name}!».', ask: 'Почему имя не подставилось?', task: '«Привет, Айдай!».', got: '«Привет, ${name}!».', bad: 'const name = "Айдай";\nconsole.log("Привет, ${name}!");\n// Привет, ${name}!', good: 'const name = "Айдай";\nconsole.log(`Привет, ${name}!`);\n// Привет, Айдай!', why: '`${…}` работает только в обратных кавычках.' },
    { title: 'Поиск не нашёл', problem: 'Хотели найти «капучино» в слове «Капучино» — true. А вывелось false.', ask: 'Что мешает поиску?', task: 'Найти «капучино» в «Капучино» — true.', got: 'false.', bad: '"Капучино".includes("капучино");\n// false', good: '"Капучино".toLowerCase().includes("капучино");\n// true', why: 'Сравнение строк учитывает регистр. Приводим обе к одному.' },
    { title: 'Последней буквы нет', problem: 'Хотели последнюю букву слова «Кофе» — «е». А вывелось undefined.', ask: 'Какой индекс у последней буквы?', task: 'Последняя буква «Кофе» — «е».', got: 'undefined.', bad: 'const w = "Кофе";\nw[w.length];\n// undefined', good: 'const w = "Кофе";\nconsole.log(w[w.length - 1]); // е\nconsole.log(w.at(-1));         // е', why: 'Индексы с нуля: последний — `length - 1`. Или `at(-1)`.' },
  ],

  practice: {
    joint: {
      title: 'Поиск по меню', files: 'index.html · script.js',
      tasks: [
        ['Длина', 'menu.length', 'НОВОЕ'],
        ['Края', 'menu[0], menu.at(-1)', 'НОВОЕ: индексы'],
        ['Чистим запрос', 'trim().toLowerCase()', 'НОВОЕ: цепочка'],
        ['Есть ли', 'includes(clean)', 'НОВОЕ'],
        ['Где', 'indexOf(clean)', 'НОВОЕ'],
        ['Вырезать', 'slice(pos, pos + 5)', 'НОВОЕ'],
        ['Заменить', 'replace("Раф", …)', 'НОВОЕ'],
        ['Итог', '`Нашли: ${word}`', 'НОВОЕ: шаблон'],
      ],
    },
    solo: {
      title: 'Имя и телефон', files: 'index.html · script.js',
      tasks: [
        ['Имя', 'trim()', 'пробелы'],
        ['С заглавной', 'name[0].toUpperCase()', 'регистр'],
        ['Длина', 'length', 'свойство'],
        ['Только цифры', 'replaceAll', 'замена'],
        ['Начинается с 0', 'startsWith', 'проверка'],
        ['+996', 'slice(1)', 'срез'],
        ['Маска', 'slice(-2)', 'с конца'],
        ['Итог', '`${name}: ${phone}`', 'шаблон'],
      ],
    },
  },

  glossary: [
    ['Строка', 'string', '«стринга»', '"Кофе"'],
    ['Символ', 'character', '«чар», «символ»', '"К"'],
    ['Индекс', 'index', '«индекс»', 's[0]'],
    ['Длина', 'length', '«ленгс»', 's.length'],
    ['Метод', 'method', '«метод»', 's.trim()'],
    ['Регистр', 'case', '«кейс», «заглавные»', 'toUpperCase()'],
    ['Пробельные символы', 'whitespace', '«пробелы»', '"  a ".trim()'],
    ['Подстрока', 'substring', '«кусок строки»', 's.slice(0, 3)'],
    ['Срез', 'slice', '«слайс»', 's.slice(-2)'],
    ['Позиция', 'indexOf', '«индекс оф»', 's.indexOf("@")'],
    ['Шаблонная строка', 'template literal', '«шаблонка», «бэктики»', '`${name}`'],
    ['Подстановка', 'interpolation', '«интерполяция»', '${a + b}'],
    ['Цепочка методов', 'method chaining', '«чейнинг»', 's.trim().toLowerCase()'],
    ['Неизменяемость', 'immutability', '«иммутабельность»', 'новая строка'],
  ],

  summary: [
    ['Символы', 'index', ['Индекс с нуля: `s[0]` — первый.', 'Последний: `s[s.length - 1]` или `s.at(-1)`.', 'За границей — `undefined`.']],
    ['Длина', 'length', ['`s.length` — без скобок.', 'Пробелы тоже считаются.', 'Пустая строка — длина 0.']],
    ['Регистр и пробелы', 'case · trim', ['`toUpperCase()`, `toLowerCase()`.', '`trim()` — пробелы по краям.', 'Ввод пользователя: `trim().toLowerCase()`.']],
    ['Поиск', 'search', ['`includes`, `startsWith`, `endsWith` → `true` / `false`.', '`indexOf` → позиция или `-1`.', 'Регистр важен.']],
    ['Вырезать и заменить', 'slice · replace', ['`slice(начало, конец)` — конец не включается.', '`slice(-2)` — с конца.', '`replace` — первое, `replaceAll` — все.']],
    ['Шаблоны', 'template literal', ['Обратные кавычки `` ` ``.', '`${выражение}` — подстановка.', 'Методы возвращают новую строку — сохраняем.']],
  ],
  exceptions: [
    '`length` — свойство: `s.length`, не `s.length()`.',
    'Последний индекс — `length - 1`, а не `length`.',
    '`s[-1]` → `undefined`. С конца — только `s.at(-1)`.',
    'Методы не меняют строку: `s.trim()` без `s = …` ничего не сохранит.',
    '`"Чай".includes("чай")` → `false` — регистр важен.',
    '`indexOf` не нашёл → `-1`, а не `false`.',
    '`slice(0, 4)` — 4 символа: индексы 0, 1, 2, 3.',
    '`${…}` работает только в обратных кавычках.',
    '`replace` меняет только первое совпадение — для всех `replaceAll`.',
    'Пробел — тоже символ: `"a b".length` → 3.',
  ],
};
