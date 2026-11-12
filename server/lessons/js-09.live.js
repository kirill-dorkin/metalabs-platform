/* JavaScript #9. Массивы */
(() => {
  // Операции «полки»: что делает, как записать, что вернёт
  const OPS = [
    { label: 'arr.push("Сок")', run: (a) => { const r = a.push('Сок'); return [r, a.length - 1, 'push добавил в КОНЕЦ и вернул новую длину.']; } },
    { label: 'arr.pop()', run: (a) => { const r = a.pop(); return [r === undefined ? 'undefined' : '"' + r + '"', -1, 'pop убрал ПОСЛЕДНИЙ и вернул его.']; } },
    { label: 'arr.unshift("Вода")', run: (a) => { const r = a.unshift('Вода'); return [r, 0, 'unshift добавил в НАЧАЛО — все индексы сдвинулись на 1.']; } },
    { label: 'arr.shift()', run: (a) => { const r = a.shift(); return [r === undefined ? 'undefined' : '"' + r + '"', -1, 'shift убрал ПЕРВЫЙ — индексы сдвинулись назад.']; } },
    { label: 'arr[1] = "Чай"', run: (a) => { a[1] = 'Чай'; return ['"Чай"', 1, 'По индексу можно заменить элемент.']; } },
    { label: 'arr.includes("Кофе")', run: (a) => [String(a.includes('Кофе')), a.indexOf('Кофе'), 'includes только отвечает — массив не меняется.'] },
    { label: 'arr.indexOf("Кофе")', run: (a) => [String(a.indexOf('Кофе')), a.indexOf('Кофе'), 'Номер элемента или −1, если нет.'] },
  ];
  const START = ['Кофе', 'Латте', 'Какао'];

  window.LESSON = {
    standard: 2, // слайды по правилу «ничего необъявленного и непройденного» — scripts/lint-slides.mjs
  track: 'js', n: 9, title: 'Массивы',
    methods: ['push', 'pop', 'shift', 'unshift', 'join', 'split', 'at', 'indexOf'],
    materials: {
      joint: { title: 'Вместе: плейлист', files: ['script.js', 'index.html'] },
      solo: { title: 'Самостоятельно: очередь в кафе', files: ['script.js', 'index.html'] },
      homework: { title: 'Домашнее задание: список покупок', files: ['script.js', 'index.html'] },
    },
    platform: {
      homework: `«Список покупок»

Ведём список покупок в массиве: добавляем в начало и в конец, меняем по индексу, вычёркиваем первую и последнюю позиции, проверяем наличие и собираем итог строкой.

Как делать:
1. Скачайте homework.zip и распакуйте.
2. Откройте папку в VS Code, а index.html — в браузере. Консоль: F12 → Console.
3. В script.js 9 шагов. В каждом шаге:
   «Что:» — что сделать и что вывести;
   «Проверка:» — что должно появиться в консоли.
   В шагах 1–5 есть «Как:» — заготовка строки, вместо ___ впишите своё.
   В шагах 6–9 заготовки нет, только подсказка — пишете сами.
4. После каждого шага: Ctrl+S → F5 → сверьте вывод с «Проверкой».

Что нужно сделать (9 шагов):
• индексы, length и at(-1);
• push / unshift — добавить, pop / shift — убрать;
• замена по индексу через indexOf;
• includes — проверка;
• split и join — из строки в массив и обратно.

В конце файла письменно ответьте на 3 вопроса и сделайте «Своё задание».
Если что-то забыли — презентация урока или шпаргалка SUMMARY.md в архиве.`,
    },

    cover: {
      h1: 'Массивы',
      sub: 'Массив хранит целый список в одной переменной: корзину, плейлист, очередь.',
      goals: [
        ['Создать массив и достать элемент по номеру: первый, последний, сколько всего', 'arr'],
        ['Добавить и убрать элемент: `push`, `pop`, `unshift`, `shift`', 'ends'],
        ['Найти элемент и собрать массив в строку: `includes`, `indexOf`, `join`, `split`', 'find'],
        ['Объяснить, почему массив в `const` можно менять, но нельзя заменить', 'const'],
      ],
    },
    end: {
      next: 'циклы — пройдёмся по массиву от начала до конца: for, for…of, while.',
    },

    run: {
      cart: {
        code: 'const cart = ["Чай"];\n\ncart.push("Кофе");\ncart.push("Круассан");\nconsole.log(cart.length);\n\nconst last = cart.pop();\nconsole.log(last);\nconsole.log(cart.join(", "));\n\ncart[0] = "Зелёный чай";\nconsole.log(cart[0], cart.length);',
        steps: [
          {"line":1,"vars":[["cart","[\"Чай\"]","array","new"]],"logs":[],"label":"Массив в квадратных скобках. Сейчас в нём один элемент.","term":"array — массив"},
          {"line":3,"vars":[["cart","[\"Чай\", \"Кофе\"]","array","changed"]],"logs":[],"label":"`push` добавил в конец.","term":"push — добавить в конец"},
          {"line":4,"vars":[["cart","[\"Чай\", \"Кофе\", \"Круассан\"]","array","changed"]],"logs":[],"label":"Ещё один — теперь три."},
          {"line":5,"vars":[["cart","[\"Чай\", \"Кофе\", \"Круассан\"]","array"]],"logs":[["3","number"]],"label":"`length` — сколько элементов.","term":"length — длина"},
          {"line":7,"vars":[["cart","[\"Чай\", \"Кофе\"]","array","changed"],["last","\"Круассан\"","string","new"]],"logs":[["3","number"]],"label":"`pop` убрал последний и ВЕРНУЛ его — сохранили в `last`.","term":"pop — убрать последний"},
          {"line":8,"vars":[["cart","[\"Чай\", \"Кофе\"]","array"],["last","\"Круассан\"","string"]],"logs":[["3","number"],["Круассан","string"]],"label":"`last` — то, что убрал `pop`: «Круассан»."},
          {"line":9,"vars":[["cart","[\"Чай\", \"Кофе\"]","array"],["last","\"Круассан\"","string"]],"logs":[["3","number"],["Круассан","string"],["Чай, Кофе","string"]],"label":"`join(\", \")` собрал массив в одну строку — удобно для вывода.","term":"join — склеить в строку"},
          {"line":11,"vars":[["cart","[\"Зелёный чай\", \"Кофе\"]","array","changed"],["last","\"Круассан\"","string"]],"logs":[["3","number"],["Круассан","string"],["Чай, Кофе","string"]],"label":"По индексу можно заменить. `const` не мешает — меняем содержимое, а не саму переменную."},
          {"line":12,"vars":[["cart","[\"Зелёный чай\", \"Кофе\"]","array"],["last","\"Круассан\"","string"]],"logs":[["3","number"],["Круассан","string"],["Чай, Кофе","string"],["Зелёный чай 2","string"]],"label":"Длина не изменилась — заменили, а не добавили."},
        ],
      },
    },

    lab: {
      main: {
        var: 'arr',
        picks: [['["чай", "кофе", "какао"]', ['чай', 'кофе', 'какао']], ['["кофе"]', ['кофе']], ['[]', []], ['["a", "b", "c", "d"]', ['a', 'b', 'c', 'd']]],
        rows: [
          ['arr.length', (v) => [String(v.length), 'number', 'сколько элементов']],
          ['arr[0]', (v) => [v[0] === undefined ? 'undefined' : '"' + v[0] + '"', v[0] === undefined ? 'undefined' : 'string', 'первый']],
          ['arr.at(-1)', (v) => [v.at(-1) === undefined ? 'undefined' : '"' + v.at(-1) + '"', v.at(-1) === undefined ? 'undefined' : 'string', 'последний']],
          ['arr.includes("кофе")', (v) => [String(v.includes('кофе')), 'boolean', 'есть ли']],
          ['arr.join(" + ")', (v) => ['"' + v.join(' + ') + '"', 'string', 'склеить в строку']],
        ],
      },
    },

    views: {
      // Полка: массив как коробки, кнопки — настоящие методы
      shelf(s, st, h) {
        st.arr = st.arr || START.slice();
        const last = st.last;
        const boxes = st.arr.length ? st.arr.map((x, i) => '<div class="sh-box ' + (last && last.hit === i ? 'hit' : '') + '"><b>' + h.esc(x) + '</b><i>' + i + '</i></div>').join('') : '<div class="sh-empty">Пусто: []</div>';
        return '<div class="sh-wrap"><div class="sh-ops"><div class="caps">Нажмите метод</div>' + OPS.map((o, i) => '<button class="cl-btn" data-action="sh" data-value="' + i + '">' + h.hlJS(o.label) + '</button>').join('') + '<button class="secondary" data-action="sh-reset">↺ Сначала</button></div>'
          + '<div class="sh-stage"><div class="sh-code">' + h.inlineCode('const arr = [' + st.arr.map((x) => '"' + x + '"').join(', ') + ']') + '</div><div class="sh-shelf">' + boxes + '</div><div class="sh-len">arr.length = <b>' + st.arr.length + '</b></div>'
          + (last ? '<div class="sh-ret">' + h.inlineCode(last.label) + ' <span>вернул</span> ' + h.inlineCode(String(last.ret)) + '<p>' + h.esc(last.say) + '</p></div>' : '<div class="sh-ret empty">Нажмите кнопку слева</div>') + '</div></div>';
      },
    },
    actions: {
      sh: (st, v) => { st.arr = st.arr || START.slice(); const o = OPS[Number(v)]; const [ret, hit, say] = o.run(st.arr); st.last = { label: o.label, ret, hit, say }; },
      'sh-reset': (st) => { st.arr = START.slice(); st.last = null; },
    },

    guess: {
      // думаем ДО объяснения: у каждой карточки вопрос и пояснение «почему»
      idx: {
        prompt: 'что в переменной?', cols: 2,
        items: [
          ['const a = ["x", "y", "z"];\nconst first = a[0];', "", "", 'Чему равно `first`?', ""],
          ['const a = ["x", "y", "z"];\nconst n = a.length;', "", "", 'Чему равно `n`?', ""],
          ['const a = ["x", "y", "z"];\nconst v = a[3];', "", "", 'Чему равно `v`?', ""],
          ['const a = ["x", "y", "z"];\nconst last = a.at(-1);', "", "", 'Чему равно `last`?', ""],
        ],
      },
      meth: {
        prompt: 'что в переменной?', cols: 2,
        items: [
          ['const a = ["x", "y"];\nconst r = a.push("z");', "", "", 'Чему равно `r`?', ""],
          ['const a = ["x", "y", "z"];\nconst r = a.pop();', "", "", 'Чему равно `r`?', ""],
          ['const a = ["x", "y"];\na.unshift("w");', "", "", 'Чему равно `a[0]`?', ""],
          ['const a = ["x", "y", "z"];\na.shift();', "", "", 'Чему равно `a.length`?', ""],
        ],
      },
      find: {
        prompt: 'что в переменной?', cols: 2,
        items: [
          ['const a = ["чай", "кофе"];\nconst r = a.includes("кофе");', "", "", 'Чему равно `r`?', ""],
          ['const a = ["чай", "кофе"];\nconst i = a.indexOf("сок");', "", "", 'Чему равно `i`?', ""],
          ['const a = ["чай", "кофе"];\nconst s = a.join(" + ");', "", "", 'Чему равно `s`?', ""],
          ['const p = "a,b,c".split(",");', "", "", 'Чему равно `p.length`?', ""],
        ],
      },
    },

    slides: [
      { self: "", type: 'cover', section: 'Начало', minutes: 1, notes: "" },
      { self: "", type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>строки</em>', lead: 'Прошлый урок: индексы с нуля.', minutes: 2,
        code: 'const word = "Латте";\nconsole.log(word.slice(1, 3));', question: 'Что выведется?', choices: ['"Ла"', '"ат"', '"атт"', '"Лат"'], correct: -1,
        explain: "", notes: "" },
      { self: "", type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>сравнение</em>', lead: 'Урок 4. Сегодня пригодится в поиске.', minutes: 2,
        code: 'console.log("2" === 2);', question: 'Что выведется?', choices: ['false', 'true', '2', 'undefined'], correct: -1,
        explain: "", notes: "" },
      { self: "", type: 'guess', demo: 'idx', tag: 'как думаете', section: 'Массив', title: "Как думаете: <em>что в переменной?</em>", lead: "Массивы ещё не объясняли. Скажите свой вариант — потом откроем ответ и разберём почему.", minutes: 2, notes: "" },
      { self: "", id: 'arr', focus: [[1, 1], [3, 5], [6, 7]], type: 'theory', tag: 'массив', section: 'Массив', title: 'Массив — это <em>список</em>', lead: 'Много значений в одной переменной, по порядку. У каждого — номер.', minutes: 3,
        code: 'const drinks = ["Кофе", "Латте", "Какао"];\n\ndrinks[0]        // "Кофе" — первый\ndrinks[2]        // "Какао"\ndrinks[3]        // undefined — такого нет\ndrinks.length    // 3 — сколько всего\ndrinks.at(-1)    // "Какао" — последний',
        items: [['Список в скобках', 'Массив — список значений в квадратных скобках через запятую. Обычно все одного типа: все строки или все числа.', 'array — массив'], ['Номер с нуля', 'У каждого элемента есть номер — индекс. Первый — `[0]`. Если элемента с таким номером нет — `undefined`.', 'index — индекс'], ['Сколько и последний', '`length` — сколько элементов. Последний удобно брать через `at(-1)`: минус значит «с конца».', 'length — длина']],
        notes: "" },
      { self: "", type: 'quiz', vote: true, tag: 'проверка', section: 'Массив', title: 'За <em>краем</em> полки', lead: 'В массиве три элемента.', minutes: 1,
        code: 'const drinks = ["Кофе", "Латте", "Какао"];\nconsole.log(drinks[3]);', question: 'Что выведется?', choices: ['"Какао"', 'undefined', 'null', 'Ошибка'], correct: -1,
        explain: "", notes: "" },
      { self: "", type: 'try', tag: 'пропуски', section: 'Массив', title: "Заполните пропуски: <em>неделя</em>", lead: 'Скажите, что вписать вместо каждого ___ и что выведет консоль. Потом откроем решение.', minutes: 2,
        code: "const week = [\"пн\", \"вт\", \"ср\", \"чт\", \"пт\"];", task: "Выведите одной строкой первый день, последний день и сколько всего дней.",
        how: "console.log(week[___], week.at(___), week.___);", answer: "", expect: ["пн пт 5"], lines: [["week[0]", "первый элемент: номера начинаются с нуля → «пн»."], ["week.at(-1)", "последний элемент: минус считает с конца → «пт»."], ["week.length", "сколько всего элементов → 5."]], notes: "" },
      { self: "", type: 'guess', demo: 'meth', tag: 'как думаете', section: 'Добавить и убрать', title: "Как думаете: <em>что сделает метод?</em>", lead: "Эти методы ещё не объясняли. Сначала свой вариант, потом ответ.", minutes: 2, notes: "" },
      { self: "", id: 'ends', focus: [[3, 4], [6, 7], null], type: 'theory', tag: 'изменить', section: 'Добавить и убрать', title: 'Конец и <em>начало</em>', lead: 'Четыре метода, которые меняют массив.', minutes: 3,
        code: 'const queue = ["Айдай", "Бекзат"];\n\nqueue.push("Чынара");     // в конец   → вернёт 3\nqueue.pop();              // с конца   → "Чынара"\n\nqueue.unshift("Данияр");  // в начало  → вернёт 3\nqueue.shift();            // с начала  → "Данияр"\n\nqueue[1] = "Эмир";        // заменить по индексу',
        items: [['push и pop — конец', '`push` добавляет элемент в конец, `pop` убирает последний.', 'push / pop'], ['unshift и shift — начало', '`unshift` добавляет в начало, `shift` убирает первый. Номера остальных элементов сдвигаются.', 'unshift / shift'], ['Что возвращают', '`push` и `unshift` возвращают новую длину, `pop` и `shift` — убранный элемент. Заменить элемент можно по номеру: `queue[1] = "Эмир"`.', 'return value — что возвращает метод']],
        notes: "" },
      { self: "", type: 'shelf', tag: 'полка', section: 'Массив', title: 'Массив — <em>полка</em>', lead: 'Нажимайте методы — они по-настоящему меняют массив. Смотрите, что они возвращают.', minutes: 3, notes: "" },
      { self: "", type: 'run', demo: 'cart', tag: 'по шагам', section: 'Добавить и убрать', title: 'Корзина — <em>по шагам</em>', lead: 'Добавляем, убираем, заменяем — смотрим на массив и длину.', minutes: 3, notes: "" },
      { self: "", type: 'try', tag: 'пропуски', section: 'Добавить и убрать', title: "Заполните пропуски: <em>корзина</em>", lead: 'Скажите, что вписать вместо каждого ___ и что выведет консоль. Потом откроем решение.', minutes: 2,
        code: "const cart = [\"хлеб\"];", task: "Добавьте \"сыр\" в конец и \"вода\" в начало. Потом уберите последний элемент и выведите, что убрали, и корзину через \", \".",
        how: "cart.___(\"сыр\");\ncart.___(\"вода\");\nconst removed = cart.___();\nconsole.log(removed, cart.join(\", \"));", answer: "", expect: ["сыр вода, хлеб"], lines: [["cart.push(\"сыр\")", "добавляет «сыр» в конец: `[\"хлеб\", \"сыр\"]`."], ["cart.unshift(\"вода\")", "добавляет «вода» в начало: `[\"вода\", \"хлеб\", \"сыр\"]`."], ["const removed = cart.pop()", "убирает последний элемент и кладёт его в `removed` → «сыр»."], ["cart.join(\", \")", "склеивает оставшееся в строку → «вода, хлеб»."]], notes: "" },
      { self: "", type: 'guess', demo: 'find', tag: 'как думаете', section: 'Поиск и строки', title: "Как думаете: <em>найти и склеить</em>", lead: "includes, indexOf и split вы видели у строк в уроке 8, join — новый. Сначала свой вариант, потом ответ.", minutes: 2, notes: "" },
      { self: "", id: 'find', focus: [[3, 5], [7, 7], [9, 10]], type: 'theory', tag: 'поиск', section: 'Поиск и строки', title: 'Найти и <em>собрать в строку</em>', lead: 'Проверка наличия, позиция и превращение в строку и обратно.', minutes: 3,
        code: 'const menu = ["Кофе", "Латте", "Какао"];\n\nmenu.includes("Латте")   // true\nmenu.indexOf("Какао")    // 2\nmenu.indexOf("Чай")      // -1\n\nmenu.join(", ")          // "Кофе, Латте, Какао"\n\n"Рок, Поп, Джаз".split(", ")\n// ["Рок", "Поп", "Джаз"]',
        items: [['includes и indexOf', '`includes` отвечает, есть ли элемент: `true` или `false`. `indexOf` — на каком он месте, или `-1`, если нет. Сравнение строгое: `"2"` не равно `2`.', 'search — поиск'], ['join', 'Склеивает массив в одну строку через разделитель. Удобно для вывода.', 'join — соединить'], ['split', 'Обратное действие: режет строку на массив по разделителю.', 'split — разделить']],
        notes: "" },
      { self: "", type: 'lab', tag: 'лаборатория', section: 'Поиск и строки', title: 'Лаборатория <em>массивов</em>', lead: 'Выберите массив — посмотрите, что вернёт каждое выражение.', minutes: 2, notes: "" },
      { self: "", type: 'try', tag: 'пропуски', section: 'Поиск и строки', title: "Заполните пропуски: <em>теги</em>", lead: 'Скажите, что вписать вместо каждого ___ и что выведет консоль. Потом откроем решение.', minutes: 2,
        code: "const tags = \"js, html, css\";", task: "Разрежьте строку на массив по \", \". Выведите, есть ли в нём \"css\", и на каком месте \"html\".",
        how: "const list = tags.___(\", \");\nconsole.log(list.___(\"css\"), list.___(\"html\"));", answer: "", expect: ["true 1"], lines: [["tags.split(\", \")", "режет строку по «, » на массив: `[\"js\", \"html\", \"css\"]`."], ["list.includes(\"css\")", "есть ли «css» в массиве → `true`."], ["list.indexOf(\"html\")", "на каком месте «html» → 1: счёт идёт с нуля."]], notes: "" },
      { self: "", id: 'const', focus: [[3, 4], [6, 6], [8, 9]], type: 'theory', tag: 'const', section: 'const', title: 'const и <em>массив</em>', lead: 'const защищает переменную, а не содержимое.', minutes: 2,
        code: 'const list = ["хлеб"];\n\nlist.push("молоко");     // ✓ можно — меняем содержимое\nlist[0] = "батон";       // ✓ можно\n\nlist = ["сыр"];          // ✗ TypeError — const не заменить\n\nlet cart = [];\ncart = ["чай"];          // ✓ let — можно заменить целиком',
        items: [['Менять можно', '`push`, `pop` и замена по номеру работают и с массивом в `const`: меняется содержимое, а не переменная.', 'mutation — изменение'], ['Заменить целиком нельзя', '`list = ["сыр"]` с `const` — ошибка TypeError: переменную нельзя переназначить.', 'reassignment — переназначение'], ['Как выбрать', 'Список меняется только методами — `const`. Будете заменять его целиком — `let`.', 'const или let']],
        notes: "" },
      { self: "", type: 'quiz', vote: true, tag: 'проверка', section: 'const', title: 'push в <em>const</em>', lead: 'Массив объявлен через const.', minutes: 1,
        code: 'const cart = ["Чай"];\ncart.push("Кофе");\nconsole.log(cart.length);', question: 'Что выведется?', choices: ['1', '2', 'TypeError', 'undefined'], correct: -1,
        explain: "", notes: "" },
      { self: "", type: 'bugs', tag: 'отладка', section: 'Ошибки', title: 'Почему <em>не так</em>?', lead: 'Сначала группа объясняет причину. Потом откройте исправление.', minutes: 4, notes: "" },
      { self: "", type: 'practice', practice: 'joint', tag: 'вместе', section: 'Практика', title: 'Вместе: <em>плейлист</em>', lead: 'Пишет преподаватель, вы подсказываете: что писать в каждом шаге и что выведет консоль.', minutes: 20, notes: "" },
      { self: "", type: 'end', section: 'Итог', minutes: 5, notes: "" },
      { self: "", type: 'summary', part: 'concepts', tag: 'шпаргалка', section: 'Итог', title: 'Шпаргалка: <em>главное</em>', lead: 'Весь урок на одном экране.', minutes: 1, notes: "" },
      { self: "", type: 'practice', practice: 'solo', tag: 'сами', section: 'Практика', title: 'Самостоятельно: <em>очередь в кафе</em>', lead: 'Кто пришёл — в конец, кого обслужили — из начала.', minutes: 17, notes: "" },
    ],

    bugs: [
      { title: 'Последнего нет', problem: 'Хотели последний элемент массива — «z». А вывелось undefined.', ask: 'Какой индекс у последнего элемента?', task: 'Последний элемент: «z».', got: 'undefined.', bad: 'const a = ["x", "y", "z"];\na[a.length];\n// undefined', good: "", why: "" },
      { title: 'Список стал числом', problem: 'Хотели добавить «кофе» в список, а вместо списка в консоли число 2.', ask: 'Что возвращает push?', task: 'Добавить «кофе» в список.', got: 'Вместо списка в консоли 2.', bad: 'let list = ["чай"];\nlist = list.push("кофе");\nconsole.log(list);\n// 2', good: "", why: "" },
      { title: 'Корзина не очистилась', problem: 'Хотели очистить корзину, а получили TypeError.', ask: 'Почему массив нельзя заменить?', task: 'Очистить корзину.', got: 'TypeError.', bad: 'const cart = ["чай"];\ncart = [];\n// TypeError', good: "", why: "" },
      { title: '2 не нашлось', problem: 'В списке есть 2, а проверка includes("2") выдала false.', ask: 'Почему 2 не нашлось?', task: 'Есть ли id 2 в списке: true.', got: 'false.', bad: 'const ids = [1, 2, 3];\nconsole.log(ids.includes("2"));\n// false', good: "", why: "" },
      { title: 'Длина — ошибка', problem: 'Хотели узнать, сколько напитков в списке — 2. А получили TypeError: not a function.', ask: 'Почему length со скобками — ошибка?', task: 'Сколько напитков: 2.', got: 'TypeError: not a function.', bad: 'const list = ["чай", "кофе"];\nconst n = list.length();\n// TypeError: not a function', good: "", why: "" },
      { title: 'Список слипся', problem: 'Хотели «Плейлист: a, b», а вывелось «Плейлист: a,b» — без пробела.', ask: 'Как красиво склеить массив в строку?', task: '«Плейлист: a, b».', got: '«Плейлист: a,b» — без пробела.', bad: 'console.log("Плейлист: " + ["a", "b"]);\n// Плейлист: a,b', good: "", why: "" },
    ],

    practice: {
      joint: {
        title: 'Плейлист', files: 'index.html · script.js',
        tasks: [
          ['Длина', 'playlist.length', 'НОВОЕ'],
          ['Первый и последний', '[0], at(-1)', 'НОВОЕ: индексы'],
          ['Заменить', 'playlist[1] = …', 'НОВОЕ'],
          ['В конец', 'push', 'НОВОЕ'],
          ['В начало', 'unshift', 'НОВОЕ'],
          ['Убрать', 'pop, shift', 'НОВОЕ'],
          ['Найти', 'includes, indexOf', 'урок 8'],
          ['Из строки', 'split(", ")', 'урок 8'],
        ],
      },
      solo: {
        title: 'Очередь в кафе', files: 'index.html · script.js',
        tasks: [
          ['Очередь', 'length', 'длина'],
          ['Пришёл', 'push', 'в конец'],
          ['Обслужен', 'shift', 'из начала'],
          ['Кто первый', '[0]', 'индекс'],
          ['VIP', 'unshift', 'в начало'],
          ['Найти', 'includes, indexOf', 'поиск'],
          ['Последний', 'at(-1)', 'с конца'],
          ['Табло', 'join(" | ")', 'строка'],
        ],
      },
    },

    glossary: [
      ['Массив', 'array', '«массив», «эррей»', '["a", "b"]'],
      ['Элемент', 'element · item', '«элемент», «айтем»', 'arr[0]'],
      ['Индекс', 'index', '«индекс»', 'arr[2]'],
      ['Длина', 'length', '«ленгс»', 'arr.length'],
      ['Добавить в конец', 'push', '«пуш»', 'arr.push(x)'],
      ['Убрать с конца', 'pop', '«поп»', 'arr.pop()'],
      ['Добавить в начало', 'unshift', '«аншифт»', 'arr.unshift(x)'],
      ['Убрать из начала', 'shift', '«шифт»', 'arr.shift()'],
      ['Есть ли', 'includes', '«инклюдс»', 'arr.includes(x)'],
      ['Позиция', 'indexOf', '«индекс оф»', 'arr.indexOf(x)'],
      ['Склеить в строку', 'join', '«джойн»', 'arr.join(", ")'],
      ['Разделить строку', 'split', '«сплит»', '"a,b".split(",")'],
      ['Изменение', 'mutation', '«мутация»', 'arr.push()'],
      ['Пустой массив', 'empty array', '«пустой массив»', '[]'],
    ],

    summary: [
      ['Массив', 'array', ['`const arr = ["a", "b"]` — в квадратных скобках.', 'Индексы с нуля: `arr[0]`.', '`arr.length` — сколько элементов.']],
      ['Края', 'first · last', ['Первый — `arr[0]`.', 'Последний — `arr[arr.length - 1]` или `arr.at(-1)`.', 'За краем — `undefined`.']],
      ['Конец', 'push · pop', ['`push(x)` — в конец, вернёт длину.', '`pop()` — убрать последний, вернёт его.', 'Самые частые операции.']],
      ['Начало', 'unshift · shift', ['`unshift(x)` — в начало.', '`shift()` — убрать первый.', 'Индексы всех сдвигаются.']],
      ['Поиск', 'includes · indexOf', ['`includes(x)` → `true` / `false`.', '`indexOf(x)` → номер или `-1`.', 'Сравнение строгое.']],
      ['Строки', 'join · split', ['`arr.join(", ")` — массив → строка.', '`str.split(", ")` — строка → массив.', '`const` массив можно менять методами.']],
    ],
    exceptions: [
      'Последний индекс — `length - 1`, а не `length`.',
      '`arr[-1]` → `undefined`. С конца — `arr.at(-1)`.',
      '`push` возвращает длину, а не массив: `list = list.push(x)` ломает список.',
      '`pop` и `shift` на пустом массиве вернут `undefined`.',
      '`const` массив можно менять (`push`), но нельзя заменить (`= []`).',
      '`includes("2")` в `[1, 2, 3]` → `false`: строка ≠ число.',
      '`unshift` и `shift` сдвигают индексы всех элементов.',
      'Массив в строке склеивается без пробелов: `"" + ["a", "b"]` → `"a,b"`.',
      '`length` — свойство, без скобок.',
      'Замена по индексу не меняет длину, `push` — меняет.',
    ],
  };
})();
