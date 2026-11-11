/* JavaScript #13. Поиск, проверки и копии: find, some, every, spread */
(() => {
  const show = (a) => '[' + a.join(', ') + ']';
  const v = (x) => (x === undefined ? 'undefined' : String(x));
  window.LESSON = {
    track: 'js', n: 13, title: 'Поиск, проверки и копии: find, some, every, spread',
    methods: ['find', 'findIndex', 'some', 'every', '...spread'],
    materials: {
      joint: { title: 'Вместе: список задач', files: ['script.js', 'index.html'] },
      solo: { title: 'Самостоятельно: сеансы в кино', files: ['script.js', 'index.html'] },
      homework: { title: 'Домашнее задание: склад без мутаций', files: ['script.js', 'index.html'] },
    },
    platform: {
      homework: `«Склад без мутаций»

Ведём склад канцтоваров: находим товар по артикулу, проверяем остатки и меняем данные так, чтобы исходный массив остался нетронутым — через копии и spread.

Как делать:
1. Скачайте homework.zip и распакуйте.
2. Откройте папку в VS Code, а index.html — в браузере. Консоль: F12 → Console.
3. В script.js только задание в комментариях. Код пишите под каждым шагом.
4. После каждого шага: Ctrl+S → F5 → сверьте вывод с «Проверкой».

Что нужно сделать (10 шагов):
• find и findIndex — найти товар и его позицию;
• безопасное чтение, если товара нет (?.);
• some и every — проверки всего склада;
• копия массива и объекта через ...spread;
• изменить, добавить и удалить товар, не трогая исходный массив.

В конце файла письменно ответьте на 3 вопроса.
Если что-то забыли — презентация урока или шпаргалка SUMMARY.md в архиве.`,
    },

    cover: {
      h1: 'Найти, проверить<br><span>и не сломать</span>',
      sub: 'find достаёт один элемент, some и every отвечают «да или нет», а spread делает копии — чтобы менять данные, не портя оригинал.',
      pills: ['find', 'findIndex', 'some', 'every', 'ссылка', '[...arr]', '{ ...obj }'],
      console: [['tasks.find((t) => t.id === 2)', '{ id: 2, … }', 'object'], ['tasks.some((t) => t.done)', 'true', 'boolean'], ['tasks.every((t) => t.done)', 'false', 'boolean'], ['[...tasks].length', '3', 'number']],
      input: 'const copy = [...tasks];',
      caption: 'поиск',
    },
    end: {
      h1: 'Нашли, проверили —<br><em>и оригинал цел.</em>',
      p: 'find — первый подходящий или undefined. some — хоть один, every — все. Переменная хранит ссылку, поэтому копию делаем через spread: [...arr], { ...obj }. Меняем данные map и filter — без мутаций.',
      tags: ['arr.find(fn)', 'arr.findIndex(fn)', 'arr.some(fn)', 'arr.every(fn)', '[...arr, x]', '{ ...obj, key: x }'],
      next: 'DOM: находим элементы страницы и начинаем управлять ею из JavaScript.',
    },

    belt: {
      find: {
        code: 'const tasks = [\n  { id: 1, title: "Хлеб" },\n  { id: 2, title: "ДЗ" },\n  { id: 3, title: "Звонок" },\n];\n\nconst task = tasks.find((t) => t.id === 2);\nconsole.log(task.title);   // ДЗ',
        method: 'find', fn: '(t) => t.id === 2', param: 't',
        items: ['{ id: 1 }', '{ id: 2 }', '{ id: 3 }'], rets: ['false', 'true', 'false'], result: '{ id: 2, title: "ДЗ" }',
        lines: { start: [1, 2, 3, 4, 5], cb: 7, end: 8 },
        labels: { 3: 'Готово: вернул САМ объект, не массив. Третий элемент даже не проверяли.' },
      },
      some: {
        code: 'const ages = [12, 17, 21, 15];\n\nconst hasAdult = ages.some((age) => age >= 18);\n\nconsole.log(hasAdult);   // true',
        method: 'some', fn: '(age) => age >= 18', param: 'age',
        items: ['12', '17', '21', '15'], rets: ['false', 'false', 'true', 'false'], result: 'true',
        lines: { start: 1, cb: 3, end: 5 },
        labels: { 4: 'Ответ `true`: нашёлся хотя бы один взрослый. 15 уже не проверяли.' },
      },
      every: {
        code: 'const scores = [92, 85, 48, 74];\n\nconst allPassed = scores.every((s) => s >= 50);\n\nconsole.log(allPassed);   // false',
        method: 'every', fn: '(s) => s >= 50', param: 's',
        items: ['92', '85', '48', '74'], rets: ['true', 'true', 'false', 'true'], result: 'false',
        lines: { start: 1, cb: 3, end: 5 },
        labels: { 4: 'Ответ `false`: не все сдали. Одного провала хватило — 74 не проверяли.' },
      },
    },

    memory: {
      ref: {
        code: 'const a = ["чай", "кофе"];\nconst b = a;\nb.push("какао");\nconsole.log(a.length);\n\nconst c = [...a];\nc.push("сок");\nconsole.log(a.length, c.length);',
        steps: [
          { line: 1, label: 'Массив — коробка в памяти. В `a` — стрелка к ней.', term: 'reference — ссылка', vars: [['a', { ref: 1 }, 'new']], heap: [{ id: 1, kind: 'array', props: [['0', '"чай"'], ['1', '"кофе"']], fresh: true }] },
          { line: 2, label: '`b = a` НЕ копирует! `b` — вторая стрелка к ТОЙ ЖЕ коробке.', term: 'shared reference — общая ссылка', vars: [['a', { ref: 1 }], ['b', { ref: 1 }, 'new']], heap: [{ id: 1, kind: 'array', props: [['0', '"чай"'], ['1', '"кофе"']] }] },
          { line: 3, label: 'Меняем через `b` — меняется коробка, а значит и `a`.', term: 'mutation — изменение на месте', vars: [['a', { ref: 1 }], ['b', { ref: 1 }]], heap: [{ id: 1, kind: 'array', props: [['0', '"чай"'], ['1', '"кофе"'], ['2', '"какао"', 'new']] }] },
          { line: 4, label: '`a.length` — 3. Сюрприз: мы `a` не трогали.', vars: [['a', { ref: 1 }], ['b', { ref: 1 }]], heap: [{ id: 1, kind: 'array', props: [['0', '"чай"'], ['1', '"кофе"'], ['2', '"какао"']] }], logs: ['3'] },
          { line: 6, label: '`[...a]` — НОВАЯ коробка, элементы высыпали из старой.', term: 'spread — разворот, копия', vars: [['a', { ref: 1 }], ['b', { ref: 1 }], ['c', { ref: 2 }, 'new']], heap: [{ id: 1, kind: 'array', props: [['0', '"чай"'], ['1', '"кофе"'], ['2', '"какао"']] }, { id: 2, kind: 'array', props: [['0', '"чай"'], ['1', '"кофе"'], ['2', '"какао"']], fresh: true }], logs: ['3'] },
          { line: 7, label: 'Меняем копию — оригинал цел.', vars: [['a', { ref: 1 }], ['b', { ref: 1 }], ['c', { ref: 2 }]], heap: [{ id: 1, kind: 'array', props: [['0', '"чай"'], ['1', '"кофе"'], ['2', '"какао"']] }, { id: 2, kind: 'array', props: [['0', '"чай"'], ['1', '"кофе"'], ['2', '"какао"'], ['3', '"сок"', 'new']] }], logs: ['3'] },
          { line: 8, label: 'Две разные коробки — 3 и 4.', vars: [['a', { ref: 1 }], ['b', { ref: 1 }], ['c', { ref: 2 }]], heap: [{ id: 1, kind: 'array', props: [['0', '"чай"'], ['1', '"кофе"'], ['2', '"какао"']] }, { id: 2, kind: 'array', props: [['0', '"чай"'], ['1', '"кофе"'], ['2', '"какао"'], ['3', '"сок"']] }], logs: ['3', '3 4'] },
        ],
      },
      obj: {
        code: 'const user = { name: "Айдай", age: 15 };\n\nconst older = { ...user, age: 16 };\n\nconsole.log(user.age, older.age);',
        steps: [
          { line: 1, label: 'Исходный объект.', vars: [['user', { ref: 1 }, 'new']], heap: [{ id: 1, props: [['name', '"Айдай"'], ['age', '15']], fresh: true }] },
          { line: 3, label: '`{ ...user }` — новая коробка со всеми свойствами `user`. Потом `age: 16` перезаписывает возраст — только в копии.', term: 'object spread — копия объекта', vars: [['user', { ref: 1 }], ['older', { ref: 2 }, 'new']], heap: [{ id: 1, props: [['name', '"Айдай"'], ['age', '15']] }, { id: 2, props: [['name', '"Айдай"'], ['age', '16', 'changed']], fresh: true }] },
          { line: 5, label: 'Оригинал 15, копия 16. Так обновляют данные в React — никогда не трогая старый объект.', term: 'immutable update — обновление без мутации', vars: [['user', { ref: 1 }], ['older', { ref: 2 }]], heap: [{ id: 1, props: [['name', '"Айдай"'], ['age', '15']] }, { id: 2, props: [['name', '"Айдай"'], ['age', '16']] }], logs: ['15 16'] },
        ],
      },
    },

    lab: {
      main: {
        var: 'arr',
        picks: [['[3, 8, 1, 6]', [3, 8, 1, 6]], ['[2, 4, 6]', [2, 4, 6]], ['[7]', [7]], ['[]', []]],
        rows: [
          ['arr.find((n) => n > 5)', (a) => [v(a.find((n) => n > 5)), a.find((n) => n > 5) === undefined ? 'undefined' : 'number', 'первый больше 5']],
          ['arr.findIndex((n) => n > 5)', (a) => [String(a.findIndex((n) => n > 5)), 'number', 'его индекс или -1']],
          ['arr.some((n) => n > 5)', (a) => [String(a.some((n) => n > 5)), 'boolean', 'хоть один больше 5?']],
          ['arr.every((n) => n % 2 === 0)', (a) => [String(a.every((n) => n % 2 === 0)), 'boolean', 'все чётные?']],
          ['arr.includes(8)', (a) => [String(a.includes(8)), 'boolean', 'есть ли именно 8']],
        ],
      },
    },

    guess: {
      main: {
        prompt: 'что вернёт?', cols: 4,
        items: [['[5, 9, 2].find((n) => n > 4)', '5 — первый', 'number'], ['[5, 9].find((n) => n > 10)', 'undefined', 'undefined'], ['[1, 2].findIndex((n) => n === 7)', '-1', 'number'], ['[].every((n) => n > 0)', 'true — пустой!', 'boolean'],
          ['[].some((n) => n > 0)', 'false', 'boolean'], ['[...[1, 2], 3]', '[1, 2, 3]', 'array'], ['{ ...{ a: 1 }, a: 2 }.a', '2', 'number'], ['[{ id: 1 }].includes({ id: 1 })', 'false — другой объект', 'boolean']],
      },
    },

    slides: [
      { type: 'cover', section: 'Начало', minutes: 1, notes: 'Урок 13 — последний перед DOM. Учимся находить один элемент, проверять весь массив и копировать данные. Главная идея урока — ссылки: переменная держит не коробку, а стрелку к ней. План: 5 — разминка, 40 — теория с памятью, 25 — вместе, 15 — сами, 5 — шпаргалка.' },
      { type: 'quiz', tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>filter</em>', lead: 'Прошлый урок.', minutes: 2,
        code: 'const tasks = [\n  { id: 1, done: true },\n  { id: 2, done: false },\n];\nconst r = tasks.filter((t) => t.id === 2);\nconsole.log(r.length);', question: 'Что выведется?', choices: ['0', '1', '2', 'undefined'], correct: 1,
        explain: 'filter всегда возвращает МАССИВ — здесь из одного элемента. А если нужен сам объект? Для этого — find.', notes: '' },
      { type: 'theory', tag: 'find', section: 'Поиск', title: 'find — <em>первый подходящий</em>', lead: 'Нужен один элемент, а не массив? find.', minutes: 3,
        code: 'const tasks = [\n  { id: 1, title: "Хлеб" },\n  { id: 2, title: "ДЗ" },\n];\n\ntasks.find((t) => t.id === 2)        // { id: 2, title: "ДЗ" }\ntasks.find((t) => t.id === 9)        // undefined\n\ntasks.findIndex((t) => t.id === 2)   // 1\ntasks.findIndex((t) => t.id === 9)   // -1\n\ntasks.find((t) => t.id === 9)?.title // undefined, без ошибки',
        items: [['find', 'Возвращает САМ элемент — первый, где функция дала `true`. Дальше не ищет.', 'find — найти'], ['Нет такого', '`find` → `undefined`, `findIndex` → `-1`. Защита — `?.` из урока 11.', 'not found — не найдено'], ['findIndex', 'Номер элемента. Нужен, чтобы заменить или удалить по индексу.', 'findIndex — найти индекс']],
        notes: 'filter → массив всех подходящих. find → один, первый. Сравните с прошлым слайдом-разминкой.' },
      { type: 'belt', demo: 'find', tag: 'конвейер', section: 'Поиск', title: 'find на <em>конвейере</em>', lead: 'Как только нашли — стоп.', minutes: 2, notes: 'Обратите внимание на третий элемент: он «пропущен» — find остановился.' },
      { type: 'theory', tag: 'some · every', section: 'Проверки', title: 'some и every — <em>да или нет</em>', lead: 'Вопрос ко всему массиву. Ответ — boolean.', minutes: 3,
        code: 'const ages = [12, 17, 21, 15];\n\nages.some((a) => a >= 18)    // true  — хоть один взрослый?\nages.every((a) => a >= 18)   // false — все взрослые?\n\nages.includes(21)            // true  — есть ли ИМЕННО 21\n\n// пустой массив\n[].some((a) => a > 0)        // false\n[].every((a) => a > 0)       // true  (никто не нарушил)',
        items: [['some', '«Хотя бы один?» — как `||` для всего массива. Первый `true` — стоп.', 'some — хотя бы один'], ['every', '«Все?» — как `&&` для всего массива. Первый `false` — стоп.', 'every — каждый'], ['includes', 'Ищет конкретное значение. Для условия — `some`.', 'includes — содержит']],
        notes: 'Связь с уроком 4: some — это ИЛИ, every — это И. Пустой every → true: «все ученики пустого класса сдали» — формально верно.' },
      { type: 'belt', demo: 'some', tag: 'конвейер', section: 'Проверки', title: 'some — <em>хоть один</em>', lead: 'Первый true — и ответ готов.', minutes: 2, notes: '' },
      { type: 'belt', demo: 'every', tag: 'конвейер', section: 'Проверки', title: 'every — <em>все до одного</em>', lead: 'Первый false — и ответ готов.', minutes: 2, notes: '' },
      { type: 'lab', tag: 'лаборатория', section: 'Проверки', title: 'Лаборатория <em>поиска</em>', lead: 'Выберите массив — смотрите ответы.', minutes: 3, notes: 'Пустой массив: find → undefined, findIndex → -1, some → false, every → true.' },
      { type: 'theory', tag: 'ссылки', section: 'Ссылки', title: 'Переменная — <em>стрелка</em>, не коробка', lead: 'Массивы и объекты живут в памяти отдельно. В переменной — только адрес.', minutes: 3,
        code: '// числа и строки копируются\nlet x = 5;\nlet y = x;\ny = 10;\nconsole.log(x);        // 5\n\n// массивы и объекты — нет!\nconst a = [1, 2];\nconst b = a;           // та же коробка\nb.push(3);\nconsole.log(a);        // [1, 2, 3]\nconsole.log(a === b);  // true',
        items: [['Примитивы', 'Число, строка, boolean — копируются целиком.', 'primitive — примитив'], ['Ссылочные', 'Массив и объект — переменная хранит ссылку на них.', 'reference type — ссылочный тип'], ['=== сравнивает адрес', 'Два одинаковых массива — разные коробки: `[1] === [1]` → `false`.', 'identity — один и тот же']],
        notes: 'Аналогия: две ссылки на один Google Doc. Кто-то правит — видят оба.' },
      { type: 'memory', demo: 'ref', tag: 'память', section: 'Ссылки', title: 'Ссылка и копия в <em>памяти</em>', lead: 'b = a — та же коробка. [...a] — новая.', minutes: 4, notes: 'Главный слайд урока. Задержитесь на шаге 2: две стрелки к одной коробке.' },
      { type: 'quiz', tag: 'проверка', section: 'Ссылки', title: 'Кто <em>изменился</em>?', lead: 'Копия или нет?', minutes: 1,
        code: 'const menu = ["чай"];\nconst copy = menu;\ncopy.push("кофе");\nconsole.log(menu.length);', question: 'Что выведется?', choices: ['1', '2', 'undefined', 'TypeError'], correct: 1,
        explain: '`copy = menu` — не копия, а вторая ссылка. push через copy поменял общую коробку → 2. Копия: `[...menu]`.', notes: '' },
      { type: 'theory', tag: 'spread', section: 'Spread', title: 'Spread — <em>высыпать</em> содержимое', lead: 'Три точки разворачивают массив или объект в новый.', minutes: 3,
        code: 'const a = ["чай", "кофе"];\n\nconst copy = [...a];               // копия\nconst more = [...a, "какао"];      // копия + новый в конец\nconst both = [...a, ...["сок"]];   // склеить два\n\nconst user = { name: "Айдай", age: 15 };\nconst copyU = { ...user };               // копия объекта\nconst older = { ...user, age: 16 };      // копия + изменение\nconst withCity = { ...user, city: "Ош" };',
        items: [['[...arr]', 'Новый массив с теми же элементами. Можно дописать ещё.', 'array spread — spread массива'], ['{ ...obj }', 'Новый объект с теми же свойствами.', 'object spread — spread объекта'], ['Порядок важен', 'Что написано ПОЗЖЕ — побеждает: `{ ...user, age: 16 }`.', 'override — перезапись']],
        notes: 'Копия поверхностная: вложенные объекты остаются общими. Подробно — в React, пока достаточно одного уровня.' },
      { type: 'memory', demo: 'obj', tag: 'память', section: 'Spread', title: 'Копия объекта в <em>памяти</em>', lead: 'Новая коробка + изменённое свойство.', minutes: 2, notes: '' },
      { type: 'theory', tag: 'без мутаций', section: 'Без мутаций', title: 'Менять, <em>не ломая</em>', lead: 'Три операции над списком — и оригинал всегда цел.', minutes: 4,
        code: 'const tasks = [\n  { id: 1, title: "Хлеб", done: false },\n  { id: 2, title: "ДЗ", done: false },\n];\n\n// добавить\nconst added = [...tasks, { id: 3, title: "Звонок", done: false }];\n\n// изменить один\nconst toggled = tasks.map((t) =>\n  t.id === 2 ? { ...t, done: true } : t\n);\n\n// удалить\nconst removed = tasks.filter((t) => t.id !== 1);',
        items: [['Добавить', '`[...arr, новый]` вместо `push`.', 'add — добавить'], ['Изменить', '`map` + `{ ...t, поле: значение }` для нужного, остальные — как есть.', 'update — обновить'], ['Удалить', '`filter` по условию «не этот».', 'remove — удалить']],
        notes: 'Это три главные операции React со списком. Ученики увидят их снова через 2 месяца.' },
      { type: 'guess', tag: 'игра', section: 'Закрепление', title: 'Что <em>вернёт</em>?', lead: 'Ученик отвечает — кликните по карточке.', minutes: 4, notes: 'Коварные: every на пустом → true; includes с объектом → false (другая коробка).' },
      { type: 'bugs', tag: 'отладка', section: 'Ошибки', title: 'Почему <em>не так</em>?', lead: 'Сначала группа объясняет причину. Потом откройте исправление.', minutes: 4, notes: 'Требуйте называть причину словами.' },
      { type: 'practice', practice: 'joint', tag: 'вместе', section: 'Практика', title: 'Вместе: <em>список задач</em>', lead: 'Каркас готов, в script.js — ТЗ. Ищем, проверяем и меняем задачи без мутаций.', minutes: 25, notes: 'Сценарий — teacher/JOINT-GUIDE.md.' },
      { type: 'practice', practice: 'solo', tag: 'сами', section: 'Практика', title: 'Самостоятельно: <em>сеансы в кино</em>', lead: 'Найти свободный сеанс, проверить места, забронировать в копии.', minutes: 15, notes: 'Спрашивайте: «оригинал изменился?» — и пусть проверяют выводом.' },
      { type: 'glossary', tag: 'словарь', section: 'Итог', title: 'Словарь <em>разработчика</em>', lead: 'Как это называют в документации, на собеседованиях и в команде.', minutes: 3, notes: 'Вы говорите русский термин — группа хором английский.' },
      { type: 'summary', part: 'concepts', tag: 'шпаргалка 1/2', section: 'Итог', title: 'Шпаргалка: <em>главное</em>', lead: 'Весь урок на одном экране.', minutes: 3, notes: 'Пусть сфотографируют или скачают.' },
      { type: 'summary', part: 'exceptions', tag: 'шпаргалка 2/2', section: 'Итог', title: 'Шпаргалка: <em>ловушки</em>', lead: 'Именно эти случаи дают ошибки в домашке.', minutes: 2, notes: 'Спросите 2–3 пункта: «почему так?»' },
      { type: 'end', section: 'Итог', minutes: 1, notes: 'Домашнее задание: склад без мутаций. ТЗ в комментариях script.js.' },
    ],

    bugs: [
      { title: 'Оригинал изменился', problem: 'Хотели копию списка с новой задачей, а новая задача появилась и в оригинале.', ask: 'Что на самом деле скопировал знак =?', task: 'Копия списка с новой задачей, оригинал без изменений.', got: 'Новая задача появилась и в оригинале.', bad: 'const copy = tasks;\ncopy.push(newTask);\n// tasks тоже изменился!', good: 'const copy = [...tasks, newTask];', why: '`=` копирует ссылку, а не массив. Новая коробка — только через `[...]`.' },
      { title: 'Название — undefined', problem: 'Хотели название задачи с id 2, а вывелось undefined.', ask: 'Что вернул filter?', task: 'Название задачи с id 2.', got: 'undefined.', bad: 'const t = tasks.filter((t) => t.id === 2);\nconsole.log(t.title);\n// undefined', good: 'const t = tasks.find((t) => t.id === 2);\nconsole.log(t.title);', why: '`filter` вернул массив `[{…}]` — у массива нет `title`. Один элемент — `find`.' },
      { title: 'Поиск упал', problem: 'Хотели название задачи с id 9, если она есть. А страница упала: TypeError.', ask: 'Что вернул find, если задачи нет?', task: 'Название задачи с id 9, если она есть.', got: 'TypeError: reading \'title\'.', bad: 'tasks.find((t) => t.id === 9).title;\n// TypeError: reading \'title\'', good: 'tasks.find((t) => t.id === 9)?.title;\n// undefined', why: '`find` вернул `undefined`. Читать свойство у `undefined` нельзя — нужен `?.`.' },
      { title: 'Возраст не обновился', problem: 'Хотели копию пользователя с возрастом 16, а возраст 15.', ask: 'Почему возраст перезаписался?', task: 'Копия пользователя с возрастом 16.', got: 'Возраст 15.', bad: 'const older = { age: 16, ...user };\nolder.age;  // 15', good: 'const older = { ...user, age: 16 };', why: 'Позже написанное побеждает. `...user` высыпал свой `age: 15` поверх 16.' },
      { title: 'Оригинал изменился', problem: 'Хотели новый список, где все задачи выполнены, а старый список тоже изменился.', ask: 'Что именно поменяли внутри map?', task: 'Новый список, где все задачи выполнены.', got: 'Старый список тоже изменился.', bad: 'const done = tasks.map((t) => {\n  t.done = true;\n  return t;\n});\n// tasks тоже изменился', good: 'const done = tasks.map((t) =>\n  ({ ...t, done: true })\n);', why: '`t` — ссылка на оригинальный объект. Меняем копию `{ ...t }`. Объект в стрелке — в круглых скобках.' },
      { title: 'Задача не нашлась', problem: 'Задача «Хлеб» с id 1 есть в списке, а includes выдал false.', ask: 'Почему includes не нашёл объект?', task: 'Есть ли задача «Хлеб» с id 1: true.', got: 'false.', bad: 'tasks.includes({ id: 1, title: "Хлеб" });\n// false', good: 'tasks.some((t) => t.id === 1);\n// true', why: 'Новый `{…}` — другая коробка, `===` сравнивает адреса. По условию ищет `some`.' },
    ],

    practice: {
      joint: {
        title: 'Список задач', files: 'index.html · script.js',
        tasks: [
          ['Найти', 'find', 'НОВОЕ'],
          ['Нет такой', 'find + ?.', 'урок 11'],
          ['Позиция', 'findIndex', 'НОВОЕ'],
          ['Проверки', 'some, every', 'НОВОЕ'],
          ['Копия', '[...tasks]', 'НОВОЕ: spread'],
          ['Добавить', '[...tasks, новая]', 'без мутаций'],
          ['Отметить', 'map + { ...t }', 'без мутаций'],
          ['Удалить', 'filter', 'урок 12'],
        ],
      },
      solo: {
        title: 'Сеансы в кино', files: 'index.html · script.js',
        tasks: [
          ['Свободный', 'find', 'первый'],
          ['Позиция', 'findIndex', 'индекс'],
          ['Аншлаг?', 'some', 'хоть один'],
          ['Все малые', 'every', 'все'],
          ['Есть фильм', 'map + includes', 'значение'],
          ['VIP-копия', '{ ...obj, … }', 'spread'],
          ['Бронь', 'map + spread', 'без мутаций'],
          ['Новый сеанс', '[...arr, x]', 'добавить'],
        ],
      },
    },

    glossary: [
      ['Найти первый', 'find', '«файнд»', 'arr.find(fn)'],
      ['Найти индекс', 'findIndex', '«файнд индекс»', 'arr.findIndex(fn)'],
      ['Хотя бы один', 'some', '«сам»', 'arr.some(fn)'],
      ['Каждый', 'every', '«эври»', 'arr.every(fn)'],
      ['Ссылка', 'reference', '«референс»', 'const b = a'],
      ['Примитив', 'primitive', '«примитив»', '5, "текст", true'],
      ['Ссылочный тип', 'reference type', '«ссылочный»', '[], {}'],
      ['Мутация', 'mutation', '«мутировать»', 'arr.push(x)'],
      ['Без мутаций', 'immutable update', '«иммутабельно»', '[...arr, x]'],
      ['Оператор расширения', 'spread operator', '«спред»', '[...arr]'],
      ['Копия объекта', 'object spread', '«спред объекта»', '{ ...obj }'],
      ['Поверхностная копия', 'shallow copy', '«шэллоу копи»', '[...arr]'],
      ['Перезапись', 'override', '«оверрайд»', '{ ...u, age: 16 }'],
      ['Не найдено', 'not found', '«андефайнд / минус один»', 'undefined · -1'],
    ],

    summary: [
      ['Поиск', 'find · findIndex', ['`find` — первый подходящий элемент.', 'Нет — `undefined`; `findIndex` → `-1`.', 'Безопасно: `find(…)?.title`.']],
      ['Проверки', 'some · every', ['`some` — хоть один `true` (ИЛИ).', '`every` — все `true` (И).', 'Оба останавливаются, как только ясен ответ.']],
      ['Ссылки', 'reference', ['Массив и объект — в переменной ссылка.', '`b = a` — та же коробка.', '`[1] === [1]` → `false`.']],
      ['Spread массива', '[...arr]', ['`[...a]` — копия.', '`[...a, x]` — копия + элемент.', '`[...a, ...b]` — склеить.']],
      ['Spread объекта', '{ ...obj }', ['`{ ...u }` — копия.', '`{ ...u, age: 16 }` — копия с изменением.', 'Позже написанное побеждает.']],
      ['Без мутаций', 'immutable', ['Добавить: `[...arr, x]`.', 'Изменить: `map` + `{ ...t, поле }`.', 'Удалить: `filter`.']],
    ],
    exceptions: [
      '`find` возвращает элемент, `filter` — массив. Не путайте.',
      'Не нашли → `undefined`. Свойство у него — TypeError, нужен `?.`.',
      '`findIndex` без находки → `-1`, а не `undefined`.',
      '`[].every(…)` → `true`, `[].some(…)` → `false`.',
      '`const b = a` — не копия, а вторая ссылка.',
      '`{ age: 16, ...user }` — `age` перезапишется обратно.',
      'Изменение `t.done = true` внутри `map` меняет оригинал.',
      'Объект в короткой стрелке — в круглых скобках: `(t) => ({ ...t })`.',
      '`includes({ id: 1 })` → `false`: новый объект — другая коробка.',
      'Spread копирует один уровень: вложенные объекты остаются общими.',
    ],
  };
})();
