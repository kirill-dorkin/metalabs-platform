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
3. В script.js только задание в комментариях. Код пишите под каждым шагом.
4. После каждого шага: Ctrl+S → F5 → сверьте вывод с «Проверкой».

Что нужно сделать (9 шагов):
• индексы, length и at(-1);
• push / unshift — добавить, pop / shift — убрать;
• замена по индексу через indexOf;
• includes — проверка;
• split и join — из строки в массив и обратно.

В конце файла письменно ответьте на 3 вопроса.
Если что-то забыли — презентация урока или шпаргалка SUMMARY.md в архиве.`,
    },

    cover: {
      h1: 'Список<br><span>по полкам</span>',
      sub: 'Массивы: много значений в одной переменной. Индексы, длина, добавить и убрать, найти и собрать в строку.',
      pills: ['[ ]', 'arr[0]', 'length', 'push · pop', 'unshift · shift', 'includes', 'join · split'],
      console: [['["чай", "кофе"].length', '2', 'number'], ['drinks[0]', '"чай"', 'string'], ['drinks.push("сок")', '3', 'number'], ['drinks.at(-1)', '"сок"', 'string']],
      input: 'const drinks = ["чай", "кофе"];',
    },
    end: {
      h1: 'Одна переменная —<br><em>целый список.</em>',
      p: 'Массив хранит значения по порядку. Индексы с нуля, length — сколько элементов. push / pop работают с концом, unshift / shift — с началом. join собирает строку, split — разбирает.',
      tags: ['const arr = [ … ]', 'arr[0] · arr.at(-1)', 'arr.length', 'push · pop', 'unshift · shift', 'join · split'],
      next: 'циклы — пройдёмся по массиву от начала до конца: for, for…of, while.',
    },

    run: {
      cart: {
        code: 'const cart = ["Чай"];\n\ncart.push("Кофе");\ncart.push("Круассан");\nconsole.log(cart.length);\n\nconst last = cart.pop();\nconsole.log(last);\nconsole.log(cart.join(", "));\n\ncart[0] = "Зелёный чай";\nconsole.log(cart[0], cart.length);',
        steps: [
          { line: 1, vars: [['cart', '["Чай"]', 'array', 'new']], logs: [], label: 'Массив в квадратных скобках. Сейчас в нём один элемент.', term: 'array — массив' },
          { line: 3, vars: [['cart', '["Чай", "Кофе"]', 'array', 'changed']], logs: [], label: '`push` добавил в конец.', term: 'push — добавить в конец' },
          { line: 4, vars: [['cart', '["Чай", "Кофе", "Круассан"]', 'array', 'changed']], logs: [], label: 'Ещё один — теперь три.' },
          { line: 5, vars: [['cart', '["Чай", "Кофе", "Круассан"]', 'array']], logs: [['3', 'number']], label: '`length` — сколько элементов.', term: 'length — длина' },
          { line: 7, vars: [['cart', '["Чай", "Кофе"]', 'array', 'changed'], ['last', '"Круассан"', 'string', 'new']], logs: [['3', 'number']], label: '`pop` убрал последний и ВЕРНУЛ его — сохранили в `last`.', term: 'pop — убрать последний' },
          { line: 9, vars: [['cart', '["Чай", "Кофе"]', 'array'], ['last', '"Круассан"', 'string']], logs: [['3', 'number'], ['Круассан', 'string'], ['Чай, Кофе', 'string']], label: '`join(", ")` собрал массив в одну строку — удобно для вывода.', term: 'join — склеить в строку' },
          { line: 11, vars: [['cart', '["Зелёный чай", "Кофе"]', 'array', 'changed'], ['last', '"Круассан"', 'string']], logs: [['3', 'number'], ['Круассан', 'string'], ['Чай, Кофе', 'string']], label: 'По индексу можно заменить. `const` не мешает — меняем содержимое, а не саму переменную.' },
          { line: 12, vars: [['cart', '["Зелёный чай", "Кофе"]', 'array'], ['last', '"Круассан"', 'string']], logs: [['3', 'number'], ['Круассан', 'string'], ['Чай, Кофе', 'string'], ['Зелёный чай 2', 'string']], label: 'Длина не изменилась — заменили, а не добавили.' },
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
      main: {
        prompt: 'что вернёт?', cols: 4,
        items: [['["a","b","c"].length', '3', 'number'], ['["a","b","c"][3]', 'undefined', 'undefined'], ['["a","b"].push("c")', '3 — новая длина', 'number'], ['["a","b","c"].pop()', '"c"', 'string'],
          ['[1, 2, 3].includes("2")', 'false — тип!', 'boolean'], ['["x","y"].indexOf("z")', '-1', 'number'], ['["a","b"].join("-")', '"a-b"', 'string'], ['"a,b,c".split(",").length', '3', 'number']],
      },
    },

    slides: [
      { type: 'cover', section: 'Начало', minutes: 1, notes: 'Урок 9. До сих пор одна переменная — одно значение. Сегодня — список. Без массивов нет ни корзины, ни ленты, ни чата. План: 5 — разминка, 40 — теория с демо, 25 — вместе, 15 — сами, 5 — шпаргалка.' },
      { type: 'quiz', tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>строки</em>', lead: 'Прошлый урок: индексы с нуля.', minutes: 2,
        code: 'const word = "Латте";\nconsole.log(word.slice(1, 3));', question: 'Что выведется?', choices: ['"Ла"', '"ат"', '"атт"', '"Лат"'], correct: 1,
        explain: 'Индексы: Л0 а1 т2 т3 е4. `slice(1, 3)` — с 1 по 2 включительно → `"ат"`. У массивов — те же индексы.', notes: '' },
      { type: 'theory', tag: 'массив', section: 'Массив', title: 'Массив — это <em>список</em>', lead: 'Много значений в одной переменной, по порядку. У каждого — номер.', minutes: 3,
        code: 'const drinks = ["Кофе", "Латте", "Какао"];\n\ndrinks[0]        // "Кофе" — первый\ndrinks[2]        // "Какао"\ndrinks[3]        // undefined — нет такого\ndrinks.length    // 3\ndrinks.at(-1)    // "Какао" — последний\n\n// можно смешивать типы, но редко нужно:\nconst mixed = [15, "текст", true];\nconst empty = [];   // пустой массив',
        items: [['Квадратные скобки', 'Элементы через запятую. Обычно одного типа: все строки или все числа.', 'array — массив'], ['Индекс с нуля', 'Как в строках: первый — `[0]`, последний — `[length - 1]`.', 'index — индекс'], ['length', 'Сколько элементов. Меняется, когда добавляем или убираем.', 'length — длина']],
        notes: 'Аналогия: полка с пронумерованными ящиками. Номера начинаются с 0.' },
      { type: 'shelf', tag: 'полка', section: 'Массив', title: 'Массив — <em>полка</em>', lead: 'Нажимайте методы — они по-настоящему меняют массив. Смотрите, что они возвращают.', minutes: 5, notes: 'Дайте ученикам предсказывать: «куда встанет?», «что вернёт?». Главное: push возвращает длину, pop — элемент; unshift/shift сдвигают индексы.' },
      { type: 'quiz', tag: 'проверка', section: 'Массив', title: 'За <em>краем</em> полки', lead: 'В массиве три элемента.', minutes: 1,
        code: 'const drinks = ["Кофе", "Латте", "Какао"];\nconsole.log(drinks[3]);', question: 'Что выведется?', choices: ['"Какао"', 'undefined', 'null', 'Ошибка'], correct: 1,
        explain: 'Индексы 0, 1, 2. Элемента `[3]` нет — `undefined`. Последний — `drinks[drinks.length - 1]` или `drinks.at(-1)`.', notes: '' },
      { type: 'theory', tag: 'изменить', section: 'Добавить и убрать', title: 'Конец и <em>начало</em>', lead: 'Четыре метода, которые меняют массив.', minutes: 3,
        code: 'const queue = ["Айдай", "Бекзат"];\n\nqueue.push("Чынара");     // в конец   → вернёт 3\nqueue.pop();              // с конца   → "Чынара"\n\nqueue.unshift("Данияр");  // в начало  → вернёт 3\nqueue.shift();            // с начала  → "Данияр"\n\nqueue[1] = "Эмир";        // заменить по индексу',
        items: [['push · pop', 'Работают с КОНЦОМ. Самые частые и быстрые.', 'push / pop'], ['unshift · shift', 'Работают с НАЧАЛОМ. Сдвигают все индексы.', 'unshift / shift'], ['Что возвращают', 'push / unshift — новую длину. pop / shift — убранный элемент.', 'return value — возвращаемое значение']],
        notes: 'Очередь в кафе: новые встают в конец (push), обслуживают первого (shift).' },
      { type: 'run', demo: 'cart', tag: 'по шагам', section: 'Добавить и убрать', title: 'Корзина — <em>по шагам</em>', lead: 'Добавляем, убираем, заменяем — смотрим на массив и длину.', minutes: 4, notes: 'Обратите внимание на шаг с const: массив в const можно МЕНЯТЬ внутри, но нельзя заменить целиком.' },
      { type: 'theory', tag: 'поиск', section: 'Поиск и строки', title: 'Найти и <em>собрать в строку</em>', lead: 'Проверка наличия, позиция и превращение в строку и обратно.', minutes: 3,
        code: 'const menu = ["Кофе", "Латте", "Какао"];\n\nmenu.includes("Латте")   // true\nmenu.indexOf("Какао")    // 2\nmenu.indexOf("Чай")      // -1\n\nmenu.join(", ")          // "Кофе, Латте, Какао"\n\n"Рок, Поп, Джаз".split(", ")\n// ["Рок", "Поп", "Джаз"]',
        items: [['includes · indexOf', 'Как у строк: есть ли и где. Сравнение строгое — `"2"` не равно `2`.', 'search — поиск'], ['join', 'Массив → строка с разделителем. Для красивого вывода.', 'join — объединить'], ['split', 'Строка → массив по разделителю. Обратная операция.', 'split — разделить']],
        notes: 'В консоли Chrome массив показывается так: (3) [\'Кофе\', \'Латте\', \'Какао\']. Для проверки в ТЗ используем join — так видно одинаково.' },
      { type: 'lab', tag: 'лаборатория', section: 'Поиск и строки', title: 'Лаборатория <em>массивов</em>', lead: 'Выберите массив — посмотрите, что вернёт каждое выражение.', minutes: 3, notes: 'Пустой массив: length 0, [0] и at(-1) — undefined, join — пустая строка.' },
      { type: 'theory', tag: 'const', section: 'const', title: 'const и <em>массив</em>', lead: 'const защищает переменную, а не содержимое.', minutes: 2,
        code: 'const list = ["хлеб"];\n\nlist.push("молоко");     // ✓ можно — меняем содержимое\nlist[0] = "батон";       // ✓ можно\n\nlist = ["сыр"];          // ✗ TypeError — const не заменить\n\nlet cart = [];\ncart = ["чай"];          // ✓ let — можно заменить целиком',
        items: [['Содержимое можно', '`push`, `pop`, замена по индексу — с `const` работают.', 'mutation — изменение'], ['Заменить нельзя', '`list = […]` с `const` — ошибка.', 'reassignment — переприсваивание'], ['Как выбирать', 'Список меняется только методами — `const`. Будем заменять целиком — `let`.', 'const vs let']],
        notes: 'Подробно про ссылки на массивы и копии — урок 13.' },
      { type: 'quiz', tag: 'проверка', section: 'const', title: 'push в <em>const</em>', lead: 'Массив объявлен через const.', minutes: 1,
        code: 'const cart = ["Чай"];\ncart.push("Кофе");\nconsole.log(cart.length);', question: 'Что выведется?', choices: ['1', '2', 'TypeError', 'undefined'], correct: 1,
        explain: '`const` запрещает `cart = …`, но содержимое меняется: `push` добавил второй элемент → `2`.', notes: '' },
      { type: 'guess', tag: 'игра', section: 'Закрепление', title: 'Что <em>вернёт</em>?', lead: 'Ученик отвечает — кликните по карточке.', minutes: 4, notes: 'Коварные: push возвращает длину; includes("2") в массиве чисел — false.' },
      { type: 'bugs', tag: 'отладка', section: 'Ошибки', title: 'Почему <em>не так</em>?', lead: 'Сначала группа объясняет причину. Потом откройте исправление.', minutes: 4, notes: 'Требуйте называть причину словами.' },
      { type: 'practice', practice: 'joint', tag: 'вместе', section: 'Практика', title: 'Вместе: <em>плейлист</em>', lead: 'Каркас готов, в script.js — ТЗ. Собираем и меняем плейлист.', minutes: 25, notes: 'Сценарий — teacher/JOINT-GUIDE.md.' },
      { type: 'practice', practice: 'solo', tag: 'сами', section: 'Практика', title: 'Самостоятельно: <em>очередь в кафе</em>', lead: 'Кто пришёл — в конец, кого обслужили — из начала.', minutes: 15, notes: 'Спрашивайте: «с какого конца?», «что вернёт метод?».' },
      { type: 'glossary', tag: 'словарь', section: 'Итог', title: 'Словарь <em>разработчика</em>', lead: 'Как это называют в документации, на собеседованиях и в команде.', minutes: 3, notes: 'Вы говорите русский термин — группа хором английский.' },
      { type: 'summary', part: 'concepts', tag: 'шпаргалка 1/2', section: 'Итог', title: 'Шпаргалка: <em>главное</em>', lead: 'Весь урок на одном экране.', minutes: 3, notes: 'Пусть сфотографируют или скачают.' },
      { type: 'summary', part: 'exceptions', tag: 'шпаргалка 2/2', section: 'Итог', title: 'Шпаргалка: <em>ловушки</em>', lead: 'Именно эти случаи дают ошибки в домашке.', minutes: 2, notes: 'Спросите 2–3 пункта: «почему так?»' },
      { type: 'end', section: 'Итог', minutes: 1, notes: 'Домашнее задание: список покупок. ТЗ в комментариях script.js.' },
    ],

    bugs: [
      { title: 'Последнего нет', problem: 'Хотели последний элемент массива — «z». А вывелось undefined.', ask: 'Какой индекс у последнего элемента?', task: 'Последний элемент: «z».', got: 'undefined.', bad: 'const a = ["x", "y", "z"];\na[a.length];\n// undefined', good: 'const a = ["x", "y", "z"];\nconsole.log(a[a.length - 1]); // z\nconsole.log(a.at(-1));         // z', why: 'Индексы с нуля: последний — `length - 1`.' },
      { title: 'Список стал числом', problem: 'Хотели добавить «кофе» в список, а вместо списка в консоли число 2.', ask: 'Что возвращает push?', task: 'Добавить «кофе» в список.', got: 'Вместо списка в консоли 2.', bad: 'let list = ["чай"];\nlist = list.push("кофе");\nconsole.log(list);\n// 2', good: 'const list = ["чай"];\nlist.push("кофе");\nconsole.log(list.join(", "));\n// чай, кофе', why: '`push` меняет массив и возвращает ДЛИНУ. Присваивать результат не нужно.' },
      { title: 'Корзина не очистилась', problem: 'Хотели очистить корзину, а получили TypeError.', ask: 'Почему массив нельзя заменить?', task: 'Очистить корзину.', got: 'TypeError.', bad: 'const cart = ["чай"];\ncart = [];\n// TypeError', good: 'let cart = ["чай"];\ncart = [];', why: '`const` не даёт заменить массив целиком. Будем заменять — объявляем через `let`.' },
      { title: '2 не нашлось', problem: 'В списке есть 2, а проверка includes("2") выдала false.', ask: 'Почему 2 не нашлось?', task: 'Есть ли id 2 в списке: true.', got: 'false.', bad: 'const ids = [1, 2, 3];\nconsole.log(ids.includes("2"));\n// false', good: 'const ids = [1, 2, 3];\nconsole.log(ids.includes(2)); // true', why: 'Сравнение строгое: `"2"` и `2` — разные значения.' },
      { title: 'Длина — ошибка', problem: 'Хотели узнать, сколько напитков в списке — 2. А получили TypeError: not a function.', ask: 'Почему length со скобками — ошибка?', task: 'Сколько напитков: 2.', got: 'TypeError: not a function.', bad: 'const list = ["чай", "кофе"];\nconst n = list.length();\n// TypeError: not a function', good: 'const list = ["чай", "кофе"];\nconst n = list.length;\nconsole.log(n); // 2', why: '`length` — свойство, как у строк.' },
      { title: 'Список слипся', problem: 'Хотели «Плейлист: a, b», а вывелось «Плейлист: a,b» — без пробела.', ask: 'Как красиво склеить массив в строку?', task: '«Плейлист: a, b».', got: '«Плейлист: a,b» — без пробела.', bad: 'console.log("Плейлист: " + ["a", "b"]);\n// Плейлист: a,b', good: 'console.log("Плейлист: " + ["a", "b"].join(", "));\n// Плейлист: a, b', why: 'Массив в строке склеивается через запятую без пробела. Для красоты — `join`.' },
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
