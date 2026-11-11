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
    track: 'js', n: 20, title: 'Деструктуризация, spread и rest',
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
        prompt: 'что в переменной?', cols: 4,
        items: [['const { a } = { a: 1, b: 2 }', 'a = 1', 'number'], ['const { c } = { a: 1 }', 'c = undefined', 'undefined'], ['const { a: x } = { a: 5 }', 'x = 5', 'number'], ['const [p, q] = [7]', 'q = undefined', 'undefined'],
          ['const { n = 3 } = {}', 'n = 3', 'number'], ['const [, b] = ["x", "y"]', 'b = "y"', 'string'], ['const [h, ...t] = [1, 2, 3]', 't = [2, 3]', 'array'], ['Math.max(...[4, 9, 2])', '9', 'number']],
      },
    },

    slides: [
      { type: 'cover', section: 'Начало', minutes: 1, notes: 'Урок 20. Ничего принципиально нового — только короче и современнее. Но без этого синтаксиса невозможно читать код React и Node. План: 5 — разминка, 40 — теория с распаковкой, 25 — вместе, 15 — сами, 5 — шпаргалка.' },
      { type: 'quiz', tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>spread</em>', lead: 'Урок 13: копии.', minutes: 2,
        code: 'const user = { name: "Айдай", age: 15 };\nconst copy = { ...user, age: 16 };\nconsole.log(user.age, copy.age);', question: 'Что выведется?', choices: ['15 15', '16 16', '15 16', 'undefined 16'], correct: 2,
        explain: 'Spread сделал новый объект, `age: 16` — только в копии. Оригинал 15. Сегодня — обратная операция: доставать из объекта.', notes: '' },
      { type: 'theory', tag: 'объект', section: 'Объект', title: 'Деструктуризация <em>объекта</em>', lead: 'Достаём несколько свойств сразу в переменные.', minutes: 3,
        code: 'const user = { name: "Айдай", age: 15, city: "Ош" };\n\n// раньше\nconst name1 = user.name;\nconst age1 = user.age;\n\n// теперь\nconst { name, age } = user;\n\nconst { name: userName } = user;   // переименовать\nconst { phone = "нет" } = user;     // по умолчанию',
        items: [['Фигурные слева', '`const { name, age } = user` — переменные с именами ключей.', 'destructuring — деструктуризация'], ['Переименование', '`{ name: userName }` — ключ слева, новое имя справа.', 'alias — псевдоним'], ['По умолчанию', '`{ phone = "нет" }` — если ключа нет или там `undefined`.', 'default value — значение по умолчанию']],
        notes: 'Подчеркните: фигурные скобки СЛЕВА от = — это не объект, а шаблон распаковки.' },
      { type: 'unpack', tag: 'распаковка', section: 'Объект', title: 'Распаковка — <em>наглядно</em>', lead: 'Выберите шаблон — смотрите, что куда попадёт.', minutes: 5, notes: 'Пройдите все 7 шаблонов. Перед кликом спрашивайте: «что будет в переменной?»' },
      { type: 'theory', tag: 'массив', section: 'Массив', title: 'Деструктуризация <em>массива</em>', lead: 'Квадратные скобки и порядок вместо имён.', minutes: 3,
        code: 'const colors = ["красный", "зелёный", "синий"];\n\nconst [first, second] = colors;   // "красный", "зелёный"\nconst [, , third] = colors;       // пропустили два\n\nconst [head, ...tail] = colors;\n// head = "красный", tail = ["зелёный", "синий"]\n\n// обмен значениями\nlet a = "чай";\nlet b = "кофе";\n[a, b] = [b, a];                  // a = "кофе", b = "чай"',
        items: [['По порядку', 'Первая переменная ← `[0]`, вторая ← `[1]`. Имена любые.', 'array destructuring'], ['...rest', 'Собрать остаток в новый массив. Только последним.', 'rest element — остаток'], ['Обмен', '`[a, b] = [b, a]` — без третьей переменной.', 'swap — обмен']],
        notes: 'В React: const [count, setCount] = useState(0) — это деструктуризация массива. Ученики увидят её через месяц.' },
      { type: 'theory', tag: 'параметры', section: 'Параметры', title: 'Распаковка <em>в параметрах</em>', lead: 'Функция сразу берёт из объекта то, что нужно.', minutes: 3,
        code: 'const order = { client: "Айдай", total: 410, items: 2 };\n\n// раньше\nfunction label(o) {\n  return o.client + ": " + o.total;\n}\n\n// теперь\nfunction label({ client, total }) {\n  return client + ": " + total;\n}\n\n// и в методах массива\norders.map(({ client }) => client);',
        items: [['В скобках функции', '`function f({ a, b })` — передаём объект, получаем переменные.', 'parameter destructuring'], ['В колбэках', '`.map(({ price, qty }) => price * qty)` — очень частый приём.', 'callback — колбэк'], ['Скобки', 'В стрелке с распаковкой круглые скобки обязательны: `({ price }) =>`.', 'arrow function']],
        notes: 'Так пишут пропсы в React-компонентах: function Card({ title, price }) { … }.' },
      { type: 'theory', tag: 'три точки', section: 'Spread и rest', title: 'Три точки — <em>две роли</em>', lead: 'Справа или в вызове — высыпают. Слева или в параметрах — собирают.', minutes: 3,
        code: '// SPREAD — высыпать\nconst all = [...fruits, ...veggies];\nconst copy = { ...user, age: 16 };\nMath.max(...prices);\n\n// REST — собрать\nconst [first, ...others] = list;\nconst { id, ...data } = product;\nfunction sum(...nums) { /* nums — массив */ }',
        items: [['Spread', 'Массив или объект → отдельные значения. Копии, склейка, аргументы.', 'spread — разворот'], ['Rest', 'Отдельные значения → массив или объект. Остаток при распаковке, аргументы функции.', 'rest — остаток'], ['Как отличить', 'Где стоят точки: в шаблоне/параметрах — rest, в значении/вызове — spread.', 'context — место в коде']],
        notes: 'Мнемоника: spread — ВЫсыпать коробку, rest — СОбрать в коробку.' },
      { type: 'run', demo: 'rest', tag: 'по шагам', section: 'Spread и rest', title: 'rest и spread <em>в функциях</em>', lead: 'Собрали аргументы — высыпали массив.', minutes: 3, notes: 'Спросите: «а если вызвать sum() без аргументов?» → nums = [], сумма 0.' },
      { type: 'memory', demo: 'update', tag: 'память', section: 'Spread и rest', title: 'Новые объекты в <em>памяти</em>', lead: 'rest и spread создают новые коробки.', minutes: 3, notes: 'name — примитив, скопировался. info и updated — новые объекты.' },
      { type: 'quiz', tag: 'проверка', section: 'Spread и rest', title: 'Где <em>rest</em>?', lead: 'Три точки в двух местах.', minutes: 2,
        code: 'function f(first, ...others) {\n  return others.length;\n}\nconsole.log(f(...[1, 2, 3, 4]));', question: 'Что выведется?', choices: ['4', '3', '1', 'undefined'], correct: 1,
        explain: 'В вызове `...` — spread: f(1, 2, 3, 4). В параметрах `...others` — rest: first = 1, others = [2, 3, 4] → 3.', notes: '' },
      { type: 'guess', tag: 'игра', section: 'Закрепление', title: 'Что в <em>переменной</em>?', lead: 'Ученик отвечает — кликните по карточке.', minutes: 4, notes: 'Коварные: нет ключа → undefined; [p, q] = [7] → q undefined.' },
      { type: 'bugs', tag: 'отладка', section: 'Ошибки', title: 'Почему <em>не так</em>?', lead: 'Сначала группа объясняет причину. Потом откройте исправление.', minutes: 4, notes: 'Требуйте называть причину словами.' },
      { type: 'practice', practice: 'joint', tag: 'вместе', section: 'Практика', title: 'Вместе: <em>карточка заказа</em>', lead: 'Каркас готов, в script.js — ТЗ. Распаковываем заказ всеми способами.', minutes: 25, notes: 'Сценарий — teacher/JOINT-GUIDE.md.' },
      { type: 'practice', practice: 'solo', tag: 'сами', section: 'Практика', title: 'Самостоятельно: <em>профиль игрока</em>', lead: 'Ник, уровень, статы и инвентарь — распаковкой.', minutes: 15, notes: 'Спрашивайте: «фигурные или квадратные? почему?»' },
      { type: 'glossary', tag: 'словарь', section: 'Итог', title: 'Словарь <em>разработчика</em>', lead: 'Как это называют в документации, на собеседованиях и в команде.', minutes: 3, notes: 'Вы говорите русский термин — группа хором английский.' },
      { type: 'summary', part: 'concepts', tag: 'шпаргалка 1/2', section: 'Итог', title: 'Шпаргалка: <em>главное</em>', lead: 'Весь урок на одном экране.', minutes: 3, notes: 'Пусть сфотографируют или скачают.' },
      { type: 'summary', part: 'exceptions', tag: 'шпаргалка 2/2', section: 'Итог', title: 'Шпаргалка: <em>ловушки</em>', lead: 'Именно эти случаи дают ошибки в домашке.', minutes: 2, notes: 'Спросите 2–3 пункта: «почему так?»' },
      { type: 'end', section: 'Итог', minutes: 1, notes: 'Домашнее задание: рефакторинг корзины. ТЗ в комментариях script.js.' },
    ],

    bugs: [
      { title: 'Название — undefined', problem: 'Хотели достать из объекта название «Чай», а вывелось undefined.', ask: 'Совпадает ли имя с ключом?', task: 'Достать название «Чай».', got: 'undefined.', bad: 'const { title } = { name: "Чай" };\nconsole.log(title);\n// undefined', good: 'const { name } = { name: "Чай" };\n// или\nconst { name: title } = { name: "Чай" };', why: 'Имя в шаблоне должно совпадать с ключом. Другое имя — через двоеточие.' },
      { title: 'Оба undefined', problem: 'Хотели достать из массива «a» и «b», а вывелось undefined undefined.', ask: 'Какие скобки нужны для массива?', task: 'Достать «a» и «b».', got: 'undefined undefined.', bad: 'const { first, second } = ["a", "b"];\n// undefined undefined', good: 'const [first, second] = ["a", "b"];', why: 'У массива нет ключей first и second. Массив — квадратные скобки и порядок.' },
      { title: 'Код не запускается', problem: 'Хотели отделить последний элемент от остальных, а код не запустился: SyntaxError.', ask: 'Где может стоять остаток ...rest?', task: 'Отделить последний элемент от остальных.', got: 'SyntaxError.', bad: 'const [...rest, last] = arr;\n// SyntaxError', good: 'const [first, ...rest] = arr;\nconst last = arr.at(-1);', why: 'Остаток собирает «всё до конца» — после него ничего быть не может.' },
      { title: 'Код не запускается', problem: 'Хотели массив цен из корзины, а код не запустился: SyntaxError.', ask: 'Чего не хватает параметру стрелки?', task: 'Массив цен из корзины.', got: 'SyntaxError.', bad: 'cart.map({ price } => price);\n// SyntaxError', good: 'cart.map(({ price }) => price);', why: 'С распаковкой параметр — уже не простое имя, круглые скобки обязательны.' },
      { title: 'Максимум — NaN', problem: 'Хотели найти наибольшее число — 9, а получили NaN.', ask: 'Что ждёт Math.max?', task: 'Наибольшее число: 9.', got: 'NaN.', bad: 'Math.max([3, 9, 4]);\n// NaN', good: 'Math.max(...[3, 9, 4]);\n// 9', why: '`Math.max` ждёт числа через запятую. Массив высыпаем spread-ом.' },
      { title: 'Код не запускается', problem: 'Хотели достать имена пользователя и админа, а код не запустился: already declared.', ask: 'Почему name объявлено дважды?', task: 'Имена пользователя и админа.', got: 'SyntaxError: already declared.', bad: 'const { name } = user;\nconst { name } = admin;\n// SyntaxError: already declared', good: 'const { name } = user;\nconst { name: adminName } = admin;', why: 'Деструктуризация объявляет переменные. Второй раз то же имя — ошибка; переименуйте.' },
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
