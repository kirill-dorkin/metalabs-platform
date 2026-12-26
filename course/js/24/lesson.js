/* JavaScript #24. Итог: состояние, интерфейс и localStorage. Стандарт 2 (как js/22): цели, пример из жизни, «Как думаете», пропуски. Тема, лайки и задачи на слайде переживают «F5» (скрыть / показать решение). */
(() => {
  // по шагам: первый запуск, клик (задача только в переменной), save, F5 (переменные стёрты), снова load
  // добавление в обработчике клика: после F5 скрипт выполняется заново, но клика не было, задача не добавится второй раз
  const ST_CODE = 'const load = () =>\n  JSON.parse(localStorage.getItem("tasks")) || [];\nlet tasks = load();\nconst save = () =>\n  localStorage.setItem("tasks", JSON.stringify(tasks));\nconst add = document.querySelector("#add");\n\nadd.addEventListener("click", () => {\n  tasks = [...tasks, { title: "Хлеб" }];\n  save();\n});\n// 🔄 F5: скрипт снова с первой строки';
  const ST = [
    { line: [1, 2, 3], vars: [['tasks', '[]']], store: [], say: 'Первый запуск: хранилище пустое, `load()` вернула `[]`. Задачи живут в переменной `tasks`, в памяти вкладки.', term: 'state — состояние' },
    { line: [8, 9], vars: [['tasks', '[{ title: "Хлеб" }]']], store: [], say: 'Клик «Добавить»: «Хлеб» попал в `tasks`. В хранилище его ещё нет, F5 сейчас стёр бы задачу.', term: 'state — состояние' },
    { line: [10, 4, 5], vars: [['tasks', '[{ title: "Хлеб" }]']], store: [['tasks', '[{"title":"Хлеб"}]']], say: '`save()` сделала из массива строку JSON и записала её под ключом "tasks".', term: 'localStorage.setItem — записать' },
    { line: 12, vars: [], store: [['tasks', '[{"title":"Хлеб"}]']], reload: true, say: 'F5: память вкладки стёрта, переменных нет. Строка в localStorage осталась.', term: 'reload — перезагрузка' },
    { line: [1, 2, 3], vars: [['tasks', '[{ title: "Хлеб" }]']], store: [['tasks', '[{"title":"Хлеб"}]']], say: 'Скрипт снова с первой строки. Клика не было, а `load()` прочитала строку: «Хлеб» снова в `tasks`.', term: 'localStorage.getItem — прочитать' },
  ];
  const TODO_CSS = 'h1{margin:0 0 10px;font-size:22px}.row{display:flex;gap:6px;margin-bottom:10px}input{flex:1;padding:7px 10px;border:1px solid #d9d7cf;border-radius:9px;font:14px Inter}button{border:0;border-radius:9px;padding:7px 12px;background:#86a91a;color:#fff;font:700 13px Inter;cursor:pointer}ul{list-style:none;padding:0;margin:0}li{display:flex;justify-content:space-between;align-items:center;padding:7px 4px;border-bottom:1px dashed #e4e2da;font:600 15px Inter}li span{cursor:pointer}li.done span{text-decoration:line-through;color:#999}li button{background:none;color:#c8364a;padding:2px 6px}.bar{display:flex;justify-content:space-between;align-items:center;margin-top:10px;font:600 13px Inter;color:#555}.bar button{background:#eee;color:#333}';

  // страницы для пропусков; на слайде свои ключи хранилища (ml24-…), чтобы не задеть настройки презентации
  const LIKE = '<h1>Кофейня «Утро»</h1>\n<p>Лайки не сбрасываются после F5.</p>\n<button id="like">♥ 0</button>';
  const TODO = '<h1>Мои задачи</h1>\n<div class="row"><input id="title" placeholder="Новая задача"><button id="add">Добавить</button></div>\n<ul id="list"></ul>\n<div class="bar"><span></span><button id="clear" type="button">Стереть хранилище</button></div>';
  const TRY_CSS = 'body{margin:0;padding:12px 18px;font:15px/1.4 Inter,Arial,sans-serif;color:#1d1f24;background:#f6f6f1;}p{margin:6px 0 10px}#like{border:0;border-radius:9px;padding:8px 14px;background:#1d1f24;color:#fff;font:700 14px Inter,sans-serif;cursor:pointer}#like{background:#c8364a;font-size:18px}' + TODO_CSS;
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
• фильтр по категории, удаление, статистика по категориям;
• save после каждого изменения и проверка перезагрузкой.

В конце файла письменно ответьте на 3 вопроса.
Если что-то забыли — презентация урока или шпаргалка SUMMARY.md в архиве.`,
    },

    cover: {
      h1: 'Память<br><span>приложения</span>',
      sub: 'Финал курса JavaScript: состояние, отрисовка, события и память браузера, чтобы данные пережили перезагрузку. Так устроены приложения на React.',
      goals: [
        ['Сохранить значение в памяти браузера', 'storage', "`setItem` пишет строку под ключом, `getItem` читает, нет ключа: `null`"],
        ['Прочитать из хранилища число', 'number', "Оттуда приходит строка: `Number(…) || 0` делает из неё число"],
        ['Сохранить массив задач в хранилище', 'json', "Запись: `JSON.stringify(tasks)`, чтение: `JSON.parse(…) || []`"],
        ['Вынести чтение и запись хранилища в две функции', 'helpers', "`load()` один раз при запуске, `save()` после каждого изменения"],
        ['Собрать приложение, которое помнит задачи после перезагрузки', 'app', "Событие меняет `tasks`, потом `save()` и `render()`"],
      ],
    },
    end: {
      next: 'TypeScript #1: типы находят ошибки ещё до запуска.',
    },

    views: {
      // Память вкладки против localStorage
      storage(s, st, h) {
        const i = Math.max(0, Math.min(st.step || 0, ST.length - 1)), t = ST[i];
        const vars = t.vars.map(([n, v]) => '<div class="vt-row"><code class="vt-name">' + h.esc(n) + '</code><span class="vt-val">' + h.hlJS(v) + '</span></div>').join('') || '<div class="vt-empty">' + (t.reload ? 'стёрто перезагрузкой' : 'пусто') + '</div>';
        const store = t.store.map(([k, v]) => '<div class="ls-row"><code>' + h.esc(k) + '</code><span>' + h.esc(v) + '</span></div>').join('') || '<div class="vt-empty">пусто</div>';
        return '<div class="pair ls-pair"><div class="pane left"><div class="pane-heading"><span>script.js</span><span>ШАГ ' + (i + 1) + ' / ' + ST.length + '</span></div>' + h.codeWindow(ST_CODE, { active: [].concat(t.line) }) + h.stepButtons(i, ST.length) + '</div>'
          + '<div class="pane right"><div class="mem-step">' + h.rich(t.say) + h.term(t.term) + '</div>'
          + '<div class="ls-box tab ' + (t.reload ? 'wiped' : '') + '"><div class="ls-head"><b>Память вкладки</b><span>' + (t.reload ? '🔄 F5: всё с нуля' : 'переменные') + '</span></div>' + vars + '</div>'
          + '<div class="ls-box disk"><div class="ls-head"><b>localStorage</b><span>F12 → Application · переживает F5</span></div>' + store + '</div></div></div>';
      },
    },

    guess: {
      // угадываем ДО объяснения: у каждой карточки свой вопрос и «почему»; код не длиннее 4 строк
      storage: {
        prompt: 'что выведется?', cols: 2,
        items: [
          ['// кликнули 5 раз: count был 5\n// 🔄 F5: скрипт с первой строки\nlet count = 0;\nconsole.log(count);', '0', 'number', 'Что выведется после F5?', 'Переменные после F5 создаются заново: 5 пропало.'],
          ['localStorage.setItem("theme", "dark");\n// 🔄 F5\nconsole.log(localStorage.getItem("theme"));', 'dark', 'string', 'Что выведется после F5?', 'localStorage хранит данные в браузере: F5 и закрытие вкладки их не стирают.'],
          ['console.log(localStorage.getItem("city"));', 'null', 'null', 'Ключ city не записывали. Что выведется?', 'Нет ключа: `getItem` возвращает `null`.'],
          ['localStorage.setItem("city", "Бишкек");\nlocalStorage.setItem("city", "Ош");\nconsole.log(localStorage.getItem("city"));', 'Ош', 'string', 'Что выведется?', 'Под одним ключом лежит одно значение: второй `setItem` записал поверх.'],
        ],
      },
      app: {
        prompt: 'что будет?', cols: 2,
        items: [
          ['let tasks = [{ id: 1 }, { id: 2 }];\ntasks = tasks.filter((t) => t.id !== 1);\nconsole.log(tasks.length);', '1', 'number', 'Что выведется?', '`filter` оставил задачи, у которых id не 1 (урок 12).'],
          ['tasks = tasks.filter((t) => t.id !== 2);\nsave();\n// render() не вызвали', 'задача 2 на странице', 'error', 'Что видно на странице?', 'Данные изменили и сохранили, но страница меняется только в `render()`.'],
          ['tasks = tasks.map((t) =>\n  t.id === 1 ? { ...t, done: true } : t);', 'новый массив, задача 1 готова', 'array', 'Что в tasks?', '`map` вернул новый массив, задача 1 стала копией `{ ...t }` с `done: true` (урок 13).'],
          ['let tasks = [{ id: 1 }, { id: 2 }, { id: 3 }];\ntasks = tasks.filter((t) => t.id !== 2);\nconst last = tasks[tasks.length - 1];\nconsole.log(last.id + 1);', '4', 'number', 'Какой id дать новой задаче?', 'У последней задачи id 3, новой даём 4. По длине вышло бы `tasks.length + 1`, то есть 3, а id 3 уже занят.'],
        ],
      },
    },

    // «Без кода» (шаблон движка scene, docs/STANDARD.md §2.6.2): доска мелом = переменная (стирается), заметка в телефоне = localStorage
    scene: { main: { steps: [
      { art: 'board', title: 'ПОКУПКИ', rows: [['Молоко', ''], ['Хлеб', ''], ['Сыр', '']], label: 'Мелом на доске', say: 'Список покупок написали мелом на доске. Так живёт переменная: пока страница открыта, список виден.' },
      { art: 'board', title: 'ПОКУПКИ', wiped: true, label: 'Доску стёрли', say: 'Вечером доску стёрли, утром она пустая. F5 делает так же: скрипт запускается заново, и переменные снова пустые.' },
      { art: 'phone', title: 'ЗАМЕТКИ', rows: [['Молоко', ''], ['Хлеб', ''], ['Сыр', '']], notes: true, restart: true, label: 'Заметка в телефоне', say: 'Тот же список записали в заметки телефона. Выключили телефон, включили: список на месте. Это localStorage.' },
      { art: 'editor', label: 'В коде', ok: true, lines: ['localStorage.setItem(', '  "tasks", text);', 'localStorage.getItem(', '  "tasks");'], bad: [1, 13, 20], tip: 'переживёт F5', say: 'В коде это две команды: записать список под именем "tasks" и прочитать его при запуске.' },
    ], sum: 'Переменная живёт до F5, localStorage хранит данные и после.', term: 'localStorage — память браузера' } },

    slides: [
      { self: "Урок 24, финал курса JavaScript. Собираем всё: состояние, отрисовку и события из уроков 16–19, JSON из урока 23. Новое одно: память браузера `localStorage`, в которой данные переживают перезагрузку страницы.\n\nНа обложке написано, что вы сможете после урока. В конце вернётесь к этому списку и проверите себя.", type: 'cover', section: 'Начало', minutes: 1, notes: 'Начните с вопроса: «вы добавили задачу в список, нажали F5, где она?» Пропала. Сегодня сделаем, чтобы осталась. Прочитайте 5 пунктов «вы сможете», в конце вернёмся к ним.' },
      { self: "Разминка по уроку 23: `JSON.stringify` всегда даёт строку. Сегодня это пригодится: память браузера хранит только строки.", type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>JSON</em>', lead: 'Урок 23: что даёт stringify?', minutes: 2,
        code: 'const text = JSON.stringify([{ title: "Хлеб" }]);\nconsole.log(typeof text);', question: 'Что выведется?', choices: ['object', 'string', 'array', 'undefined'], correct: 1,
        explain: '`stringify` всегда даёт строку. Сегодня такие строки будем класть в память браузера.', notes: 'Голосование с устройств (кнопка на слайде). Если многие выбрали object: stringify превращает массив в текст, typeof текста это string.' },
      { self: "Разминка по уроку 19: сначала поменяли данные, потом вызвали отрисовку, и страница показывает новые данные.\n\nСегодня в этот круг добавится ещё один шаг: сохранить.", type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>render</em>', lead: 'Урок 19: поменяли данные, перерисовали.', minutes: 2,
        code: 'let cart = [];\nconst renderCart = () => console.log("В корзине:", cart.length);\ncart = [...cart, "Чай"];\nrenderCart();', question: 'Что выведется?', choices: ['В корзине: 1', 'В корзине: 0', 'Ошибка', 'undefined'], correct: 0,
        explain: 'Сначала поменяли `cart`, потом нарисовали из него. Сегодня между этими шагами появится `save()`.', notes: 'Голосование с устройств. Если ошиблись: renderCart вызвали после изменения cart, к этому моменту в корзине уже чай.' },

      // ── без кода
      { self: "Прежде чем писать код, посмотрим, как это устроено в жизни. Список, написанный мелом на доске, вечером стирают. Список в заметках телефона остаётся, даже если телефон выключить.\n\nПеременная похожа на доску: после F5 скрипт начинается заново, и она пустая. `localStorage` похож на заметки: данные остаются после перезагрузки и закрытия браузера.\n\nЛистайте шаги кнопкой «Следующий шаг».", type: 'scene', demo: 'main', id: 'life', tag: 'без кода', section: 'Идея', title: 'localStorage: <em>данные остаются после F5</em>', lead: 'Что F5 стирает, а что остаётся.', minutes: 2, notes: 'Без кода. На втором шаге спросите: «в каком приложении у вас пропадал набранный текст?» На третьем: «что в телефоне остаётся после перезагрузки?» Заметки, фото, контакты. Это и есть память, которая переживает перезапуск.' },

      // ── тема 1: localStorage
      { self: "Это новое, его ещё не объясняли. Подумайте, что выведется, и только потом откройте карточку: под ответом будет объяснение. Ошибиться не страшно: когда сначала думаешь сам, объяснение запоминается лучше.", type: 'guess', demo: 'storage', tag: 'как думаете', section: 'Хранилище', title: 'Что <em>останется</em> после F5?', lead: 'Новое: localStorage, память браузера.', minutes: 2, notes: 'Главное: первые две карточки. Переменная после F5 пропадает, хранилище остаётся. Четвёртая карточка пригодится в теме 4: save() каждый раз записывает поверх.' },
      { id: 'storage', focus: [[1, 6], [8, 9], [11, 12]], self: "В уроке 16 кнопка «Тема» включала у `body` класс `dark`. После F5 страница снова становилась светлой: скрипт запускался заново.\n\n`localStorage` это хранилище в браузере: под именем (ключом) лежит строка. `setItem(ключ, значение)` записывает, `getItem(ключ)` читает, `removeItem(ключ)` удаляет. Ключа нет: `getItem` вернёт `null`.\n\nУ каждого сайта своё хранилище, около 5 МБ. Оно переживает F5 и закрытие браузера. Посмотреть: F12 → Application → Local Storage.", type: 'theory', tag: 'тема 1 из 5', section: 'Хранилище', title: 'localStorage: <em>память браузера</em>', lead: 'Раньше тема сбрасывалась после F5.', minutes: 3,
        code: '// записать: ключ и значение\nlocalStorage.setItem("theme", "dark");\n\n// прочитать по ключу\nconst theme = localStorage.getItem("theme");\nconsole.log(theme); // dark\n\n// такого ключа нет\nconsole.log(localStorage.getItem("city")); // null\n\n// удалить ключ\nlocalStorage.removeItem("theme");',
        items: [['Записать и прочитать', '`setItem` кладёт dark под ключ theme, `getItem("theme")` достаёт.', 'key — ключ'], ['Нет ключа', '`getItem` вернёт `null`.', 'null — пусто'], ['Удалить', '`removeItem` убирает ключ. Смотреть: F12 → Application.', 'localStorage — память браузера']],
        notes: 'Покажите вкладку Application вживую на любом сайте: ключи и значения, их можно править руками. Скажите: пароли и токены туда не кладут, его читает любой скрипт страницы.' },
      { self: "Проверьте себя: что останется под ключом после `removeItem`?", type: 'quiz', vote: true, tag: 'проверка', section: 'Хранилище', title: 'Ключ <em>удалили</em>', lead: 'Записали имя и сразу стёрли его.', minutes: 1,
        code: 'localStorage.setItem("name", "Айдай");\nlocalStorage.removeItem("name");\nconsole.log(localStorage.getItem("name"));', question: 'Что выведется?', choices: ['Айдай', 'null', 'undefined', 'пустая строка'], correct: 1,
        explain: '`removeItem` удалил ключ. Ключа нет, поэтому `getItem` вернул `null`.', notes: 'Голосование. Если выбирают undefined: у getItem пустота всегда null, как у querySelector, который ничего не нашёл.' },

      // ── тема 2: число и значение по умолчанию
      { self: "Подумайте до объяснения: в хранилище записали число 5. Что получится, если прибавить к прочитанному 1?", type: 'quiz', vote: true, tag: 'как думаете', section: 'Числа', title: 'Счётчик <em>из хранилища</em>', lead: 'Записали число 5, прочитали и прибавили 1.', minutes: 1,
        code: 'localStorage.setItem("count", 5);\nconst count = localStorage.getItem("count");\nconsole.log(count + 1);', question: 'Что выведется?', choices: ['6', '51', 'NaN', 'null'], correct: 1,
        explain: 'Хранилище держит только строки: 5 превратилось в "5". А `"5" + 1` склеивает строки: "51".', notes: 'Голосование до объяснения. Многие выбирают 6, это нормально. Не объясняйте долго: следующий слайд как раз про это.' },
      { id: 'number', focus: [[1, 3], [5, 6], [8, 14]], self: "`getItem` всегда возвращает строку или `null`. Строку \"5\" превращает в число `Number(…)` (урок 17: так же читали число из поля формы).\n\nПри первом запуске ключа ещё нет. Тогда нужно запасное значение: `getItem(\"theme\") || \"light\"`. Если слева `null`, `||` возьмёт то, что справа.\n\nДля числа: `Number(…) || 0`. Если в хранилище окажется не число, `Number` даст `NaN`, и `|| 0` подставит ноль.", type: 'theory', tag: 'тема 2 из 5', section: 'Числа', title: 'Число и <em>запасное значение</em>', lead: 'Из хранилища приходит строка.', minutes: 3,
        code: '// тема: ключа нет, значит "light"\nconst theme = localStorage.getItem("theme") || "light";\ndocument.body.className = theme;\n\n// лайки: строку "5" превращаем в число 5\nlet likes = Number(localStorage.getItem("likes")) || 0;\n\nconst btn = document.querySelector("#like");\nbtn.textContent = "♥ " + likes;\nbtn.addEventListener("click", () => {\n  likes = likes + 1;\n  localStorage.setItem("likes", likes);\n  btn.textContent = "♥ " + likes;\n});',
        items: [['Запасное значение', 'Ключа нет: берётся "light".', 'fallback — запасное значение'], ['Строка в число', '`Number("5")` даёт число 5.', 'type conversion — преобразование типа'], ['Запись', '`setItem` сделает из 6 строку "6".', 'setItem — записать']],
        notes: 'Спросите: «что будет при самом первом запуске, когда ключа likes нет?» getItem даст null, Number(null) это 0. Частая ошибка в самостоятельной: забыть Number у счётчика.' },
      { self: "Откройте VS Code и напишите сами. Нажмите «Показать решение» и покликайте на сердечко. Потом «Скрыть решение» и снова «Показать»: это как F5, лайки остались.", type: 'try', tag: 'заполните пропуски', section: 'Числа', title: 'Лайки <em>помнятся</em>', lead: 'Что превращает строку в число и что записывает?', minutes: 2, lang: 'js', file: 'script.js', zoom: 1.2,
        code: [['index.html', '<button id="like">♥ 0</button>']], task: 'При запуске прочитайте число лайков из хранилища (ключа нет: 0). По клику прибавьте 1, запишите в хранилище и выведите, что там теперь.',
        how: 'let likes = ___(localStorage.getItem("likes")) || 0;\nconst btn = document.querySelector("#like");\nbtn.textContent = "♥ " + likes;\nbtn.addEventListener("click", () => {\n  likes = likes + 1;\n  localStorage.___("likes", likes);\n  btn.textContent = "♥ " + likes;\n  console.log(localStorage.getItem("likes"));\n});',
        answer: 'let likes = Number(localStorage.getItem("likes")) || 0;\nconst btn = document.querySelector("#like");\nbtn.textContent = "♥ " + likes;\nbtn.addEventListener("click", () => {\n  likes = likes + 1;\n  localStorage.setItem("likes", likes);\n  btn.textContent = "♥ " + likes;\n  console.log(localStorage.getItem("likes"));\n});', expect: ['1', '2'], act: [['click', '#like'], ['click', '#like']],
        page: LIKE, pageOpen: run('let likes = Number(localStorage.getItem("ml24-likes")) || 0;\nconst btn = document.querySelector("#like");\nbtn.textContent = "♥ " + likes;\nbtn.addEventListener("click", () => {\n  likes = likes + 1;\n  localStorage.setItem("ml24-likes", likes);\n  btn.textContent = "♥ " + likes;\n});', LIKE), base: TRY_CSS,
        lines: [['Number(…) || 0', 'строка "2" стала числом 2, ключа нет: 0.'], ['likes + 1', 'число плюс 1: 2, а не "21".'], ['setItem("likes", likes)', 'записали, переживёт F5.']], notes: 'Покажите «F5»: «Скрыть решение» → «Показать решение», страница загрузилась заново, лайки на месте. Спросите: что будет без Number после F5? "1" + 1 = "11".' },

      // ── тема 3: массив через JSON
      { self: "Подумайте до объяснения: что окажется в хранилище, если положить туда массив как есть?", type: 'quiz', vote: true, tag: 'как думаете', section: 'JSON', title: 'Массив <em>в хранилище</em>?', lead: 'Кладём задачи как есть, без JSON.', minutes: 1,
        code: 'const tasks = [{ title: "Хлеб" }];\nlocalStorage.setItem("tasks", tasks);\nconsole.log(localStorage.getItem("tasks"));', question: 'Что выведется?', choices: ['[{"title":"Хлеб"}]', '[object Object]', 'Хлеб', 'null'], correct: 1,
        explain: 'Хранилище само превратило массив в строку, но без JSON вышло "[object Object]". Название задачи потерялось.', notes: 'Голосование до объяснения. Покажите вживую в консоли: setItem с массивом, потом F12 → Application. Там [object Object].' },
      { id: 'json', focus: [[3, 5], [7, 9], [11, 13]], self: "Хранилище держит только строки. Массив без JSON превратится в «[object Object]», и данные потеряются.\n\nЗаписываем: `JSON.stringify(tasks)` делает из массива строку. Читаем: `JSON.parse(…)` делает из строки снова массив (урок 23).\n\nПри первом запуске ключа нет: `getItem` даёт `null`, `JSON.parse(null)` тоже `null`, поэтому `|| []`.", type: 'theory', tag: 'тема 3 из 5', section: 'JSON', title: 'Массив <em>через JSON</em>', lead: 'Урок 23: stringify и parse.', minutes: 3,
        code: 'const tasks = [{ title: "Хлеб", done: false }];\n\n// записать: массив → строка\nlocalStorage.setItem("tasks", JSON.stringify(tasks));\n// в хранилище: [{"title":"Хлеб","done":false}]\n\n// прочитать: строка → массив\nconst back = JSON.parse(localStorage.getItem("tasks")) || [];\nconsole.log(back[0].title); // Хлеб\n\n// ключа нет: null, берём пустой массив\nconst cart = JSON.parse(localStorage.getItem("cart")) || [];\nconsole.log(cart.length); // 0',
        items: [['Запись', '`JSON.stringify(tasks)`: массив стал строкой.', 'serialize — превратить в строку'], ['Чтение', '`JSON.parse(…)`: строка снова массив.', 'parse — разобрать строку'], ['Первый запуск', 'Ключа нет: `null`, и `|| []` даст пустой массив.', 'fallback — запасное значение']],
        notes: 'Пройдите по шагам подсветки. На третьем спросите: «что будет без || [] на строке cart.length?» TypeError: у null нет length.' },
      { self: "Откройте VS Code и напишите сами: сохраните массив задач и прочитайте его обратно. Нажмите «Показать решение».", type: 'try', tag: 'заполните пропуски', section: 'JSON', title: 'Задачи <em>туда и обратно</em>', lead: 'Что при записи и что при чтении?', minutes: 2, lang: 'js', file: 'script.js', zoom: 1.2,
        code: [['index.html', '<!-- страница не меняется, смотрим консоль -->']], task: 'Сохраните массив задач строкой и прочитайте обратно. Ключа cart нет: из него должен выйти пустой массив. Выведите тип text, название первой задачи и длину cart.',
        how: 'const tasks = [{ title: "Хлеб", done: false }];\nlocalStorage.setItem("tasks", JSON.___(tasks));\nconst text = localStorage.getItem("tasks");\nconst back = JSON.___(text) || [];\nconst cart = JSON.parse(localStorage.getItem("cart")) || ___;\nconsole.log(typeof text, back[0].title, cart.length);',
        answer: 'const tasks = [{ title: "Хлеб", done: false }];\nlocalStorage.setItem("tasks", JSON.stringify(tasks));\nconst text = localStorage.getItem("tasks");\nconst back = JSON.parse(text) || [];\nconst cart = JSON.parse(localStorage.getItem("cart")) || [];\nconsole.log(typeof text, back[0].title, cart.length);', expect: ['string Хлеб 0'],
        lines: [['JSON.stringify(tasks)', 'массив стал строкой для хранилища.'], ['JSON.parse(text)', 'строка снова стала массивом.'], ['|| []', 'ключа нет: null, берём пустой массив.']], notes: 'Спросите: «что сохранится без stringify?» [object Object]. «Какой тип у text?» string: в хранилище всегда строка.' },

      // ── тема 4: load и save
      { self: "Подумайте до объяснения: задачу добавили в массив, но в хранилище не записали. Сколько задач будет после F5?", type: 'quiz', vote: true, tag: 'как думаете', section: 'load и save', title: 'Сколько задач <em>после F5</em>?', lead: 'В хранилище одна, добавили вторую.', minutes: 1,
        code: '// в хранилище одна задача: «Хлеб»\nlet tasks = JSON.parse(localStorage.getItem("tasks")) || [];\ndocument.querySelector("#add").addEventListener("click", () => {\n  tasks = [...tasks, { title: "Сыр" }];\n});\n// кликнули один раз, потом 🔄 F5', question: 'Сколько задач в tasks сразу после F5?', choices: ['1', '2', '0', 'ошибка'], correct: 0,
        explain: '«Сыр» добавили только в переменную. В хранилище по-прежнему одна задача: после F5 вторая строка прочитала только её.', notes: 'Голосование до объяснения. Выбравшим 2 скажите: переменная после F5 создаётся заново, остаётся только то, что записали в хранилище.' },
      { id: 'helpers', focus: [[1, 3], [4, 5], [7, 11]], self: "В приложении задачи меняются в четырёх местах: добавить, отметить, удалить, очистить. Писать в каждом `localStorage.setItem(\"tasks\", JSON.stringify(tasks))` долго, и легко ошибиться в ключе.\n\nПоэтому чтение и запись выносят в две функции. `load()` читает задачи из хранилища: её вызывают один раз при запуске. `save()` записывает весь массив: её вызывают после каждого изменения `tasks`.\n\nКлюч \"tasks\" написан только в этих двух функциях.", type: 'theory', tag: 'тема 4 из 5', section: 'load и save', title: 'Функции <em>load и save</em>', lead: 'Ключ и JSON пишем один раз.', minutes: 3,
        code: 'const load = () =>\n  JSON.parse(localStorage.getItem("tasks")) || [];\nlet tasks = load(); // один раз при запуске\nconst save = () =>\n  localStorage.setItem("tasks", JSON.stringify(tasks));\n\n// после каждого изменения: записать\ntasks = [...tasks, { id: 1, title: "Хлеб" }];\nsave();\ntasks = tasks.filter((t) => t.id !== 1);\nsave();',
        items: [['load()', 'Читает задачи. Один раз при запуске.', 'load — загрузить'], ['save()', 'Записывает весь `tasks` под ключом "tasks".', 'save — сохранить'], ['После изменения', 'Поменяли `tasks`: сразу `save()`.', 'update — изменение']],
        notes: 'Спросите: «почему save() записывает весь массив, а не одну задачу?» Под ключом лежит одна строка, её заменяем целиком. Это видно на следующем слайде по шагам.' },
      { self: "Слева код, справа две памяти: память вкладки (переменные) и localStorage. Нажимайте «Следующий шаг» и до нажатия угадывайте: что сотрёт F5?", type: 'storage', tag: 'по шагам', section: 'load и save', title: 'Вкладка или <em>хранилище</em>?', lead: 'Что стирает F5, а что остаётся.', minutes: 3, steps: ST.length, notes: 'Главный слайд урока. Перед каждым шагом спрашивайте: «что будет справа?» Переменные это память вкладки, F5 их стирает. localStorage остаётся.' },
      { self: "Проверьте себя: задачу удалили из массива и перерисовали. Чего не хватает, чтобы удаление пережило F5?", type: 'quiz', vote: true, tag: 'проверка', section: 'load и save', lint: { allow: ['tasks', 'render'] }, title: 'Что вызвать <em>после удаления</em>?', lead: 'F5 не должна вернуть задачу.', minutes: 1,
        code: 'const removeTask = (id) => {\n  tasks = tasks.filter((t) => t.id !== id);\n  // ← что вызвать здесь?\n  render();\n};', question: 'Что вызвать на месте стрелки?', choices: ['save()', 'load()', 'localStorage.clear()', 'ничего, render() сохранит'], correct: 0,
        explain: '`save()` записывает новый `tasks` в хранилище. `load()` только читает, `render()` только рисует, `clear()` сотрёт все ключи сайта.', notes: 'Голосование. Выбравшим load: load читает старый список из хранилища, удалённая задача вернётся.' },

      // ── тема 5: приложение, которое помнит
      { self: "Новое в сборке: шаг «сохранить» в круге приложения. Подумайте, что будет, и только потом откройте карточку.", type: 'guess', demo: 'app', tag: 'как думаете', section: 'Приложение', title: 'Что <em>забыли</em>?', lead: 'Круг: изменить, сохранить, перерисовать.', minutes: 2, notes: 'Вторая карточка главная: без render() данные сохранены, а страница старая. Четвёртая готовит id из темы: номер берём у последней задачи, а не по длине.' },
      // tasks и save объявлены в теме 4, render в уроке 19: на слайде фрагмент того же приложения
      { id: 'app', focus: [[2, 2], [3, 5], [8, 14]], lint: { allow: ['tasks', 'save', 'render'] }, self: "Круг урока 19 получил новый шаг. Каждое событие делает три вещи по порядку: меняет `tasks`, вызывает `save()`, вызывает `render()`.\n\nСостояние меняем без мутаций, как в уроке 13: добавить через `[...tasks, новая]`, отметить через `map` и копию `{ ...t }`, удалить через `filter`.\n\nНовой задаче нужен свой id: на 1 больше, чем у последней. По id потом находим, какую задачу отметить или удалить. Данные со страницы не читаем: правда лежит в `tasks`. Так же устроены приложения на React.", type: 'theory', tag: 'тема 5 из 5', section: 'Приложение', title: 'Изменить, <em>сохранить, перерисовать</em>', lead: 'Круг урока 19 с новым шагом.', minutes: 3,
        code: 'const addTask = (title) => {\n  const id = tasks.length ? tasks[tasks.length - 1].id + 1 : 1;\n  tasks = [...tasks, { id: id, title: title, done: false }];\n  save();\n  render();\n};\n\nconst toggleTask = (id) => {\n  tasks = tasks.map((t) =>\n    t.id === id ? { ...t, done: !t.done } : t\n  );\n  save();\n  render();\n};',
        items: [['id задачи', 'Последний id плюс 1.', 'id — идентификатор'], ['Три шага', 'Изменить `tasks`, `save()`, `render()`.', 'update cycle — цикл обновления'], ['Без мутаций', 'Добавить `[...tasks, t]`, отметить `map`, удалить `filter`.', 'immutable — без мутаций']],
        notes: 'Это React без React: состояние и перерисовка. Спросите: «почему id не tasks.length + 1?» Удалили задачу из середины, и номер повторится. Следующий модуль TypeScript, потом React.' },
      { self: "Откройте VS Code и напишите сами. Нажмите «Показать решение», добавьте задачи на слайде, потом «Скрыть решение» и снова «Показать»: это как F5, задачи на месте. «Стереть хранилище» начинает заново.", type: 'try', tag: 'заполните пропуски', section: 'Приложение', title: 'Задачи <em>после F5</em>', lead: 'Что вызвать при старте и по клику «Добавить»?', minutes: 3, lang: 'js', file: 'script.js', zoom: 1.1,
        code: [['index.html', '<input id="title"><button id="add">Добавить</button>\n<ul id="list"></ul>']], task: 'Вызовите нужные функции при старте и после добавления.',
        how: 'const load = () => JSON.parse(localStorage.getItem("tasks")) || [];\nlet tasks = ___();\nconst save = () => localStorage.setItem("tasks", JSON.stringify(tasks));\nconst list = document.querySelector("#list");\nconst render = () => {\n  list.innerHTML = "";\n  tasks.forEach((t) => {\n    const li = document.createElement("li");\n    li.textContent = t.title;\n    list.append(li);\n  });\n};\ndocument.querySelector("#add").addEventListener("click", () => {\n  tasks = [...tasks, { title: document.querySelector("#title").value }];\n  ___();\n  ___();\n});\nrender();',
        answer: 'const load = () => JSON.parse(localStorage.getItem("tasks")) || [];\nlet tasks = load();\nconst save = () => localStorage.setItem("tasks", JSON.stringify(tasks));\nconst list = document.querySelector("#list");\nconst render = () => {\n  list.innerHTML = "";\n  tasks.forEach((t) => {\n    const li = document.createElement("li");\n    li.textContent = t.title;\n    list.append(li);\n  });\n};\ndocument.querySelector("#add").addEventListener("click", () => {\n  tasks = [...tasks, { title: document.querySelector("#title").value }];\n  save();\n  render();\n});\nrender();', expect: [], act: [['input', '#title', 'Хлеб'], ['click', '#add'], ['input', '#title', 'Молоко'], ['click', '#add']],
        page: TODO, pageOpen: run('let tasks = JSON.parse(localStorage.getItem("ml24-tasks")) || [];\nconst list = document.querySelector("#list");\nconst input = document.querySelector("#title");\nconst render = () => {\n  list.innerHTML = "";\n  tasks.forEach((t) => {\n    const li = document.createElement("li");\n    li.textContent = t.title;\n    list.append(li);\n  });\n};\ndocument.querySelector("#add").addEventListener("click", () => {\n  if (input.value.trim() === "") return;\n  tasks = [...tasks, { title: input.value.trim() }];\n  input.value = "";\n  localStorage.setItem("ml24-tasks", JSON.stringify(tasks));\n  render();\n});\ndocument.querySelector("#clear").addEventListener("click", () => {\n  localStorage.removeItem("ml24-tasks");\n  tasks = [];\n  render();\n});\nrender();', TODO), base: TRY_CSS,
        lines: [['let tasks = load()', 'при старте прочитали задачи из хранилища.'], ['save()', 'после изменения записали весь tasks.'], ['render()', 'и перерисовали список.']], notes: 'Добавьте две задачи на слайде, «Скрыть» → «Показать»: они на месте. Это та же проверка перезагрузкой, что в практике. Спросите: «что будет, если убрать save()?» После «F5» список пустой.' },

      { id: 'debug', self: "Шесть типичных ошибок с хранилищем. Прочитайте, что хотели и что получилось, и ответьте на вопрос до того, как откроете исправление.", type: 'bugs', tag: 'отладка', section: 'Ошибки', title: 'Почему <em>не так</em>?', lead: 'Сначала причину словами, потом исправление.', minutes: 3, notes: 'Требуйте называть причину словами.' },
      { type: 'type', tag: 'на время', section: 'Практика', title: 'Печатаем <em>код</em>', lead: 'Код из тем урока: наберите его сами и сравните с прошлым разом.', minutes: 5, self: "Наберите код в поле под ним, пока идёт время. Ещё не набранное — бледное, верно набранное — ярким цветом, ошибка — красным. Отступы в начале строк можно не ставить. Результат — знаков в минуту: в следующий раз сравните с собой.", notes: 'Выберите время на код (− и +) и нажмите «Старт» — у всех пойдёт время; самим печатать не нужно. Под кодом видно, кто сколько набрал. «Закончить» — остановить раньше, «Следующий код» — дальше. Цель — привычка печатать код быстро, а не соревнование: результат каждый видит только свой.' },
      { self: "В классе эту практику каждый делает сам, шаг за шагом, а преподаватель помогает. Сделайте так же.\n\nСкачайте ZIP, распакуйте и откройте папку в VS Code, а `index.html` — в браузере. Консоль: F12 → Console. Перед стартом очистите хранилище: в консоли `localStorage.clear()`. «Как:» — заготовка: вместо ___ впишите своё.\n\n«Действия» — по порядку; F5 нажимаем только там, где это написано.", type: 'practice', practice: 'joint', tag: 'каждый сам', section: 'Практика', title: 'Список задач, <em>который помнит</em>', lead: 'Решите до шага: что изменить, сохранить и перерисовать.', minutes: 36, notes: 'Каждый делает сам по шагам ТЗ, вы ходите по классу и помогаете. Сценарий — teacher/JOINT-GUIDE.md. Перед стартом — localStorage.clear().' },
      { self: "Проверьте себя: это те же пункты, что были на обложке. Получится сделать каждый без подсказки? Если не уверены, нажмите «К слайду» и вернитесь к теме.\n\nПотом пройдите тест урока. JavaScript пройден, дальше TypeScript: те же данные, но с типами.", type: 'end', section: 'Итог', minutes: 2, notes: 'Откройте 5 строк по одной и попросите сказать главное своими словами до того, как строка откроется. Потом тест урока. Поздравьте группу: JavaScript пройден! Домашка: трекер расходов, финальное приложение.' },
      { self: "Весь урок на одном экране. Если какая-то строка непонятна, вернитесь к слайду с этой темой (кнопка «Слайды» внизу справа или клавиша G).", type: 'summary', part: 'concepts', tag: 'шпаргалка', section: 'Итог', title: 'Весь урок <em>на одном экране</em>', lead: 'Сфотографируйте или скачайте: она есть в архиве.', minutes: 1, notes: 'Не читайте: покажите и скажите, что она есть в архиве (SUMMARY.md).' },
      { self: "Дополнительное задание: тема и счётчик, которые не сбрасываются после F5. Перед каждым шагом спросите себя: что лежит в хранилище — число или строка?\n\nПодсказка «Как:» есть только в первом шаге — дальше пишите сами.", type: 'practice', practice: 'solo', tag: 'по желанию', section: 'Практика', title: 'Тема <em>и счётчик</em>', lead: 'Тёмный вид и число, которые переживают перезагрузку.', minutes: 15, notes: 'Для тех, кто сделал практику урока раньше. Частая ошибка — "1" + 1. Спрашивайте: «что лежит в localStorage — число или строка?»' },
    ],

    bugs: [
      { title: 'Задачи потерялись', problem: 'Хотели сохранить список задач, а в хранилище «[object Object]».', ask: 'Во что нужно превратить массив перед сохранением?', task: 'Сохранить список задач.', got: 'В хранилище «[object Object]».', bad: 'const tasks = [{ title: "Хлеб" }];\nlocalStorage.setItem("tasks", tasks);', good: 'const tasks = [{ title: "Хлеб" }];\nlocalStorage.setItem("tasks", JSON.stringify(tasks));', why: 'Хранилище превращает всё в строку. Объект становится "[object Object]", данные потеряны.' },
      { title: 'Счёт склеился', problem: 'Счётчик был 5, хотели 6, а стало «51».', ask: 'Что возвращает getItem?', task: 'Счётчик был 5, стал 6.', got: 'Стал «51».', bad: 'let count = localStorage.getItem("count");\ncount = count + 1;', good: 'let count = Number(localStorage.getItem("count")) || 0;\ncount = count + 1;', why: '`getItem` всегда возвращает строку. "5" + 1 склеивает строки: "51".' },
      { title: 'Первый запуск упал', problem: 'При первом запуске хотели пустой список, а получили TypeError: null.', ask: 'Что вернул getItem, если ключа ещё нет?', task: 'Первый запуск: пустой список.', got: 'TypeError: Cannot read properties of null.', bad: 'const tasks = JSON.parse(localStorage.getItem("tasks"));\nconsole.log(tasks.length);', good: 'const tasks = JSON.parse(localStorage.getItem("tasks")) || [];\nconsole.log(tasks.length);', why: 'Ключа ещё нет → `null`. Нужно значение по умолчанию.' },
      { title: 'После F5 пропало', problem: 'Добавили задачу, а после F5 её нет.', ask: 'Какой шаг пропустили?', task: 'Новая задача остаётся после перезагрузки.', got: 'После F5 задачи нет.', bad: 'let tasks = [];\nconst save = () => localStorage.setItem("tasks", JSON.stringify(tasks));\nconst render = () => console.log("На странице:", tasks.length);\ntasks = [...tasks, { title: "Хлеб" }];\nrender();', good: 'let tasks = [];\nconst save = () => localStorage.setItem("tasks", JSON.stringify(tasks));\nconst render = () => console.log("На странице:", tasks.length);\ntasks = [...tasks, { title: "Хлеб" }];\nsave();\nrender();', why: 'Состояние изменили, но в хранилище не записали.' },
      { title: 'Задача осталась', problem: 'Удалили задачу, а на странице она осталась.', ask: 'Какой шаг пропустили?', task: 'Удалить задачу со страницы.', got: 'На странице задача осталась.', bad: 'let tasks = [{ id: 1 }, { id: 2 }];\nconst save = () => localStorage.setItem("tasks", JSON.stringify(tasks));\nconst render = () => console.log("На странице:", tasks.length);\ntasks = tasks.filter((t) => t.id !== 2);\nsave();', good: 'let tasks = [{ id: 1 }, { id: 2 }];\nconst save = () => localStorage.setItem("tasks", JSON.stringify(tasks));\nconst render = () => console.log("На странице:", tasks.length);\ntasks = tasks.filter((t) => t.id !== 2);\nsave();\nrender();', why: 'Данные изменились, страница нет: она меняется только в render.' },
      { title: 'Счёт неверный', problem: 'Число задач считаем по странице, и иногда оно неверное.', ask: 'Откуда правильно брать данные?', task: 'Число задач взять из данных приложения.', got: 'Считаем по странице, и число бывает неверным.', bad: 'let tasks = [{ id: 1 }, { id: 2 }];\nconst count = document.querySelector("#list").children.length;', good: 'let tasks = [{ id: 1 }, { id: 2 }];\nconst count = tasks.length;', why: 'Данные лежат в состоянии, страница их только показывает. На странице может быть старый список или чужие элементы.' },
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
      ['Ключ', 'key', '«ки»', 'getItem("tasks")'],
      ['Сериализация', 'serialization', '«сериализовать»', 'JSON.stringify'],
      ['Запасное значение', 'fallback', '«фолбэк»', '|| []'],
      ['Перезагрузка', 'reload', '«релоуд», «F5»', 'location.reload()'],
      ['Идентификатор', 'id', '«айди»', '{ id: 3 }'],
      ['Без мутаций', 'immutable update', '«иммутабельно»', '[...tasks, t]'],
      ['Интерфейс', 'UI · user interface', '«юай»', 'страница'],
    ],

    summary: [
      ['localStorage', 'storage', ['`setItem(key, value)` записывает строку под ключом.', '`getItem(key)` даёт строку или `null`.', '`removeItem(key)` удаляет ключ.']],
      ['Числа', 'number', ['Из хранилища приходит строка.', 'Число: `Number(getItem(…)) || 0`.', 'Тема: `getItem("theme") || "light"`.']],
      ['JSON', 'массивы', ['Запись: `JSON.stringify(tasks)`.', 'Чтение: `JSON.parse(text) || []`.', 'Без JSON будет "[object Object]".']],
      ['load и save', 'helpers', ['`load()` один раз при запуске.', '`save()` после каждого изменения.', 'Ключ "tasks" только в этих двух функциях.']],
      ['Приложение', 'app', ['Событие: изменить `tasks`, `save()`, `render()`.', 'Добавить `[...tasks, t]`, отметить `map`, удалить `filter`.', 'Страница только показывает `tasks`.']],
      ['Отладка', 'DevTools', ['F12 → Application → Local Storage.', 'Там видно, можно править и удалять ключи.', '`localStorage.clear()` в консоли стирает всё.']],
    ],
    exceptions: [
      'localStorage хранит только строки.',
      'Объект без JSON превращается в "[object Object]".',
      'getItem несуществующего ключа даёт `null`.',
      '`JSON.parse(null)` даёт `null`, поэтому `|| []`.',
      'Число из хранилища приходит строкой: нужен `Number()`.',
      'Изменили состояние: вызовите и `save()`, и `render()`.',
      'Не читайте данные со страницы, только из состояния.',
      'F5 стирает переменные, но не localStorage.',
      'Хранилище у каждого сайта своё, около 5 МБ.',
      'Пароли и токены в localStorage не храним: его читает любой скрипт страницы.',
    ],
  };
})();
