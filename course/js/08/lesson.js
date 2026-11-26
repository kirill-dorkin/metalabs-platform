/* JavaScript #8. Строки. Стандарт 2 (как js/22): цели, пример из жизни, «Как думаете», пропуски — ответы проверяются по консоли. */
(() => {
// Без кода, один экран: бусы и шаблон письма
const LIFE = [
  ['📿', 'Бусы на нитке', 'Строка — бусины-буквы на нитке. У каждой номер, и первая — нулевая.', 'word[0]', 'beads'],
  ['✉️', 'Шаблон письма', '«Здравствуйте, ___!» — в готовый текст вписывают имя.', '`Привет, ${name}!`', 'mail'],
];
const LIFE_CSS = '<style>.rf-cols{flex:1;min-height:0;display:grid;grid-template-columns:1fr 1fr;gap:24px}'
  + '.rf{--c:var(--warn);display:flex;flex-direction:column;justify-content:center;gap:16px;padding:26px 30px;border-radius:22px;border:2.5px solid var(--c);background:color-mix(in srgb,var(--c) 7%,var(--surface))}.rf.mail{--c:var(--good)}'
  + '.rf i{font-style:normal;font-size:64px}.rf b{font-size:34px}.rf p{margin:0;font-size:25px;line-height:1.4}.rf code{align-self:flex-start;font:700 26px var(--mono,monospace);padding:6px 16px;border-radius:12px;background:var(--surface);border:2px solid var(--c)}</style>';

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
    h1: 'Строки —<br><span>по буквам</span>',
    sub: 'Строки: длина и символы, регистр и поиск, вырезать и заменить, шаблоны `${…}`.',
    goals: [
      ['Достать символ строки по номеру', 'chars', "Номера символов с нуля: `word[0]` первый, `at(-1)` последний"],
      ['Найти слово в строке без учёта регистра', 'methods', "Ищем без учёта регистра: сначала `toLowerCase()` у обеих строк"],
      ['Заменить часть строки', 'cut', "`slice(0, n)` берёт кусок, `replace` заменяет"],
      ['Собрать текст по шаблону', 'tpl', "В обратных кавычках `${…}` вставляет значение прямо в текст"],
    ],
  },
  end: {
    next: 'массивы — списки значений: индексы, push и pop, изменение элементов.',
  },

  run: {
    search: {
      code: 'const menu = "Капучино, Латте, Раф";\nconst query = "  ЛАТ  ";\n\nconst clean = query.trim().toLowerCase();\nconst found = menu.toLowerCase().includes(clean);\nconst pos = menu.toLowerCase().indexOf(clean);\n\nconsole.log(clean);\nconsole.log(found, pos);\nconsole.log(menu.slice(pos, pos + 5));',
      steps: [
          {"line":[1,2],"vars":[["menu","\"Капучино, Латте, Раф\"","string","new"],["query","\"  ЛАТ  \"","string","new"]],"logs":[],"label":"Пользователь ввёл запрос с пробелами и заглавными — так бывает всегда."},
          {"line":4,"vars":[["menu","\"Капучино, Латте, Раф\"","string"],["query","\"  ЛАТ  \"","string"],["clean","\"лат\"","string","new"]],"logs":[],"label":"Цепочка: `trim()` убрал пробелы, `toLowerCase()` сделал строчные. Каждый метод вернул НОВУЮ строку.","term":"method chaining — цепочка методов"},
          {"line":5,"vars":[["menu","\"Капучино, Латте, Раф\"","string"],["query","\"  ЛАТ  \"","string"],["clean","\"лат\"","string"],["found","true","boolean","new"]],"logs":[],"label":"Ищем без учёта регистра: меню тоже приводим к строчным. `includes` → `true`.","term":"case-insensitive — без учёта регистра"},
          {"line":6,"vars":[["menu","\"Капучино, Латте, Раф\"","string"],["clean","\"лат\"","string"],["found","true","boolean"],["pos","10","number","new"]],"logs":[],"label":"`indexOf` — с какой позиции начинается. 10 — считаем с нуля. Не нашёл бы — `-1`.","term":"indexOf — позиция"},
          {"line":8,"vars":[["menu","\"Капучино, Латте, Раф\"","string"],["clean","\"лат\"","string"],["found","true","boolean"],["pos","10","number"]],"logs":[["лат","string"]],"label":"`clean` — запрос без пробелов и строчными буквами: «лат»."},
          {"line":9,"vars":[["menu","\"Капучино, Латте, Раф\"","string"],["clean","\"лат\"","string"],["found","true","boolean"],["pos","10","number"]],"logs":[["лат","string"],["true 10","string"]],"label":"`found` — `true`: «лат» в меню есть. `pos` — 10: с этой позиции он начинается."},
          {"line":10,"vars":[["menu","\"Капучино, Латте, Раф\"","string"],["clean","\"лат\"","string"],["found","true","boolean"],["pos","10","number"]],"logs":[["лат","string"],["true 10","string"],["Латте","string"]],"label":"`slice(10, 15)` вырезал 5 символов из исходной строки — с заглавной, как в меню.","term":"slice — вырезать кусок"},
        ],
    },
    tpl: {
      code: 'const name = "Айдай";\nconst items = 3;\nconst price = 180;\n\nconst a = "Привет, " + name + "! Товаров: " + items;\nconst b = `Привет, ${name}! Товаров: ${items}`;\nconst c = `Итого: ${items * price} сом`;\n\nconsole.log(a === b);\nconsole.log(c);',
      steps: [
          {"line":5,"vars":[["a","\"Привет, Айдай! Товаров: 3\"","string","new"]],"logs":[],"label":"Склейка плюсами: легко забыть пробел или кавычку."},
          {"line":6,"vars":[["a","\"Привет, Айдай! Товаров: 3\"","string"],["b","\"Привет, Айдай! Товаров: 3\"","string","new"]],"logs":[],"label":"Обратные кавычки `` ` `` и `${…}` — значение подставляется прямо в текст.","term":"template literal — шаблонная строка"},
          {"line":7,"vars":[["a","\"Привет, Айдай! Товаров: 3\"","string"],["b","\"Привет, Айдай! Товаров: 3\"","string"],["c","\"Итого: 540 сом\"","string","new"]],"logs":[],"label":"В `${…}` можно любое выражение: расчёт, вызов функции, тернарный оператор.","term":"interpolation — подстановка"},
          {"line":9,"vars":[["a","\"Привет, Айдай! Товаров: 3\"","string"],["b","\"Привет, Айдай! Товаров: 3\"","string"],["c","\"Итого: 540 сом\"","string"]],"logs":[["true","boolean"]],"label":"`a === b` — `true`: склейка плюсами и шаблон дали одну и ту же строку."},
          {"line":10,"vars":[["a","\"Привет, Айдай! Товаров: 3\"","string"],["b","\"Привет, Айдай! Товаров: 3\"","string"],["c","\"Итого: 540 сом\"","string"]],"logs":[["true","boolean"],["Итого: 540 сом","string"]],"label":"Результат одинаковый — но шаблон читается легче. В командах пишут так."},
        ],
    },
  },

  views: {
    // Без кода: бусы и шаблон письма
    life(s, st, h) {
      return LIFE_CSS + '<div class="rf-cols">' + LIFE.map(([i, b, p, code, cls]) => '<div class="rf ' + cls + '"><i>' + i + '</i><b>' + h.esc(b) + '</b><p>' + h.esc(p) + '</p><code>' + h.esc(code) + '</code></div>').join('') + '</div>'
        + '<div class="mem-step">' + h.rich('Строка — буквы с номерами, начиная с нуля. А шаблонная строка — готовый текст с пропусками для значений.') + h.term('string — строка') + '</div>';
    },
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
    // угадываем ДО объяснения: у каждой карточки свой вопрос и «почему»; код — не длиннее 4 строк
    chars: {
      prompt: 'что выведется?', cols: 2,
      items: [
        ['console.log("Кофе".length);', '4', 'number', 'Что выведется?', '`length` — сколько символов в строке.'],
        ['console.log("Кофе"[0]);', 'К', 'string', 'Что выведется?', 'Номера символов — с нуля: первый — `[0]`.'],
        ['console.log("Кофе"[4]);', 'undefined', 'undefined', 'Что выведется?', 'Символов 4, номера 0–3. Номера 4 нет.'],
        ['console.log("Кофе".at(-1));', 'е', 'string', 'Что выведется?', '`at(-1)` — последний символ, счёт с конца.'],
      ],
    },
    methods: {
      prompt: 'что выведется?', cols: 2,
      items: [
        ['console.log("Кофе".toUpperCase());', 'КОФЕ', 'string', 'Что выведется?', '`toUpperCase` — все буквы заглавные.'],
        ['console.log("  Айдай  ".trim());', 'Айдай', 'string', 'Что выведется?', '`trim` убирает пробелы по краям.'],
        ['console.log("Капучино".includes("пуч"));', 'true', 'boolean', 'Что выведется?', '`includes` — есть ли кусок внутри.'],
        ['console.log("Чай".includes("чай"));', 'false', 'boolean', 'Что выведется?', 'Регистр важен: «Ч» и «ч» — разные.'],
      ],
    },
    cut: {
      prompt: 'что выведется?', cols: 2,
      items: [
        ['console.log("aidai@mail.kg".indexOf("@"));', '5', 'number', 'Что выведется?', '`indexOf` — номер первого найденного символа.'],
        ['console.log("Капучино".slice(0, 3));', 'Кап', 'string', 'Что выведется?', 'С 0 до 3 — конец не включается: 3 символа.'],
        ['console.log("Чай с сахаром".replace("сахаром", "мёдом"));', 'Чай с мёдом', 'string', 'Что выведется?', '`replace` заменил кусок — получилась новая строка.'],
        ['console.log("Кофе".indexOf("я"));', '-1', 'number', 'Что выведется?', 'Не нашли — `indexOf` даёт −1.'],
      ],
    },
    tpl: {
      prompt: 'что выведется?', cols: 2,
      items: [
        ['const name = "Айдай";\nconsole.log(`Привет, ${name}!`);', 'Привет, Айдай!', 'string', 'Что выведется?', 'В обратных кавычках `${…}` вставляет значение.'],
        ['const n = 3;\nconsole.log(`Итого: ${n * 180} сом`);', 'Итого: 540 сом', 'string', 'Что выведется?', 'Внутри `${…}` можно считать.'],
        ['const name = "Айдай";\nconsole.log("Привет, ${name}!");', 'Привет, ${name}!', 'error', 'Что выведется?', 'В обычных кавычках `${}` не работает — нужны обратные `.'],
        ['const n = 0;\nconsole.log(`Статус: ${n > 0 ? "есть" : "пусто"}`);', 'Статус: пусто', 'string', 'Что выведется?', 'Внутри `${…}` — даже короткий выбор `? :` (урок 5).'],
      ],
    },
  },

  slides: [
    { self: "Тема урока — строки. Текст — это цепочка символов: можно узнать длину, достать букву, найти кусок, вырезать, заменить и собрать по шаблону.\n\nНа обложке — что вы сможете после урока. В конце вернётесь к этому списку и проверите себя.", type: 'cover', section: 'Начало', minutes: 1, notes: 'Главная мысль: строка — цепочка символов с номерами; методы строку не меняют, а возвращают новую. Прочитайте 4 пункта «вы сможете».' },
    { self: "Разминка по уроку 7: у стрелки фигурные скобки без `return` — функция ничего не отдаёт.", type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>стрелки</em>', lead: 'Урок 7: скобки и return.', minutes: 2,
      code: 'const shout = (text) => {\n  text + "!";\n};\nconsole.log(shout("Ура"));', question: 'Что выведется?', choices: ['Ура!', 'undefined', 'Ура', 'Ошибка'], correct: 1,
      explain: 'С фигурными скобками нужен `return`. Иначе — `undefined`. В одну строку: `(text) => text + "!"`.', notes: 'Голосование с устройств (кнопка на слайде).' },
    { self: "Разминка по уроку 7: стрелку передали прямо на месте — `apply` вызвала её с числом 4.", type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>колбэк</em>', lead: 'Урок 7: функция в параметре.', minutes: 2,
      code: 'const apply = (v, fn) => fn(v);\nconsole.log(apply(4, (n) => n * n));', question: 'Что выведется?', choices: ['16', '8', '4', 'Ошибка'], correct: 0,
      explain: '`apply` вызвала стрелку с 4: 4 × 4 = 16. Сегодня методы строк — тоже готовые функции.', notes: '' },

    // ── без кода
    { self: "Прежде чем писать код — две картинки из жизни. Строка — как бусы на нитке: каждая бусина — буква, у каждой свой номер, и первая — нулевая.\n\nШаблон письма: «Здравствуйте, ___!» — в готовый текст вписывают имя. В JavaScript так же: `` `Привет, ${name}!` ``.", type: 'life', id: 'life', tag: 'без кода', section: 'Идея', title: 'Бусы <em>и шаблон</em>', lead: 'Буквы с номерами и текст с пропуском.', minutes: 2, notes: 'Без кода. Спросите: «если у первой бусины номер 0, какой номер у четвёртой?» — 3.' },

    // ── тема 1: символы
    { self: "Это новое — его ещё не объясняли. Подумайте, что выведется, и только потом откройте карточку — под ответом будет объяснение. Ошибиться не страшно: когда сначала думаешь сам, объяснение запоминается лучше.", type: 'guess', demo: 'chars', tag: 'как думаете', section: 'Символы', title: 'Какая <em>буква</em>?', lead: 'Новое: length и номера символов.', minutes: 2, notes: 'Главное: счёт с нуля.' },
    { id: 'chars', focus: [[3, 3], [4, 5], [7, 7]], self: "Строка — цепочка символов. `word.length` — сколько их, пробел тоже символ.\n\nУ каждого символа номер — с нуля: `word[0]` — первый. Последний — `word[word.length - 1]` или короче `word.at(-1)`. Номера за краем нет — `undefined`.", type: 'theory', tag: 'тема 1 из 4', section: 'Символы', title: 'Строка — <em>цепочка символов</em>', lead: 'Как бусы на нитке.', minutes: 3,
      code: 'const word = "Кофе";\n\nconsole.log(word.length);  // 4 — сколько символов\nconsole.log(word[0]);      // К — первый\nconsole.log(word[3]);      // е — последний\nconsole.log(word[4]);      // undefined — такого нет\nconsole.log(word.at(-1));  // е — последний, с конца\n\nconsole.log("Чай латте".length); // 9 — пробел тоже',
      items: [['Как читать', '`word.length` — «сколько символов в word».', 'length — длина'], ['Номер с нуля', '`word[0]` — первый, `word[3]` — четвёртый.', 'index — индекс'], ['С конца', '`word.at(-1)` — последний символ.', 'at — по номеру']],
      notes: 'Строку по одной букве менять нельзя: word[0] = "Х" ничего не сделает.' },
    { self: "Проверьте себя: в слове 4 буквы, а просим номер 4.", type: 'quiz', vote: true, tag: 'проверка', section: 'Символы', title: 'За <em>границей</em>', lead: 'Номер 4 в слове из 4 букв.', minutes: 1,
      code: 'const word = "Кофе";\nconsole.log(word[4]);', question: 'Что выведется?', choices: ['"е"', 'undefined', '""', 'Ошибка'], correct: 1,
      explain: 'Номера 0–3. Номера 4 нет — `undefined`. Последний — `word[3]` или `word.at(-1)`.', notes: '' },
    { self: "Откройте VS Code и напишите сами. Слева данные — перепишите их в script.js. Справа: что сделать и заготовка, где вместо ___ впишите своё. Сверьте консоль с «Проверкой», только потом откройте решение.", type: 'try', tag: 'заполните пропуски', section: 'Символы', title: 'Первая <em>и последняя</em>', lead: 'Какое свойство и какие номера?', minutes: 2,
      code: 'const word = "Капучино";', task: 'Выведите длину слова, первую и последнюю букву.',
      how: 'console.log(word.___);\nconsole.log(word[___]);\nconsole.log(word.at(___));', answer: 'console.log(word.length);\nconsole.log(word[0]);\nconsole.log(word.at(-1));', expect: ['8', 'К', 'о'],
      lines: [['word.length', '8 символов.'], ['word[0]', 'первая — с нуля.'], ['word.at(-1)', 'последняя — с конца.']], notes: 'Спросите: «а word[8]?» → undefined.' },

    // ── тема 2: регистр и поиск
    { self: "Новое: готовые методы строк. Подумайте, что выведется, и только потом откройте карточку.", type: 'guess', demo: 'methods', tag: 'как думаете', section: 'Регистр и поиск', title: 'Что <em>сделает метод</em>?', lead: 'Новое: toUpperCase, trim, includes.', minutes: 2, notes: 'Последняя карточка — регистр.' },
    { id: 'methods', focus: [[1, 3], [5, 7], [10, 10]], self: "Метод — готовая функция строки, вызывается через точку: `\"Кофе\".toUpperCase()`.\n\n`toUpperCase` / `toLowerCase` — все буквы заглавные / строчные. `trim` — убрать пробелы по краям. `includes` — есть ли кусок внутри; `startsWith` / `endsWith` — в начале / в конце.\n\nРегистр важен. Чтобы искать без учёта регистра — приводим обе строки к строчным. Методы строку не меняют — возвращают новую.", type: 'theory', tag: 'тема 2 из 4', section: 'Регистр и поиск', title: 'Регистр, пробелы <em>и поиск</em>', lead: 'Как найти напиток в меню.', minutes: 3,
      code: 'console.log("Кофе".toUpperCase());   // КОФЕ\nconsole.log("ЧАЙ".toLowerCase());    // чай\nconsole.log("  Айдай  ".trim());     // Айдай\n\nconsole.log("Капучино".includes("пуч"));    // true\nconsole.log("Капучино".startsWith("Кап"));  // true\nconsole.log("photo.png".endsWith(".png"));  // true\n\n// регистр важен:\nconsole.log("Чай".includes("чай"));  // false',
      items: [['Как читать', '`"Кофе".toUpperCase()` — «сделай все буквы заглавными».', 'method — метод'], ['Поиск', '`includes` — есть внутри, `startsWith` / `endsWith` — в начале / в конце.', 'search — поиск'], ['Регистр важен', 'Ищем без учёта — сначала `toLowerCase()` у обеих.', 'case-insensitive — без учёта регистра']],
      notes: 'Цепочка методов: input.trim().toLowerCase().' },
    { self: "Слева код, справа — переменные и консоль. Нажимайте «Дальше» и до нажатия угадывайте, найдётся ли напиток.", type: 'run', demo: 'search', tag: 'по шагам', section: 'Регистр и поиск', title: 'Поиск <em>без регистра</em>', lead: 'Почему сначала не нашлось.', minutes: 3, notes: 'Главный шаг — toLowerCase у обеих строк.' },
    { self: "Проверьте себя: вызвали метод, но результат никуда не положили.", type: 'quiz', vote: true, tag: 'проверка', section: 'Регистр и поиск', title: 'Строка <em>изменилась</em>?', lead: 'Метод вызвали — а дальше?', minutes: 1,
      code: 'let city = "бишкек";\ncity.toUpperCase();\nconsole.log(city);', question: 'Что выведется?', choices: ['БИШКЕК', 'бишкек', 'Бишкек', 'undefined'], correct: 1,
      explain: 'Методы строку не меняют — возвращают новую. Нужно сохранить: `city = city.toUpperCase()`.', notes: '' },
    { self: "Откройте VS Code и напишите сами: перепишите данные, заполните заготовку и сверьте консоль с «Проверкой».", type: 'try', tag: 'заполните пропуски', section: 'Регистр и поиск', title: 'Есть <em>в меню</em>?', lead: 'Какие методы и в каком порядке?', minutes: 2,
      code: 'const input = "  ЛАТТЕ ";\nconst menu = "капучино, латте, раф";', task: 'Уберите пробелы, сделайте строчными и проверьте, есть ли напиток в меню.',
      how: 'const drink = input.___().___();\nconsole.log(drink);\nconsole.log(menu.___(drink));', answer: 'const drink = input.trim().toLowerCase();\nconsole.log(drink);\nconsole.log(menu.includes(drink));', expect: ['латте', 'true'],
      lines: [['input.trim()', 'убрали пробелы.'], ['.toLowerCase()', 'сделали строчными.'], ['menu.includes(drink)', 'нашли в меню.']], notes: 'Спросите: «а без toLowerCase?» → false.' },

    // ── тема 3: вырезать и заменить
    { self: "Новое: найти место и вырезать кусок. Подумайте, что выведется, и только потом откройте карточку.", type: 'guess', demo: 'cut', tag: 'как думаете', section: 'Вырезать', title: 'Какой <em>кусок</em>?', lead: 'Новое: indexOf, slice, replace.', minutes: 2, notes: 'Вторая карточка — конец slice не включается.' },
    { id: 'cut', focus: [[2, 2], [5, 6], [9, 9]], self: "`indexOf(\"@\")` — номер, где кусок найден впервые. Не нашли — −1.\n\n`slice(от, до)` — вырезать кусок: начало включается, конец — нет. `slice(5)` — от 5 до конца.\n\n`replace(что, на что)` — заменить первое совпадение, `replaceAll` — все. Исходная строка не меняется — получаем новую.", type: 'theory', tag: 'тема 3 из 4', section: 'Вырезать', title: 'slice, indexOf, <em>replace</em>', lead: 'Как ножницы: от сих до сих.', minutes: 3,
      code: 'const email = "aidai@mail.kg";\nconst at = email.indexOf("@");\n\nconsole.log(at);                  // 5\nconsole.log(email.slice(0, at));  // aidai\nconsole.log(email.slice(at + 1)); // mail.kg\n\nconst tea = "Чай с сахаром";\nconst honey = tea.replace("сахаром", "мёдом");\nconsole.log(honey);               // Чай с мёдом\n\nconst phone = "8-555-12-34";\nconsole.log(phone.replaceAll("-", "")); // 85551234',
      items: [['Как читать', '`email.indexOf("@")` — «на каком номере стоит @?» → 5.', 'indexOf — найти номер'], ['slice', '`slice(0, at)` — с 0 до at, конец не включается.', 'slice — вырезать'], ['replace', 'Заменить кусок. `replaceAll` — все совпадения.', 'replace — заменить']],
      notes: 'slice(0, 4) — ровно 4 символа: удобно запомнить.' },
    { self: "Здесь видно, какие символы берёт каждое выражение. Главное правило `slice`: начало включается, конец — нет. Поэтому `slice(0, 4)` — ровно 4 символа.", type: 'chars', tag: 'по буквам', section: 'Вырезать', title: 'Что <em>вырежет</em>', lead: 'Выберите выражение — подсветятся символы, которые оно берёт.', minutes: 3, word: 'JavaScript',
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
    { self: "Откройте VS Code и напишите сами: перепишите данные, заполните заготовку и сверьте консоль с «Проверкой».", type: 'try', tag: 'заполните пропуски', section: 'Вырезать', title: 'Имя <em>и домен</em>', lead: 'Как найти @ и где резать?', minutes: 2,
      code: 'const email = "aidai@mail.kg";', task: 'Выведите имя до @ и домен после @.',
      how: 'const at = email.___("@");\nconsole.log(email.slice(0, ___));\nconsole.log(email.slice(at + 1));', answer: 'const at = email.indexOf("@");\nconsole.log(email.slice(0, at));\nconsole.log(email.slice(at + 1));', expect: ['aidai', 'mail.kg'],
      lines: [['indexOf("@")', '@ на месте 5.'], ['slice(0, at)', 'с 0 до 5 — «aidai».'], ['slice(at + 1)', 'после @ до конца.']], notes: 'Спросите: «а slice(at)?» → «@mail.kg».' },

    // ── тема 4: шаблоны
    { self: "Новое: текст с пропусками для значений. Подумайте, что выведется, и только потом откройте карточку.", type: 'guess', demo: 'tpl', tag: 'как думаете', section: 'Шаблоны', title: 'Что <em>вставится</em>?', lead: 'Новое: `${…}` в обратных кавычках.', minutes: 2, notes: 'Третья карточка — обычные кавычки.' },
    { id: 'tpl', focus: [[8, 8], [9, 10], [5, 5]], self: "Шаблонная строка — в обратных кавычках `` ` `` (клавиша Ё). Внутри `${…}` вставляет значение: `` `Привет, ${name}!` ``.\n\nВнутри `${…}` можно считать и выбирать: `${items * 180}`, `${n > 0 ? \"есть\" : \"пусто\"}`.\n\nЭто удобнее склейки через `+`: не нужно следить за пробелами и кавычками.", type: 'theory', tag: 'тема 4 из 4', section: 'Шаблоны', title: 'Шаблонные строки <em>`${…}`</em>', lead: 'Как письмо с местом для имени.', minutes: 3,
      code: 'const name = "Айдай";\nconst items = 3;\n\n// склейка\n"Привет, " + name + "! Товаров: " + items\n\n// шаблон\n`Привет, ${name}! Товаров: ${items}`\n`Итого: ${items * 180} сом`\n`Статус: ${items > 0 ? "есть" : "пусто"}`',
      items: [['Как читать', '`` `Привет, ${name}!` `` — «текст, а в пропуск вставь name».', 'template literal — шаблонная строка'], ['Внутри считаем', '`${items * 180}` — сначала посчитали, потом вставили.', 'interpolation — подстановка'], ['Вместо склейки', 'Меньше плюсов и кавычек — меньше ошибок.', 'concatenation — склейка']],
      notes: 'Обратная кавычка — клавиша Ё в английской раскладке.' },
    { self: "Слева код, справа — переменные и консоль. Нажимайте «Дальше» и сравните: склейка и шаблон дают одно и то же.", type: 'run', demo: 'tpl', tag: 'по шагам', section: 'Шаблоны', title: 'Склейка <em>или шаблон</em>', lead: 'Одно и то же — двумя способами.', minutes: 2, notes: 'Спросите: «что легче читать?».' },
    { self: "Откройте VS Code и напишите сами: перепишите данные, заполните заготовку и сверьте консоль с «Проверкой».", type: 'try', tag: 'заполните пропуски', section: 'Шаблоны', title: 'Сообщение <em>о заказе</em>', lead: 'Что вставить в ${…}?', minutes: 2,
      code: 'const name = "Айдай";\nconst count = 3;\nconst price = 180;', task: 'Шаблоном выведите «Айдай, ваш заказ: 3 шт. на 540 сом».',
      how: 'console.log(`${___}, ваш заказ: ${count} шт. на ${count ___ price} сом`);', answer: 'console.log(`${name}, ваш заказ: ${count} шт. на ${count * price} сом`);', expect: ['Айдай, ваш заказ: 3 шт. на 540 сом'],
      lines: [['${name}', 'вставили имя.'], ['${count * price}', 'посчитали прямо в шаблоне: 540.']], notes: 'Спросите: «как то же самое склейкой?».' },

    { id: 'debug', self: "Шесть типичных ошибок со строками. Прочитайте, что хотели и что получилось, и ответьте на вопрос до того, как откроете исправление.", type: 'bugs', tag: 'отладка', section: 'Ошибки', title: 'Почему <em>не так</em>?', lead: 'Сначала причина — словами. Потом исправление.', minutes: 3, notes: 'Требуйте называть причину словами.' },
    { self: "В классе этот код пишет преподаватель на экране, а группа подсказывает. Сделайте его сами.\n\nСкачайте ZIP, распакуйте и откройте папку в VS Code, а `index.html` — в браузере. Консоль: F12 → Console. Задание — комментариями в `script.js`, код пишите под каждым шагом. «Как:» — заготовка: вместо ___ впишите своё.\n\nПосле каждого шага: Ctrl+S → F5 → сверьте консоль с «Проверкой».", type: 'practice', practice: 'joint', tag: 'вместе', section: 'Практика', title: 'Поиск <em>по меню</em>', lead: 'Пишет преподаватель, вы подсказываете: какой метод нужен.', minutes: 24, notes: 'Пишете вы, группа подсказывает. Сценарий — teacher/JOINT-GUIDE.md.' },
    { self: "Проверьте себя: это те же пункты, что были на обложке. Получится сделать каждый без подсказки? Если не уверены — нажмите «К слайду» и вернитесь к теме.\n\nПотом пройдите тест урока — так преподаватель увидит, что тема закрыта. Дальше — самостоятельная работа и домашнее задание.", type: 'end', section: 'Итог', minutes: 2, notes: 'Пусть каждый про себя ответит на 4 пункта. Потом тест урока.' },
    { self: "Весь урок на одном экране. Если какая-то строка непонятна — вернитесь к слайду с этой темой (кнопка «Слайды» внизу справа или клавиша G).", type: 'summary', part: 'concepts', tag: 'шпаргалка', section: 'Итог', title: 'Весь урок <em>на одном экране</em>', lead: 'Сфотографируйте или скачайте — она есть в архиве.', minutes: 1, notes: 'Не читайте — покажите и скажите, что она есть в архиве (SUMMARY.md).' },
    { self: "Самостоятельная практика: имя и телефон. Перед каждым шагом спросите себя: какой метод нужен? он возвращает новую строку — куда её положить?\n\nПодсказка «Как:» есть только в первых шагах — дальше пишите сами.", type: 'practice', practice: 'solo', tag: 'сами', section: 'Практика', title: 'Имя <em>и телефон</em>', lead: 'Причесать ввод: пробелы, регистр, формат.', minutes: 15, notes: 'Спрашивайте: «какой метод?».' },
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
})();
