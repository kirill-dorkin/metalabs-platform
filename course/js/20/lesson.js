/* JavaScript #20. Деструктуризация, spread и rest */
(() => {
  const USER = [['name', '"Айдай"'], ['age', '15'], ['city', '"Ош"']];
  const COLORS = [['0', '"красный"'], ['1', '"зелёный"'], ['2', '"синий"']];
  const PATTERNS = [
    { code: 'const { name, age } = user;', src: 'user', take: [['name', 'name', '"Айдай"'], ['age', 'age', '15']], note: 'Имена переменных = имена ключей. Порядок не важен.', term: 'object destructuring — деструктуризация объекта' },
    { code: 'const { name: userName } = user;', src: 'user', take: [['name', 'userName', '"Айдай"']], note: '`ключ: новоеИмя` — берём `name`, но кладём в переменную `userName`.', term: 'rename — переименование' },
    { code: 'const { phone = "нет" } = user;', src: 'user', take: [[null, 'phone', '"нет"', 'default']], note: 'Ключа `phone` нет → взяли значение по умолчанию. Без него было бы `undefined`.', term: 'default value — значение по умолчанию' },
    { code: 'const { name, ...rest } = user;', src: 'user', take: [['name', 'name', '"Айдай"'], ['age', 'rest', '{ age: 15, city: "Ош" }', 'rest'], ['city', 'rest', '', 'rest']], note: '`...rest` собирает ВСЁ остальное в новый объект.', term: 'rest — остаток' },
    { code: 'const [first, second] = colors;', src: 'colors', take: [['0', 'first', '"красный"'], ['1', 'second', '"зелёный"']], note: 'У массива — квадратные скобки и ПОРЯДОК: первая переменная ← элемент 0.', term: 'array destructuring — деструктуризация массива' },
    { code: 'const [, , last] = colors;', src: 'colors', take: [['2', 'last', '"синий"']], note: 'Пропуск — пустое место между запятыми.', term: 'skip — пропуск' },
    { code: 'const [head, ...tail] = colors;', src: 'colors', take: [['0', 'head', '"красный"'], ['1', 'tail', '["зелёный", "синий"]', 'rest'], ['2', 'tail', '', 'rest']], note: 'Первый — в `head`, остальные — новым массивом в `tail`.', term: 'rest element — остаток массива' },
  ];
  const PAL = ['#7956f7', '#1f9fd0', '#2caf8b', '#e0892c'];

  window.LESSON = {
    track: 'js', n: 20, title: 'Деструктуризация, spread и rest', standard: 2,
    methods: ['деструктуризация', '...spread', '...rest', 'по умолчанию'],
    materials: {
      joint: { title: 'Вместе: карточка заказа', files: ['script.js', 'index.html'] },
      solo: { title: 'Самостоятельно: профиль игрока', files: ['script.js', 'index.html'] },
      homework: { title: 'Домашнее задание: рефакторинг корзины', files: ['script.js', 'index.html'] },
    },
    platform: {
      homework: `«Рефакторинг корзины»

Переписываем код корзины современным синтаксисом: достаём данные деструктуризацией, считаем суммы через map и reduce с распакованными параметрами, пишем функции с ...rest и обновляем корзину без мутаций.

Как делать:
1. Скачайте homework.zip и распакуйте.
2. Откройте папку в VS Code, а index.html — в браузере. Консоль: F12 → Console.
3. В script.js только задание в комментариях. Код пишите под каждым шагом.
4. После каждого шага: Ctrl+S → F5 → сверьте вывод с «Проверкой».

Что нужно сделать (10 шагов):
• деструктуризация объекта: переименование и значение по умолчанию;
• деструктуризация массива с ...rest;
• распаковка в параметрах forEach, map, reduce и своей функции;
• функция с ...rest-параметром и вызов со ...spread;
• обновление корзины без изменения исходного массива.

В конце файла письменно ответьте на 3 вопроса.
Если что-то забыли — презентация урока или шпаргалка SUMMARY.md в архиве.`,
    },

    cover: {
      h1: 'Распаковать<br><span>одной строкой</span>',
      sub: 'Деструктуризация достаёт значения из объектов и массивов в переменные. Три точки — то высыпают (spread), то собирают (rest).',
      pills: ['{ name, age } = user', '[a, b] = arr', 'name: alias', '= default', '...rest', '...spread'],
      console: [['const { name } = user', '"Айдай"', 'string'], ['const [first] = colors', '"красный"', 'string'], ['Math.max(...[3, 9, 4])', '9', 'number'], ['sum(1, 2, 3)', '6', 'number']],
      input: 'const { name, ...rest } = user;',
      caption: 'синтаксис',
    },
    end: {
      h1: 'Меньше точек —<br><em>больше смысла.</em>',
      p: 'Деструктуризация достаёт нужное из объекта или массива сразу в переменные: с переименованием и значением по умолчанию. ...spread высыпает массив или объект, ...rest собирает остаток. Так написан почти весь код React.',
      tags: ['const { a, b } = obj', 'const [x, y] = arr', '{ a: alias }', '{ a = 1 }', 'function f(...args)', 'f(...arr)'],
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
          { line: 1, label: 'Объект в памяти, `user` — стрелка к нему.', vars: [['user', { ref: 1 }, 'new']], heap: [{ id: 1, props: [['name', '"Айдай"'], ['age', '15']], fresh: true }] },
          { line: 3, label: '`name` — обычная строка (копия значения). `...info` — НОВЫЙ объект с остальными свойствами.', term: 'rest — собрать остаток', vars: [['user', { ref: 1 }], ['name', '"Айдай"', 'new'], ['info', { ref: 2 }, 'new']], heap: [{ id: 1, props: [['name', '"Айдай"'], ['age', '15']] }, { id: 2, props: [['age', '15']], fresh: true }] },
          { line: 5, label: '`{ ...user }` — spread: высыпали все свойства в новую коробку, `age: 16` перезаписал.', term: 'spread — высыпать', vars: [['user', { ref: 1 }], ['name', '"Айдай"'], ['info', { ref: 2 }], ['updated', { ref: 3 }, 'new']], heap: [{ id: 1, props: [['name', '"Айдай"'], ['age', '15']] }, { id: 2, props: [['age', '15']] }, { id: 3, props: [['name', '"Айдай"'], ['age', '16', 'changed']], fresh: true }] },
          { line: 7, label: 'Три объекта, оригинал не тронут. Слева от `=` три точки СОБИРАЮТ, справа — ВЫСЫПАЮТ.', vars: [['user', { ref: 1 }], ['name', '"Айдай"'], ['info', { ref: 2 }], ['updated', { ref: 3 }]], heap: [{ id: 1, props: [['name', '"Айдай"'], ['age', '15']] }, { id: 2, props: [['age', '15']] }, { id: 3, props: [['name', '"Айдай"'], ['age', '16']] }], logs: ['Айдай 15 16'] },
        ],
      },
    },

    run: {
      rest: {
        code: 'function sum(...nums) {\n  return nums.reduce((s, n) => s + n, 0);\n}\n\nconsole.log(sum(1, 2));\nconsole.log(sum(5, 10, 15));\n\nconst prices = [180, 250, 220];\nconsole.log(Math.max(...prices));',
        steps: [
          { line: 1, vars: [], logs: [], label: '`...nums` в параметрах — rest: соберёт ВСЕ аргументы в массив.', term: 'rest parameters — остаточные параметры' },
          { line: [5, 2], vars: [['nums', '[1, 2]', 'array', 'new']], logs: [], label: 'Вызвали с двумя аргументами — `nums` = `[1, 2]`.' },
          { line: 5, vars: [['nums', '[1, 2]', 'array']], logs: [['3', 'number']], label: 'Сумма — 3.' },
          { line: [6, 2], vars: [['nums', '[5, 10, 15]', 'array', 'changed']], logs: [['3', 'number']], label: 'Три аргумента — массив из трёх. Функции всё равно сколько.' },
          { line: 6, vars: [['nums', '[5, 10, 15]', 'array']], logs: [['3', 'number'], ['30', 'number']], label: 'Сумма — 30.' },
          { line: 8, vars: [['prices', '[180, 250, 220]', 'array', 'new']], logs: [['3', 'number'], ['30', 'number']], label: '`Math.max` ждёт числа через запятую, а не массив.' },
          { line: 9, vars: [['prices', '[180, 250, 220]', 'array']], logs: [['3', 'number'], ['30', 'number'], ['250', 'number']], label: '`...prices` в вызове — spread: высыпали массив в аргументы → `Math.max(180, 250, 220)`.', term: 'spread in call — spread в вызове' },
        ],
      },
    },

    guess: {
      main: {
        prompt: 'что в переменной?', cols: 2,
        // каждая карточка: два понятных шага кода и свой вопрос — про какую переменную спрашиваем
        items: [
          ['const user = { name: "Айдай" };\nconst { name } = user;', '"Айдай"', 'string', 'Чему равно `name`?'],
          ['const user = { name: "Айдай" };\nconst { city } = user;', 'undefined — ключа нет', 'undefined', 'Чему равно `city`?'],
          ['const user = { name: "Айдай" };\nconst { name: n } = user;', '"Айдай"', 'string', 'Чему равно `n`?'],
          ['const colors = ["красный"];\nconst [a, b] = colors;', 'undefined — второго нет', 'undefined', 'Чему равно `b`?'],
          ['const user = {};\nconst { city = "Ош" } = user;', '"Ош" — по умолчанию', 'string', 'Чему равно `city`?'],
          ['const drinks = ["чай", "кофе"];\nconst [, second] = drinks;', '"кофе"', 'string', 'Чему равно `second`?'],
          ['const nums = [1, 2, 3];\nconst [first, ...rest] = nums;', '[2, 3]', 'array', 'Чему равно `rest`?'],
          ['const nums = [4, 9, 2];\nconst max = Math.max(...nums);', '9', 'number', 'Чему равно `max`?'],
        ],
      },
    },

    slides: [
      { self: "Сегодня — деструктуризация, spread и rest. Принципиально нового здесь нет: всё это можно было сделать и раньше, только длиннее. Но без этой записи невозможно читать код на React и Node — она там на каждой строке.\n\nПлан: как достать свойства из объекта и элементы из массива одной строкой, распаковка в параметрах функции, три точки в двух ролях. В конце — две практики и тест.", type: 'cover', section: 'Начало', minutes: 1, notes: 'Урок 20. Ничего принципиально нового — только короче и современнее. Но без этого синтаксиса невозможно читать код React и Node. План: 5 — разминка, 40 — теория с распаковкой, 25 — вместе, 15 — сами, 5 — шпаргалка.' },
      { self: "Разминка по уроку 13: `{ ...user, age: 16 }` — spread высыпает все свойства `user` в новый объект, а `age: 16` перезаписывает возраст только в копии. Оригинал остаётся с 15.\n\nСегодня — обратная операция: не собирать объект, а доставать из него.", type: 'quiz', tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>spread</em>', lead: 'Урок 13: копии.', minutes: 2,
        code: 'const user = { name: "Айдай", age: 15 };\nconst copy = { ...user, age: 16 };\nconsole.log(user.age, copy.age);', question: 'Что выведется?', choices: ['15 15', '16 16', '15 16', 'undefined 16'], correct: 2,
        explain: 'Spread сделал новый объект, `age: 16` — только в копии. Оригинал 15. Сегодня — обратная операция: доставать из объекта.', notes: '' },
      { self: "Деструктуризация объекта — достать несколько свойств в переменные одной строкой.\n\n`const { name, age } = user` создаёт переменные `name` и `age` со значениями из одноимённых ключей. Фигурные скобки слева от `=` — это не новый объект, а шаблон: «что достать».\n\nДругое имя переменной — через двоеточие: `{ name: userName }`, ключ слева, новое имя справа. Значение по умолчанию — через `=`: `{ phone = \"нет\" }` сработает, если ключа нет.", focus: [[1, 9], [11, 13], [12, 13]], type: 'theory', tag: 'объект', section: 'Объект', title: 'Деструктуризация <em>объекта</em>', lead: 'Достаём несколько свойств сразу в переменные.', minutes: 3,
        code: 'const user = { name: "Айдай", age: 15, city: "Ош" };\n\n// раньше — по одному свойству\nconst name1 = user.name;\nconst age1 = user.age;\n\n// теперь — одной строкой\nconst { name, age } = user;\nconsole.log(name, age);          // Айдай 15\n\nconst { name: userName } = user; // переименовать\nconst { phone = "нет" } = user;  // по умолчанию\nconsole.log(userName, phone);    // Айдай нет',
        items: [['Достать по имени', '`const { name, age } = user` — достали из `user` два свойства в переменные с теми же именами.', 'destructuring — распаковка'], ['Другое имя', '`{ name: userName }` — ключ `name`, а переменная — `userName`.', 'alias — другое имя'], ['Если ключа нет', '`{ phone = "нет" }` — ключа `phone` нет, поэтому `phone` = `"нет"`.', 'default value — значение по умолчанию']],
        notes: 'Подчеркните: фигурные скобки СЛЕВА от = — это не объект, а шаблон распаковки.' },
      { self: "Здесь можно посмотреть, что куда попадает. Выбирайте шаблоны по очереди и до нажатия угадывайте: что окажется в каждой переменной?", type: 'unpack', tag: 'распаковка', section: 'Объект', title: 'Распаковка — <em>наглядно</em>', lead: 'Выберите шаблон — смотрите, что куда попадёт.', minutes: 5, notes: 'Пройдите все 7 шаблонов. Перед кликом спрашивайте: «что будет в переменной?»' },
      { self: "У массива нет имён у элементов, поэтому распаковка идёт по порядку и в квадратных скобках.\n\n`const [first, second] = colors` — первая переменная получает `[0]`, вторая — `[1]`; имена можно давать любые. Пропустить элемент — оставить пустое место через запятую: `[, , third]`.\n\n`[head, ...tail]` — первый элемент в `head`, а все остальные собираются в новый массив `tail`. Три точки здесь можно поставить только последними.\n\nПриятный бонус: поменять две переменные местами можно одной строкой — `[a, b] = [b, a]`.", focus: [[1, 6], [8, 9], [11, 15]], type: 'theory', tag: 'массив', section: 'Массив', title: 'Деструктуризация <em>массива</em>', lead: 'Квадратные скобки и порядок вместо имён.', minutes: 3,
        code: 'const colors = ["красный", "зелёный", "синий"];\n\nconst [first, second] = colors;\nconsole.log(first, second);    // красный зелёный\nconst [, , third] = colors;    // пропустили два\nconsole.log(third);            // синий\n\nconst [head, ...tail] = colors;\nconsole.log(head, tail.length); // красный 2\n\n// обмен значениями\nlet a = "чай";\nlet b = "кофе";\n[a, b] = [b, a];\nconsole.log(a, b);             // кофе чай',
        items: [['По порядку', '`[first, second] = colors` — первая переменная берёт `[0]`, вторая — `[1]`. `[, , third]` — пропуск.', 'array destructuring — распаковка массива'], ['Остаток', '`[head, ...tail]` — первый в `head`, остальные массивом в `tail`.', 'rest — остаток'], ['Поменять местами', '`[a, b] = [b, a]` — `a` и `b` обменялись значениями одной строкой.', 'swap — обмен']],
        notes: 'В React: const [count, setCount] = useState(0) — это деструктуризация массива. Ученики увидят её через месяц.' },
      { self: "Распаковывать можно прямо в скобках функции. Функция получает объект, но сразу берёт из него нужные свойства: `function label({ client, total })`.\n\nСравните с вариантом «раньше»: там приходилось писать `o.client` и `o.total`.\n\nТо же самое в методах массивов: `orders.map(({ client }) => client)`. В стрелке с распаковкой круглые скобки вокруг параметра обязательны.", focus: [[1, 12], [14, 16], [16, 16]], type: 'theory', tag: 'параметры', section: 'Параметры', title: 'Распаковка <em>в параметрах</em>', lead: 'Функция сразу берёт из объекта то, что нужно.', minutes: 3,
        code: 'const order = { client: "Айдай", total: 410, items: 2 };\n\n// раньше\nfunction oldLabel(o) {\n  return o.client + ": " + o.total;\n}\n\n// теперь — распаковка прямо в скобках\nfunction label({ client, total }) {\n  return client + ": " + total;\n}\nconsole.log(label(order));   // Айдай: 410\n\n// и в методах массива\nconst orders = [order, { client: "Эмир", total: 250, items: 1 }];\nconsole.log(orders.map(({ client }) => client).join(", ")); // Айдай, Эмир',
        items: [['Прямо в скобках функции', '`function label({ client, total })` — функция получает объект и сразу достаёт из него `client` и `total`. Писать `o.client` не нужно.', 'parameter destructuring — распаковка параметра'], ['В методах массива', '`orders.map(({ client }) => client)` — из каждого заказа достаём только `client`.', 'callback — функция внутри метода'], ['Круглые скобки', 'Стрелка распаковывает объект — параметр обязательно в круглых скобках: `({ client }) =>`. Без них SyntaxError.']],
        notes: 'Так пишут пропсы в React-компонентах: function Card({ title, price }) { … }.' },
      { self: "Три точки `...` выглядят одинаково, но делают противоположное.\n\nSpread — высыпать: массив или объект превращается в отдельные значения. Так склеивают массивы `[...fruits, ...veggies]`, делают копии и передают массив туда, где ждут числа через запятую: `Math.max(...[180, 250, 220])`.\n\nRest — собрать: отдельные значения собираются в массив или объект. Так забирают «всё остальное» при распаковке: `[first, ...others]`, `{ id, ...data }`.\n\nКак отличить: в шаблоне слева от `=` или в параметрах функции — rest, в значении или в вызове — spread.", focus: [[1, 6], [8, 13], null], type: 'theory', tag: 'три точки', section: 'Spread и rest', title: 'Три точки — <em>две роли</em>', lead: 'Справа или в вызове — высыпают. Слева или в параметрах — собирают.', minutes: 3,
        code: '// SPREAD — высыпать\nconst fruits = ["яблоко", "груша"];\nconst veggies = ["морковь"];\nconst all = [...fruits, ...veggies];\nconsole.log(all.length);                   // 3\nconsole.log(Math.max(...[180, 250, 220]));  // 250\n\n// REST — собрать\nconst [first, ...others] = all;\nconsole.log(others.join(", "));            // груша, морковь\nconst product = { id: 7, title: "Чай", price: 180 };\nconst { id, ...data } = product;\nconsole.log(Object.keys(data).join(", ")); // title, price',
        items: [['Spread — высыпать', '`...` достаёт всё из массива по одному. `[...fruits, ...veggies]` — два массива высыпали в один.', 'spread — развернуть'], ['Rest — собрать', '`...` складывает всё оставшееся в новый массив или объект. `[first, ...others]` — первый отдельно, остальные в `others`.', 'rest — остаток'], ['Как отличить', 'Точки слева от `=` собирают — это rest. Точки справа от `=` или в вызове `f(...)` высыпают — это spread.']],
        notes: 'Мнемоника: spread — ВЫсыпать коробку, rest — СОбрать в коробку.' },
      { self: "Rest и spread в функциях по шагам.\n\n`function sum(...nums)` — три точки в параметрах собирают все аргументы в массив `nums`. Неважно, сколько аргументов передали: два или три.\n\n`Math.max(...prices)` — наоборот: три точки в вызове высыпают массив в отдельные числа. Сам `Math.max` с массивом не работает и выдаёт `NaN`.", type: 'run', demo: 'rest', tag: 'по шагам', section: 'Spread и rest', title: 'rest и spread <em>в функциях</em>', lead: 'Собрали аргументы — высыпали массив.', minutes: 3, notes: 'Спросите: «а если вызвать sum() без аргументов?» → nums = [], сумма 0.' },
      { self: "Что происходит в памяти. `name` — обычная строка, её значение просто скопировалось в переменную.\n\n`...info` при распаковке создаёт новый объект с оставшимися свойствами. `{ ...user, age: 16 }` — тоже новый объект. Исходный `user` при этом не меняется.", type: 'memory', demo: 'update', tag: 'память', section: 'Spread и rest', title: 'Новые объекты в <em>памяти</em>', lead: 'rest и spread создают новые коробки.', minutes: 3, notes: 'name — примитив, скопировался. info и updated — новые объекты.' },
      { self: "Проверьте себя: три точки стоят и в вызове функции, и в её параметрах. Где здесь spread, а где rest? Что окажется в `first` и в `others`?", type: 'quiz', tag: 'проверка', section: 'Spread и rest', title: 'Где <em>rest</em>?', lead: 'Три точки в двух местах.', minutes: 2,
        code: 'function f(first, ...others) {\n  return others.length;\n}\nconsole.log(f(...[1, 2, 3, 4]));', question: 'Что выведется?', choices: ['4', '3', '1', 'undefined'], correct: 1,
        explain: 'В вызове `...` — spread: f(1, 2, 3, 4). В параметрах `...others` — rest: first = 1, others = [2, 3, 4] → 3.', notes: '' },
      { self: "Закрепление: в каждой карточке два шага кода и вопрос — чему равна одна переменная. Ответьте сами и только потом откройте карточку.\n\nКоварные: ключа нет — `undefined`; в массиве один элемент, а переменных две — вторая получит `undefined`.", type: 'guess', tag: 'игра', section: 'Закрепление', title: 'Что в <em>переменной</em>?', lead: 'Ученик отвечает — кликните по карточке.', minutes: 4, notes: 'Коварные: нет ключа → undefined; [a, b] = ["красный"] → b undefined.' },
      { self: "Шесть типичных ошибок с распаковкой. Прочитайте, что хотели и что получилось, и ответьте на вопрос до того, как откроете исправление.", type: 'bugs', tag: 'отладка', section: 'Ошибки', title: 'Почему <em>не так</em>?', lead: 'Сначала группа объясняет причину. Потом откройте исправление.', minutes: 4, notes: 'Требуйте называть причину словами.' },
      { self: "В классе эту практику делают вместе с преподавателем. Сделайте её сами.\n\nСкачайте ZIP, распакуйте и откройте папку в VS Code, а `index.html` — в браузере. Консоль: F12 → Console. В `script.js` есть только задание в комментариях: код пишите под каждым шагом.\n\nПосле каждого шага: Ctrl+S → F5 → сравните вывод в консоли со строкой «Проверка». Не совпало — перечитайте шаг и слайды урока.", type: 'practice', practice: 'joint', tag: 'вместе', section: 'Практика', title: 'Вместе: <em>карточка заказа</em>', lead: 'Каркас готов, в script.js — ТЗ. Распаковываем заказ всеми способами.', minutes: 25, notes: 'Сценарий — teacher/JOINT-GUIDE.md.' },
      { self: "Самостоятельная практика: профиль игрока — ник, уровень, характеристики и инвентарь, всё достаём распаковкой. Перед каждым шагом спросите себя: фигурные скобки или квадратные и почему?\n\nПосле каждого шага сравнивайте вывод в консоли со строкой «Проверка».", type: 'practice', practice: 'solo', tag: 'сами', section: 'Практика', title: 'Самостоятельно: <em>профиль игрока</em>', lead: 'Ник, уровень, статы и инвентарь — распаковкой.', minutes: 15, notes: 'Спрашивайте: «фигурные или квадратные? почему?»' },
      { self: "Словарь урока: как эти вещи называют по-английски — в документации, в сообщениях об ошибках и в работе.", type: 'glossary', tag: 'словарь', section: 'Итог', title: 'Словарь <em>разработчика</em>', lead: 'Как это называют в документации, на собеседованиях и в команде.', minutes: 3, notes: 'Вы говорите русский термин — группа хором английский.' },
      { self: "Весь урок на одном экране. Если какая-то строка непонятна — вернитесь к слайду с этой темой (кнопка «Слайды» внизу справа или клавиша G).", type: 'summary', part: 'concepts', tag: 'шпаргалка 1/2', section: 'Итог', title: 'Шпаргалка: <em>главное</em>', lead: 'Весь урок на одном экране.', minutes: 3, notes: 'Пусть сфотографируют или скачают.' },
      { self: "Ловушки — на них чаще всего ошибаются в домашке. Про каждую спросите себя: «почему так?». Если не можете объяснить — вернитесь к слайду с этой темой.", type: 'summary', part: 'exceptions', tag: 'шпаргалка 2/2', section: 'Итог', title: 'Шпаргалка: <em>ловушки</em>', lead: 'Именно эти случаи дают ошибки в домашке.', minutes: 2, notes: 'Спросите 2–3 пункта: «почему так?»' },
      { self: "Урок пройден. Осталось два шага: пройдите тест урока — так преподаватель увидит, что тема закрыта, — и сделайте домашнее задание.", type: 'end', section: 'Итог', minutes: 1, notes: 'Домашнее задание: рефакторинг корзины. ТЗ в комментариях script.js.' },
    ],

    bugs: [
      { title: 'Название — undefined', problem: 'Хотели достать из объекта название «Чай», а вывелось undefined.', ask: 'Совпадает ли имя с ключом?', task: 'Достать название «Чай».', got: 'undefined.', bad: 'const { title } = { name: "Чай" };\nconsole.log(title);\n// undefined', good: 'const { name: title } = { name: "Чай" };\nconsole.log(title);\n// Чай', why: 'Имя в шаблоне должно совпадать с ключом. Нужна другая переменная — пишем через двоеточие: ключ слева, новое имя справа.' },
      { title: 'Оба undefined', problem: 'Хотели достать из массива «a» и «b», а вывелось undefined undefined.', ask: 'Какие скобки нужны для массива?', task: 'Достать «a» и «b».', got: 'undefined undefined.', bad: 'const { first, second } = ["a", "b"];\nconsole.log(first, second); // undefined undefined', good: 'const [first, second] = ["a", "b"];\nconsole.log(first, second); // a b', why: 'У массива нет ключей first и second. Массив — квадратные скобки и порядок.' },
      { title: 'Код не запускается', problem: 'Хотели отделить последний элемент от остальных, а код не запустился: SyntaxError.', ask: 'Где может стоять остаток ...rest?', task: 'Отделить последний элемент от остальных.', got: 'SyntaxError.', bad: 'const arr = [1, 2, 3, 4];\nconst [...rest, last] = arr;\n// SyntaxError', good: 'const arr = [1, 2, 3, 4];\nconst [first, ...rest] = arr;\nconst last = arr.at(-1);\nconsole.log(first, rest.length, last); // 1 3 4', lint: { allow: ['rest', 'last'] }, why: 'Остаток собирает «всё до конца» — после него ничего быть не может.' },
      { title: 'Код не запускается', problem: 'Хотели массив цен из корзины, а код не запустился: SyntaxError.', ask: 'Чего не хватает параметру стрелки?', task: 'Массив цен из корзины.', got: 'SyntaxError.', bad: 'const cart = [{ price: 180 }, { price: 250 }];\ncart.map({ price } => price);\n// SyntaxError', good: 'const cart = [{ price: 180 }, { price: 250 }];\nconst prices = cart.map(({ price }) => price);\nconsole.log(prices.join(", ")); // 180, 250', lint: { allow: ['price'] }, why: 'С распаковкой параметр — уже не простое имя, круглые скобки обязательны.' },
      { title: 'Максимум — NaN', problem: 'Хотели найти наибольшее число — 9, а получили NaN.', ask: 'Что ждёт Math.max?', task: 'Наибольшее число: 9.', got: 'NaN.', bad: 'console.log(Math.max([3, 9, 4])); // NaN', good: 'console.log(Math.max(...[3, 9, 4])); // 9', why: '`Math.max` ждёт числа через запятую. Массив высыпаем spread-ом.' },
      { title: 'Код не запускается', problem: 'Хотели достать имена пользователя и админа, а код не запустился: already declared.', ask: 'Почему name объявлено дважды?', task: 'Имена пользователя и админа.', got: 'SyntaxError: already declared.', bad: 'const user = { name: "Айдай" };\nconst admin = { name: "Эмир" };\nconst { name } = user;\nconst { name } = admin;\n// SyntaxError: already declared', good: 'const user = { name: "Айдай" };\nconst admin = { name: "Эмир" };\nconst { name } = user;\nconst { name: adminName } = admin;\nconsole.log(name, adminName); // Айдай Эмир', why: 'Деструктуризация объявляет переменные. Второй раз то же имя — ошибка; переименуйте.' },
    ],

    practice: {
      joint: {
        title: 'Карточка заказа', files: 'index.html · script.js',
        tasks: [
          ['Клиент и сумма', '{ client, total }', 'НОВОЕ'],
          ['Номер', '{ id: orderId }', 'переименование'],
          ['Статус', '{ status = … }', 'по умолчанию'],
          ['Блюда', '[main, drink]', 'НОВОЕ: массив'],
          ['Остальное', '{ id, ...info }', 'НОВОЕ: rest'],
          ['Подпись', 'function f({ … })', 'в параметрах'],
          ['Сумма чеков', 'function sum(...prices)', 'rest-параметры'],
          ['Самое дорогое', 'Math.max(...arr)', 'spread в вызове'],
        ],
      },
      solo: {
        title: 'Профиль игрока', files: 'index.html · script.js',
        tasks: [
          ['Ник и уровень', '{ nick, level }', 'объект'],
          ['Статы', '{ hp, mana }', 'вложенный'],
          ['Гильдия', '{ guild = … }', 'по умолчанию'],
          ['Инвентарь', '[weapon, ...bag]', 'массив + rest'],
          ['Имя', '{ nick: name }', 'переименование'],
          ['Подпись', 'function f({ … })', 'параметры'],
          ['Обмен', '[a, b] = [b, a]', 'swap'],
          ['Урон', '...hits', 'rest-параметры'],
        ],
      },
    },

    glossary: [
      ['Деструктуризация', 'destructuring', '«деструктуризация»', 'const { a } = obj'],
      ['Деструктуризация массива', 'array destructuring', '«распаковка массива»', 'const [x, y] = arr'],
      ['Псевдоним', 'alias · rename', '«алиас»', '{ name: userName }'],
      ['Значение по умолчанию', 'default value', '«дефолт»', '{ phone = "нет" }'],
      ['Пропуск', 'skip · hole', '«пропуск»', '[, second]'],
      ['Остаток', 'rest', '«рест»', '[first, ...rest]'],
      ['Остаточные параметры', 'rest parameters', '«рест-параметры»', 'function f(...args)'],
      ['Разворот', 'spread', '«спред»', '[...a, ...b]'],
      ['Spread в вызове', 'spread arguments', '«спред аргументов»', 'Math.max(...arr)'],
      ['Обмен значений', 'swap', '«своп»', '[a, b] = [b, a]'],
      ['Распаковка параметров', 'parameter destructuring', '«распаковка в параметрах»', 'f({ a, b })'],
      ['Шаблон', 'pattern', '«паттерн»', '{ a, b } = …'],
      ['Аргументы', 'arguments', '«аргументы»', 'sum(1, 2, 3)'],
      ['Синтаксический сахар', 'syntactic sugar', '«сахар»', 'короче, то же самое'],
    ],

    summary: [
      ['Объект', '{ } = obj', ['`const { a, b } = obj` — по именам ключей.', '`{ a: x }` — переименовать.', '`{ a = 1 }` — по умолчанию.']],
      ['Массив', '[ ] = arr', ['`const [x, y] = arr` — по порядку.', '`[, y]` — пропуск.', '`[a, b] = [b, a]` — обмен.']],
      ['Rest', 'собрать', ['`[first, ...rest]` — остаток массива.', '`{ id, ...data }` — остаток объекта.', 'Только последним.']],
      ['Rest-параметры', '...args', ['`function sum(...nums)` — все аргументы в массив.', 'Сколько угодно аргументов.', 'Без аргументов — `[]`.']],
      ['Spread', 'высыпать', ['`[...a, ...b]` — склеить.', '`{ ...obj, key: x }` — копия с изменением.', '`f(...arr)` — массив в аргументы.']],
      ['В параметрах', 'f({ a })', ['`function f({ title, price })`.', '`.map(({ price }) => price)` — скобки обязательны.', 'Так пишут пропсы в React.']],
    ],
    exceptions: [
      'Имя в `{ }` должно совпадать с ключом — иначе `undefined`.',
      'У массива — `[ ]` и порядок, у объекта — `{ }` и имена.',
      '`...rest` — только последним.',
      'По умолчанию срабатывает при `undefined`, но НЕ при `null` или `0`.',
      '`({ price }) =>` — круглые скобки вокруг распаковки обязательны.',
      '`Math.max([1, 2])` → `NaN`; нужно `Math.max(...[1, 2])`.',
      'Деструктуризация объявляет переменные — одно имя дважды нельзя.',
      'Слева от `=` три точки собирают (rest), справа — высыпают (spread).',
      'Распаковка `undefined` → TypeError: `const { a } = undefined`.',
      'Rest и spread делают поверхностную копию.',
    ],
  };
})();
