/* JavaScript #11. Объекты */
window.LESSON = {
  track: 'js', n: 11, title: 'Объекты', standard: 2,
  methods: ['keys', 'values', 'entries', 'delete', 'in'],
  materials: {
    joint: { title: 'Вместе: напиток в меню', files: ['script.js', 'index.html'] },
    solo: { title: 'Самостоятельно: карточка фильма', files: ['script.js', 'index.html'] },
    homework: { title: 'Домашнее задание: профиль пользователя', files: ['script.js', 'index.html'] },
  },
  platform: {
    homework: `«Профиль пользователя»

Соберите профиль ученика как объект: имя, возраст, увлечения, адрес. Меняйте и добавляйте свойства, работайте с вложенным объектом и массивом друзей.

Как делать:
1. Скачайте homework.zip и распакуйте.
2. Откройте папку в VS Code, а index.html — в браузере. Консоль: F12 → Console.
3. В script.js только задание в комментариях. Код пишите под каждым шагом.
4. После каждого шага: Ctrl+S → F5 → сверьте вывод с «Проверкой».

Что нужно сделать (9 шагов):
• объект с ключами и значениями, чтение через точку;
• изменить, добавить и удалить свойство;
• массив внутри объекта и вложенный объект;
• безопасное чтение через ?.;
• массив объектов и цикл по нему;
• for…in — перебор ключей.

В конце файла письменно ответьте на 3 вопроса.
Если что-то забыли — презентация урока или шпаргалка SUMMARY.md в архиве.`,
  },

  cover: {
    h1: 'Данные<br><span>с подписями</span>',
    sub: 'Объекты: значения не по номерам, а по именам. user.name, user.age — и массивы объектов, из которых состоит любое приложение.',
    pills: ['{ ключ: значение }', 'obj.key', 'obj["key"]', 'delete', 'in', 'Object.keys', 'массив объектов'],
    console: [['user.name', '"Айдай"', 'string'], ['user["age"]', '15', 'number'], ['user.city', 'undefined', 'undefined'], ['Object.keys(user).length', '2', 'number']],
    input: 'const user = { name: "Айдай", age: 15 };',
  },
  end: {
    h1: 'Не номер, а имя —<br><em>и данные понятны.</em>',
    p: 'Объект хранит пары ключ — значение. Читаем через точку или квадратные скобки, меняем и добавляем так же. Массив объектов — главная форма данных: каталоги, пользователи, заказы.',
    tags: ['{ name: "Чай", price: 180 }', 'obj.price', 'obj[key]', 'delete obj.key', 'Object.keys(obj)', '[{…}, {…}]'],
    next: 'методы массивов — forEach, map, filter и reduce: обрабатываем массивы объектов без ручных циклов.',
  },

  memory: {
    profile: {
      code: 'const user = { name: "Айдай", age: 15 };\nconsole.log(user.name);\n\nuser.age = 16;\nuser.city = "Ош";\ndelete user.age;\n\nconsole.log(user.age, user.city);',
      steps: [
        { line: 1, label: 'Объект — коробка с подписанными ячейками. В переменной `user` — стрелка к этой коробке.', term: 'object — объект', vars: [['user', { ref: 1 }, 'new']], heap: [{ id: 1, kind: 'object', props: [['name', '"Айдай"'], ['age', '15']], fresh: true }] },
        { line: 2, label: 'Читаем через точку: `user.name`.', term: 'property — свойство', vars: [['user', { ref: 1 }]], heap: [{ id: 1, props: [['name', '"Айдай"', 'new'], ['age', '15']] }], logs: ['Айдай'] },
        { line: 4, label: 'Меняем свойство — так же через точку и `=`.', vars: [['user', { ref: 1 }]], heap: [{ id: 1, props: [['name', '"Айдай"'], ['age', '16', 'changed']] }], logs: ['Айдай'] },
        { line: 5, label: 'Записали в несуществующее свойство — оно ДОБАВИЛОСЬ.', term: 'add property — добавить свойство', vars: [['user', { ref: 1 }]], heap: [{ id: 1, props: [['name', '"Айдай"'], ['age', '16'], ['city', '"Ош"', 'new']] }], logs: ['Айдай'] },
        { line: 6, label: '`delete` убирает свойство целиком — и ключ, и значение.', term: 'delete — удалить свойство', vars: [['user', { ref: 1 }]], heap: [{ id: 1, props: [['name', '"Айдай"'], ['city', '"Ош"']] }], logs: ['Айдай'] },
        { line: 8, label: 'Нет свойства — `undefined`, ошибки нет. `const` не мешал: меняли содержимое, а не саму переменную.', vars: [['user', { ref: 1 }]], heap: [{ id: 1, props: [['name', '"Айдай"'], ['city', '"Ош"']] }], logs: ['Айдай', 'undefined Ош'] },
      ],
    },
    list: {
      code: 'const menu = [\n  { name: "Чай", price: 180 },\n  { name: "Кофе", price: 250 },\n];\n\nlet total = 0;\nfor (const item of menu) {\n  total += item.price;\n}\nconsole.log(total);',
      steps: [
        { line: [1, 2, 3, 4], label: 'Массив, внутри которого — объекты. Так выглядят почти все данные в приложениях.', term: 'array of objects — массив объектов', vars: [['menu', { ref: 1 }, 'new']], heap: [{ id: 1, kind: 'array', props: [['0', { ref: 2 }], ['1', { ref: 3 }]], fresh: true }, { id: 2, props: [['name', '"Чай"'], ['price', '180']], fresh: true }, { id: 3, props: [['name', '"Кофе"'], ['price', '250']], fresh: true }] },
        { line: 7, label: 'Первый проход: `item` указывает на объект #2.', vars: [['menu', { ref: 1 }], ['total', '0'], ['item', { ref: 2 }, 'new']], heap: [{ id: 1, kind: 'array', props: [['0', { ref: 2 }], ['1', { ref: 3 }]] }, { id: 2, props: [['name', '"Чай"'], ['price', '180', 'new']] }, { id: 3, props: [['name', '"Кофе"'], ['price', '250']] }] },
        { line: 8, label: '`item.price` — 180.', vars: [['menu', { ref: 1 }], ['total', '180', 'changed'], ['item', { ref: 2 }]], heap: [{ id: 1, kind: 'array', props: [['0', { ref: 2 }], ['1', { ref: 3 }]] }, { id: 2, props: [['name', '"Чай"'], ['price', '180']] }, { id: 3, props: [['name', '"Кофе"'], ['price', '250']] }] },
        { line: 8, label: 'Второй проход: `item` → #3, `total` = 430.', vars: [['menu', { ref: 1 }], ['total', '430', 'changed'], ['item', { ref: 3 }, 'changed']], heap: [{ id: 1, kind: 'array', props: [['0', { ref: 2 }], ['1', { ref: 3 }]] }, { id: 2, props: [['name', '"Чай"'], ['price', '180']] }, { id: 3, props: [['name', '"Кофе"'], ['price', '250', 'new']] }] },
        { line: 10, label: 'Цикл из урока 10 + объекты = подсчёт корзины, отчёта, рейтинга.', vars: [['menu', { ref: 1 }], ['total', '430']], heap: [{ id: 1, kind: 'array', props: [['0', { ref: 2 }], ['1', { ref: 3 }]] }, { id: 2, props: [['name', '"Чай"'], ['price', '180']] }, { id: 3, props: [['name', '"Кофе"'], ['price', '250']] }], logs: ['430'] },
      ],
    },
  },

  lab: {
    main: {
      var: 'key',
      picks: [['"name"', 'name'], ['"age"', 'age'], ['"isVip"', 'isVip'], ['"city"', 'city'], ['"hobby"', 'hobby']],
      rows: [
        ['user[key]', (k) => { const u = { name: 'Айдай', age: 15, isVip: false }; const v = u[k]; return [v === undefined ? 'undefined' : typeof v === 'string' ? '"' + v + '"' : String(v), v === undefined ? 'undefined' : typeof v, 'значение по ключу из переменной']; }],
        ['typeof user[key]', (k) => { const u = { name: 'Айдай', age: 15, isVip: false }; return ['"' + typeof u[k] + '"', 'string', 'тип значения']; }],
        ['key in user', (k) => { const u = { name: 'Айдай', age: 15, isVip: false }; return [String(k in u), 'boolean', 'есть ли такой ключ']; }],
        ['user.key', () => ['undefined', 'undefined', 'ищет ключ «key» буквально!']],
      ],
    },
  },

  guess: {
    main: {
      prompt: 'что вернёт?', cols: 4,
      items: [['user.name', '"Айдай"', 'string'], ['user.city', 'undefined', 'undefined'], ['user["age"]', '15', 'number'], ['"age" in user', 'true', 'boolean'],
        ['Object.keys(user)', '["name", "age"]', 'array'], ['typeof user', '"object"', 'string'], ['user.address?.city', 'undefined, без ошибки', 'undefined'], ['user.address.city', 'TypeError', 'error']],
    },
  },

  slides: [
    { self: "Сегодня — объекты. Массив хранит значения по номерам: 0, 1, 2. Объект хранит их по именам: `name`, `age`, `city`. Так описывают всё, что есть в приложениях: товар, пользователя, заказ.\n\nПлан: что такое объект, как читать и менять свойства, точка и квадратные скобки, объекты внутри объектов, массив объектов и перебор всех ключей. В конце — две практики и тест.", type: 'cover', section: 'Начало', minutes: 1, notes: 'Урок 11. Массив — список по номерам, объект — набор по именам. Вместе они описывают любые данные: товар, пользователя, заказ. План: 5 — разминка, 40 — теория с картами памяти, 25 — вместе, 15 — сами, 5 — шпаргалка.' },
    { self: "Разминка по прошлому уроку. `total` — «копилка»: до цикла в ней 0, а цикл `for…of` по очереди кладёт в неё каждое число массива.\n\nЕсли забыли, как работает `for…of`, — откройте урок 10, слайд «По массиву».", type: 'quiz', tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>циклы</em>', lead: 'Прошлый урок.', minutes: 2,
      code: 'let total = 0;\nfor (const n of [2, 4, 6]) {\n  total += n;\n}\nconsole.log(total);', question: 'Что выведется?', choices: ['6', '12', '246', '0'], correct: 1,
      explain: 'Копилка: 0 + 2 + 4 + 6 = 12.', notes: '' },
    { self: "Сравните две записи одного человека. В массиве `userArr[1]` — это 15, но по коду не понять, что это за число. В объекте `user.age` — сразу видно: возраст.\n\nОбъект пишут в фигурных скобках `{ }`. Внутри — пары `ключ: значение` через запятую. Каждая такая пара — свойство объекта. Значение может быть любым: строкой, числом, массивом, даже другим объектом.\n\nПорядок свойств не важен: к свойству обращаются по имени, а не по номеру.", type: 'theory', tag: 'объект', section: 'Объект', title: 'Объект — <em>ключ: значение</em>', lead: 'Не «нулевой, первый, второй», а «имя, возраст, город».', minutes: 3,
      code: '// массив — по номерам\nconst userArr = ["Айдай", 15, "Ош"];\nconsole.log(userArr[1]);  // 15 — а что это?\n\n// объект — по именам\nconst user = {\n  name: "Айдай",\n  age: 15,\n  city: "Ош",\n};\nconsole.log(user.age);    // 15 — понятно: возраст',
      items: [['Пара ключ — значение', '`name: "Айдай"`. Пары через запятую, всё в фигурных скобках.', 'key-value pair — пара ключ-значение'], ['Свойство', 'Каждая пара — свойство объекта. Значение — любое: строка, число, массив, объект.', 'property — свойство'], ['Порядок не важен', 'К свойству обращаемся по имени, а не по номеру.', 'object literal — литерал объекта']],
      notes: 'Аналогия: анкета. Поля подписаны — неважно, в каком порядке их заполнили.' },
    { self: "Здесь видно, что происходит в памяти. В переменной `user` хранится не сам объект, а стрелка к нему — объект лежит отдельно, как коробка с подписанными ячейками.\n\nЧитаем свойство через точку: `user.name`. Меняем так же, через `=`. Если записать в свойство, которого нет (`user.city = \"Ош\"`), оно добавится. `delete user.age` удаляет свойство целиком.\n\nОбратите внимание: `user` объявлен через `const`, но объект меняется. `const` запрещает заменить саму переменную, а не менять содержимое коробки.", type: 'memory', demo: 'profile', tag: 'память', section: 'Объект', title: 'Объект в <em>памяти</em>', lead: 'Читаем, меняем, добавляем и удаляем свойства — смотрим на коробку.', minutes: 4, notes: 'Важно: переменная — стрелка к объекту. Это пригодится на уроке 13 (копии).' },
    { self: "К свойству можно обратиться двумя способами: `user.name` и `user[\"name\"]` — это одно и то же.\n\nСкобки нужны в двух случаях. Первый: имя ключа лежит в переменной — тогда `user[key]`. Второй: в имени ключа пробел или дефис — `user[\"favorite color\"]`.\n\nГлавная ловушка: `user.key` ищет ключ, который буквально называется «key». Значение переменной `key` через точку не подставляется — только через скобки.", type: 'theory', tag: 'скобки', section: 'Точка и скобки', title: 'Точка или <em>квадратные скобки</em>', lead: 'Два способа обратиться к свойству.', minutes: 3,
      code: 'const user = { name: "Айдай", "favorite color": "синий" };\n\nconsole.log(user.name);     // Айдай\nconsole.log(user["name"]);  // Айдай — то же самое\n\nconst key = "name";\nconsole.log(user[key]);     // Айдай — ключ из переменной\nconsole.log(user.key);      // undefined — ищет ключ «key»!\n\n// ключ с пробелом — только в скобках\nconsole.log(user["favorite color"]);  // синий',
      items: [['Точка', 'Обычный способ. Ключ пишем как есть.', 'dot notation — точечная запись'], ['Скобки', 'Ключ — строка. Можно из переменной: `user[key]`.', 'bracket notation — скобочная запись'], ['Когда скобки', 'Ключ в переменной или с пробелом / дефисом.', 'dynamic key — динамический ключ']],
      notes: 'Частая ошибка: user.key вместо user[key]. Точка всегда ищет буквально написанное имя.' },
    { self: "Лаборатория: объект `user = { name: \"Айдай\", age: 15, isVip: false }`, а ключ лежит в переменной `key`. Выбирайте разные ключи.\n\nСмотрите на `\"city\"`: ключа нет — значение `undefined`, а `key in user` — `false`. Теперь `\"isVip\"`: значение `false`, но ключ ЕСТЬ, поэтому `in` даёт `true`. `in` проверяет наличие ключа, а не значение.\n\nПоследняя строка `user.key` всегда `undefined` — это та самая ловушка с точкой.", type: 'lab', tag: 'лаборатория', section: 'Точка и скобки', title: 'Лаборатория <em>ключей</em>', lead: 'user = { name: "Айдай", age: 15, isVip: false }. Выберите ключ.', minutes: 3, notes: 'Нажмите "city" — undefined, ключа нет. "isVip" — false, но ключ ЕСТЬ: in → true. Последняя строка — ловушка с точкой.' },
    { self: "Проверьте себя. Что вернёт объект, если спросить свойство, которого в нём нет?", type: 'quiz', tag: 'проверка', section: 'Точка и скобки', title: 'Нет такого <em>свойства</em>', lead: 'Обращаемся к тому, чего нет.', minutes: 1,
      code: 'const user = { name: "Айдай", age: 15 };\nconsole.log(user.phone);', question: 'Что выведется?', choices: ['null', 'undefined', '""', 'ReferenceError'], correct: 1,
      explain: 'Свойства нет — объект вернёт `undefined`. Ошибки не будет.', notes: '' },
    { self: "Значением свойства может быть массив или другой объект. Тогда идём вглубь цепочкой: `user.address.city` — город из адреса, `user.hobbies[0]` — первое увлечение.\n\nОпасный случай: свойства `phone` нет, значит `user.phone` — это `undefined`. А у `undefined` нет никаких свойств, поэтому `user.phone.mobile` падает с ошибкой TypeError, и код дальше не выполняется.\n\nЗащита — `?.` (вопрос и точка): `user.phone?.mobile`. Если слева `undefined`, вместо ошибки получаем `undefined`.", type: 'theory', tag: 'вложенные', section: 'Вложенные', title: 'Объекты <em>внутри</em> объектов', lead: 'Значение свойства может быть массивом или другим объектом.', minutes: 3,
      code: 'const user = {\n  name: "Бекзат",\n  hobbies: ["футбол", "шахматы"],\n  address: { city: "Бишкек", house: 12 },\n};\n\nconsole.log(user.hobbies[0]);    // футбол\nconsole.log(user.address.city);  // Бишкек\n\n// user.phone.mobile → ✗ TypeError: phone нет\nconsole.log(user.phone?.mobile); // undefined — без ошибки',
      items: [['Цепочка точек', 'Идём вглубь: `user.address.city`.', 'nested object — вложенный объект'], ['Массив внутри', '`user.hobbies[0]`, `user.hobbies.length` — как с любым массивом.', 'nested array — вложенный массив'], ['?.', 'Если слева `undefined` — вернёт `undefined` вместо ошибки.', 'optional chaining — опциональная цепочка']],
      notes: 'Cannot read properties of undefined — та же природа, что и null в DOM (урок 14). ?. — защита.' },
    { self: "Массив объектов — главная форма данных: каталог товаров, список учеников, заказы. Так данные приходят и с сервера.\n\n`menu[1].name` читается слева направо: элемент массива с номером 1 (второй, счёт с нуля), у него — свойство `name`.\n\nЦикл `for…of` из урока 10 работает как обычно: в `item` по очереди попадает каждый объект целиком, а дальше читаем его свойства через точку.", type: 'theory', tag: 'массив объектов', section: 'Массив объектов', title: 'Массив <em>объектов</em>', lead: 'Главная форма данных: каталог, пользователи, заказы.', minutes: 3,
      code: 'const menu = [\n  { name: "Чай", price: 180 },\n  { name: "Кофе", price: 250 },\n  { name: "Какао", price: 220 },\n];\n\nconsole.log(menu[1].name);  // Кофе\nconsole.log(menu.length);   // 3\n\nfor (const item of menu) {\n  console.log(item.name + " — " + item.price);\n}',
      items: [['Список однотипных', 'Каждый элемент — объект с одинаковыми ключами.', 'array of objects — массив объектов'], ['Индекс и точка', '`menu[1].name` — второй товар, его название.', 'access path — путь доступа'], ['Цикл', '`for…of` даёт объект целиком — дальше читаем свойства.', 'iteration — перебор']],
      notes: 'Именно в таком виде данные приходят с сервера (fetch, урок 23).' },
    { self: "Тот же цикл в памяти. Массив `menu` хранит стрелки на объекты. На каждом проходе `item` указывает на следующий объект, а `total` копит сумму цен: 0 → 180 → 430.", type: 'memory', demo: 'list', tag: 'память', section: 'Массив объектов', title: 'Массив объектов в <em>памяти</em>', lead: 'Массив хранит стрелки на объекты. Цикл проходит по ним.', minutes: 3, notes: 'Покажите, что item каждый раз указывает на другой объект.' },
    { self: "Как пройтись по объекту целиком. `Object.keys(coffee)` даёт массив всех ключей, `Object.values(coffee)` — массив всех значений. `\"price\" in coffee` — есть ли такой ключ.\n\nЦикл `for…in` перебирает ключи объекта. В `key` по очереди попадает имя свойства, а значение берём через скобки: `coffee[key]` — ключ ведь лежит в переменной.\n\nНе путайте: `for…of` — для массивов, `for…in` — для ключей объекта. `for…of` по объекту выдаст ошибку «not iterable».", type: 'theory', tag: 'ключи', section: 'Все ключи', title: 'Все ключи и <em>значения</em>', lead: 'Как пройтись по объекту целиком.', minutes: 2,
      code: 'const coffee = { name: "Латте", price: 250, size: "M" };\n\nconsole.log(Object.keys(coffee));   // ["name","price","size"]\nconsole.log(Object.values(coffee)); // ["Латте",250,"M"]\nconsole.log("price" in coffee);     // true\n\nfor (const key in coffee) {\n  console.log(key + ": " + coffee[key]);\n}',
      items: [['Object.keys', 'Массив всех ключей. `.length` — сколько свойств.', 'Object.keys — ключи'], ['Object.values', 'Массив всех значений.', 'Object.values — значения'], ['for…in', 'Перебор ключей объекта. Значение — через `obj[key]`.', 'for…in — перебор ключей']],
      notes: 'for…of по объекту не работает (TypeError: not iterable). Для объекта — for…in или Object.keys.' },
    { self: "Закрепление. Объект для всех карточек один: `user = { name: \"Айдай\", age: 15 }`. Ответьте на каждую карточку сами и только потом открывайте.\n\nСамые коварные — последние две: `user.address?.city` и `user.address.city`.", type: 'guess', tag: 'игра', section: 'Закрепление', title: 'Что <em>вернёт</em>?', lead: 'const user = { name: "Айдай", age: 15 }. Ученик отвечает — кликните по карточке.', minutes: 4, notes: 'Коварные: user.city — undefined без ошибки, а user.address.city — TypeError: у undefined нет свойств. ?. — защита.' },
    { self: "Шесть типичных ошибок. В каждой: что хотели сделать, что получилось и вопрос к вам. Ответьте на вопрос до того, как откроете исправление, — так ошибка запомнится.", type: 'bugs', tag: 'отладка', section: 'Ошибки', title: 'Почему <em>не так</em>?', lead: 'Сначала группа объясняет причину. Потом откройте исправление.', minutes: 4, notes: 'Требуйте называть причину словами.' },
    { self: "В классе эту практику делают вместе с преподавателем. Сделайте её сами.\n\nСкачайте ZIP, распакуйте и откройте папку в VS Code, а `index.html` — в браузере. Консоль: F12 → Console. В `script.js` есть только задание в комментариях: код пишите под каждым шагом.\n\nПосле каждого шага: Ctrl+S → F5 в браузере → сравните вывод в консоли со строкой «Проверка» этого шага. Не совпало — перечитайте шаг и слайды урока.", type: 'practice', practice: 'joint', tag: 'вместе', section: 'Практика', title: 'Вместе: <em>напиток в меню</em>', lead: 'Каркас готов, в script.js — ТЗ. Объект напитка и меню из объектов.', minutes: 25, notes: 'Сценарий — teacher/JOINT-GUIDE.md.' },
    { self: "Самостоятельная практика: всё то же самое на карточке фильма. Помогут приёмы из практики с напитком — подглядывать в неё можно.\n\nПосле каждого шага сравнивайте вывод в консоли со строкой «Проверка».", type: 'practice', practice: 'solo', tag: 'сами', section: 'Практика', title: 'Самостоятельно: <em>карточка фильма</em>', lead: 'Свойства, жанры-массив, режиссёр-объект и рейтинг.', minutes: 15, notes: 'Спрашивайте: «точка или скобки?», «где массив, где объект?».' },
    { self: "Словарь урока: как эти вещи называют по-английски — в документации, в ошибках браузера и в работе.", type: 'glossary', tag: 'словарь', section: 'Итог', title: 'Словарь <em>разработчика</em>', lead: 'Как это называют в документации, на собеседованиях и в команде.', minutes: 3, notes: 'Вы говорите русский термин — группа хором английский.' },
    { self: "Весь урок на одном экране. Если какая-то строка непонятна — вернитесь к слайду с этой темой (кнопка «Слайды» внизу справа или клавиша G).", type: 'summary', part: 'concepts', tag: 'шпаргалка 1/2', section: 'Итог', title: 'Шпаргалка: <em>главное</em>', lead: 'Весь урок на одном экране.', minutes: 3, notes: 'Пусть сфотографируют или скачают.' },
    { self: "Ловушки — именно на них чаще всего ошибаются в домашке. Про каждую спросите себя: «почему так?». Если не можете объяснить — вернитесь к слайду с этой темой.", type: 'summary', part: 'exceptions', tag: 'шпаргалка 2/2', section: 'Итог', title: 'Шпаргалка: <em>ловушки</em>', lead: 'Именно эти случаи дают ошибки в домашке.', minutes: 2, notes: 'Спросите 2–3 пункта: «почему так?»' },
    { self: "Урок пройден. Осталось два шага: пройдите тест урока — так преподаватель увидит, что тема закрыта, — и сделайте домашнее задание.", type: 'end', section: 'Итог', minutes: 1, notes: 'Домашнее задание: профиль пользователя. ТЗ в комментариях script.js.' },
  ],

  bugs: [
    { title: 'Цена — undefined', problem: 'Хотели вывести цену товара по ключу из переменной key, а вывелось undefined.', ask: 'Что ищет запись item.key?', task: 'Вывести цену товара.', got: 'undefined.', bad: 'const item = { name: "Чай", price: 180 };\nconst key = "price";\nconsole.log(item.key); // undefined', good: 'const item = { name: "Чай", price: 180 };\nconst key = "price";\nconsole.log(item[key]); // 180', why: 'Точка ищет ключ с именем «key» буквально. Значение переменной — через скобки.' },
    { title: 'Код не запускается', problem: 'Хотели объект пользователя с именем и возрастом, а код не запустился: SyntaxError.', ask: 'Чего не хватает между свойствами?', task: 'Объект пользователя с именем и возрастом.', got: 'SyntaxError.', bad: 'const user = {\n  name: "Айдай"\n  age: 15\n};\n// SyntaxError', good: 'const user = {\n  name: "Айдай",\n  age: 15,\n};', why: 'Свойства разделяются запятыми. Запятая после последнего — можно и даже удобно.' },
    { title: 'Город — ошибка', problem: 'Хотели узнать город пользователя, если он есть, а страница упала: TypeError.', ask: 'Как безопасно идти вглубь объекта?', task: 'Узнать город, если он есть.', got: 'TypeError — страница упала.', bad: 'const user = { name: "Эмир" };\nconsole.log(user.address.city);\n// TypeError', good: 'const user = { name: "Эмир" };\nconsole.log(user.address?.city); // undefined', why: '`user.address` — `undefined`, у него нет свойств. `?.` останавливается без ошибки.' },
    { title: 'Перебор не работает', problem: 'Хотели перебрать свойства пользователя, а получили TypeError: user is not iterable.', ask: 'Какой перебор подходит для объекта?', task: 'Перебрать свойства пользователя.', got: 'TypeError: user is not iterable.', bad: 'const user = { name: "Эмир", age: 14 };\nfor (const x of user) {\n  console.log(x);\n}\n// TypeError: user is not iterable', good: 'const user = { name: "Эмир", age: 14 };\nfor (const key in user) {\n  console.log(key, user[key]);\n}', why: '`for…of` — для массивов. Для объекта — `for…in` или `Object.keys(user)`.' },
    { title: 'Объект не создался', problem: 'Хотели объект напитка с названием «Латте», а код не запустился: SyntaxError.', ask: 'Какой знак нужен внутри объекта?', task: 'Объект напитка с названием «Латте».', got: 'SyntaxError.', bad: 'const coffee = { name = "Латте" };\n// SyntaxError', good: 'const coffee = { name: "Латте" };\nconsole.log(coffee.name); // Латте', lint: { allow: ['name'] }, why: 'Внутри объекта — двоеточие. `=` — для переменных снаружи.' },
    { title: 'Стиль не создался', problem: 'Хотели объект со свойством font-size, а код не запустился: SyntaxError.', ask: 'Как записать ключ с дефисом?', task: 'Объект со свойством размера шрифта.', got: 'SyntaxError.', bad: 'const style = { font-size: 16 };\n// SyntaxError', good: 'const style = { "font-size": 16 };\nconsole.log(style["font-size"]); // 16', lint: { allow: ['font', 'size'] }, why: 'Имя с дефисом или пробелом — в кавычках, а читаем через скобки.' },
  ],

  practice: {
    joint: {
      title: 'Напиток в меню', files: 'index.html · script.js',
      tasks: [
        ['Напиток', '{ name: …, price: … }', 'НОВОЕ: объект'],
        ['Ключ в переменной', 'coffee[key]', 'НОВОЕ: скобки'],
        ['Изменить и добавить', 'coffee.price = 270', 'НОВОЕ'],
        ['Удалить', 'delete, in', 'НОВОЕ'],
        ['Все ключи', 'Object.keys', 'урок 9: join'],
        ['Добавки', 'coffee.extras.milk', 'НОВОЕ: вложенный'],
        ['Меню', '[{…}, {…}]', 'НОВОЕ: массив объектов'],
        ['Строки меню', 'for…of + item.name', 'урок 10'],
      ],
    },
    solo: {
      title: 'Карточка фильма', files: 'index.html · script.js',
      tasks: [
        ['Фильм', 'film.title', 'точка'],
        ['Жанры', 'film.genres[0]', 'массив внутри'],
        ['Изменить', 'film.rating = …', 'запись'],
        ['Ключ', 'film[field]', 'скобки'],
        ['Сколько свойств', 'Object.keys', 'ключи'],
        ['Режиссёр', 'film.director.name', 'вложенный'],
        ['Награды', '?.', 'безопасно'],
        ['Лучший', 'цикл по массиву', 'максимум'],
      ],
    },
  },

  glossary: [
    ['Объект', 'object', '«объект», «обжект»', '{ name: "Чай" }'],
    ['Свойство', 'property', '«проперти», «поле»', 'user.name'],
    ['Ключ', 'key', '«ключ», «кей»', '"name"'],
    ['Значение', 'value', '«значение»', '"Айдай"'],
    ['Пара ключ-значение', 'key-value pair', '«пара»', 'age: 15'],
    ['Точечная запись', 'dot notation', '«через точку»', 'user.age'],
    ['Скобочная запись', 'bracket notation', '«через скобки»', 'user["age"]'],
    ['Вложенный объект', 'nested object', '«вложенный»', 'user.address.city'],
    ['Опциональная цепочка', 'optional chaining', '«вопрос-точка»', 'user.phone?.mobile'],
    ['Массив объектов', 'array of objects', '«список объектов»', '[{…}, {…}]'],
    ['Удалить свойство', 'delete', '«делит»', 'delete user.age'],
    ['Есть ли ключ', 'in operator', '«ин»', '"age" in user'],
    ['Ключи объекта', 'Object.keys', '«обжект кейс»', 'Object.keys(user)'],
    ['Перебор ключей', 'for…in', '«фор ин»', 'for (const k in user)'],
  ],

  summary: [
    ['Объект', 'object', ['`{ ключ: значение, … }` — пары через запятую.', 'Значение — любое: число, строка, массив, объект.', 'Порядок свойств не важен.']],
    ['Чтение и запись', 'property access', ['`obj.key` — прочитать.', '`obj.key = x` — изменить или добавить.', '`delete obj.key` — удалить.']],
    ['Скобки', 'brackets', ['`obj["key"]` — то же, что точка.', '`obj[variable]` — ключ из переменной.', 'Ключ с пробелом — только в скобках.']],
    ['Вглубь', 'nested', ['`user.address.city`, `user.hobbies[0]`.', 'Нет свойства — `undefined`.', '`?.` — безопасно, без TypeError.']],
    ['Массив объектов', 'array of objects', ['`menu[1].name` — индекс, потом ключ.', '`for (const item of menu)` — каждый объект.', 'Так выглядят данные с сервера.']],
    ['Все свойства', 'keys · in', ['`Object.keys(obj)` — массив ключей.', '`"key" in obj` — есть ли ключ.', '`for (const k in obj)` — перебор.']],
  ],
  exceptions: [
    '`obj.key` ищет ключ «key», а не значение переменной `key` — нужно `obj[key]`.',
    'Нет свойства → `undefined`, без ошибки.',
    'Свойство у `undefined` → TypeError. Защита — `?.`.',
    'Внутри объекта — двоеточие и запятые, не `=` и не `;`.',
    '`const` объект можно менять: `user.age = 16` — работает.',
    '`for…of` по объекту — ошибка «not iterable».',
    '`"a" in { a: 0 }` → `true`: ключ есть, даже если значение ложное.',
    'Ключи с дефисом или пробелом — в кавычках: `{ "font-size": 16 }`.',
    '`typeof {}` и `typeof []` — оба `"object"`.',
    '`delete` удаляет свойство целиком, `obj.key = undefined` оставляет ключ.',
  ],
};
