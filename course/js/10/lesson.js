/* JavaScript #10. Циклы */
window.LESSON = {
  standard: 2, // слайды по правилу «ничего необъявленного и непройденного» — scripts/lint-slides.mjs
  track: 'js', n: 10, title: 'Циклы',
  materials: {
    joint: { title: 'Вместе: отчёт по продажам', files: ['script.js', 'index.html'] },
    solo: { title: 'Самостоятельно: счёт и узоры', files: ['script.js', 'index.html'] },
    homework: { title: 'Домашнее задание: таблица умножения и чек', files: ['script.js', 'index.html'] },
  },
  platform: {
    homework: `«Таблица умножения и чек»

Циклами печатаем таблицу умножения, строим чек кафе из трёх массивов (названия, цены, количество), считаем итог, ищем самую дорогую позицию и размениваем сумму купюрами.

Как делать:
1. Скачайте homework.zip и распакуйте.
2. Откройте папку в VS Code, а index.html — в браузере. Консоль: F12 → Console.
3. В script.js только задание в комментариях. Код пишите под каждым шагом.
4. После каждого шага: Ctrl+S → F5 → сверьте вывод с «Проверкой».

Что нужно сделать (9 шагов):
• цикл for со счётчиком;
• перебор массивов по индексу;
• сумма и максимум через копилку;
• continue — пропустить, break — остановиться;
• while — повторять, пока условие верно;
• вложенный цикл — маленькая таблица.

В конце файла письменно ответьте на 3 вопроса.
Если что-то забыли — презентация урока или шпаргалка SUMMARY.md в архиве.`,
  },

  cover: {
    h1: 'Повторить<br><span>N раз</span>',
    sub: 'Циклы: компьютер делает одно и то же много раз. for со счётчиком, for…of по массиву, while «пока», break и continue.',
    pills: ['for', 'i++', 'for…of', 'while', 'break', 'continue', 'копилка'],
    console: [['for (let i = 0; i < 3; i++)', '0 1 2', 'number'], ['for (const p of prices)', 'каждая цена', 'number'], ['while (money > 0)', 'пока есть', 'boolean'], ['break', 'выход', 'error']],
    input: 'for (let i = 1; i <= 3; i++) console.log(i);',
  },
  end: {
    h1: 'Один раз написать —<br><em>сколько угодно повторить.</em>',
    p: 'for — когда знаем, сколько раз. for…of — по каждому элементу массива. while — пока условие верно. continue пропускает проход, break останавливает цикл.',
    tags: ['for (let i = 0; i < n; i++)', 'for (const x of arr)', 'while (cond)', 'continue', 'break', 'total += x'],
    next: 'объекты — данные с подписями: { name: "Чай", price: 180 }.',
  },

  run: {
    sum: {
      code: 'const prices = [180, 250, 120];\nlet total = 0;\n\nfor (const price of prices) {\n  total += price;\n}\n\nconsole.log(total);',
      steps: [
        { line: [1, 2], vars: [['prices', '[180, 250, 120]', 'array', 'new'], ['total', '0', 'number', 'new']], logs: [], label: 'Копилка `total` начинается с нуля — СНАРУЖИ цикла.', term: 'accumulator — накопитель' },
        { line: 4, vars: [['prices', '[180, 250, 120]', 'array'], ['total', '0', 'number'], ['price', '180', 'number', 'new']], logs: [], label: '`for…of` берёт элементы по очереди. Первый проход: `price` = 180.', term: 'for…of — перебор элементов' },
        { line: 5, vars: [['prices', '[180, 250, 120]', 'array'], ['total', '180', 'number', 'changed'], ['price', '180', 'number']], logs: [], label: '`total += price` → 0 + 180.' },
        { line: 5, vars: [['prices', '[180, 250, 120]', 'array'], ['total', '430', 'number', 'changed'], ['price', '250', 'number', 'changed']], logs: [], label: 'Второй проход: `price` = 250, `total` = 430.' },
        { line: 5, vars: [['prices', '[180, 250, 120]', 'array'], ['total', '550', 'number', 'changed'], ['price', '120', 'number', 'changed']], logs: [], label: 'Третий: 550. Элементы закончились — цикл завершился сам.' },
        { line: 8, vars: [['prices', '[180, 250, 120]', 'array'], ['total', '550', 'number']], logs: [['550', 'number']], label: 'После цикла — итог. Копилка внутри цикла обнулялась бы каждый проход.' },
      ],
    },
    search: {
      code: 'const scores = [45, 80, -1, 95, 60];\nlet best = 0;\n\nfor (const s of scores) {\n  if (s < 0) continue;\n  if (s > best) best = s;\n  if (s === 95) break;\n}\n\nconsole.log(best);',
      steps: [
        { line: [1, 2], vars: [['scores', '[45, 80, -1, 95, 60]', 'array', 'new'], ['best', '0', 'number', 'new']], logs: [], label: '-1 — ошибочный результат, его нужно пропустить.' },
        { line: 6, vars: [['scores', '[45, 80, -1, 95, 60]', 'array'], ['best', '45', 'number', 'changed'], ['s', '45', 'number', 'new']], logs: [], label: '45 > 0 — новый лучший.' },
        { line: 6, vars: [['scores', '[45, 80, -1, 95, 60]', 'array'], ['best', '80', 'number', 'changed'], ['s', '80', 'number', 'changed']], logs: [], label: '80 > 45 — новый лучший.' },
        { line: 5, vars: [['scores', '[45, 80, -1, 95, 60]', 'array'], ['best', '80', 'number'], ['s', '-1', 'number', 'changed']], logs: [], label: '`continue` — пропустить ОСТАТОК прохода и перейти к следующему.', term: 'continue — к следующему проходу' },
        { line: 7, vars: [['scores', '[45, 80, -1, 95, 60]', 'array'], ['best', '95', 'number', 'changed'], ['s', '95', 'number', 'changed']], logs: [], label: '95 — рекорд. `break` — выйти из цикла совсем: 60 даже не проверяем.', term: 'break — прервать цикл' },
        { line: 10, vars: [['scores', '[45, 80, -1, 95, 60]', 'array'], ['best', '95', 'number']], logs: [['95', 'number']], label: 'continue — «этот пропусти», break — «всё, хватит».' },
      ],
    },
  },

  guess: {
    main: {
      prompt: 'сколько проходов?', cols: 4,
      items: [['for (let i = 0; i < 3; i++)', '3: i = 0, 1, 2', 'number'], ['for (let i = 1; i <= 3; i++)', '3: i = 1, 2, 3', 'number'], ['for (let i = 0; i <= 3; i++)', '4 ⚠', 'number'], ['for (let i = 5; i > 0; i--)', '5', 'number'],
        ['for (const x of [])', '0', 'number'], ['while (false)', '0', 'number'], ['for (let i = 0;\n  i < 10; i += 2)', '5', 'number'], ['while (true) без break', '∞ — зависнет', 'error']],
    },
  },

  slides: [
    { type: 'cover', section: 'Начало', minutes: 1, notes: 'Урок 10. Циклы — то, ради чего нужны компьютеры: делать одно и то же тысячи раз без ошибок. План: 5 — разминка, 40 — теория с трассировкой, 25 — вместе, 15 — сами, 5 — шпаргалка.' },
    { type: 'quiz', tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>push</em>', lead: 'Прошлый урок.', minutes: 2,
      code: 'const list = ["чай"];\nconst x = list.push("кофе");\nconsole.log(x);', question: 'Что выведется?', choices: ['["чай", "кофе"]', '2', '"кофе"', 'undefined'], correct: 1,
      explain: '`push` возвращает новую длину — `2`.', notes: '' },
    { type: 'theory', tag: 'for', section: 'for', title: 'Цикл <em>for</em> — три части', lead: 'Начало, условие и шаг — в одной строке.', minutes: 3,
      code: 'for (let i = 1; i <= 3; i++) {\n  console.log("Чек №" + i);\n}\n// Чек №1\n// Чек №2\n// Чек №3\n\n// 1) let i = 1   — начало (один раз)\n// 2) i <= 3      — условие (перед каждым проходом)\n// 3) i++         — шаг (после каждого прохода)',
      items: [['Счётчик', '`i` — переменная цикла. Имя `i` — традиция (index).', 'loop counter — счётчик'], ['Условие', 'Проверяется ПЕРЕД каждым проходом. `false` — цикл заканчивается.', 'condition — условие'], ['Проход', 'Один запуск тела цикла. В программировании — итерация.', 'iteration — итерация']],
      notes: 'Порядок: начало → условие → тело → шаг → условие → тело → шаг… Нарисуйте стрелками на доске.' },
    { type: 'trace', tag: 'трассировка', section: 'for', title: 'for — <em>проход за проходом</em>', lead: 'Каждый шаг — одна строка таблицы. Смотрите, когда цикл остановится.', minutes: 4,
      trace: {
        code: 'let sum = 0;\nfor (let i = 1; i <= 3; i++) {\n  sum += i;\n  console.log(i, sum);\n}\nconsole.log("готово");',
        cols: ['i', 'i <= 3', 'sum'],
        rows: [
          { line: 1, cells: ['—', '—', 0], note: 'Перед циклом: копилка 0.' },
          { line: 2, cells: [1, 'true ✓', 0], note: 'Начало `i = 1`. Условие `1 <= 3` → `true` — входим.', term: 'initialization — начало' },
          { line: [3, 4], cells: [1, 'true ✓', 1], log: '1 1', note: 'Тело: `sum += i` → 1. Вывод.' },
          { line: [2, 3, 4], cells: [2, 'true ✓', 3], log: '2 3', note: 'Шаг `i++` → 2. Условие верно — снова тело: sum = 3.', term: 'increment — шаг' },
          { line: [2, 3, 4], cells: [3, 'true ✓', 6], log: '3 6', note: '`i` = 3, `3 <= 3` → `true`. sum = 6.' },
          { line: 2, cells: [4, 'false ✗', 6], ok: false, note: '`i++` → 4. `4 <= 3` → `false` — цикл ОСТАНОВЛЕН. Тело больше не выполняется.' },
          { line: 6, cells: ['—', '—', 6], log: 'готово', note: 'Программа идёт дальше после цикла. 3 прохода — 3 строки в консоли.' },
        ],
      },
      notes: 'Пусть ученики сами заполняют следующую строку таблицы до клика.' },
    { type: 'quiz', tag: 'проверка', section: 'for', title: 'Сколько <em>раз</em>?', lead: 'Посчитайте проходы.', minutes: 1,
      code: 'for (let i = 0; i < 3; i++) {\n  console.log(i);\n}', question: 'Что выведется?', choices: ['1 2 3', '0 1 2', '0 1 2 3', '1 2'], correct: 1,
      explain: 'Начинаем с 0, условие `i < 3` — значит 0, 1, 2. Три прохода. При 3 условие `false`.', notes: '' },
    { type: 'theory', tag: 'массив', section: 'По массиву', title: 'По массиву: <em>for</em> и <em>for…of</em>', lead: 'Два способа пройти все элементы.', minutes: 3,
      code: 'const drinks = ["Чай", "Кофе", "Какао"];\n\n// со счётчиком — когда нужен номер\nfor (let i = 0; i < drinks.length; i++) {\n  console.log(i + 1 + ". " + drinks[i]);\n}\n\n// for…of — когда нужен только элемент\nfor (const drink of drinks) {\n  console.log(drink);\n}',
      items: [['for по индексам', '`i < length` — ровно все индексы от 0 до последнего.', 'index loop — цикл по индексам'], ['for…of', 'Короче: сразу элемент, без индексов. Чаще всего так.', 'for…of — перебор значений'], ['Что выбрать', 'Нужен номер — `for`. Нужен только элемент — `for…of`.', 'iteration — перебор']],
      notes: 'for…in — для объектов, его не путаем с for…of. Сегодня — только of.' },
    { type: 'run', demo: 'sum', tag: 'по шагам', section: 'По массиву', title: 'Копилка — <em>по шагам</em>', lead: 'Самый частый приём с циклами: сумма.', minutes: 3, notes: 'Главное: let total = 0 — СНАРУЖИ цикла.' },
    { type: 'theory', tag: 'while', section: 'while', title: '<em>while</em> — пока условие верно', lead: 'Когда заранее неизвестно, сколько проходов.', minutes: 3,
      code: 'let money = 1000;\nlet coffees = 0;\n\nwhile (money >= 250) {\n  money -= 250;\n  coffees++;\n}\nconsole.log(coffees, money);   // 4 0\n\n// ⚠ условие должно когда-то стать false\n// иначе — бесконечный цикл, вкладка зависнет',
      items: [['while (условие)', 'Повторяет тело, пока условие `true`. Проверка — перед каждым проходом.', 'while loop — цикл с условием'], ['Менять внутри', 'Внутри тела должно меняться то, что в условии.', 'loop variable — переменная цикла'], ['Бесконечный цикл', 'Условие никогда не станет `false` — браузер зависнет.', 'infinite loop — бесконечный цикл']],
      notes: 'Если зависло: закрыть вкладку, исправить код, открыть снова.' },
    { type: 'trace', tag: 'трассировка', section: 'while', title: 'while — <em>пока хватает денег</em>', lead: 'Сколько кофе по 250 купим на 1000?', minutes: 3,
      trace: {
        code: 'let money = 1000;\nlet coffees = 0;\nwhile (money >= 250) {\n  money -= 250;\n  coffees++;\n}\nconsole.log(coffees, money);',
        cols: ['money >= 250', 'money', 'coffees'],
        rows: [
          { line: [1, 2], cells: ['—', 1000, 0], note: 'Начальное состояние.' },
          { line: [3, 4, 5], cells: ['true ✓', 750, 1], note: '1000 ≥ 250 — покупаем.' },
          { line: [3, 4, 5], cells: ['true ✓', 500, 2], note: 'Ещё раз.' },
          { line: [3, 4, 5], cells: ['true ✓', 250, 3], note: 'И ещё.' },
          { line: [3, 4, 5], cells: ['true ✓', 0, 4], note: '250 ≥ 250 — последний.' },
          { line: 3, cells: ['false ✗', 0, 4], ok: false, note: '0 ≥ 250 → `false` — выходим.' },
          { line: 7, cells: ['—', 0, 4], log: '4 0', note: '4 кофе, денег 0. Количество проходов зависело от данных.' },
        ],
      },
      notes: 'Спросите: «а если денег 900?» → 3 кофе, остаток 150.' },
    { type: 'theory', tag: 'break · continue', section: 'break и continue', title: '<em>break</em> и <em>continue</em>', lead: 'Управляем циклом изнутри.', minutes: 2,
      code: 'const scores = [70, -1, 88, 95, 60];\n\nfor (const s of scores) {\n  if (s < 0) {\n    continue;   // пропустить этот проход\n  }\n  if (s === 95) {\n    break;      // выйти из цикла совсем\n  }\n  console.log(s);\n}\n// 70\n// 88',
      items: [['continue', 'Остаток тела пропускается — сразу следующий проход.', 'continue — продолжить'], ['break', 'Цикл заканчивается немедленно. Удобно, когда нашли нужное.', 'break — прервать'], ['Без лишних проходов', 'Нашли — остановились. Не проверяем остальное.', 'early exit — ранний выход']],
      notes: 'Связь с switch (урок 5): break там тоже «выйти».' },
    { type: 'run', demo: 'search', tag: 'по шагам', section: 'break и continue', title: 'Пропустить и <em>остановиться</em>', lead: 'Ищем лучший результат, пропуская ошибки.', minutes: 3, notes: 'Обратите внимание: 60 так и не проверили — break.' },
    { type: 'theory', tag: 'вложенный', section: 'Вложенные', title: 'Цикл в <em>цикле</em>', lead: 'Внутренний цикл выполняется полностью на каждом проходе внешнего.', minutes: 2,
      code: 'for (let row = 1; row <= 3; row++) {\n  let line = "";\n  for (let col = 1; col <= 3; col++) {\n    line += row * col + " ";\n  }\n  console.log(line);\n}\n// 1 2 3\n// 2 4 6\n// 3 6 9',
      items: [['Строки × столбцы', 'Внешний цикл — строки, внутренний — ячейки в строке.', 'nested loop — вложенный цикл'], ['Сколько проходов', '3 × 3 = 9 раз выполнится тело внутреннего.', 'complexity — сложность'], ['Разные имена', 'Счётчики разные: `row` и `col`, а не два `i`.', 'naming — именование']],
      notes: 'Таблица умножения — классика. Будет в домашке.' },
    { type: 'guess', tag: 'игра', section: 'Закрепление', title: 'Сколько <em>проходов</em>?', lead: 'Ученик отвечает — кликните по карточке.', minutes: 4, notes: 'Коварные: <= вместо < (на 1 больше), while (true) без break.' },
    { type: 'bugs', tag: 'отладка', section: 'Ошибки', title: 'Почему <em>не так</em>?', lead: 'Сначала группа объясняет причину. Потом откройте исправление.', minutes: 4, notes: 'Требуйте называть причину словами.' },
    { type: 'practice', practice: 'joint', tag: 'вместе', section: 'Практика', title: 'Вместе: <em>отчёт по продажам</em>', lead: 'Каркас готов, в script.js — ТЗ. Сумма, максимум, пропуски и поиск.', minutes: 25, notes: 'Сценарий — teacher/JOINT-GUIDE.md.' },
    { type: 'practice', practice: 'solo', tag: 'сами', section: 'Практика', title: 'Самостоятельно: <em>счёт и узоры</em>', lead: 'Обратный отсчёт, суммы и лесенка из звёзд.', minutes: 15, notes: 'Спрашивайте: «с чего начать счётчик?», «когда остановиться?».' },
    { type: 'glossary', tag: 'словарь', section: 'Итог', title: 'Словарь <em>разработчика</em>', lead: 'Как это называют в документации, на собеседованиях и в команде.', minutes: 3, notes: 'Вы говорите русский термин — группа хором английский.' },
    { type: 'summary', part: 'concepts', tag: 'шпаргалка 1/2', section: 'Итог', title: 'Шпаргалка: <em>главное</em>', lead: 'Весь урок на одном экране.', minutes: 3, notes: 'Пусть сфотографируют или скачают.' },
    { type: 'summary', part: 'exceptions', tag: 'шпаргалка 2/2', section: 'Итог', title: 'Шпаргалка: <em>ловушки</em>', lead: 'Именно эти случаи дают ошибки в домашке.', minutes: 2, notes: 'Спросите 2–3 пункта: «почему так?»' },
    { type: 'end', section: 'Итог', minutes: 1, notes: 'Домашнее задание: таблица умножения и чек. ТЗ в комментариях script.js.' },
  ],

  bugs: [
    { title: 'Лишний undefined', problem: 'Хотели вывести x, y, z, а вывелось x, y, z и ещё undefined.', ask: 'Почему цикл сделал лишний проход?', task: 'Вывести x, y, z.', got: 'x, y, z и ещё undefined.', bad: 'const a = ["x", "y", "z"];\nfor (let i = 0; i <= a.length; i++) {\n  console.log(a[i]);\n}\n// x y z undefined', good: 'const a = ["x", "y", "z"];\nfor (let i = 0; i < a.length; i++) {\n  console.log(a[i]);\n}\n// x y z', why: 'Последний индекс — `length - 1`. Условие `<`, а не `<=`.' },
    { title: 'Вкладка зависла', problem: 'Хотели вывести числа от 0 до 4, а нули выводятся бесконечно — вкладка зависла.', ask: 'Почему цикл не заканчивается?', task: 'Вывести 0, 1, 2, 3, 4.', got: 'Нули бесконечно, вкладка зависла.', bad: 'let n = 0;\nwhile (n < 5) {\n  console.log(n);\n}\n// бесконечно', good: 'let n = 0;\nwhile (n < 5) {\n  console.log(n);\n  n++;\n}', why: '`n` не меняется — условие всегда `true`. Внутри цикла нужно двигаться к выходу.' },
    { title: 'Сумма не копится', problem: 'Хотели сумму цен 400, а снаружи total не виден, внутри каждый раз с нуля.', ask: 'Где должна жить копилка?', task: 'Сумма цен: 400.', got: 'Снаружи total не виден, внутри каждый раз с нуля.', bad: 'const prices = [100, 250, 50];\nfor (const p of prices) {\n  let total = 0;\n  total += p;\n}\n// total снаружи не виден, внутри — каждый раз с 0', good: 'const prices = [100, 250, 50];\nlet total = 0;\nfor (const p of prices) {\n  total += p;\n}\nconsole.log(total); // 400', why: 'Переменная внутри цикла создаётся заново каждый проход. Копилка — снаружи.' },
    { title: 'Цикл не запускается', problem: 'Хотели три прохода: 0, 1, 2. А получили TypeError: Assignment to constant.', ask: 'Почему счётчик не может меняться?', task: 'Три прохода: 0, 1, 2.', got: 'TypeError: Assignment to constant.', bad: 'for (const i = 0; i < 3; i++) { }\n// TypeError: Assignment to constant', good: 'for (let i = 0; i < 3; i++) { }', why: '`i++` меняет счётчик — нужен `let`. А в `for…of` — `const`: каждый проход новая переменная.' },
    { title: 'Вывелись цифры', problem: 'Хотели вывести «Чай» и «Кофе», а вывелось 0 и 1.', ask: 'Какой цикл перебирает значения?', task: 'Вывести «Чай», «Кофе».', got: 'Вывелось 0 и 1.', bad: 'for (const d in ["Чай", "Кофе"]) {\n  console.log(d);\n}\n// 0, 1 — индексы строками', good: 'for (const d of ["Чай", "Кофе"]) {\n  console.log(d);\n}', why: '`for…of` — значения. `for…in` — ключи (для объектов, урок 11).' },
    { title: 'Стоп не нашли', problem: 'Хотели найти «стоп» и вывести «нашли», а цикл сделал один проход и ничего не вывел.', ask: 'Почему цикл остановился сразу?', task: 'Найти «стоп» и вывести «нашли».', got: 'Один проход — и ничего.', bad: 'const list = ["чай", "стоп", "кофе"];\nfor (const x of list) {\n  if (x === "стоп") {\n    console.log("нашли");\n  }\n  break;\n}\n// всегда один проход', good: 'const list = ["чай", "стоп", "кофе"];\nfor (const x of list) {\n  if (x === "стоп") {\n    console.log("нашли");\n    break;\n  }\n}\n// нашли', why: '`break` вне `if` срабатывает на первом же проходе.' },
  ],

  practice: {
    joint: {
      title: 'Отчёт по продажам', files: 'index.html · script.js',
      tasks: [
        ['Чеки', 'for (let i = 1; i <= 3; i++)', 'НОВОЕ: for'],
        ['Сумма', 'for…of + total +=', 'НОВОЕ: копилка'],
        ['Крупные', 'if (s >= 1000) count++', 'урок 5'],
        ['Максимум', 'if (s > max) max = s', 'НОВОЕ'],
        ['Без возвратов', 'continue', 'НОВОЕ'],
        ['Первая крупная', 'break', 'НОВОЕ'],
        ['Копим', 'while (saved < 5000)', 'НОВОЕ: while'],
        ['Где возврат', 'for по индексу + break', 'индекс'],
      ],
    },
    solo: {
      title: 'Счёт и узоры', files: 'index.html · script.js',
      tasks: [
        ['Отсчёт', 'i--', 'for назад'],
        ['Чётные', 'i += 2', 'шаг 2'],
        ['Приветствия', 'for…of', 'массив'],
        ['Удвоение', 'while', 'пока'],
        ['1…100', 'сумма', 'копилка'],
        ['Нечётные', 'continue', 'пропуск'],
        ['Квадрат > 50', 'break', 'стоп'],
        ['Лесенка', 'вложенный', 'узор'],
      ],
    },
  },

  glossary: [
    ['Цикл', 'loop', '«цикл», «луп»', 'for (…) { }'],
    ['Итерация · проход', 'iteration', '«итерация»', 'один запуск тела'],
    ['Счётчик', 'counter · index', '«и», «итератор»', 'let i = 0'],
    ['Условие цикла', 'loop condition', '«условие»', 'i < 3'],
    ['Шаг', 'increment', '«инкремент»', 'i++'],
    ['Тело цикла', 'loop body', '«тело»', '{ … }'],
    ['Перебор значений', 'for…of', '«фор оф»', 'for (const x of arr)'],
    ['Цикл с условием', 'while', '«вайл»', 'while (n > 0)'],
    ['Пропустить проход', 'continue', '«континью»', 'if (x < 0) continue'],
    ['Прервать цикл', 'break', '«брейк»', 'break;'],
    ['Накопитель', 'accumulator', '«копилка»', 'total += x'],
    ['Бесконечный цикл', 'infinite loop', '«зациклилось»', 'while (true)'],
    ['Вложенный цикл', 'nested loop', '«цикл в цикле»', 'for … for'],
    ['Ошибка на единицу', 'off-by-one error', '«плюс-минус один»', 'i <= length'],
  ],

  summary: [
    ['for', 'for loop', ['`for (let i = 0; i < n; i++) { }`.', 'Начало → условие → тело → шаг.', 'Когда знаем, сколько раз.']],
    ['По массиву', 'for…of', ['`for (const x of arr)` — каждый элемент.', 'Нужен номер — `for` с `i < arr.length`.', '`for…in` — это для объектов.']],
    ['while', 'while loop', ['Повторяет, пока условие `true`.', 'Внутри меняем то, что в условии.', 'Иначе — бесконечный цикл.']],
    ['Управление', 'break · continue', ['`continue` — пропустить проход.', '`break` — выйти из цикла.', 'Обычно внутри `if`.']],
    ['Приёмы', 'patterns', ['Сумма: `let total = 0` снаружи, `total += x` внутри.', 'Максимум: `if (x > max) max = x`.', 'Счёт: `if (…) count++`.']],
    ['Вложенные', 'nested', ['Внутренний выполняется целиком на каждом внешнем.', 'Разные имена счётчиков.', 'Таблицы, узоры, сетки.']],
  ],
  exceptions: [
    '`i <= arr.length` — на один проход больше: последний элемент `undefined`.',
    'Цикл `for (let i = 0; i < 3; i++)` даёт 0, 1, 2 — без 3.',
    'Забыли менять переменную в `while` — вкладка зависнет.',
    'Копилка внутри цикла обнуляется каждый проход.',
    'Счётчик `for` — `let`, переменная `for…of` — `const`.',
    '`for…in` по массиву даёт индексы-строки, а не значения.',
    '`break` вне `if` остановит цикл на первом проходе.',
    'Переменная `i` из `for (let i…)` не видна после цикла.',
    'Шаг может быть любым: `i += 2`, `i--`.',
    'Цикл по пустому массиву не выполнится ни разу — это нормально.',
  ],
};
