/* JavaScript #24. Итог: состояние, интерфейс и localStorage. Стандарт 2 (как js/22): цели, пример из жизни, «Как думаете», пропуски — тема и задачи на слайде переживают «F5» (скрыть / показать решение). */
(() => {
  const ST_CODE = 'let tasks = [];\ntasks = [...tasks, { title: "Хлеб", done: false }];\n\n// 🔄 F5\n\nfunction save() {\n  localStorage.setItem("tasks", JSON.stringify(tasks));\n}\nfunction load() {\n  return JSON.parse(localStorage.getItem("tasks")) || [];\n}\nlet tasks = load();';
  const ST = [
    { line: 1, vars: [['tasks', '[]']], store: [], say: 'Состояние живёт в переменной — в памяти вкладки.', term: 'state — состояние' },
    { line: 2, vars: [['tasks', '[{ title: "Хлеб", done: false }]']], store: [], say: 'Добавили задачу. На странице она есть.' },
    { line: 4, vars: [['tasks', '[]']], store: [], reload: true, say: 'F5 — страница загружается заново, переменные создаются с нуля. Задача ПРОПАЛА.', term: 'page reload — перезагрузка' },
    { line: [2, 6, 7], vars: [['tasks', '[{ title: "Хлеб", done: false }]']], store: [['tasks', '[{"title":"Хлеб","done":false}]']], say: 'После каждого изменения — `save()`: массив → JSON-строка → в хранилище браузера.', term: 'localStorage.setItem — сохранить' },
    { line: 4, vars: [], store: [['tasks', '[{"title":"Хлеб","done":false}]']], reload: true, say: 'Снова F5. Переменных нет — но localStorage пережил перезагрузку!', term: 'persistence — сохранность' },
    { line: [9, 10, 12], vars: [['tasks', '[{ title: "Хлеб", done: false }]']], store: [['tasks', '[{"title":"Хлеб","done":false}]']], say: 'При старте `load()`: строка → JSON.parse → массив. Нет ключа → `null` → берём `[]`.', term: 'localStorage.getItem — прочитать' },
  ];
  const TODO_CSS = 'h1{margin:0 0 10px;font-size:22px}form{display:flex;gap:6px;margin-bottom:10px}input{flex:1;padding:7px 10px;border:1px solid #d9d7cf;border-radius:9px;font:14px Inter}button{border:0;border-radius:9px;padding:7px 12px;background:#86a91a;color:#fff;font:700 13px Inter;cursor:pointer}ul{list-style:none;padding:0;margin:0}li{display:flex;justify-content:space-between;align-items:center;padding:7px 4px;border-bottom:1px dashed #e4e2da;font:600 15px Inter}li span{cursor:pointer}li.done span{text-decoration:line-through;color:#999}li button{background:none;color:#c8364a;padding:2px 6px}.bar{display:flex;justify-content:space-between;align-items:center;margin-top:10px;font:600 13px Inter;color:#555}.bar button{background:#eee;color:#333}';

  // страницы для пропусков; на слайде свои ключи хранилища (ml24-…), чтобы не задеть настройки презентации
  const THEME = '<h1>Кофейня «Утро»</h1>\n<p>Тема запоминается — даже после F5.</p>\n<button id="theme">Тема</button>';
  const TODO = '<h1>Мои задачи</h1>\n<form id="form"><input id="title" placeholder="Новая задача"><button>Добавить</button></form>\n<ul id="list"></ul>\n<div class="bar"><span></span><button id="clear" type="button">Стереть хранилище</button></div>';
  const TRY_CSS = 'body{margin:0;padding:12px 18px;font:15px/1.4 Inter,Arial,sans-serif;color:#1d1f24;background:#f6f6f1;transition:background .3s,color .3s}body.dark{background:#16151c;color:#f2f0fa}p{margin:6px 0 10px}#theme{border:0;border-radius:9px;padding:8px 14px;background:#1d1f24;color:#fff;font:700 14px Inter,sans-serif;cursor:pointer}body.dark #theme{background:#f2f0fa;color:#16151c}' + TODO_CSS;
  const run = (answer, page) => page + '<script>' + answer + '<\/script>';

  window.LESSON = {
    track: 'js', n: 24, title: 'Итог: состояние, интерфейс и localStorage', standard: 2,
    methods: ['localStorage', 'setItem', 'getItem', 'removeItem', 'stringify', 'parse'],
    materials: {
      joint: { title: 'Практика: список задач, который помнит', files: ['script.js', 'index.html', 'style.css'] },
      solo: { title: 'Дополнительно: тема и счётчик', files: ['script.js', 'index.html', 'style.css'] },
      homework: { title: 'Домашнее задание: трекер расходов', files: ['script.js', 'index.html', 'style.css'] },
    },
    platform: {
      homework: `«Финальное приложение: трекер расходов»

Итоговое приложение курса JavaScript: форма добавления расходов с проверкой, фильтр по категориям, итог, удаление, статистика — и всё сохраняется в localStorage, переживая перезагрузку страницы.

Как делать:
1. Скачайте homework.zip и распакуйте.
2. Откройте index.html в браузере, консоль: F12 → Console.
3. HTML и CSS не трогаем. Весь код — в script.js, под каждым шагом ТЗ.
4. После каждого шага: Ctrl+S → F5 → выполните «Действия» по порядку и сверьте консоль.
5. Перед полной проверкой очистите хранилище: F12 → Application → Local Storage → Clear (или localStorage.clear() в консоли).

Что нужно сделать (10 шагов):
• состояние и загрузка из localStorage;
• render — список и итог из состояния;
• форма с проверкой, добавление без мутаций;
• фильтр по категории, удаление, статистика через reduce;
• save после каждого изменения и проверка перезагрузкой.

В конце файла письменно ответьте на 3 вопроса.
Если что-то забыли — презентация урока или шпаргалка SUMMARY.md в архиве.`,
    },

    cover: {
      h1: 'Память<br><span>приложения</span>',
      sub: 'Финал курса JavaScript: состояние, отрисовка, события — и память браузера, чтобы данные пережили перезагрузку. Так устроены приложения на React.',
      goals: [
        ['Сохранить данные в памяти браузера', 'storage', "`localStorage` помнит данные после перезагрузки"],
        ['Прочитать сохранённый массив обратно', 'json', "Массив хранят строкой: `JSON.stringify`, при чтении `parse` и `|| []`"],
        ['Собрать приложение, которое помнит данные', 'app', "Изменили данные, `save()`, `render()`: страница из состояния"],
      ],
    },
    end: {
      next: 'TypeScript #1 — типы находят ошибки ещё до запуска.',
    },

    views: {
      // Память вкладки против localStorage
      storage(s, st, h) {
        const i = Math.max(0, Math.min(st.step || 0, ST.length - 1)), t = ST[i];
        const vars = t.vars.map(([n, v]) => '<div class="vt-row"><code class="vt-name">' + h.esc(n) + '</code><span class="vt-val">' + h.hlJS(v) + '</span></div>').join('') || '<div class="vt-empty">' + (t.reload ? 'стёрто перезагрузкой' : 'пусто') + '</div>';
        const store = t.store.map(([k, v]) => '<div class="ls-row"><code>' + h.esc(k) + '</code><span>' + h.esc(v) + '</span></div>').join('') || '<div class="vt-empty">пусто</div>';
        return '<div class="pair ls-pair"><div class="pane left"><div class="pane-heading"><span>script.js</span><span>ШАГ ' + (i + 1) + ' / ' + ST.length + '</span></div>' + h.codeWindow(ST_CODE, { active: [].concat(t.line) }) + h.stepButtons(i, ST.length) + '</div>'
          + '<div class="pane right"><div class="mem-step">' + h.rich(t.say) + h.term(t.term) + '</div>'
          + '<div class="ls-box tab ' + (t.reload ? 'wiped' : '') + '"><div class="ls-head"><b>Память вкладки</b><span>' + (t.reload ? '🔄 F5 — всё с нуля' : 'переменные') + '</span></div>' + vars + '</div>'
          + '<div class="ls-box disk"><div class="ls-head"><b>localStorage</b><span>F12 → Application · переживает F5</span></div>' + store + '</div></div></div>';
      },
    },

    guess: {
      // угадываем ДО объяснения: у каждой карточки свой вопрос и «почему»; код — не длиннее 4 строк
      storage: {
        prompt: 'что выведется?', cols: 2,
        items: [
          ['localStorage.setItem("theme", "dark");\n// F5 🔄\nconsole.log(localStorage.getItem("theme"));', 'dark', 'string', 'Что выведется после F5?', 'localStorage переживает перезагрузку и закрытие браузера.'],
          ['// кликнули 5 раз: count был 5\n// F5 🔄 — скрипт сначала\nlet count = 0;\nconsole.log(count);', '0', 'number', 'Что выведется после F5?', 'Переменные после F5 создаются заново — 5 пропало.'],
          ['console.log(localStorage.getItem("нет такого"));', 'null', 'null', 'Что выведется?', 'Нет ключа — `getItem` возвращает `null`.'],
          ['localStorage.setItem("n", 5);\nconsole.log(typeof localStorage.getItem("n"));', '"string"', 'string', 'Какой тип?', 'Хранилище держит только строки: 5 стало "5".'],
        ],
      },
      json: {
        prompt: 'что выведется?', cols: 2,
        items: [
          ['localStorage.setItem("a", [{ title: "Хлеб" }]);\nconsole.log(localStorage.getItem("a"));', '[object Object]', 'error', 'Что сохранилось?', 'Объект без JSON превратился в бесполезную строку — данные потеряны.'],
          ['const text = JSON.stringify([1, 2]);\nconsole.log(text, typeof text);', '[1,2] string', 'string', 'Что выведется?', '`stringify` даёт строку — её и кладём в хранилище (урок 23).'],
          ['console.log(JSON.parse(null) || []);', '[]', 'array', 'Что выведется?', '`JSON.parse(null)` → `null`, а `|| []` подставит пустой массив.'],
          ['// в хранилище count = "5"\nconst n = localStorage.getItem("count");\nconsole.log(n + 1);', '51', 'string', 'Что выведется?', 'Число из хранилища — строка. Нужно `Number()`.'],
        ],
      },
      app: {
        prompt: 'что будет?', cols: 2,
        items: [
          ['tasks = [...tasks, task];\nrender();\n// F5 🔄', 'задача пропала', 'error', 'Что после F5?', 'Состояние поменяли, но не сохранили: `save()` пропущен.'],
          ['tasks = tasks.filter((t) => t.id !== 2);\nsave();', 'на странице задача осталась', 'error', 'Что на странице?', 'Сохранили, но не перерисовали: `render()` пропущен.'],
          ['tasks = tasks.map((t) =>\n  t.id === 1 ? { ...t, done: true } : t);', 'новый массив, задача 1 готова', 'array', 'Что в tasks?', '`map` + копия `{ ...t }` (урок 13): старые объекты не трогаем.'],
          ['const count = list.children.length;', 'хрупко', 'error', 'Откуда брать число задач?', 'Правда — в состоянии: `tasks.length`. Страница — только отражение.'],
        ],
      },
    },

    // «Без кода» (шаблон движка scene, docs/STANDARD.md §2.6.2): переведён со своего вида 27.11
    scene: { main: { steps: [{ art: 'form', title: 'В ГОЛОВЕ', rows: [['Молоко', '✓'], ['Хлеб', ''], ['Сыр', '']], label: 'Держать в голове', say: 'Список покупок держали в голове. Переспали, и половина забылась. Как переменная: F5, и пусто.' }, { art: 'form', title: 'ЗАПИСКА', rows: [['Молоко', '✓'], ['Хлеб', '✓'], ['Сыр', '✓']], label: 'Записка', say: 'Записали на листок и повесили на холодильник: утром список на месте. Как localStorage.' }, { art: 'editor', label: 'JavaScript', ok: true, lines: ['localStorage.setItem(', '  "tasks", json);'], bad: [2, 2, 9], tip: 'на холодильник', say: 'Чтобы данные пережили F5 и закрытие браузера, их записывают в память браузера и читают при загрузке.' }], sum: 'Переменные живут до F5, а localStorage хранит данные дольше.', term: 'persistence — сохранность' } },

    slides: [
      { self: "Урок 24 — финал курса JavaScript. Собираем всё: состояние, отрисовку и события из уроков 16–19, JSON из урока 23. Новое — только память браузера `localStorage`: данные переживут перезагрузку.\n\nНа обложке — что вы сможете после урока. В конце вернётесь к этому списку и проверите себя.", type: 'cover', section: 'Начало', minutes: 1, notes: 'Финал JavaScript. Новое — только localStorage. Прочитайте 3 пункта «вы сможете».' },
      { self: "Разминка по уроку 23: `JSON.stringify` всегда даёт строку. Именно строки умеет хранить `localStorage` — поэтому сегодня JSON пригодится.", type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>JSON</em>', lead: 'Урок 23: что даёт stringify?', minutes: 2,
        code: 'const text = JSON.stringify([{ title: "Хлеб" }]);\nconsole.log(typeof text);', question: 'Что выведется?', choices: ['object', 'string', 'array', 'undefined'], correct: 1,
        explain: '`stringify` всегда даёт строку. Именно строки умеет хранить localStorage.', notes: 'Голосование с устройств (кнопка на слайде).' },
      { self: "Разминка по уроку 19: поменяли данные и вызвали отрисовку — страница совпадает с данными.\n\nСегодня в этот круг добавится ещё один шаг — сохранить.", type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>render</em>', lead: 'Урок 19: поменяли данные — перерисовали.', minutes: 2,
        code: 'let cart = [];\nconst renderCart = () => console.log("В корзине:", cart.length);\ncart.push("Чай");\nrenderCart();', question: 'Что выведется?', choices: ['В корзине: 1', 'В корзине: 0', 'Ошибка', 'undefined'], correct: 0,
        explain: 'Сначала поменяли `cart`, потом нарисовали из него. Сегодня между ними — `save()`.', notes: 'Голосование с устройств. Если ошиблись: сначала изменили cart, потом нарисовали из него. Сегодня между этими шагами появится save().' },

      // ── без кода
      { self: "Прежде чем писать код — как люди не забывают. Список покупок в голове — переспал, и половина забылась. Записка на холодильнике — утром на месте.\n\nПеременная — это «в голове»: F5 — и пусто. `localStorage` — «записка»: переживает перезагрузку и закрытие браузера.\n\nЛистайте шаги кнопкой «Следующий шаг».", type: 'scene', demo: 'main', id: 'life', tag: 'без кода', section: 'Идея', title: 'localStorage: <em>записка на холодильнике</em>', lead: 'Что забудется после F5, а что останется.', minutes: 2, notes: 'Без кода. Спросите: «добавили задачу и нажали F5 — где она была?» В переменной — значит, пропала.' },

      // ── тема 1: localStorage
      { self: "Это новое — его ещё не объясняли. Подумайте, что выведется, и только потом откройте карточку — под ответом будет объяснение. Ошибиться не страшно: когда сначала думаешь сам, объяснение запоминается лучше.", type: 'guess', demo: 'storage', tag: 'как думаете', section: 'Хранилище', title: 'Что <em>останется</em>?', lead: 'Новое: localStorage — память браузера.', minutes: 2, notes: 'Главное — первые две карточки: переменная после F5 пропадает, хранилище — нет.' },
      { id: 'storage', focus: [[1, 2], [3, 3], [6, 7]], self: "`localStorage` — хранилище «ключ → строка» в браузере. `setItem(ключ, значение)` — записать, `getItem(ключ)` — прочитать, `removeItem` — удалить.\n\nОно переживает F5 и закрытие браузера, у каждого сайта своё. Нет ключа — `getItem` вернёт `null`.\n\nПосмотреть можно в F12 → Application → Local Storage.", type: 'theory', tag: 'тема 1 из 3', section: 'Хранилище', title: 'localStorage — <em>память браузера</em>', lead: 'Как записка на холодильнике.', minutes: 3,
        code: 'localStorage.setItem("theme", "dark");   // записать\nlocalStorage.getItem("theme");           // "dark"\nlocalStorage.getItem("нет");             // null\nlocalStorage.removeItem("theme");        // удалить\n\n// F5 стирает переменные,\n// а localStorage остаётся\n// посмотреть: F12 → Application → Local Storage',
        items: [['Как читать', '`localStorage.setItem("theme", "dark")` — «запомни под ключом theme слово dark».', 'localStorage — хранилище браузера'], ['Нет ключа', '`getItem` несуществующего ключа → `null`.', 'null — пусто'], ['Переживает F5', 'И закрытие браузера. Живёт, пока не удалят.', 'persistence — сохранность']],
        notes: 'Покажите вкладку Application вживую на любом сайте. Пароли и токены туда не кладут — его читает любой скрипт страницы.' },
      { self: "Слева код, справа — две памяти: вкладки и браузера. Нажимайте «Дальше» и до нажатия угадывайте: что сотрёт F5?", type: 'storage', tag: 'по шагам', section: 'Хранилище', title: 'Вкладка или <em>хранилище</em>?', lead: 'Что стирает F5, а что остаётся.', minutes: 3, steps: ST.length, notes: 'Главный слайд. Переменные — память вкладки. localStorage — «записка» браузера.' },
      { self: "Откройте VS Code и напишите сами. Нажмите «Показать решение», переключите тему на слайде, потом «Скрыть решение» и снова «Показать» — это как F5: тёмная тема осталась.", type: 'try', tag: 'заполните пропуски', section: 'Хранилище', title: 'Тема <em>помнится</em>', lead: 'Какой метод записывает и какой читает?', minutes: 2, lang: 'js', file: 'script.js', zoom: 1.2,
        code: [['index.html', '<button id="theme">Тема</button>']], task: 'При запуске прочитайте тему из хранилища (нет — "light"). По клику переключайте тему, запишите её в хранилище и выведите, что там теперь.',
        how: 'document.body.className = localStorage.___("theme") || "light";\nconst btn = document.querySelector("#theme");\nbtn.addEventListener("click", () => {\n  const next = document.body.className === "dark" ? "light" : "dark";\n  document.body.className = next;\n  localStorage.___("theme", next);\n  console.log(localStorage.getItem("theme"));\n});',
        answer: 'document.body.className = localStorage.getItem("theme") || "light";\nconst btn = document.querySelector("#theme");\nbtn.addEventListener("click", () => {\n  const next = document.body.className === "dark" ? "light" : "dark";\n  document.body.className = next;\n  localStorage.setItem("theme", next);\n  console.log(localStorage.getItem("theme"));\n});', expect: ['dark'], act: [['click', '#theme']],
        page: THEME, pageOpen: run('document.body.className = localStorage.getItem("ml24-theme") || "light";\ndocument.querySelector("#theme").addEventListener("click", () => {\n  const next = document.body.className === "dark" ? "light" : "dark";\n  document.body.className = next;\n  localStorage.setItem("ml24-theme", next);\n});', THEME), base: TRY_CSS,
        lines: [['getItem("theme") || "light"', 'первый запуск — ключа нет, берём light.'], ['setItem("theme", next)', 'записали — переживёт F5.'], ['console.log(…)', 'после клика в хранилище dark.']], notes: 'Покажите «F5»: «Скрыть решение» → «Показать решение» — страница загрузилась заново, тема осталась.' },

      // ── тема 2: JSON
      { self: "Новое: как положить в хранилище массив. Подумайте, что выведется, и только потом откройте карточку.", type: 'guess', demo: 'json', tag: 'как думаете', section: 'JSON', title: 'Массив <em>в хранилище</em>?', lead: 'Новое: stringify при записи, parse при чтении.', minutes: 2, notes: 'Первая карточка: без JSON данные теряются.' },
      { id: 'json', focus: [[4, 4], [7, 7], [10, 10]], self: "Хранилище держит только строки. Массив без JSON превратится в «[object Object]» — данные потеряны.\n\nЗаписываем: `JSON.stringify(tasks)` — массив в строку. Читаем: `JSON.parse(…)` — строку обратно в массив (урок 23). При первом запуске ключа нет: `JSON.parse(null)` → `null`, поэтому `|| []`.\n\nЧисла тоже возвращаются строкой: `Number(…) || 0`.", type: 'theory', tag: 'тема 2 из 3', section: 'JSON', title: 'Массивы — <em>через JSON</em>', lead: 'Как записка: список переписали в строку и обратно.', minutes: 3,
        code: 'const tasks = [{ title: "Хлеб", done: false }];\n\n// записать: массив → строка\nlocalStorage.setItem("tasks", JSON.stringify(tasks));\n\n// прочитать: строка → массив (нет ключа → null → [])\nconst back = JSON.parse(localStorage.getItem("tasks")) || [];\n\n// числа тоже строки\nconst count = Number(localStorage.getItem("count")) || 0;',
        items: [['Как читать', '`setItem("tasks", JSON.stringify(tasks))` — «запиши массив строкой».', 'serialize — превратить в строку'], ['parse и запасное', '`JSON.parse(…) || []` — массив, а при первом запуске — пустой.', 'fallback — запасное значение'], ['Числа', '`Number(getItem(…)) || 0` — иначе "1" + 1 = "11".', 'type conversion — преобразование типа']],
        notes: 'Типичная ошибка в самостоятельной — забыть Number() у счётчика.' },
      { self: "Проверьте себя: в хранилище лежит счётчик «5».", type: 'quiz', vote: true, tag: 'проверка', section: 'JSON', title: 'Счётчик <em>из хранилища</em>', lead: 'Там записано число 5.', minutes: 1,
        code: 'localStorage.setItem("count", 5);\nconst count = localStorage.getItem("count");\nconsole.log(count + 1);', question: 'Что выведется?', choices: ['6', '51', 'NaN', 'null'], correct: 1,
        explain: '`getItem` вернул строку "5". `"5" + 1` → `"51"`. Нужно `Number(localStorage.getItem("count")) || 0`.', notes: 'Голосование. Многие выбирают 6. Объясните: localStorage хранит только строки, getItem вернул "5". Число так: Number(localStorage.getItem("count")) || 0.' },
      { self: "Откройте VS Code и напишите сами: сохраните массив задач и прочитайте обратно. Нажмите «Показать решение».", type: 'try', tag: 'заполните пропуски', section: 'JSON', title: 'Задачи <em>туда и обратно</em>', lead: 'Что при записи и что при чтении?', minutes: 2, lang: 'js', file: 'script.js', zoom: 1.2,
        code: [['index.html', '<!-- страница не меняется — смотрим консоль -->']], task: 'Сохраните массив задач строкой, прочитайте обратно в массив. Прочитайте и ключ, которого нет, — должен получиться пустой массив. Выведите тип сохранённого, название первой задачи и длину пустого.',
        how: 'const tasks = [{ title: "Хлеб", done: false }];\nlocalStorage.setItem("tasks", JSON.___(tasks));\nconst text = localStorage.getItem("tasks");\nconst back = JSON.___(text) || [];\nconst none = JSON.parse(localStorage.getItem("нет")) || ___;\nconsole.log(typeof text, back[0].title, none.length);',
        answer: 'const tasks = [{ title: "Хлеб", done: false }];\nlocalStorage.setItem("tasks", JSON.stringify(tasks));\nconst text = localStorage.getItem("tasks");\nconst back = JSON.parse(text) || [];\nconst none = JSON.parse(localStorage.getItem("нет")) || [];\nconsole.log(typeof text, back[0].title, none.length);', expect: ['string Хлеб 0'],
        page: THEME, base: TRY_CSS,
        lines: [['JSON.stringify(tasks)', 'массив → строка для хранилища.'], ['JSON.parse(text)', 'строка → снова массив.'], ['|| []', 'ключа нет → null → пустой массив.']], notes: 'Спросите: «что сохранится без stringify?» → [object Object].' },

      // ── тема 3: приложение, которое помнит
      { self: "Новое в сборке: шаг «сохранить» в круге приложения. Подумайте, что будет, и только потом откройте карточку.", type: 'guess', demo: 'app', tag: 'как думаете', section: 'Приложение', title: 'Что <em>забыли</em>?', lead: 'Круг: изменить → сохранить → перерисовать.', minutes: 2, notes: 'Первые две карточки: без save пропадёт после F5, без render — страница старая.' },
      { id: 'app', focus: [[14, 17], [1, 2], [4, 11]], self: "Круг урока 19 получил новый шаг. При запуске — `load`: прочитали задачи из хранилища. Событие — изменили состояние → `save()` → `render()`.\n\nСостояние меняем без мутаций, как в уроке 13: добавить — `[...tasks, новая]`, отметить — `map` и копия `{ ...t }`, удалить — `filter`.\n\nДанные со страницы не читаем: правда — в `tasks`. Так же устроены приложения на React.", type: 'theory', tag: 'тема 3 из 3', section: 'Приложение', title: 'Приложение, <em>которое помнит</em>', lead: 'Записали в голову и на записку — и перерисовали.', minutes: 3,
        code: 'let tasks = JSON.parse(localStorage.getItem("tasks")) || [];\nconst save = () => localStorage.setItem("tasks", JSON.stringify(tasks));\nconst list = document.querySelector("#list");\nconst render = () => {\n  list.innerHTML = "";\n  tasks.forEach((t) => {\n    const li = document.createElement("li");\n    li.textContent = t.title;\n    list.append(li);\n  });\n};\n\n// событие: изменить → сохранить → перерисовать\nconst addTask = (title) => {\n  tasks = [...tasks, { id: tasks.length + 1, title: title, done: false }];\n  save();\n  render();\n};\nrender();',
        items: [['Как читать', '`tasks = […]; save(); render();` — «изменить, сохранить, перерисовать».', 'update cycle — цикл обновления'], ['load при старте', 'Первая строка читает задачи из хранилища: после F5 они на месте.', 'load — загрузить'], ['render из состояния', 'Страница — отражение `tasks`. Данные со страницы не читаем.', 'single source of truth — единый источник правды']],
        notes: 'Это React без React: useState + перерисовка. Следующий модуль — TypeScript, потом React.' },
      { self: "Откройте VS Code и напишите сами. Нажмите «Показать решение», добавьте задачи на слайде, потом «Скрыть решение» и снова «Показать» — это как F5: задачи на месте. «Стереть хранилище» — начать заново.", type: 'try', tag: 'заполните пропуски', section: 'Приложение', title: 'Задачи <em>после F5</em>', lead: 'Что прочитать при старте и что сделать, когда добавили?', minutes: 3, lang: 'js', file: 'script.js', zoom: 1.1,
        code: [['index.html', '<form id="form"><input id="title"><button>Добавить</button></form>\n<ul id="list"></ul>']], task: 'При старте прочитайте задачи из хранилища. По отправке формы добавьте задачу, сохраните, перерисуйте и выведите, сколько сохранено. Проверка — после «Хлеб» и «Молоко».',
        how: 'let tasks = JSON.parse(localStorage.___("tasks")) || [];\nconst list = document.querySelector("#list");\nconst render = () => {\n  list.innerHTML = "";\n  tasks.forEach((t) => {\n    const li = document.createElement("li");\n    li.textContent = t.title;\n    list.append(li);\n  });\n};\ndocument.querySelector("#form").addEventListener("submit", (event) => {\n  event.preventDefault();\n  tasks = [...tasks, { title: document.querySelector("#title").value }];\n  localStorage.___("tasks", JSON.stringify(tasks));\n  ___();\n  console.log("Сохранено:", tasks.length);\n});\nrender();',
        answer: 'let tasks = JSON.parse(localStorage.getItem("tasks")) || [];\nconst list = document.querySelector("#list");\nconst render = () => {\n  list.innerHTML = "";\n  tasks.forEach((t) => {\n    const li = document.createElement("li");\n    li.textContent = t.title;\n    list.append(li);\n  });\n};\ndocument.querySelector("#form").addEventListener("submit", (event) => {\n  event.preventDefault();\n  tasks = [...tasks, { title: document.querySelector("#title").value }];\n  localStorage.setItem("tasks", JSON.stringify(tasks));\n  render();\n  console.log("Сохранено:", tasks.length);\n});\nrender();', expect: ['Сохранено: 1', 'Сохранено: 2'], act: [['input', '#title', 'Хлеб'], ['submit', '#form'], ['input', '#title', 'Молоко'], ['submit', '#form']],
        page: TODO, pageOpen: run('let tasks = JSON.parse(localStorage.getItem("ml24-tasks")) || [];\nconst list = document.querySelector("#list");\nconst input = document.querySelector("#title");\nconst render = () => {\n  list.innerHTML = "";\n  tasks.forEach((t) => {\n    const li = document.createElement("li");\n    li.textContent = t.title;\n    list.append(li);\n  });\n};\ndocument.querySelector("#form").addEventListener("submit", (event) => {\n  event.preventDefault();\n  if (input.value.trim() === "") return;\n  tasks = [...tasks, { title: input.value.trim() }];\n  input.value = "";\n  localStorage.setItem("ml24-tasks", JSON.stringify(tasks));\n  render();\n});\ndocument.querySelector("#clear").addEventListener("click", () => {\n  localStorage.removeItem("ml24-tasks");\n  tasks = [];\n  render();\n});\nrender();', TODO), base: TRY_CSS,
        lines: [['getItem("tasks")', 'при старте — задачи из хранилища.'], ['setItem + JSON.stringify', 'после изменения — сохранили.'], ['render()', 'и перерисовали.']], notes: 'Добавьте две задачи на слайде, «Скрыть» → «Показать» — они на месте. Это и есть проверка перезагрузкой из практики.' },

      { id: 'debug', self: "Шесть типичных ошибок с хранилищем. Прочитайте, что хотели и что получилось, и ответьте на вопрос до того, как откроете исправление.", type: 'bugs', tag: 'отладка', section: 'Ошибки', title: 'Почему <em>не так</em>?', lead: 'Сначала причина — словами. Потом исправление.', minutes: 3, notes: 'Требуйте называть причину словами.' },
      { type: 'type', tag: 'на время', section: 'Практика', title: 'Печатаем <em>код</em>', lead: 'Код из тем урока: наберите его сами и сравните с прошлым разом.', minutes: 5, self: "Нажмите на код и печатайте прямо по нему, пока идёт время. Ещё не набранное — бледное, набранное верно — ярким цветом, ошибка — красным. Раскладка — английская. Отступы в начале строк можно не ставить. Результат — знаков в минуту: в следующий раз сравните с собой.", notes: 'Выберите время на код (− и +) и нажмите «Старт» — у всех пойдёт время; самим печатать не нужно. Под кодом видно, кто сколько набрал. «Закончить» — остановить раньше, «Следующий код» — дальше. Цель — привычка печатать код быстро, а не соревнование: результат каждый видит только свой.' },
      { self: "В классе эту практику каждый делает сам, шаг за шагом, а преподаватель помогает. Сделайте так же.\n\nСкачайте ZIP, распакуйте и откройте папку в VS Code, а `index.html` — в браузере. Консоль: F12 → Console. Перед стартом очистите хранилище: в консоли `localStorage.clear()`. «Как:» — заготовка: вместо ___ впишите своё.\n\n«Действия» — по порядку; F5 нажимаем только там, где это написано.", type: 'practice', practice: 'joint', tag: 'каждый сам', section: 'Практика', title: 'Список задач, <em>который помнит</em>', lead: 'Решите до шага: что изменить, сохранить и перерисовать.', minutes: 36, notes: 'Каждый делает сам по шагам ТЗ, вы ходите по классу и помогаете. Сценарий — teacher/JOINT-GUIDE.md. Перед стартом — localStorage.clear().' },
      { self: "Проверьте себя: это те же пункты, что были на обложке. Получится сделать каждый без подсказки? Если не уверены — нажмите «К слайду» и вернитесь к теме.\n\nПотом пройдите тест урока. JavaScript пройден — дальше TypeScript: те же данные, но с типами.", type: 'end', section: 'Итог', minutes: 2, notes: 'Пусть каждый про себя ответит на 3 пункта. Потом тест урока. Поздравьте группу: JavaScript пройден! Домашка — трекер расходов, финальное приложение.' },
      { self: "Весь урок на одном экране. Если какая-то строка непонятна — вернитесь к слайду с этой темой (кнопка «Слайды» внизу справа или клавиша G).", type: 'summary', part: 'concepts', tag: 'шпаргалка', section: 'Итог', title: 'Весь урок <em>на одном экране</em>', lead: 'Сфотографируйте или скачайте — она есть в архиве.', minutes: 1, notes: 'Не читайте — покажите и скажите, что она есть в архиве (SUMMARY.md).' },
      { self: "Дополнительное задание: тема и счётчик, которые не сбрасываются после F5. Перед каждым шагом спросите себя: что лежит в хранилище — число или строка?\n\nПодсказка «Как:» есть только в первом шаге — дальше пишите сами.", type: 'practice', practice: 'solo', tag: 'по желанию', section: 'Практика', title: 'Тема <em>и счётчик</em>', lead: 'Тёмный вид и число, которые переживают перезагрузку.', minutes: 15, notes: 'Для тех, кто сделал практику урока раньше. Частая ошибка — "1" + 1. Спрашивайте: «что лежит в localStorage — число или строка?»' },
    ],

    bugs: [
      { title: 'Задачи потерялись', problem: 'Хотели сохранить список задач, а в хранилище «[object Object]».', ask: 'Во что нужно превратить массив перед сохранением?', task: 'Сохранить список задач.', got: 'В хранилище «[object Object]».', bad: 'const tasks = [{ title: "Хлеб" }];\nlocalStorage.setItem("tasks", tasks);', good: 'const tasks = [{ title: "Хлеб" }];\nlocalStorage.setItem("tasks", JSON.stringify(tasks));', why: 'Хранилище превращает всё в строку. Объект становится "[object Object]" — данные потеряны.' },
      { title: 'Счёт склеился', problem: 'Счётчик был 5 — хотели 6, а стало «51».', ask: 'Что возвращает getItem?', task: 'Счётчик был 5, стал 6.', got: 'Стал «51».', bad: 'let count = localStorage.getItem("count");\ncount = count + 1;', good: 'let count = Number(localStorage.getItem("count")) || 0;\ncount = count + 1;', why: '`getItem` всегда возвращает строку. "5" + 1 — склейка.' },
      { title: 'Первый запуск упал', problem: 'При первом запуске хотели пустой список, а получили TypeError: null.', ask: 'Что вернул getItem, если ключа ещё нет?', task: 'Первый запуск — пустой список.', got: 'TypeError: Cannot read properties of null.', bad: 'const tasks = JSON.parse(localStorage.getItem("tasks"));\nconsole.log(tasks.length);', good: 'const tasks = JSON.parse(localStorage.getItem("tasks")) || [];\nconsole.log(tasks.length);', why: 'Ключа ещё нет → `null`. Нужно значение по умолчанию.' },
      { title: 'После F5 пропало', problem: 'Добавили задачу, а после F5 её нет.', ask: 'Какой шаг пропустили?', task: 'Новая задача остаётся после перезагрузки.', got: 'После F5 задачи нет.', bad: 'let tasks = [];\nconst save = () => localStorage.setItem("tasks", JSON.stringify(tasks));\nconst render = () => console.log("На странице:", tasks.length);\ntasks = [...tasks, { title: "Хлеб" }];\nrender();', good: 'let tasks = [];\nconst save = () => localStorage.setItem("tasks", JSON.stringify(tasks));\nconst render = () => console.log("На странице:", tasks.length);\ntasks = [...tasks, { title: "Хлеб" }];\nsave();\nrender();', why: 'Состояние изменили, но в хранилище не записали.' },
      { title: 'Задача осталась', problem: 'Удалили задачу, а на странице она осталась.', ask: 'Какой шаг пропустили?', task: 'Удалить задачу со страницы.', got: 'На странице задача осталась.', bad: 'let tasks = [{ id: 1 }, { id: 2 }];\nconst save = () => localStorage.setItem("tasks", JSON.stringify(tasks));\nconst render = () => console.log("На странице:", tasks.length);\ntasks = tasks.filter((t) => t.id !== 2);\nsave();', good: 'let tasks = [{ id: 1 }, { id: 2 }];\nconst save = () => localStorage.setItem("tasks", JSON.stringify(tasks));\nconst render = () => console.log("На странице:", tasks.length);\ntasks = tasks.filter((t) => t.id !== 2);\nsave();\nrender();', why: 'Данные изменились, страница — нет. render рисует из состояния.' },
      { title: 'Счёт неверный', problem: 'Число задач считаем по странице, и иногда оно неверное.', ask: 'Откуда правильно брать данные?', task: 'Сколько задач — из данных приложения.', got: 'Считаем по странице — число бывает неверным.', bad: 'const list = document.querySelector("#list");\nconst count = list.children.length;', good: 'const tasks = JSON.parse(localStorage.getItem("tasks")) || [];\nconst count = tasks.length;', why: 'Правда — в состоянии. Страница — только отражение; читать данные со страницы хрупко.' },
    ],

    practice: {
      joint: {
        title: 'Список задач, который помнит', files: 'index.html · style.css · script.js',
        tasks: [
          ['Состояние', 'load() + || []', 'НОВОЕ: getItem'],
          ['Отрисовка', 'render()', 'урок 18'],
          ['Добавить', 'submit + save()', 'НОВОЕ: setItem'],
          ['Отметить', 'map + spread', 'урок 13'],
          ['Перезагрузка', 'F5', 'проверка'],
          ['Удалить', 'filter', 'урок 12'],
          ['Очистить', 'выполненные', 'filter'],
          ['Снова F5', 'пусто', 'проверка'],
        ],
      },
      solo: {
        title: 'Тема и счётчик', files: 'index.html · style.css · script.js',
        tasks: [
          ['Тема', 'getItem || "light"', 'по умолчанию'],
          ['Счётчик', 'Number(getItem)', 'строка → число'],
          ['Сменить тему', 'setItem', 'сохранить'],
          ['Плюс', 'count++ + save', 'событие'],
          ['Минус', 'count--', 'событие'],
          ['F5', 'всё на месте', 'проверка'],
          ['Сброс', 'removeItem', 'удалить'],
          ['Снова F5', 'тема осталась', 'проверка'],
        ],
      },
    },

    glossary: [
      ['Состояние', 'state', '«стейт»', 'let tasks = []'],
      ['Единый источник правды', 'single source of truth', '«сорс оф трус»', 'tasks → страница'],
      ['Отрисовка', 'render', '«рендер»', 'render()'],
      ['Локальное хранилище', 'localStorage', '«локал сторадж»', 'localStorage'],
      ['Сохранить', 'setItem', '«сет айтем»', 'setItem("k", "v")'],
      ['Прочитать', 'getItem', '«гет айтем»', 'getItem("k")'],
      ['Удалить', 'removeItem', '«ремув айтем»', 'removeItem("k")'],
      ['Сохранность', 'persistence', '«персистентность»', 'переживает F5'],
      ['Сериализация', 'serialization', '«сериализовать»', 'JSON.stringify'],
      ['Запасное значение', 'fallback', '«фолбэк»', '|| []'],
      ['Перезагрузка', 'reload', '«релоуд», «F5»', 'location.reload()'],
      ['Идентификатор', 'id', '«айди»', '{ id: 3 }'],
      ['Без мутаций', 'immutable update', '«иммутабельно»', '[...tasks, t]'],
      ['Интерфейс', 'UI · user interface', '«юай»', 'страница'],
    ],

    summary: [
      ['Архитектура', 'app', ['Состояние → render → событие → изменить → save → render.', 'Страница — только отражение состояния.', 'Так же устроен React.']],
      ['localStorage', 'storage', ['`setItem(key, string)` — сохранить.', '`getItem(key)` — строка или `null`.', '`removeItem`, `clear` — удалить.']],
      ['JSON', 'массивы и объекты', ['Запись: `JSON.stringify(tasks)`.', 'Чтение: `JSON.parse(text) || []`.', 'Числа: `Number(getItem(…)) || 0`.']],
      ['load / save', 'helpers', ['`load()` — один раз при старте.', '`save()` — после каждого изменения.', 'Один ключ на одну сущность.']],
      ['Операции', 'immutable', ['Добавить: `[...tasks, t]`.', 'Изменить: `map` + `{ ...t }`.', 'Удалить: `filter`.']],
      ['Отладка', 'DevTools', ['F12 → Application → Local Storage.', 'Можно смотреть, править и удалять ключи.', '`localStorage.clear()` в консоли.']],
    ],
    exceptions: [
      'localStorage хранит только строки.',
      'Объект без JSON → "[object Object]".',
      'getItem несуществующего ключа → `null`.',
      '`JSON.parse(null)` → `null`, поэтому `|| []`.',
      'Число из хранилища — строка: нужен `Number()`.',
      'Изменили состояние — не забудьте и `save()`, и `render()`.',
      'Не читайте данные со страницы — только из состояния.',
      'F5 стирает переменные, но не localStorage.',
      'Хранилище у каждого сайта своё, около 5 МБ.',
      'Пароли и токены в localStorage не храним — его видит любой скрипт страницы.',
    ],
  };
})();
