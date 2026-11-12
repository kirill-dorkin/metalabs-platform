/* JavaScript #24. Итог: состояние, интерфейс и localStorage */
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

  window.LESSON = {
    track: 'js', n: 24, title: 'Итог: состояние, интерфейс и localStorage',
    methods: ['localStorage', 'setItem', 'getItem', 'removeItem', 'render', 'save', 'load'],
    materials: {
      joint: { title: 'Вместе: список задач, который помнит', files: ['script.js', 'index.html', 'style.css'] },
      solo: { title: 'Самостоятельно: тема и счётчик', files: ['script.js', 'index.html', 'style.css'] },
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
      sub: 'Финал курса JavaScript: состояние, отрисовка, события — и localStorage, чтобы данные пережили перезагрузку. Ровно так устроены приложения на React.',
      pills: ['state', 'render()', 'events', 'save()', 'load()', 'localStorage', 'JSON'],
      console: [['setItem("theme", "dark")', 'undefined', 'undefined'], ['// F5 🔄', '…', 'string'], ['getItem("theme")', '"dark"', 'string'], ['getItem("нет")', 'null', 'null']],
      input: 'save(); render();',
      caption: 'storage',
    },
    end: {
      h1: 'JavaScript пройден —<br><em>дальше TypeScript и React.</em>',
      p: 'Приложение = состояние + render + события + сохранение. Меняем данные — вызываем render — сохраняем. localStorage хранит только строки, поэтому массивы и объекты — через JSON. Следующий шаг — TypeScript: те же данные, но с типами.',
      tags: ['let state = load()', 'render()', 'addEventListener', 'save()', 'JSON.stringify / parse', 'localStorage'],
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

    play: {
      todo: {
        html: '<h1>Мои задачи</h1>\n<form id="form"><input id="title" placeholder="Новая задача"><button>Добавить</button></form>\n<ul id="list"></ul>\n<div class="bar"><span id="counter"></span><button id="clear" type="button">Стереть хранилище</button></div>',
        css: TODO_CSS,
        code: 'let tasks = load();\n\nfunction load() {\n  return JSON.parse(localStorage.getItem("tasks")) || [];\n}\nfunction save() {\n  localStorage.setItem("tasks", JSON.stringify(tasks));\n}\nfunction render() {\n  list.innerHTML = "";\n  tasks.forEach((t) => list.append(makeItem(t)));\n  counter.textContent = "Осталось: " + left();\n}\nform.addEventListener("submit", (e) => {\n  e.preventDefault();\n  tasks = [...tasks, { id: nextId(), title: input.value, done: false }];\n  save();\n  render();\n});',
        realCode: 'var KEY="ml24-demo";var list=document.querySelector("#list"),counter=document.querySelector("#counter"),input=document.querySelector("#title");function load(){try{return JSON.parse(localStorage.getItem(KEY))||[]}catch(e){return[]}}function save(){localStorage.setItem(KEY,JSON.stringify(tasks));console.log("save →",tasks.length,"задач(и)")}var tasks=load();console.log("load →",tasks.length,"задач(и)");'
          + 'function left(){return tasks.filter(function(t){return!t.done}).length}function render(){list.innerHTML="";tasks.forEach(function(t){var li=document.createElement("li");if(t.done)li.className="done";var s=document.createElement("span");s.textContent=t.title;s.onclick=function(){tasks=tasks.map(function(x){return x.id===t.id?Object.assign({},x,{done:!x.done}):x});save();render()};var b=document.createElement("button");b.textContent="✕";b.onclick=function(){tasks=tasks.filter(function(x){return x.id!==t.id});save();render()};li.append(s,b);list.append(li)});counter.textContent="Осталось: "+left()}'
          + 'document.querySelector("#form").addEventListener("submit",function(e){e.preventDefault();var v=input.value.trim();if(!v)return;tasks=tasks.concat([{id:Date.now(),title:v,done:false}]);input.value="";save();render()});document.querySelector("#clear").onclick=function(){localStorage.removeItem(KEY);tasks=[];render();console.log("removeItem →","хранилище пусто")};render();',
        flash: { 'load': [1, 5], 'save': [6, 8], 'removeItem': [1, 1] }, hint: 'Добавьте задачи, нажмите ↺ — они останутся', zoom: 1.1,
      },
    },

    guess: {
      main: {
        prompt: 'что вернёт?', cols: 4,
        items: [['getItem("нет такого")', 'null', 'null'], ['setItem("n", 5); getItem("n")', '"5" — строка!', 'string'], ['setItem("a", [1, 2]); getItem("a")', '"1,2"', 'string'], ['JSON.parse(null) || []', '[]', 'array'],
          ['после F5: let x = 5 → x', '5 — заново', 'number'], ['после F5: localStorage', 'на месте', 'string'], ['setItem("u", {a: 1}); getItem("u")', '"[object Object]"', 'string'], ['removeItem("k"); getItem("k")', 'null', 'null']],
      },
    },

    slides: [
      { type: 'cover', section: 'Начало', minutes: 1, notes: 'Урок 24 — финал JavaScript. Собираем всё: состояние, render, события из уроков 16–19, JSON из 23, spread из 13. Новое — только localStorage. План: 5 — разминка, 30 — теория и демо, 35 — вместе, 15 — сами, 5 — итоги курса.' },
      { type: 'quiz', tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>JSON</em>', lead: 'Прошлый урок.', minutes: 2,
        code: 'const text = JSON.stringify([{ title: "Хлеб" }]);\nconsole.log(typeof text);', question: 'Что выведется?', choices: ['"object"', '"string"', '"array"', '"undefined"'], correct: 1,
        explain: 'stringify всегда даёт строку. Именно строки умеет хранить localStorage — поэтому сегодня JSON пригодится.', notes: '' },
      { type: 'theory', tag: 'архитектура', section: 'Архитектура', title: 'Четыре части <em>приложения</em>', lead: 'Схема урока 19 + пятая часть — сохранение.', minutes: 3,
        code: '// 1. СОСТОЯНИЕ — единственная правда\nlet tasks = load();\n\n// 2. ОТРИСОВКА — состояние → страница\nfunction render() { … }\n\n// 3. СОБЫТИЯ — меняют состояние\nform.addEventListener("submit", (e) => {\n  e.preventDefault();\n  tasks = [...tasks, newTask];   // без мутаций\n  save();                         // 4. СОХРАНИТЬ\n  render();\n});\n\nrender();   // первый запуск',
        items: [['Один источник правды', 'Страница — только отражение `tasks`. Никогда не читаем данные из DOM.', 'single source of truth'], ['Всегда в одном порядке', 'Изменить состояние → save() → render().', 'update cycle — цикл обновления'], ['Так же в React', '`useState` + перерисовка. Мы сейчас написали React руками.', 'state-driven UI']],
        notes: 'Напомните цикл урока 19. Сегодня в нём новый шаг — save.' },
      { type: 'theory', tag: 'localStorage', section: 'localStorage', title: 'localStorage — <em>память браузера</em>', lead: 'Хранилище «ключ → строка», которое переживает F5 и закрытие вкладки.', minutes: 3,
        code: 'localStorage.setItem("theme", "dark");   // сохранить\nlocalStorage.getItem("theme");           // "dark"\nlocalStorage.getItem("нет");             // null\nlocalStorage.removeItem("theme");        // удалить\nlocalStorage.clear();                    // удалить всё\n\n// посмотреть: F12 → Application → Local Storage',
        items: [['Ключ — значение', 'Как объект, но только строки. Около 5 МБ на сайт.', 'key-value storage'], ['Переживает перезагрузку', 'И закрытие браузера. Живёт, пока не удалят.', 'persistent — постоянное'], ['У каждого сайта своё', 'Другой сайт ваше хранилище не видит.', 'origin — источник']],
        notes: 'Покажите вкладку Application вживую на любом сайте — там много интересного.' },
      { type: 'storage', tag: 'память', section: 'localStorage', title: 'Вкладка или <em>хранилище</em>?', lead: 'Что стирает F5, а что остаётся.', minutes: 4, steps: ST.length, notes: 'Главный слайд. Переменные — оперативная память вкладки. localStorage — «жёсткий диск» браузера.' },
      { type: 'theory', tag: 'JSON', section: 'localStorage', title: 'Массивы и объекты — <em>через JSON</em>', lead: 'localStorage хранит только строки.', minutes: 3,
        code: '// ✗ так нельзя\nlocalStorage.setItem("tasks", tasks);\n// сохранится "[object Object],[object Object]"\n\n// ✓ сохранить\nlocalStorage.setItem("tasks", JSON.stringify(tasks));\n\n// ✓ прочитать (нет ключа → null → [])\nconst tasks = JSON.parse(localStorage.getItem("tasks")) || [];\n\n// числа тоже строки!\nNumber(localStorage.getItem("count")) || 0;',
        items: [['stringify при записи', 'Массив и объект → JSON-строка.', 'serialize'], ['parse при чтении', 'Строка → массив. `JSON.parse(null)` → `null`.', 'deserialize'], ['Значение по умолчанию', '`|| []`, `|| 0`, `|| "light"` — на первый запуск.', 'fallback — запасной вариант']],
        notes: 'Типичная ошибка — забыть Number() у счётчика: "1" + 1 = "11".' },
      { type: 'play', demo: 'todo', tag: 'живое демо', section: 'Приложение', title: 'Список задач — <em>попробуйте!</em>', lead: 'Добавьте задачи и нажмите ↺ «Сначала» — это как F5.', minutes: 5, say: 'Каждое изменение: новое состояние → `save()` → `render()`. При старте — `load()`.', term: 'load → render → event → save',
        notes: 'Добавьте 2–3 задачи, отметьте одну, нажмите ↺ — всё на месте. Потом «Стереть хранилище» и ↺ — пусто.' },
      { type: 'theory', tag: 'обновления', section: 'Приложение', title: 'Три операции <em>со списком</em>', lead: 'Без мутаций — как в уроке 13. Так требует React.', minutes: 3,
        code: '// добавить\ntasks = [...tasks, { id: nextId(), title, done: false }];\n\n// переключить\ntasks = tasks.map((t) =>\n  t.id === id ? { ...t, done: !t.done } : t\n);\n\n// удалить\ntasks = tasks.filter((t) => t.id !== id);\n\n// после каждой — save(); render();',
        items: [['id у каждого', 'Чтобы найти задачу, а не полагаться на индекс.', 'id — идентификатор'], ['Новый массив', '`let tasks` — переприсваиваем результатом.', 'immutable update'], ['Потом save и render', 'Не забудьте: иначе данные и страница разъедутся.', 'sync — синхронизация']],
        notes: 'nextId: последний id + 1, или Date.now().' },
      { type: 'guess', tag: 'игра', section: 'Закрепление', title: 'Что <em>вернёт</em>?', lead: 'Ученик отвечает — кликните по карточке.', minutes: 4, notes: 'Коварные: число возвращается строкой; объект без JSON → "[object Object]".' },
      { type: 'bugs', tag: 'отладка', section: 'Ошибки', title: 'Почему <em>не так</em>?', lead: 'Сначала группа объясняет причину. Потом откройте исправление.', minutes: 4, notes: 'Требуйте называть причину словами.' },
      { type: 'practice', practice: 'joint', tag: 'вместе', section: 'Практика', title: 'Вместе: <em>список задач, который помнит</em>', lead: 'Состояние, render, форма, удаление — и проверка перезагрузкой.', minutes: 35, notes: 'Сценарий — teacher/JOINT-GUIDE.md.' },
      { type: 'practice', practice: 'solo', tag: 'сами', section: 'Практика', title: 'Самостоятельно: <em>тема и счётчик</em>', lead: 'Тёмная тема и счётчик, которые не сбрасываются после F5.', minutes: 15, notes: 'Частая ошибка — "1" + 1. Спрашивайте: «что лежит в localStorage — число или строка?»' },
      { type: 'glossary', tag: 'словарь', section: 'Итог', title: 'Словарь <em>разработчика</em>', lead: 'Как это называют в документации, на собеседованиях и в команде.', minutes: 3, notes: 'Вы говорите русский термин — группа хором английский.' },
      { type: 'summary', part: 'concepts', tag: 'шпаргалка 1/2', section: 'Итог', title: 'Шпаргалка: <em>главное</em>', lead: 'Весь урок на одном экране.', minutes: 3, notes: 'Пусть сфотографируют или скачают.' },
      { type: 'summary', part: 'exceptions', tag: 'шпаргалка 2/2', section: 'Итог', title: 'Шпаргалка: <em>ловушки</em>', lead: 'Именно эти случаи дают ошибки в домашке.', minutes: 2, notes: 'Спросите 2–3 пункта: «почему так?»' },
      { type: 'end', section: 'Итог', minutes: 1, notes: 'Домашнее задание: финальное приложение — трекер расходов. Поздравьте группу: JavaScript пройден! Следующий модуль — TypeScript.' },
    ],

    bugs: [
      { title: 'Задачи потерялись', problem: 'Хотели сохранить список задач, а в хранилище «[object Object]».', ask: 'Во что нужно превратить массив перед сохранением?', task: 'Сохранить список задач.', got: 'В хранилище «[object Object]».', bad: 'localStorage.setItem("tasks", tasks);\n// "[object Object]"', good: 'localStorage.setItem("tasks", JSON.stringify(tasks));', why: 'Хранилище превращает всё в строку. Объект становится "[object Object]" — данные потеряны.' },
      { title: 'Счёт склеился', problem: 'Счётчик был 5 — хотели 6, а стало «51».', ask: 'Что возвращает getItem?', task: 'Счётчик был 5, стал 6.', got: 'Стал «51».', bad: 'let count = localStorage.getItem("count");\ncount = count + 1;\n// "51"', good: 'let count = Number(localStorage.getItem("count")) || 0;', why: 'getItem всегда возвращает строку. "5" + 1 — склейка.' },
      { title: 'Первый запуск упал', problem: 'При первом запуске хотели пустой список, а получили TypeError: null.', ask: 'Что вернул getItem, если ключа ещё нет?', task: 'Первый запуск — пустой список.', got: 'TypeError: null.', bad: 'let tasks = JSON.parse(localStorage.getItem("tasks"));\ntasks.forEach(…);\n// TypeError: null', good: 'let tasks = JSON.parse(localStorage.getItem("tasks")) || [];', why: 'Ключа ещё нет → null. Нужно значение по умолчанию.' },
      { title: 'После F5 пропало', problem: 'Добавили задачу, а после F5 её нет.', ask: 'Какой шаг пропустили?', task: 'Новая задача остаётся после перезагрузки.', got: 'После F5 задачи нет.', bad: 'tasks = [...tasks, task];\nrender();\n// после F5 задачи нет', good: 'tasks = [...tasks, task];\nsave();\nrender();', why: 'Состояние изменили, но в хранилище не записали.' },
      { title: 'Задача осталась', problem: 'Удалили задачу, а на странице она осталась.', ask: 'Какой шаг пропустили?', task: 'Удалить задачу со страницы.', got: 'На странице задача осталась.', bad: 'tasks = tasks.filter((t) => t.id !== id);\nsave();\n// на странице задача осталась', good: 'save();\nrender();', why: 'Данные изменились, страница — нет. Render рисует из состояния.' },
      { title: 'Счёт неверный', problem: 'Число задач считаем по странице, и иногда оно неверное.', ask: 'Откуда правильно брать данные?', task: 'Сколько задач — из данных приложения.', got: 'Считаем по странице — число бывает неверным.', bad: 'const count = list.children.length;\n// считаем по странице', good: 'const count = tasks.length;', why: 'Правда — в состоянии. Страница — только отражение; читать данные из DOM хрупко.' },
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
