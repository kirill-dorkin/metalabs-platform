/* JavaScript #20. Деструктуризация, spread и rest */
(() => {
  const USER = [['name', '"Айдай"'], ['age', '15'], ['city', '"Ош"']];
  const COLORS = [['0', '"красный"'], ['1', '"зелёный"'], ['2', '"синий"']];
  const PATTERNS = [
    { code: 'const { name, age } = user;', src: 'user', take: [['name', 'name', '"Айдай"'], ['age', 'age', '15']], note: 'Переменные называются так же, как ключи. Порядок в скобках не важен.', term: 'destructuring — распаковка' },
    { code: 'const { name: userName } = user;', src: 'user', take: [['name', 'userName', '"Айдай"']], note: 'Берём ключ `name`, а кладём в переменную `userName`. Слева ключ, справа новое имя.', term: 'alias — другое имя' },
    { code: 'const { phone = "нет" } = user;', src: 'user', take: [[null, 'phone', '"нет"', 'default']], note: 'Ключа `phone` в `user` нет, поэтому взяли запасное значение `"нет"`. Без него было бы `undefined`.', term: 'default value — значение по умолчанию' },
    { code: 'const { name, ...rest } = user;', src: 'user', take: [['name', 'name', '"Айдай"'], ['age', 'rest', '{ age: 15, city: "Ош" }', 'rest'], ['city', 'rest', '', 'rest']], note: '`name` взяли отдельно, а `...rest` собрал все остальные свойства в новый объект.', term: 'rest — остаток' },
    { code: 'const [first, second] = colors;', src: 'colors', take: [['0', 'first', '"красный"'], ['1', 'second', '"зелёный"']], note: 'У массива квадратные скобки и порядок: первая переменная берёт элемент `[0]`, вторая — `[1]`.', term: 'array destructuring — распаковка массива' },
    { code: 'const [, , last] = colors;', src: 'colors', take: [['2', 'last', '"синий"']], note: 'Пустые места между запятыми пропускают элементы: две запятые — пропустили два.', term: 'skip — пропустить' },
    { code: 'const [head, ...tail] = colors;', src: 'colors', take: [['0', 'head', '"красный"'], ['1', 'tail', '["зелёный", "синий"]', 'rest'], ['2', 'tail', '', 'rest']], note: 'Первый элемент — в `head`, все остальные — новым массивом в `tail`.', term: 'rest — остаток' },
  ];
  const PAL = ['#7956f7', '#1f9fd0', '#2caf8b', '#e0892c'];

  window.LESSON = {
    track: 'js', n: 20, title: 'Деструктуризация, spread и rest', standard: 2,
    methods: ['деструктуризация', '...spread', '...rest', 'по умолчанию'],
    materials: {
      joint: { title: 'Вместе: карточка заказа', files: ['script.js', 'index.html'] },
      solo: { title: 'Самостоятельно: профиль игрока', files: ['script.js', 'index.html'] },
      homework: { title: 'Домашнее задание: корзина магазина', files: ['script.js', 'index.html'] },
    },
    platform: {
      homework: `«Корзина магазина»

Есть корзина с тремя товарами и покупатель. Нужно достать из них данные распаковкой, посчитать суммы и собрать новую корзину, не трогая старую.

Как делать:
1. Скачайте homework.zip и распакуйте.
2. Откройте папку в VS Code, а index.html — в браузере. Консоль: F12 → Console.
3. В script.js 10 шагов. В каждом шаге:
   «Что:» — какие переменные сделать и что вывести;
   «Проверка:» — что должно появиться в консоли.
   В шагах 1–5 есть «Как:» — заготовка строки, вместо ___ впишите своё.
   В шагах 6–10 заготовки нет, только подсказка — пишете сами.
4. Код пишите под каждым шагом. После шага: Ctrl+S → F5 → сверьте с «Проверкой».

Что потренируете:
• достать свойства объекта: с другим именем и с запасным значением;
• достать первый элемент массива, а остальные собрать в ...rest;
• распаковать товар прямо в скобках forEach, map, reduce и своей функции;
• функция, которая принимает сколько угодно чисел (...rest), и вызов с ...spread;
• новая корзина без изменения старой.

В конце файла письменно ответьте на 3 вопроса и сделайте «Своё задание».
Если что-то забыли — презентация урока или шпаргалка SUMMARY.md в архиве.`,
    },

    cover: {
      h1: 'Деструктуризация,<br><span>spread и rest</span>',
      sub: 'Короткая запись, чтобы доставать данные из объектов и массивов. Так написан почти весь код на React.',
      goals: [
        ['Достать свойства объекта в переменные одной строкой — с другим именем и запасным значением', 'obj'],
        ['Достать элементы массива по порядку и собрать остаток через `...`', 'arr'],
        ['Распаковать объект прямо в скобках функции и в `map`', 'params'],
        ['Отличить spread от rest: где три точки высыпают, а где собирают', 'dots'],
      ],
    },
    end: {
      next: 'модули — раскладываем код по файлам с import и export.',
    },

    views: {
      // Распаковка: выбрали шаблон — подсветили, какие ячейки уходят в какие переменные
      unpack(s, st, h) {
        const i = Math.max(0, Math.min(st.pick || 0, PATTERNS.length - 1)), p = PATTERNS[i];
        const src = p.src === 'user' ? USER : COLORS;
        const isArr = p.src === 'colors';
        const vars = []; p.take.forEach(([, v]) => { if (!vars.includes(v)) vars.push(v); });
        const colorOf = (v) => PAL[vars.indexOf(v) % PAL.length];
        const cells = src.map(([k, val]) => { const t = p.take.find((x) => x[0] === k); return '<div class="up-cell ' + (t ? 'on' : '') + '" style="--c:' + (t ? colorOf(t[1]) : 'transparent') + '"><i>' + h.esc(k) + '</i><code>' + h.hlJS(val) + '</code></div>'; }).join('')
          + p.take.filter((t) => t[0] === null).map((t) => '<div class="up-cell missing" style="--c:' + colorOf(t[1]) + '"><i>' + h.esc(t[1]) + '</i><code>нет</code></div>').join('');
        const chips = vars.map((v) => { const t = p.take.find((x) => x[1] === v && x[2]); return '<div class="up-var" style="--c:' + colorOf(v) + '"><code>' + h.esc(v) + '</code><b>=</b><span>' + h.hlJS(t[2]) + '</span>' + (t[3] ? '<em>' + (t[3] === 'rest' ? '...rest' : 'по умолчанию') + '</em>' : '') + '</div>'; }).join('');
        return '<div class="up-wrap"><div class="up-picks"><div class="caps">Шаблон</div>' + PATTERNS.map((x, k) => '<button class="conv-pick ' + (k === i ? 'on' : '') + '" data-action="conv" data-value="' + k + '">' + h.hlJS(x.code) + '</button>').join('') + '</div>'
          + '<div class="up-stage"><div class="up-src"><div class="up-title">' + h.inlineCode(isArr ? 'const colors = […]' : 'const user = {…}') + '</div><div class="up-cells ' + (isArr ? 'arr' : '') + '">' + cells + '</div></div>'
          + '<div class="up-arrow">↓ распаковка</div><div class="up-vars">' + chips + '</div><div class="mem-step">' + h.rich(p.note) + h.term(p.term) + '</div></div></div>';
      },
    },

    memory: {
      update: {
        code: 'const user = { name: "Айдай", age: 15 };\n\nconst { name, ...info } = user;\n\nconst updated = { ...user, age: 16 };\n\nconsole.log(name, info.age, updated.age);',
        steps: [
          { line: 1, label: '`user` хранит стрелку на объект в памяти.', vars: [['user', { ref: 1 }, 'new']], heap: [{ id: 1, props: [['name', '"Айдай"'], ['age', '15']], fresh: true }] },
          { line: 3, label: '`name` получил строку `"Айдай"`. `...info` собрал всё остальное в НОВЫЙ объект `{ age: 15 }`.', term: 'rest — собрать остаток', vars: [['user', { ref: 1 }], ['name', '"Айдай"', 'new'], ['info', { ref: 2 }, 'new']], heap: [{ id: 1, props: [['name', '"Айдай"'], ['age', '15']] }, { id: 2, props: [['age', '15']], fresh: true }] },
          { line: 5, label: '`{ ...user, age: 16 }` — ещё один новый объект: скопировали свойства `user` и заменили `age` на 16.', term: 'spread — высыпать', vars: [['user', { ref: 1 }], ['name', '"Айдай"'], ['info', { ref: 2 }], ['updated', { ref: 3 }, 'new']], heap: [{ id: 1, props: [['name', '"Айдай"'], ['age', '15']] }, { id: 2, props: [['age', '15']] }, { id: 3, props: [['name', '"Айдай"'], ['age', '16', 'changed']], fresh: true }] },
          { line: 7, label: 'В памяти три объекта, исходный `user` не изменился. Слева от `=` три точки собирают, справа — высыпают.', vars: [['user', { ref: 1 }], ['name', '"Айдай"'], ['info', { ref: 2 }], ['updated', { ref: 3 }]], heap: [{ id: 1, props: [['name', '"Айдай"'], ['age', '15']] }, { id: 2, props: [['age', '15']] }, { id: 3, props: [['name', '"Айдай"'], ['age', '16']] }], logs: ['Айдай 15 16'] },
        ],
      },
    },

    run: {
      rest: {
        code: 'function sum(...nums) {\n  return nums.reduce((s, n) => s + n, 0);\n}\n\nconsole.log(sum(1, 2));\nconsole.log(sum(5, 10, 15));\n\nconst prices = [180, 250, 220];\nconsole.log(Math.max(...prices));',
        steps: [
          { line: 1, vars: [], logs: [], label: '`...nums` в скобках функции — rest: все аргументы, сколько бы их ни было, соберутся в массив `nums`.', term: 'rest parameters — остаточные параметры' },
          { line: [5, 2], vars: [['nums', '[1, 2]', 'array', 'new']], logs: [], label: 'Вызвали `sum(1, 2)` — в `nums` попал массив `[1, 2]`.' },
          { line: 5, vars: [['nums', '[1, 2]', 'array']], logs: [['3', 'number']], label: '`reduce` сложил элементы — 3.' },
          { line: [6, 2], vars: [['nums', '[5, 10, 15]', 'array', 'changed']], logs: [['3', 'number']], label: 'Вызвали с тремя числами — `nums` = `[5, 10, 15]`. Аргументов может быть сколько угодно.' },
          { line: 6, vars: [['nums', '[5, 10, 15]', 'array']], logs: [['3', 'number'], ['30', 'number']], label: 'Сумма — 30.' },
          { line: 8, vars: [['prices', '[180, 250, 220]', 'array', 'new']], logs: [['3', 'number'], ['30', 'number']], label: '`Math.max` ищет наибольшее среди чисел через запятую. Массив целиком он не понимает.' },
          { line: 9, vars: [['prices', '[180, 250, 220]', 'array']], logs: [['3', 'number'], ['30', 'number'], ['250', 'number']], label: '`...prices` в вызове — spread: массив высыпался в отдельные числа, получилось `Math.max(180, 250, 220)` → 250.', term: 'spread in call — spread в вызове' },
        ],
      },
    },

    guess: {
      // угадываем ДО объяснения: у каждой карточки свой вопрос про одну переменную
      obj: {
        prompt: 'что в переменной?', cols: 2,
        items: [
          ['const user = { name: "Айдай" };\nconst { name } = user;', "", "", "Чему равно `name`?", ""],
          ['const user = { name: "Айдай" };\nconst { city } = user;', "", "", "Чему равно `city`?", ""],
          ['const user = { name: "Айдай" };\nconst { name: n } = user;', "", "", "Чему равно `n`?", ""],
          ['const user = {};\nconst { city = "Ош" } = user;', "", "", "Чему равно `city`?", ""],
        ],
      },
      arr: {
        prompt: 'что в переменной?', cols: 2,
        items: [
          ['const colors = ["красный", "синий"];\nconst [a, b] = colors;', "", "", "Чему равно `b`?", ""],
          ['const colors = ["красный"];\nconst [a, b] = colors;', "", "", "Чему равно `b`?", ""],
          ['const drinks = ["чай", "кофе"];\nconst [, second] = drinks;', "", "", "Чему равно `second`?", ""],
          ['const nums = [1, 2, 3];\nconst [first, ...rest] = nums;', "", "", "Чему равно `rest`?", ""],
        ],
      },
      dots: {
        prompt: 'что в переменной?', cols: 2,
        items: [
          ['const a = [1, 2];\nconst b = [...a, 3];', "", "", "Чему равно `b`?", ""],
          ['const nums = [4, 9, 2];\nconst max = Math.max(...nums);', "", "", "Чему равно `max`?", ""],
          ['const count = (...args) => args.length;\nconst n = count(5, 6, 7);', "", "", "Чему равно `n`?", ""],
          ['const user = { name: "Ай", age: 15 };\nconst u = { ...user, age: 16 };', "", "", "Чему равно `u.age`?", ""],
        ],
      },
    },

    slides: [
      { self: "", type: 'cover', section: 'Начало', minutes: 1, notes: "" },
      { self: "", type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>spread</em>', lead: 'Урок 13: копия объекта.', minutes: 3,
        code: 'const user = { name: "Айдай", age: 15 };\nconst copy = { ...user, age: 16 };\nconsole.log(user.age, copy.age);', question: 'Что выведется?', choices: ['15 15', '16 16', '15 16', 'undefined 16'], correct: -1,
        explain: "", notes: "" },
      { self: "", type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>reduce</em>', lead: 'Урок 12. Сегодня он понадобится в практике.', minutes: 2,
        code: 'const prices = [100, 250, 50];\nconst total = prices.reduce((s, p) => s + p, 0);\nconsole.log(total);', question: 'Что выведется?', choices: ['400', '350', '0', '[100, 250, 50]'], correct: -1,
        explain: "", notes: "" },
      { self: "", type: 'guess', demo: 'obj', tag: 'как думаете', section: 'Объект', title: "Как думаете: <em>что в переменной?</em>", lead: "Эту запись ещё не объясняли. Скажите свой вариант — потом откроем ответ и разберём почему.", minutes: 2, notes: "" },
      { self: "", focus: [[1, 9], [11, 13], [12, 13]], id: 'obj', type: 'theory', tag: 'объект', section: 'Объект', title: 'Деструктуризация <em>объекта</em>', lead: 'Как достать несколько свойств объекта в переменные одной строкой.', minutes: 4,
        code: 'const user = { name: "Айдай", age: 15, city: "Ош" };\n\n// раньше — по одному свойству\nconst name1 = user.name;\nconst age1 = user.age;\n\n// теперь — одной строкой\nconst { name, age } = user;\nconsole.log(name, age);          // Айдай 15\n\nconst { name: userName } = user; // переименовать\nconst { phone = "нет" } = user;  // по умолчанию\nconsole.log(userName, phone);    // Айдай нет',
        items: [['Достать по имени', '`const { name, age } = user` — достали из `user` два свойства в переменные с теми же именами.', 'destructuring — распаковка'], ['Другое имя', '`{ name: userName }` — берём ключ `name`, кладём в переменную `userName`.', 'alias — другое имя'], ['Если ключа нет', '`{ phone = "нет" }` — ключа `phone` нет, поэтому в `phone` попадает `"нет"`.', 'default value — значение по умолчанию']],
        notes: "" },
      { self: "", type: 'try', tag: 'пропуски', section: 'Объект', title: "Заполните пропуски: <em>книга</em>", lead: 'Скажите, что вписать вместо каждого ___ и что выведет консоль. Потом откроем решение.', minutes: 2,
        code: "const book = { title: \"Манас\", pages: 300 };", task: "Одной строкой достаньте `title` и `pages`. Ещё достаньте `year` — его в книге нет, пусть будет `2024`. Выведите все три.",
        how: "const { ___, ___, year = ___ } = book;\nconsole.log(title, pages, year);", answer: "", expect: ["Манас 300 2024"], lines: [["const { title, pages } = book", "достаёт два свойства в переменные с такими же именами, как ключи."], ["year = 2024", "ключа `year` в книге нет — берётся запасное значение 2024."], ["console.log(title, pages, year)", "выводит «Манас 300 2024»."]], notes: "" },
      { self: "", type: 'guess', demo: 'arr', tag: 'как думаете', section: 'Массив', title: "Как думаете: <em>а у массива?</em>", lead: "Скобки теперь квадратные. Сначала свой вариант, потом ответ.", minutes: 2, notes: "" },
      { self: "", focus: [[1, 6], [8, 9], [11, 15]], id: 'arr', type: 'theory', tag: 'массив', section: 'Массив', title: 'Деструктуризация <em>массива</em>', lead: 'У массива нет имён — значения берутся по порядку.', minutes: 3,
        code: 'const colors = ["красный", "зелёный", "синий"];\n\nconst [first, second] = colors;\nconsole.log(first, second);    // красный зелёный\nconst [, , third] = colors;    // пропустили два\nconsole.log(third);            // синий\n\nconst [head, ...tail] = colors;\nconsole.log(head, tail.length); // красный 2\n\n// обмен значениями\nlet a = "чай";\nlet b = "кофе";\n[a, b] = [b, a];\nconsole.log(a, b);             // кофе чай',
        items: [['По порядку', '`[first, second] = colors` — первая берёт `[0]`, вторая — `[1]`. `[, , third]` — пропустили два.', 'array destructuring — распаковка массива'], ['Остаток', '`[head, ...tail]` — первый элемент в `head`, все остальные массивом в `tail`.', 'rest — остаток'], ['Поменять местами', '`[a, b] = [b, a]` — `a` и `b` обменялись значениями одной строкой.', 'swap — обмен']],
        notes: "" },
      { self: "", type: 'unpack', tag: 'распаковка', section: 'Массив', title: 'Распаковка — <em>наглядно</em>', lead: 'Нажмите на строку слева — справа видно, какое значение в какую переменную попало.', minutes: 2, notes: "" },
      { self: "", type: 'try', tag: 'пропуски', section: 'Массив', title: "Заполните пропуски: <em>пьедестал</em>", lead: 'Скажите, что вписать вместо каждого ___ и что выведет консоль. Потом откроем решение.', minutes: 2,
        code: "const top = [\"Айдай\", \"Эмир\", \"Бек\", \"Нур\"];", task: "Первое место положите в `gold`, второе — в `silver`, всех остальных соберите в массив `others`. Выведите `gold`, `silver` и сколько человек в `others`.",
        how: "const [___, ___, ...___] = top;\nconsole.log(gold, silver, others.length);", answer: "", expect: ["Айдай Эмир 2"], lines: [["[gold, silver, …] = top", "массив разбирается по порядку: `gold` — первый, `silver` — второй."], ["...others", "собирает всех остальных в новый массив: `[\"Бек\", \"Нур\"]`."], ["others.length", "сколько человек в остатке → 2."]], notes: "" },
      { self: "", focus: [[1, 12], [14, 16], [16, 16]], id: 'params', type: 'theory', tag: 'параметры', section: 'Параметры', title: 'Распаковка <em>в параметрах</em>', lead: 'Функция может сразу достать нужное из объекта, который ей передали.', minutes: 3,
        code: 'const order = { client: "Айдай", total: 410, items: 2 };\n\n// раньше\nfunction oldLabel(o) {\n  return o.client + ": " + o.total;\n}\n\n// теперь — распаковка прямо в скобках\nfunction label({ client, total }) {\n  return client + ": " + total;\n}\nconsole.log(label(order));   // Айдай: 410\n\n// и в методах массива\nconst orders = [order, { client: "Эмир", total: 250, items: 1 }];\nconsole.log(orders.map(({ client }) => client).join(", ")); // Айдай, Эмир',
        items: [['Прямо в скобках функции', '`function label({ client, total })` — функция получает объект и сразу достаёт из него `client` и `total`. Писать `o.client` не нужно.', 'parameter destructuring — распаковка параметра'], ['В методах массива', '`orders.map(({ client }) => client)` — из каждого заказа достаём только `client`.', 'callback — функция внутри метода'], ['Круглые скобки', 'Стрелка распаковывает объект — параметр обязательно в круглых скобках: `({ client }) =>`. Без них SyntaxError.']],
        notes: "" },
      { self: "", type: 'try', tag: 'пропуски', section: 'Параметры', title: "Заполните пропуски: <em>названия</em>", lead: 'Скажите, что вписать вместо каждого ___ и что выведет консоль. Потом откроем решение.', minutes: 2,
        code: "const cart = [\n  { title: \"Чай\", price: 180 },\n  { title: \"Плов\", price: 250 },\n];", task: "Через `map` получите массив названий: в скобках стрелки сразу достаньте `title`. Выведите названия через `\", \"`.",
        how: "const titles = cart.map(({ ___ }) => ___);\nconsole.log(titles.join(\", \"));", answer: "", expect: ["Чай, Плов"], lines: [["cart.map(…)", "проходит по каждому товару и собирает новый массив."], ["({ title }) => title", "в скобках стрелки сразу достаём `title` из товара и возвращаем его."], ["titles.join(\", \")", "склеивает названия в строку → «Чай, Плов»."]], notes: "" },
      { self: "", type: 'guess', demo: 'dots', tag: 'как думаете', section: 'Три точки', title: "Как думаете: <em>что делают три точки?</em>", lead: "Три точки вы видели в уроке 13. Сначала свой вариант, потом ответ.", minutes: 2, notes: "" },
      { self: "", focus: [[1, 6], [8, 13], null], id: 'dots', type: 'theory', tag: 'три точки', section: 'Три точки', title: 'Три точки — <em>две роли</em>', lead: 'Одни и те же три точки работают наоборот: справа от = высыпают, слева от = собирают.', minutes: 3,
        code: '// SPREAD — высыпать\nconst fruits = ["яблоко", "груша"];\nconst veggies = ["морковь"];\nconst all = [...fruits, ...veggies];\nconsole.log(all.length);                   // 3\nconsole.log(Math.max(...[180, 250, 220]));  // 250\n\n// REST — собрать\nconst [first, ...others] = all;\nconsole.log(others.join(", "));            // груша, морковь\nconst product = { id: 7, title: "Чай", price: 180 };\nconst { id, ...data } = product;\nconsole.log(Object.keys(data).join(", ")); // title, price',
        items: [['Spread — высыпать', '`...` достаёт всё из массива по одному. `[...fruits, ...veggies]` — два массива высыпали в один.', 'spread — развернуть'], ['Rest — собрать', '`...` складывает всё оставшееся в новый массив или объект. `[first, ...others]` — первый отдельно, остальные в `others`.', 'rest — остаток'], ['Как отличить', 'Точки слева от `=` собирают — это rest. Точки справа от `=` или в вызове `f(...)` высыпают — это spread.']],
        notes: "" },
      { self: "", type: 'run', demo: 'rest', tag: 'по шагам', section: 'Три точки', title: 'rest и spread <em>в функциях</em>', lead: 'В скобках функции три точки собирают аргументы, а в вызове — высыпают массив.', minutes: 3, notes: "" },
      { self: "", type: 'memory', demo: 'update', tag: 'память', section: 'Три точки', title: 'Новые объекты в <em>памяти</em>', lead: 'Rest и spread не меняют старый объект — они создают новые.', minutes: 1, notes: "" },
      { self: "", type: 'quiz', vote: true, tag: 'проверка', section: 'Три точки', title: 'Где <em>rest</em>?', lead: 'В этом коде три точки стоят в двух местах.', minutes: 2,
        code: 'function f(first, ...others) {\n  return others.length;\n}\nconsole.log(f(...[1, 2, 3, 4]));', question: 'Что выведется?', choices: ['4', '3', '1', 'undefined'], correct: -1,
        explain: "", notes: "" },
      { self: "", type: 'try', tag: 'пропуски', section: 'Три точки', title: "Заполните пропуски: <em>склеить и найти</em>", lead: 'Скажите, что вписать вместо каждого ___ и что выведет консоль. Потом откроем решение.', minutes: 2,
        code: "const a = [3, 8];\nconst b = [5, 1];", task: "Склейте `a` и `b` в один массив `all` через spread. Выведите длину `all` и самое большое число в нём через `Math.max`.",
        how: "const all = [...___, ...___];\nconsole.log(all.length, Math.max(...___));", answer: "", expect: ["4 8"], lines: [["[...a, ...b]", "высыпает оба массива в один новый: `[3, 8, 5, 1]`."], ["all.length", "в новом массиве 4 элемента."], ["Math.max(...all)", "высыпает массив в `Math.max(3, 8, 5, 1)` → 8."]], notes: "" },
      { self: "", type: 'bugs', tag: 'отладка', section: 'Ошибки', title: 'Почему <em>не так</em>?', lead: 'Сначала группа объясняет причину. Потом откройте исправление.', minutes: 4, notes: "" },
      { self: "", type: 'practice', practice: 'joint', tag: 'вместе', section: 'Практика', title: 'Вместе: <em>карточка заказа</em>', lead: 'Пишет преподаватель, вы подсказываете: что писать в каждом шаге и что выведет консоль.', minutes: 15, notes: "" },
      { self: "", type: 'end', section: 'Итог', minutes: 5, notes: "" },
      { self: "", type: 'summary', part: 'concepts', tag: 'шпаргалка', section: 'Итог', title: 'Шпаргалка: <em>главное</em>', lead: 'Весь урок на одном экране.', minutes: 1, notes: "" },
      { self: "", type: 'practice', practice: 'solo', tag: 'пропуски', section: 'Практика', title: 'Самостоятельно: <em>профиль игрока</em>', lead: 'Профиль игрока: ник, уровень, характеристики и инвентарь — достаём распаковкой.', minutes: 20, notes: "" },
    ],

    bugs: [
      { title: 'Название — undefined', problem: 'Хотели достать из объекта название «Чай», а вывелось undefined.', ask: 'Есть ли в объекте ключ `title`?', task: 'Достать название «Чай».', got: 'undefined.', bad: 'const { title } = { name: "Чай" };\nconsole.log(title);\n// undefined', good: "", why: "" },
      { title: 'Оба undefined', problem: 'Хотели достать из массива «a» и «b», а вывелось undefined undefined.', ask: 'Какие скобки нужны, чтобы распаковать массив?', task: 'Достать «a» и «b».', got: 'undefined undefined.', bad: 'const { first, second } = ["a", "b"];\nconsole.log(first, second); // undefined undefined', good: "", why: "" },
      { title: 'Код не запускается', problem: 'Хотели отделить последний элемент от остальных, а код не запустился: SyntaxError.', ask: 'Может ли что-то стоять после `...rest`?', task: 'Отделить последний элемент от остальных.', got: 'SyntaxError.', bad: 'const arr = [1, 2, 3, 4];\nconst [...rest, last] = arr;\n// SyntaxError', good: "", lint: { allow: ['rest', 'last'] }, why: "" },
      { title: 'Код не запускается', problem: 'Хотели массив цен из корзины, а код не запустился: SyntaxError.', ask: 'Чего не хватает вокруг `{ price }`?', task: 'Массив цен из корзины.', got: 'SyntaxError.', bad: 'const cart = [{ price: 180 }, { price: 250 }];\ncart.map({ price } => price);\n// SyntaxError', good: "", lint: { allow: ['price'] }, why: "" },
      { title: 'Максимум — NaN', problem: 'Хотели найти наибольшее число — 9, а получили NaN.', ask: 'Понимает ли `Math.max` массив?', task: 'Наибольшее число: 9.', got: 'NaN.', bad: 'console.log(Math.max([3, 9, 4])); // NaN', good: "", why: "" },
      { title: 'Код не запускается', problem: 'Хотели достать имена пользователя и админа, а код не запустился: already declared.', ask: 'Сколько раз создаётся переменная `name`?', task: 'Имена пользователя и админа.', got: 'SyntaxError: already declared.', bad: 'const user = { name: "Айдай" };\nconst admin = { name: "Эмир" };\nconst { name } = user;\nconst { name } = admin;\n// SyntaxError: already declared', good: "", why: "" },
    ],

    practice: {
      joint: {
        title: 'Карточка заказа', files: 'index.html · script.js',
        tasks: [
          ['Клиент и сумма', '{ client, total } = order', 'достать по именам'],
          ['Номер', '{ id: orderId }', 'другое имя'],
          ['Статус', '{ status = "новый" }', 'запасное значение'],
          ['Блюда', '[main, drink] = items', 'массив по порядку'],
          ['Остальное', '{ id, ...info }', 'rest: остаток'],
          ['Подпись', 'function label({ … })', 'распаковка в скобках'],
          ['Сумма чеков', 'function sum(...prices)', 'rest: все аргументы'],
          ['Самое дорогое', 'Math.max(...prices)', 'spread в вызове'],
        ],
      },
      solo: {
        title: 'Профиль игрока', files: 'index.html · script.js',
        tasks: [
          ['Ник и уровень', '{ nick, level } = player', 'по именам'],
          ['Характеристики', '{ hp, mana } = player.stats', 'из вложенного объекта'],
          ['Гильдия', '{ guild = "без гильдии" }', 'запасное значение'],
          ['Инвентарь', '[weapon, ...bag]', 'первый + остальные'],
          ['Имя игрока', '{ nick: playerName }', 'другое имя'],
          ['Подпись', 'function info({ … })', 'в скобках функции'],
          ['Обмен', '[left, right] = [right, left]', 'поменять местами'],
          ['Урон', 'function totalDamage(...hits)', 'rest: все аргументы'],
        ],
      },
    },

    glossary: [
      ['Распаковка (деструктуризация)', 'destructuring', '«деструктуризация»', 'const { a } = obj'],
      ['Распаковка массива', 'array destructuring', '«распаковка массива»', 'const [x, y] = arr'],
      ['Другое имя переменной', 'alias', '«алиас»', '{ name: userName }'],
      ['Значение по умолчанию', 'default value', '«дефолт»', '{ phone = "нет" }'],
      ['Пропустить элемент', 'skip', '«пропуск»', '[, second]'],
      ['Остаток', 'rest', '«рест»', '[first, ...rest]'],
      ['Все аргументы в массив', 'rest parameters', '«рест-параметры»', 'function f(...args)'],
      ['Высыпать массив или объект', 'spread', '«спред»', '[...a, ...b]'],
      ['Высыпать в аргументы', 'spread in call', '«спред в вызове»', 'Math.max(...arr)'],
      ['Поменять местами', 'swap', '«своп»', '[a, b] = [b, a]'],
      ['Распаковка в скобках функции', 'parameter destructuring', '«распаковка параметра»', 'f({ a, b })'],
      ['Аргументы', 'arguments', '«аргументы»', 'sum(1, 2, 3)'],
    ],

    summary: [
      ['Объект', '{ } — по именам', ['`const { a, b } = obj` — переменные с именами ключей.', '`{ a: x }` — положить значение `a` в переменную `x`.', '`{ a = 1 }` — запасное значение, если `a` нет.']],
      ['Массив', '[ ] — по порядку', ['`const [x, y] = arr` — это `arr[0]` и `arr[1]`.', '`[, y]` — пропустить первый элемент.', '`[a, b] = [b, a]` — поменять местами.']],
      ['Rest — собрать', '...rest', ['`[first, ...rest]` — остальные элементы массива.', '`{ id, ...data }` — остальные свойства объекта.', 'Пишется только последним.']],
      ['Rest в функции', '...args', ['`function sum(...nums)` — все аргументы в массив `nums`.', 'Аргументов может быть сколько угодно.', 'Без аргументов `nums` = `[]`.']],
      ['Spread — высыпать', '...spread', ['`[...a, ...b]` — склеить два массива.', '`{ ...obj, key: x }` — копия с изменением.', '`f(...arr)` — массив в отдельные аргументы.']],
      ['В скобках функции', 'f({ a })', ['`function f({ title, price })` — достать сразу.', '`.map(({ price }) => price)` — скобки обязательны.', 'Так часто пишут в React.']],
    ],
    exceptions: [
      'Имя в `{ }` — это имя ключа. Ключа нет — будет `undefined`.',
      'Объект — `{ }` и имена ключей. Массив — `[ ]` и порядок.',
      '`...rest` пишется только последним.',
      'Запасное значение срабатывает, только если там `undefined`. При `null` или `0` — нет.',
      'Стрелка с распаковкой — в круглых скобках: `({ price }) =>`.',
      '`Math.max([1, 2])` → `NaN`. Нужно высыпать: `Math.max(...[1, 2])`.',
      '`const { name }` создаёт переменную — второй раз то же имя нельзя.',
      'Слева от `=` три точки собирают (rest), справа — высыпают (spread).',
      'Распаковать `undefined` нельзя: `const { a } = undefined` → TypeError.',
      'Копия через `...` новая только снаружи: объекты внутри остаются общими (урок 13).',
    ],
  };
})();
