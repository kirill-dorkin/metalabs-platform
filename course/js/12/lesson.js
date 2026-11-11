/* JavaScript #12. Методы массивов: forEach, map, filter, reduce */
(() => {
  const show = (a) => '[' + a.join(', ') + ']';
  window.LESSON = {
    track: 'js', n: 12, title: 'Методы массивов: forEach, map, filter, reduce',
    methods: ['forEach', 'map', 'filter', 'reduce'],
    materials: {
      joint: { title: 'Вместе: заказы в кафе', files: ['script.js', 'index.html'] },
      solo: { title: 'Самостоятельно: магазин игрушек', files: ['script.js', 'index.html'] },
      homework: { title: 'Домашнее задание: журнал оценок', files: ['script.js', 'index.html'] },
    },
    platform: {
      homework: `«Журнал оценок»

Обрабатываем журнал класса без ручных циклов: выводим список, собираем имена и баллы, отбираем отличников и должников, считаем средний балл и ставим оценки.

Как делать:
1. Скачайте homework.zip и распакуйте.
2. Откройте папку в VS Code, а index.html — в браузере. Консоль: F12 → Console.
3. В script.js только задание в комментариях. Код пишите под каждым шагом.
4. После каждого шага: Ctrl+S → F5 → сверьте вывод с «Проверкой».

Что нужно сделать (10 шагов):
• forEach — вывести список с номерами;
• map — новый массив имён, баллов и оценок;
• filter — отобрать по условию;
• reduce — сумма, средний балл и лучший ученик;
• цепочка filter → map → join.

В конце файла письменно ответьте на 3 вопроса.
Если что-то забыли — презентация урока или шпаргалка SUMMARY.md в архиве.`,
    },

    cover: {
      h1: 'Массив<br><span>без циклов</span>',
      sub: 'Четыре метода, которые заменяют 90% циклов: перебрать, преобразовать, отфильтровать и посчитать — одной строкой.',
      pills: ['callback', 'forEach', 'map', 'filter', 'reduce', 'цепочка'],
      console: [['[1, 2, 3].map(n => n * 2)', '[2, 4, 6]', 'array'], ['[5, 8, 2].filter(n => n > 4)', '[5, 8]', 'array'], ['[5, 8, 2].reduce((s, n) => s + n, 0)', '15', 'number']],
      input: 'const prices = [180, 250, 220];',
      caption: 'методы',
    },
    end: {
      h1: 'Говорим, что нужно, —<br><em>а не как перебирать.</em>',
      p: 'forEach — сделать для каждого. map — новый массив той же длины. filter — только подходящие. reduce — свернуть в одно значение. Исходный массив они не меняют.',
      tags: ['arr.forEach(fn)', 'arr.map(fn)', 'arr.filter(fn)', 'arr.reduce(fn, 0)', 'filter → map → join'],
      next: 'find, some, every и копии через spread — ищем, проверяем и меняем данные без мутаций.',
    },

    belt: {
      each: {
        code: 'const menu = ["Чай", "Кофе", "Какао"];\n\nmenu.forEach((item, i) => {\n  console.log(i + 1 + ". " + item);\n});',
        method: 'forEach', fn: '(item, i) => console.log(…)', param: 'item',
        items: ['"Чай"', '"Кофе"', '"Какао"'], rets: ['undefined', 'undefined', 'undefined'], result: 'undefined',
        lines: { start: 1, cb: [3, 4, 5], end: 3 },
        logs: [[1, '1. Чай'], [2, '2. Кофе'], [3, '3. Какао']],
      },
      map: {
        code: 'const prices = [180, 250, 220];\n\nconst withBox = prices.map((price) => price + 20);\n\nconsole.log(withBox);   // [200, 270, 240]\nconsole.log(prices);    // [180, 250, 220]',
        method: 'map', fn: '(price) => price + 20', param: 'price',
        items: ['180', '250', '220'], rets: ['200', '270', '240'], result: '[200, 270, 240]',
        lines: { start: 1, cb: 3, end: [5, 6] },
      },
      filter: {
        code: 'const scores = [92, 67, 85, 48];\n\nconst good = scores.filter((score) => score >= 70);\n\nconsole.log(good);   // [92, 85]',
        method: 'filter', fn: '(score) => score >= 70', param: 'score',
        items: ['92', '67', '85', '48'], rets: ['true', 'false', 'true', 'false'], result: '[92, 85]',
        lines: { start: 1, cb: 3, end: 5 },
      },
      reduce: {
        code: 'const prices = [180, 250, 220];\n\nconst total = prices.reduce((sum, price) => sum + price, 0);\n\nconsole.log(total);   // 650',
        method: 'reduce', fn: '(sum, price) => sum + price', param: 'price', acc: 'sum', init: '0',
        items: ['180', '250', '220'], rets: ['180', '430', '650'], result: '650',
        lines: { start: [1, 3], cb: 3, end: 5 },
        labels: { 0: '`reduce` сворачивает массив в ОДНО значение. Накопитель `sum` стартует с `0` — второй аргумент.' },
      },
    },

    lab: {
      main: {
        var: 'arr',
        picks: [['[3, 8, 1, 6]', [3, 8, 1, 6]], ['[10, 20]', [10, 20]], ['[5]', [5]], ['[]', []]],
        rows: [
          ['arr.map((n) => n * 2)', (v) => [show(v.map((n) => n * 2)), 'array', 'той же длины, каждый ×2']],
          ['arr.filter((n) => n > 4)', (v) => [show(v.filter((n) => n > 4)), 'array', 'только больше 4']],
          ['arr.reduce((s, n) => s + n, 0)', (v) => [String(v.reduce((s, n) => s + n, 0)), 'number', 'сумма, старт 0']],
          ['arr.forEach((n) => n * 2)', () => ['undefined', 'undefined', 'forEach ничего не возвращает']],
          ['arr', (v) => [show(v), 'array', 'исходный — не изменился']],
        ],
      },
    },

    guess: {
      main: {
        prompt: 'что вернёт?', cols: 4,
        items: [['[1, 2, 3].map((n) => n + 1)', '[2, 3, 4]', 'array'], ['[1, 2, 3].filter((n) => n > 5)', '[] — пустой', 'array'], ['[4, 6].reduce((s, n) => s + n, 0)', '10', 'number'], ['[1, 2].forEach((n) => n)', 'undefined', 'undefined'],
          ['["a", "b"].map((s) => s + s)', '["aa", "bb"]', 'array'], ['[1, 2, 3].map((n) => { n * 2 })', '[undefined × 3] — нет return', 'undefined'], ['[3, 1, 2].filter((n) => n).length', '3', 'number'], ['[].reduce((s, n) => s + n, 0)', '0 — старт', 'number']],
      },
    },

    slides: [
      { type: 'cover', section: 'Начало', minutes: 1, notes: 'Урок 12. На прошлых уроках считали циклами: копилка, отбор, вывод. Сегодня — четыре метода, которые делают это короче и понятнее. Так пишут в React и на бэкенде. План: 5 — разминка, 40 — теория с конвейером, 25 — вместе, 15 — сами, 5 — шпаргалка.' },
      { type: 'quiz', tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>объекты</em>', lead: 'Прошлый урок: массив объектов.', minutes: 2,
        code: 'const menu = [\n  { name: "Чай", price: 180 },\n  { name: "Кофе", price: 250 },\n];\nconsole.log(menu[1].price);', question: 'Что выведется?', choices: ['180', '250', '"Кофе"', 'undefined'], correct: 1,
        explain: '`menu[1]` — второй объект, у него `price` = 250. Сегодня будем обрабатывать такие массивы целиком.', notes: '' },
      { type: 'theory', tag: 'идея', section: 'Callback', title: 'Функция — <em>в аргументе</em>', lead: 'Мы не пишем цикл. Мы отдаём методу функцию: «вот что делать с каждым элементом».', minutes: 3,
        code: '// урок 10 — цикл руками\nfor (const item of menu) {\n  console.log(item);\n}\n\n// сегодня — метод сам перебирает\nmenu.forEach((item) => {\n  console.log(item);\n});\n\n//          ↑ эта стрелочная функция — callback',
        items: [['Callback', 'Функция, которую мы передаём в другую функцию. Её вызовут потом — для каждого элемента.', 'callback — функция обратного вызова'], ['Метод сам ходит', 'Не нужны `i`, `length`, `i++` — меньше ошибок.', 'iteration — перебор'], ['Стрелки', 'Короткая запись из урока 7 — идеальна для callback.', 'arrow function — стрелочная функция']],
        notes: 'Аналогия: вы даёте повару инструкцию «нарежь каждый овощ», а не стоите над ним и не считаете овощи.' },
      { type: 'theory', tag: 'forEach', section: 'forEach', title: 'forEach — <em>для каждого</em>', lead: 'Сделать действие с каждым элементом. Ничего не возвращает.', minutes: 2,
        code: 'const menu = ["Чай", "Кофе", "Какао"];\n\nmenu.forEach((item, i) => {\n  console.log(i + 1 + ". " + item);\n});\n// 1. Чай\n// 2. Кофе\n// 3. Какао\n\nconst r = menu.forEach((item) => item);\nconsole.log(r);   // undefined',
        items: [['Параметры', '`(item, i)` — элемент и его индекс. Индекс можно не брать.', 'element, index — элемент, индекс'], ['Для действий', 'Вывести, добавить на страницу, отправить. Результата нет.', 'side effect — побочный эффект'], ['Возвращает undefined', 'Нужен новый массив — это `map`, а не `forEach`.', 'undefined']],
        notes: 'forEach не умеет break. Нужно остановиться — обычный for или find (урок 13).' },
      { type: 'belt', demo: 'each', tag: 'конвейер', section: 'forEach', title: 'forEach на <em>конвейере</em>', lead: 'Элементы по одному заходят в функцию.', minutes: 2, notes: 'Пусть ученики предсказывают строку в консоли до клика.' },
      { type: 'theory', tag: 'map', section: 'map', title: 'map — <em>преобразовать</em>', lead: 'Из каждого элемента — новый. Длина та же.', minutes: 3,
        code: 'const prices = [180, 250, 220];\nconst withBox = prices.map((price) => price + 20);\n// [200, 270, 240]\n\nconst menu = [{ name: "Чай", price: 180 }, { name: "Кофе", price: 250 }];\nconst names = menu.map((item) => item.name);\n// ["Чай", "Кофе"]\n\nconsole.log(names.join(", "));   // Чай, Кофе',
        items: [['Новый массив', 'Что функция вернула — то и попадёт в новый массив.', 'map — отобразить'], ['Той же длины', '3 элемента на входе — 3 на выходе. Всегда.', 'transform — преобразование'], ['Объекты → значения', '`menu.map((item) => item.name)` — самый частый приём.', 'pluck — вытащить поле']],
        notes: 'В React списки рисуют именно через map: каждый товар → карточка.' },
      { type: 'belt', demo: 'map', tag: 'конвейер', section: 'map', title: 'map на <em>конвейере</em>', lead: 'Каждый ответ функции кладём в новый массив.', minutes: 2, notes: 'В конце подчеркните: prices не изменился.' },
      { type: 'quiz', tag: 'проверка', section: 'map', title: 'Фигурные <em>скобки</em>', lead: 'Самая частая ошибка с map.', minutes: 2,
        code: 'const nums = [1, 2, 3];\nconst doubled = nums.map((n) => {\n  n * 2;\n});\nconsole.log(doubled);', question: 'Что выведется?', choices: ['[2, 4, 6]', '[1, 2, 3]', '[undefined, undefined, undefined]', 'Ошибка'], correct: 2,
        explain: 'С фигурными скобками нужен `return`. Без него функция возвращает `undefined` — и map собирает три `undefined`. Либо `return n * 2`, либо без скобок: `(n) => n * 2`.', notes: '' },
      { type: 'theory', tag: 'filter', section: 'filter', title: 'filter — <em>отобрать</em>', lead: 'Функция отвечает true или false. Остаются только true.', minutes: 3,
        code: 'const scores = [92, 67, 85, 48];\nconst good = scores.filter((score) => score >= 70);\n// [92, 85]\n\nconst menu = [\n  { name: "Чай", price: 180 },\n  { name: "Кофе", price: 250 },\n];\nconst cheap = menu.filter((item) => item.price < 200);\n// [{ name: "Чай", price: 180 }]',
        items: [['Условие', 'Функция — как условие в `if`: вернула `true` — элемент остаётся.', 'predicate — условие-функция'], ['Длина меньше или равна', 'Может вернуть и пустой массив `[]` — это не ошибка.', 'filter — фильтровать'], ['Целые объекты', 'filter не меняет элементы — отбирает их как есть.', 'subset — подмножество']],
        notes: 'Сравните с уроком 10: там был for + if + push. filter — то же самое одной строкой.' },
      { type: 'belt', demo: 'filter', tag: 'конвейер', section: 'filter', title: 'filter на <em>конвейере</em>', lead: 'true — элемент проходит, false — выбрасываем.', minutes: 2, notes: 'Спросите про каждый: «пройдёт или нет?»' },
      { type: 'theory', tag: 'reduce', section: 'reduce', title: 'reduce — <em>свернуть</em>', lead: 'Весь массив → одно значение: сумма, максимум, объект.', minutes: 3,
        code: 'const prices = [180, 250, 220];\n\nconst total = prices.reduce((sum, price) => sum + price, 0);\n//                           ↑ накопитель        ↑ старт\n// 650\n\n// то же самое циклом (урок 10):\nlet sum = 0;\nfor (const price of prices) {\n  sum = sum + price;\n}',
        items: [['Копилка', 'Первый параметр — накопитель. Что функция вернула — станет накопителем на следующем шаге.', 'accumulator — накопитель'], ['Старт', 'Второй аргумент `reduce` — начальное значение. Для суммы — `0`.', 'initial value — начальное значение'], ['Результат', 'Последнее значение накопителя.', 'reduce — свернуть']],
        notes: 'reduce — самый трудный из четырёх. Покажите на конвейере медленно и проговорите sum на каждом шаге.' },
      { type: 'belt', demo: 'reduce', tag: 'конвейер', section: 'reduce', title: 'reduce на <em>конвейере</em>', lead: 'Накопитель растёт с каждым элементом.', minutes: 3, notes: 'Спросите на каждом шаге: «чему будет равен sum?»' },
      { type: 'cards', tag: 'выбор', section: 'Какой метод', title: 'Какой метод <em>выбрать</em>?', lead: 'Задайте себе вопрос: что я хочу получить?', minutes: 2,
        cards: [
          ['forEach', 'просто сделать', 'menu.forEach(fn)', 'Вывести, нарисовать, отправить. Результат не нужен.', 'вернёт `undefined`', '#9ca3af'],
          ['map', 'изменить каждый', 'menu.map(fn)', 'Новый массив той же длины: имена, цены со скидкой.', 'вернёт массив', '#6cc6ff'],
          ['filter', 'оставить часть', 'menu.filter(fn)', 'Только подходящие: дешёвые, в наличии, оплаченные.', 'вернёт массив ≤ длины', '#c8f25a'],
          ['reduce', 'посчитать одно', 'menu.reduce(fn, 0)', 'Сумма, среднее, максимум — одно значение.', 'вернёт значение', '#ffb86b'],
        ] },
      { type: 'theory', tag: 'цепочка', section: 'Цепочка', title: 'Цепочка <em>методов</em>', lead: 'Результат одного метода — сразу вход для следующего.', minutes: 3,
        code: 'const orders = [\n  { dish: "Плов", price: 350, paid: true },\n  { dish: "Лагман", price: 300, paid: false },\n  { dish: "Чай", price: 60, paid: true },\n];\n\nconst paidTotal = orders\n  .filter((o) => o.paid)              // оплаченные\n  .map((o) => o.price)                // [350, 60]\n  .reduce((sum, p) => sum + p, 0);    // 410',
        items: [['Слева направо', 'Каждый шаг — новый массив. Читается как рецепт.', 'chaining — цепочка вызовов'], ['По строке на шаг', 'Точку переносим в начало строки — так видно каждый этап.', 'pipeline — конвейер'], ['join в конце', '`.map(…).join(", ")` — красивый вывод.', 'join — склеить']],
        notes: 'Так обрабатывают данные с сервера: отобрать, вытащить, посчитать.' },
      { type: 'lab', tag: 'лаборатория', section: 'Закрепление', title: 'Лаборатория <em>методов</em>', lead: 'Выберите массив — смотрите, что вернёт каждый метод.', minutes: 3, notes: 'Пустой массив: map и filter → [], reduce → 0 (старт). Последняя строка — исходный массив цел.' },
      { type: 'guess', tag: 'игра', section: 'Закрепление', title: 'Что <em>вернёт</em>?', lead: 'Ученик отвечает — кликните по карточке.', minutes: 4, notes: 'Коварные: фигурные скобки без return; filter((n) => n) — все числа не ноль, значит все true.' },
      { type: 'bugs', tag: 'отладка', section: 'Ошибки', title: 'Почему <em>не так</em>?', lead: 'Сначала группа объясняет причину. Потом откройте исправление.', minutes: 4, notes: 'Требуйте называть причину словами.' },
      { type: 'practice', practice: 'joint', tag: 'вместе', section: 'Практика', title: 'Вместе: <em>заказы в кафе</em>', lead: 'Каркас готов, в script.js — ТЗ. Обрабатываем заказы без единого for.', minutes: 25, notes: 'Сценарий — teacher/JOINT-GUIDE.md.' },
      { type: 'practice', practice: 'solo', tag: 'сами', section: 'Практика', title: 'Самостоятельно: <em>магазин игрушек</em>', lead: 'Склад: что в наличии, скидки и стоимость остатков.', minutes: 15, notes: 'Спрашивайте: «что хотим получить — массив или число?»' },
      { type: 'glossary', tag: 'словарь', section: 'Итог', title: 'Словарь <em>разработчика</em>', lead: 'Как это называют в документации, на собеседованиях и в команде.', minutes: 3, notes: 'Вы говорите русский термин — группа хором английский.' },
      { type: 'summary', part: 'concepts', tag: 'шпаргалка 1/2', section: 'Итог', title: 'Шпаргалка: <em>главное</em>', lead: 'Весь урок на одном экране.', minutes: 3, notes: 'Пусть сфотографируют или скачают.' },
      { type: 'summary', part: 'exceptions', tag: 'шпаргалка 2/2', section: 'Итог', title: 'Шпаргалка: <em>ловушки</em>', lead: 'Именно эти случаи дают ошибки в домашке.', minutes: 2, notes: 'Спросите 2–3 пункта: «почему так?»' },
      { type: 'end', section: 'Итог', minutes: 1, notes: 'Домашнее задание: журнал оценок. ТЗ в комментариях script.js.' },
    ],

    bugs: [
      { title: 'Названия — undefined', problem: 'Хотели массив названий блюд, а получили [undefined, undefined].', ask: 'Почему map ничего не вернул?', task: 'Массив названий блюд.', got: '[undefined, undefined].', bad: 'const names = menu.map((item) => {\n  item.name;\n});\n// [undefined, undefined]', good: 'const names = menu.map((item) => item.name);', why: 'С `{ }` функция возвращает только то, что после `return`. Короткая стрелка без скобок возвращает сама.' },
      { title: 'Новый массив — undefined', problem: 'Хотели массив удвоенных цен, а получили undefined.', ask: 'Какой метод возвращает новый массив?', task: 'Массив удвоенных цен.', got: 'undefined.', bad: 'const big = prices.forEach((p) => p * 2);\nconsole.log(big);\n// undefined', good: 'const big = prices.map((p) => p * 2);', why: '`forEach` ничего не возвращает. Новый массив делает `map`.' },
      { title: 'Сумма — странная строка', problem: 'Хотели сумму заказов числом, а получили «[object Object]300…».', ask: 'Чего не хватает у reduce?', task: 'Сумма заказов: число.', got: '«[object Object]300…».', bad: 'const total = orders.reduce(\n  (sum, o) => sum + o.price\n);\n// "[object Object]300…"', good: 'const total = orders.reduce(\n  (sum, o) => sum + o.price, 0\n);', why: 'Без старта накопитель — первый элемент (объект). С объектом `+` склеивает строку. Всегда пишите `0`.' },
      { title: 'Дешёвые не отобрались', problem: 'Хотели отобрать товары дешевле 200, а отобрались все.', ask: 'Что должна возвращать функция в filter?', task: 'Только товары дешевле 200.', got: 'Отобрались все товары.', bad: 'const cheap = menu.filter((item) => item.price);\n// все товары', good: 'const cheap = menu.filter((item) => item.price < 200);', why: 'Функция в `filter` должна отвечать «да / нет». Любое число кроме 0 — truthy, поэтому прошли все.' },
      { title: 'Сумма — undefined', problem: 'Хотели сумму цен, а reduce вернул undefined.', ask: 'Что функция вернула накопителю?', task: 'Сумма цен.', got: 'undefined.', bad: 'prices.reduce((sum, p) => {\n  sum + p;\n}, 0);\n// undefined', good: 'prices.reduce((sum, p) => {\n  return sum + p;\n}, 0);', why: 'Накопитель — то, что функция ВЕРНУЛА. Нет `return` — на следующем шаге `sum` = `undefined`.' },
      { title: 'map — ошибка', problem: 'Хотели пройти по данным пользователя через map, а получили TypeError: user.map is not a function.', ask: 'У кого есть метод map?', task: 'Пройти по данным пользователя.', got: 'TypeError: user.map is not a function.', bad: 'const user = { name: "Айдай" };\nuser.map((x) => x);\n// TypeError: user.map is not a function', good: 'const users = [{ name: "Айдай" }];\nusers.map((u) => u.name);', why: '`map`, `filter`, `reduce` — методы массивов. У объекта их нет.' },
    ],

    practice: {
      joint: {
        title: 'Заказы в кафе', files: 'index.html · script.js',
        tasks: [
          ['Список', 'forEach', 'НОВОЕ'],
          ['Блюда', 'map + join', 'НОВОЕ'],
          ['С сервисом', 'map + Math.round', 'урок 3'],
          ['Оплаченные', 'filter + length', 'НОВОЕ'],
          ['Дорогие', 'filter → map', 'цепочка'],
          ['Выручка', 'reduce', 'НОВОЕ'],
          ['Только оплаченные', 'filter → reduce', 'цепочка'],
          ['Должники', 'filter → map → join', 'цепочка'],
        ],
      },
      solo: {
        title: 'Магазин игрушек', files: 'index.html · script.js',
        tasks: [
          ['Склад', 'forEach', 'вывод'],
          ['Названия', 'map + join', 'вытащить поле'],
          ['В наличии', 'filter + length', 'отбор'],
          ['Скидка 20%', 'map', 'новые цены'],
          ['До 1000', 'filter → map', 'цепочка'],
          ['Штук всего', 'reduce', 'сумма'],
          ['Стоимость склада', 'reduce', 'цена × штук'],
          ['Витрина', 'filter → map → join', 'цепочка'],
        ],
      },
    },

    glossary: [
      ['Функция обратного вызова', 'callback', '«колбэк»', 'arr.map((x) => …)'],
      ['Перебрать', 'forEach', '«форич»', 'arr.forEach(fn)'],
      ['Преобразовать', 'map', '«мап»', 'arr.map(fn)'],
      ['Отфильтровать', 'filter', '«фильтр»', 'arr.filter(fn)'],
      ['Свернуть', 'reduce', '«редьюс»', 'arr.reduce(fn, 0)'],
      ['Накопитель', 'accumulator', '«аккумулятор», «acc»', '(sum, x) => sum + x'],
      ['Начальное значение', 'initial value', '«старт»', 'reduce(fn, 0)'],
      ['Условие-функция', 'predicate', '«предикат»', '(x) => x > 5'],
      ['Цепочка вызовов', 'method chaining', '«чейнинг»', '.filter().map()'],
      ['Побочный эффект', 'side effect', '«сайд-эффект»', 'console.log'],
      ['Элемент', 'element · item', '«айтем»', '(item) => …'],
      ['Индекс', 'index', '«индекс»', '(item, i) => …'],
      ['Неявный возврат', 'implicit return', '«без return»', '(x) => x * 2'],
      ['Не меняет исходный', 'immutable', '«иммутабельно»', 'prices — как был'],
    ],

    summary: [
      ['Callback', 'callback', ['Функция, которую передаём методу.', 'Метод вызывает её для каждого элемента.', 'Параметры: `(item, index)`.']],
      ['forEach', 'для каждого', ['Действие с каждым: вывод, отрисовка.', 'Возвращает `undefined`.', 'Нельзя `break`.']],
      ['map', 'преобразовать', ['Новый массив ТОЙ ЖЕ длины.', 'В него — то, что вернула функция.', '`menu.map((m) => m.name)` — вытащить поле.']],
      ['filter', 'отобрать', ['Функция отвечает `true` / `false`.', 'Остаются элементы с `true`.', 'Может вернуть `[]`.']],
      ['reduce', 'свернуть', ['`(acc, item) => новый acc`, старт вторым аргументом.', 'Сумма: `reduce((s, x) => s + x, 0)`.', 'Результат — одно значение.']],
      ['Цепочка', 'chaining', ['`.filter(…).map(…).reduce(…)`.', 'Каждый шаг — новый массив.', 'Исходный массив не меняется.']],
    ],
    exceptions: [
      'Стрелка с `{ }` требует `return`. Без него — `undefined`.',
      '`forEach` возвращает `undefined` — не присваивайте его результат.',
      '`map` всегда той же длины. Отобрать — это `filter`.',
      'В `filter` функция должна вернуть условие, а не значение.',
      '`reduce` без старта берёт первый элемент — с объектами это ломает сумму.',
      'В `reduce` накопитель — то, что функция ВЕРНУЛА на прошлом шаге.',
      '`[].reduce((s, x) => s + x, 0)` → `0`. Без старта — TypeError.',
      'Методы не меняют исходный массив — результат сохраняйте в переменную.',
      'У объекта нет `map` и `filter` — только у массива.',
      'Вывод массива в ТЗ — через `join(", ")`.',
    ],
  };
})();
