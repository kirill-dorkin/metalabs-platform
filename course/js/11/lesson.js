/* JavaScript #11. Объекты. Стандарт 2 (как js/22): цели, пример из жизни, «Как думаете», пропуски с проверкой. */
(() => {
  // Без кода: одни и те же данные в шкафчиках с номерами (массив) и в подписанной карточке (объект).
  // Шаг 1 — спросить возраст, 2 — добавить хобби, 3 — вставить фамилию в начало.
  const LIFE = {
    arr: [['"Айдай"', '15', '"Ош"'], ['"Айдай"', '15', '"Ош"'], ['"Айдай"', '15', '"Ош"', '"футбол"'], ['"Асанова"', '"Айдай"', '15', '"Ош"', '"футбол"']],
    arrHl: [-1, 1, 3, 1], arrNew: [-1, -1, 3, 0],
    obj: [[['name', '"Айдай"'], ['age', '15'], ['city', '"Ош"']], [['name', '"Айдай"'], ['age', '15'], ['city', '"Ош"']],
      [['name', '"Айдай"'], ['age', '15'], ['city', '"Ош"'], ['hobby', '"футбол"']], [['surname', '"Асанова"'], ['name', '"Айдай"'], ['age', '15'], ['city', '"Ош"'], ['hobby', '"футбол"']]],
    objHl: ['', 'age', 'hobby', 'age'], objNew: ['', '', 'hobby', 'surname'],
    chip: [
      [['user[0]', '"Айдай"', 'первое — имя', ''], ['user.name', '"Айдай"', 'имя', '']],
      [['user[1]', '15', 'а что это: возраст? класс?', 'warn'], ['user.age', '15', 'сразу видно — возраст', 'ok']],
      [['user[3]', '"футбол"', 'надо помнить: 3 — хобби', 'warn'], ['user.hobby', '"футбол"', 'подпись говорит сама', 'ok']],
      [['user[1]', '"Айдай"', 'ждали 15 — всё съехало', 'bad'], ['user.age', '15', 'по-прежнему возраст', 'ok']],
    ],
    say: ['Массив — значения в шкафчиках с номерами 0, 1, 2. Объект — те же значения, но у каждого подпись. Нажимайте «Дальше» и сравнивайте.', 'Спросим возраст. `user[1]` — 15, но что это: возраст, класс, этаж? По коду не понять. `user.age` — сразу видно.', 'Добавили увлечение. В массиве теперь надо помнить: шкафчик № 3 — хобби. В объекте подпись `hobby` говорит сама за себя.'],
  };
  const LIFE_CSS = '<style>'
    + '.ob-wrap{flex:1;min-height:0;display:flex;flex-direction:column;gap:16px}.ob-cols{flex:1;min-height:0;display:grid;grid-template-columns:1fr 1fr;gap:22px}'
    + '.ob-col{--c:var(--warn);display:flex;flex-direction:column;gap:12px;min-height:0;border-radius:22px;border:2.5px solid var(--c);background:color-mix(in srgb,var(--c) 7%,var(--surface));padding:14px 22px 12px}.ob-col.obj{--c:var(--good)}'
    + '.ob-head{display:flex;justify-content:space-between;align-items:baseline;gap:12px}.ob-head b{font-size:30px}.ob-head span{font:600 17px var(--mono,monospace);color:var(--c)}'
    + '.ob-stage{flex:1;min-height:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px}.ob-cap{margin:0;min-height:58px;font-size:21px;line-height:1.35}'
    // шкафчики
    + '.lk-row{display:flex;gap:10px;justify-content:center}.lk{position:relative;width:108px;height:150px;border-radius:10px;background:linear-gradient(#cfd6dc,#b7c0c8);border:2px solid #8e99a3;box-shadow:inset 0 0 0 5px #c5cdd4,0 8px 16px rgba(0,0,0,.15);display:flex;flex-direction:column;align-items:center;padding-top:10px;transition:transform .35s,box-shadow .35s}'
    + '.lk::before{content:"";width:56px;height:16px;border-radius:3px;background:repeating-linear-gradient(#8e99a3 0 3px,transparent 3px 6px)}'
    + '.lk i{font:800 26px var(--mono,monospace);font-style:normal;color:#2f3a44;margin:8px 0 6px;background:#fff;border-radius:6px;padding:0 8px}.lk b{font:700 16px var(--mono,monospace);color:#1d1f24;background:#fffdf5;border-radius:6px;padding:4px 5px;max-width:100px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}'
    + '.lk.hl{transform:translateY(-8px);box-shadow:inset 0 0 0 5px #c5cdd4,0 0 0 5px #f2b13a,0 14px 22px rgba(0,0,0,.2)}.lk.fresh{animation:ob-in .5s}.lk.hl.bad{box-shadow:inset 0 0 0 5px #c5cdd4,0 0 0 5px #d64553,0 14px 22px rgba(0,0,0,.2)}'
    // карточка
    + '.ob-card{width:380px;max-width:100%;padding:12px 20px 14px;border-radius:14px;background:#fffdf5;color:#1d1f24;border:1px solid #e1dccd;box-shadow:0 14px 26px rgba(0,0,0,.14);transform:rotate(-1deg)}'
    + '.ob-card h4{margin:0 0 6px;font:700 15px var(--mono,monospace);letter-spacing:.1em;color:#6b6e78}.ob-row{display:flex;align-items:center;gap:12px;padding:3px 8px;border-radius:8px;transition:background .3s}'
    + '.ob-row i{font:700 19px var(--mono,monospace);font-style:normal;color:#1b6b4a;background:#dff3e8;border-radius:6px;padding:2px 10px;min-width:104px;text-align:center}.ob-row b{font:700 20px var(--mono,monospace)}.ob-row.hl{background:#d9f99d}.ob-row.fresh{animation:ob-in .5s}'
    + '@media (min-width:1001px){.ob-col.arr .ob-stage>.m-keep{zoom:1.2}}@keyframes ob-in{from{opacity:0;transform:translateY(-10px)}to{opacity:1;transform:none}}'
    // строка кода с ответом
    + '.ob-chip{display:flex;align-items:center;gap:12px;flex-wrap:wrap;justify-content:center;padding:10px 16px;border-radius:12px;background:#1d1f24;color:#e8e6df;font:600 19px var(--mono,monospace)}.ob-chip em{font-style:normal;color:#d9f99d}.ob-chip span{font:600 17px Inter,sans-serif;padding:3px 10px;border-radius:999px;background:#3a3d45}'
    + '.ob-chip.warn span{background:#f2b13a;color:#1d1f24}.ob-chip.ok span{background:#86d39b;color:#10331e}.ob-chip.bad span{background:#d64553;color:#fff}'
    + '</style>';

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
3. В script.js 9 шагов. В каждом шаге:
   «Что:» — что сделать;
   «Проверка:» — что должно появиться в консоли.
   В шагах 1–2 есть «Как:» — заготовка, вместо ___ впишите своё.
   В шагах 3–9 заготовки нет — пишете сами.
4. После каждого шага: Ctrl+S → F5 → сверьте вывод с «Проверкой».

Что нужно сделать (9 шагов):
• объект с ключами и значениями, чтение через точку;
• изменить, добавить и удалить свойство;
• массив внутри объекта и вложенный объект;
• безопасное чтение через ?.;
• массив объектов и цикл по нему;
• for…in — перебор ключей.

В конце файла письменно ответьте на 3 вопроса и сделайте «Своё задание».
Если что-то забыли — презентация урока или шпаргалка SUMMARY.md в архиве.`,
    },

    cover: {
      h1: 'Данные<br><span>с подписями</span>',
      sub: 'Массив хранит значения по номерам, объект — по именам: user.name, user.age. Так в программах описывают всё: товар, пользователя, заказ.',
      goals: [
        ['Создать объект и читать, менять, добавлять, удалять свойства', 'object'],
        ['Взять свойство по ключу из переменной — `obj[key]`', 'brackets'],
        ['Дойти до вложенного свойства без ошибки — `?.`', 'nested'],
        ['Перебрать массив объектов циклом', 'list'],
        ['Пройти по всем ключам объекта — `Object.keys`, `for…in`', 'keys'],
      ],
    },
    end: {
      next: 'методы массивов — forEach, map, filter и reduce: обрабатываем массивы объектов без ручных циклов.',
    },

    views: {
      // Без кода: шкафчики с номерами / подписанная карточка; под каждым — строка кода и что она даёт
      life(s, st, h) {
        const n = LIFE.chip.length - 1, i = Math.max(0, Math.min(st.step || 0, n));
        const lockers = '<div class="lk-row">' + LIFE.arr[i].map((v, k) => '<div class="lk' + (k === LIFE.arrHl[i] ? ' hl' + (i === 3 ? ' bad' : '') : '') + (k === LIFE.arrNew[i] ? ' fresh' : '') + '"><i>' + k + '</i><b>' + h.esc(v) + '</b></div>').join('') + '</div>';
        const card = '<div class="ob-card"><h4>УЧЕНИЦА</h4>' + LIFE.obj[i].map(([k, v]) => '<div class="ob-row' + (k === LIFE.objHl[i] ? ' hl' : '') + (k === LIFE.objNew[i] ? ' fresh' : '') + '"><i>' + k + '</i><b>' + h.esc(v) + '</b></div>').join('') + '</div>';
        const chip = ([code, val, note, cls]) => '<div class="ob-chip ' + cls + '"><code>' + h.esc(code) + '</code>→<em>' + h.esc(val) + '</em><span>' + h.esc(note) + '</span></div>';
        const col = (k, cls, name, sub, art) => '<div class="ob-col ' + cls + '"><div class="ob-head"><b>' + name + '</b><span>' + sub + '</span></div><div class="ob-stage">' + art + chip(LIFE.chip[i][k]) + '</div></div>';
        const out = i >= n
          ? '<div class="mem-step">' + h.rich('Фамилию вставили в начало — в массиве всё съехало: `user[1]` теперь «Айдай». В объекте `user.age` по-прежнему 15: значение ищут по имени, а не по месту. Поэтому товар, пользователя, заказ в программах хранят объектами.') + h.term('object — объект') + '</div>'
          : '<div class="mem-step">' + h.rich(LIFE.say[i]) + '</div>';
        return LIFE_CSS + '<div class="ob-wrap"><div class="ob-cols">' + col(0, 'arr', 'Массив', 'по номерам', '<div class="m-keep">' + lockers + '</div>') + col(1, 'obj', 'Объект', 'по именам', '<div class="m-keep">' + card + '</div>') + '</div>' + out + h.stepButtons(i, n + 1) + '</div>';
      },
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
      // угадываем ДО объяснения: у каждой карточки свой вопрос и «почему»; код — не длиннее 4 строк
      object: {
        prompt: 'что выведется?', cols: 2,
        items: [
          ['const user = { name: "Айдай", age: 15 };\nconsole.log(user.age);', '15', 'number', 'Что выведется?', '`user.age` — значение по ключу `age`. Ищем по имени, порядок свойств не важен.'],
          ['const user = { name: "Айдай" };\nconsole.log(user.phone);', 'undefined', 'undefined', 'Что выведется?', 'Свойства `phone` нет — объект вернёт `undefined`. Ошибки не будет.'],
          ['const user = { age: 15 };\nuser.age = 16;\nconsole.log(user.age);', '16', 'number', 'Что выведется?', 'Точка и `=` меняют значение. `const` не мешает: меняем содержимое объекта, а не саму переменную.'],
          ['const user = { name: "Айдай" };\nuser.city = "Ош";\nconsole.log(user.city);', 'Ош', 'string', 'Что выведется?', 'Свойства `city` не было — запись через точку его ДОБАВИЛА.'],
        ],
      },
      brackets: {
        prompt: 'что выведется?', cols: 2,
        items: [
          ['const user = { name: "Айдай" };\nconsole.log(user["name"]);', 'Айдай', 'string', 'Что выведется?', '`user["name"]` — то же, что `user.name`. Ключ в скобках пишут строкой.'],
          ['const user = { name: "Айдай" };\nconst key = "name";\nconsole.log(user[key]);', 'Айдай', 'string', 'Что выведется?', 'В скобках — переменная `key`, в ней «name». Ключ берётся из переменной.'],
          ['const user = { name: "Айдай" };\nconst key = "name";\nconsole.log(user.key);', 'undefined', 'undefined', 'А так?', 'Точка ищет ключ, который буквально называется «key». Такого нет — `undefined`.'],
          ['const user = { isVip: false };\nconsole.log("isVip" in user);', 'true', 'boolean', 'Что выведется?', '`in` проверяет, есть ли КЛЮЧ. Значение `false`, но ключ есть — `true`.'],
        ],
      },
      nested: {
        prompt: 'что выведется?', cols: 2,
        items: [
          ['const user = {\n  address: { city: "Бишкек" },\n};\nconsole.log(user.address.city);', 'Бишкек', 'string', 'Что выведется?', 'Идём вглубь цепочкой: сначала `address`, у него — `city`.'],
          ['const user = { hobbies: ["футбол", "шахматы"] };\nconsole.log(user.hobbies[1]);', 'шахматы', 'string', 'Что выведется?', '`user.hobbies` — массив. `[1]` — второй элемент, счёт с нуля.'],
          ['const user = { name: "Эмир" };\nconsole.log(user.address.city);', 'TypeError', 'error', 'Что будет?', '`user.address` — `undefined`. У `undefined` нет свойств — ошибка, код дальше не идёт.'],
          ['const user = { name: "Эмир" };\nconsole.log(user.address?.city);', 'undefined', 'undefined', 'А так?', '`?.` — «если слева `undefined`, остановись и верни `undefined`». Без ошибки.'],
        ],
      },
      list: {
        prompt: 'что выведется?', cols: 2,
        items: [
          ['const menu = [\n  { name: "Чай" }, { name: "Кофе" },\n];\nconsole.log(menu[1].name);', 'Кофе', 'string', 'Что выведется?', 'Слева направо: `menu[1]` — второй объект (счёт с нуля), у него — `name`.'],
          ['const menu = [{ name: "Чай" }, { name: "Кофе" }];\nconsole.log(menu.length);', '2', 'number', 'Что выведется?', 'В массиве два объекта — длина 2. Свойства внутри объектов не считаются.'],
          ['const menu = [{ price: 180 }, { price: 250 }];\nconsole.log(menu.price);', 'undefined', 'undefined', 'Что выведется?', 'У массива нет свойства `price` — оно у каждого объекта внутри. Нужно `menu[0].price` или цикл.'],
          ['for (const item of [{ name: "Чай" }]) {\n  console.log(item.name);\n}', 'Чай', 'string', 'Что выведется?', 'В `item` попадает объект целиком — дальше читаем его свойство.'],
        ],
      },
      keys: {
        prompt: 'что выведется?', cols: 2,
        items: [
          ['const coffee = { name: "Латте", price: 250 };\nconsole.log(Object.keys(coffee));', '["name", "price"]', 'array', 'Что выведется?', '`Object.keys` — массив всех ключей объекта.'],
          ['const coffee = { name: "Латте", price: 250 };\nconsole.log(Object.keys(coffee).length);', '2', 'number', 'Что выведется?', 'Массив ключей длиной 2 — значит, у объекта два свойства.'],
          ['const coffee = { name: "Латте" };\nfor (const key in coffee) {\n  console.log(key, coffee[key]);\n}', 'name Латте', 'string', 'Что выведется?', '`for…in` даёт ключи. Значение — через скобки: ключ лежит в переменной.'],
          ['const coffee = { name: "Латте" };\nfor (const x of coffee) {\n  console.log(x);\n}', 'TypeError', 'error', 'Что будет?', '`for…of` — для массивов. Объект так не перебрать: «not iterable».'],
        ],
      },
    },

    slides: [
      { self: "Тема урока — объекты: значения не по номерам, а по именам. Так в программах описывают товар, пользователя, заказ.\n\nНа обложке — что вы сможете после урока. В конце вернётесь к этому списку и проверите себя.", type: 'cover', section: 'Начало', minutes: 1, notes: 'Спросите: «как бы вы записали в программе ученика: имя, возраст, город?» — скорее всего массивом. Сегодня — почему объект лучше. Прочитайте 5 пунктов «вы сможете» — в конце вернёмся к ним.' },
      { self: "Разминка по уроку 10: `total` — «копилка». До цикла в ней 0, а цикл `for…of` по очереди кладёт в неё каждое число массива.\n\nСегодня тем же циклом будем считать цены в меню из объектов.", type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>циклы</em>', lead: 'Урок 10: копилка в цикле.', minutes: 2,
        code: 'let total = 0;\nfor (const n of [2, 4, 6]) {\n  total += n;\n}\nconsole.log(total);', question: 'Что выведется?', choices: ['6', '12', '246', '0'], correct: 1,
        explain: 'Копилка: 0 + 2 + 4 + 6 = 12. Сегодня так же сложим цены в меню.', notes: 'Голосование с устройств (кнопка на слайде). 30–70% верных — минута обсудить с соседом и переголосовать.' },
      { self: "Разминка по уроку 9: у массива счёт с нуля, `[1]` — второй элемент.\n\nА теперь вопрос, к которому вернёмся через минуту: что это за число 15 — возраст? класс? По коду не понять.", type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>массивы</em>', lead: 'Урок 9 — счёт с нуля.', minutes: 2,
        code: 'const user = ["Айдай", 15, "Ош"];\nconsole.log(user[1]);', question: 'Что выведется?', choices: ['15', 'Айдай', 'Ош', 'undefined'], correct: 0,
        explain: 'Счёт с нуля: `[1]` — второй элемент, 15. Но что такое 15 — по коду не понять. Сегодня — данные с подписями.', notes: 'Голосование с устройств. После ответа спросите: «а что такое 15?» — мостик к следующему слайду.' },

      // ── без кода: номер или имя
      { self: "Прежде чем писать код — зачем нужны объекты. Одни и те же данные об ученице лежат в шкафчиках с номерами (массив) и в карточке с подписями (объект).\n\nНажимайте «Дальше»: спросим возраст, добавим увлечение и вставим фамилию в начало. Следите, где данные остаются понятными.", type: 'life', steps: 4, id: 'life', tag: 'без кода', section: 'Зачем', title: 'Номер или <em>имя</em>?', lead: 'Одни и те же данные: в пронумерованных шкафчиках и в подписанной карточке.', minutes: 3, notes: 'Без кода, 3 минуты. Перед шагом 3 спросите: «что станет с user[1], если фамилию вставить в начало?» Главная мысль: по номеру надо помнить, что где лежит; по имени — не надо.' },

      // ── тема 1: объект
      { self: "Это новая запись — её ещё не объясняли. Подумайте, что выведется, и только потом откройте карточку — под ответом будет объяснение. Ошибиться не страшно: когда сначала думаешь сам, объяснение запоминается лучше.", type: 'guess', demo: 'object', tag: 'как думаете', section: 'Объект', title: 'Что выведет <em>объект</em>?', lead: 'Новое: { ключ: значение } и чтение через точку.', minutes: 2, notes: 'Пусть 2–3 человека скажут версии до открытия. Вторая карточка — нет свойства, а ошибки нет; третья — const, а меняется.' },
      { id: 'object', focus: [[1, 4], [6, 6], [7, 10]], self: "Объект пишут в фигурных скобках `{ }`. Внутри — пары `ключ: значение` через запятую; каждая пара — свойство объекта. Значение — любое: строка, число, массив, другой объект.\n\nЧитаем через точку: `user.name`. Меняем так же, через `=`. Если записать в свойство, которого нет, — оно добавится. `delete` удаляет свойство целиком. Нет свойства — `undefined`, без ошибки.\n\n`user` объявлен через `const`, но объект меняется: `const` запрещает заменить саму переменную, а не менять содержимое.", type: 'theory', tag: 'тема 1 из 5', section: 'Объект', title: 'Объект — <em>ключ: значение</em>', lead: 'Как анкета: каждое поле подписано — неважно, в каком порядке заполнили.', minutes: 3,
        code: 'const user = {\n  name: "Айдай",\n  age: 15,\n};\n\nconsole.log(user.name);        // Айдай\nuser.age = 16;                 // изменить\nuser.city = "Ош";              // добавить\ndelete user.age;               // удалить\nconsole.log(user.age, user.city); // undefined Ош',
        items: [['Как читать', '`name: "Айдай"` — ключ `name`, значение «Айдай». Пары через запятую, всё в `{ }`.', 'key-value pair — пара ключ-значение'], ['Читать', '`user.name` — значение по ключу. Нет ключа — `undefined`.', 'property — свойство'], ['Менять', '`user.age = 16` — изменить, новый ключ — добавить, `delete` — убрать.', 'delete — удалить свойство']],
        notes: 'Аналогия на весь урок — анкета: поля подписаны, порядок не важен.' },
      { self: "Здесь видно, что происходит в памяти. В переменной `user` хранится не сам объект, а стрелка к нему — объект лежит отдельно, как коробка с подписанными ячейками.\n\nНажимайте «Дальше» и до нажатия угадывайте: что изменится в коробке?", type: 'memory', demo: 'profile', tag: 'по шагам', section: 'Объект', title: 'Объект в <em>памяти</em>', lead: 'Коробка с подписанными ячейками: читаем, меняем, добавляем, удаляем.', minutes: 3, notes: 'Важно: переменная — стрелка к объекту. Это пригодится на уроке 13 (копии).' },
      { self: "Откройте VS Code и напишите сами. Слева данные — перепишите их в script.js. Справа: что сделать и заготовка, где вместо ___ впишите своё. Сверьте консоль с «Проверкой», только потом откройте решение.", type: 'try', tag: 'заполните пропуски', section: 'Объект', title: 'Латте <em>за 250</em>', lead: 'Что вписать вместо ___, чтобы вывести название и цену?', minutes: 2,
        code: 'const coffee = {\n  name: "Латте",\n  price: 250,\n};', task: 'Выведите название и цену одной командой. Потом поменяйте цену на 270, добавьте свойство `size` со значением "M" и выведите оба.',
        how: 'console.log(coffee.___, coffee.___);\ncoffee.price = ___;\ncoffee.___ = "M";\nconsole.log(coffee.price, coffee.size);', answer: 'console.log(coffee.name, coffee.price);\ncoffee.price = 270;\ncoffee.size = "M";\nconsole.log(coffee.price, coffee.size);', expect: ['Латте 250', '270 M'],
        lines: [['coffee.name, coffee.price', 'читаем по ключам: «Латте 250».'], ['coffee.price = 270', 'ключ есть — значение заменилось.'], ['coffee.size = "M"', 'ключа не было — свойство добавилось.']], notes: 'Спросите: «а если написать coffee.Price — с большой буквы?» → undefined: ключи различают регистр.' },
      { self: "Проверьте себя: удалили одно свойство. Что осталось?", type: 'quiz', vote: true, tag: 'проверка', section: 'Объект', title: 'После <em>delete</em>', lead: 'Удалили одно свойство — что осталось?', minutes: 2,
        code: 'const user = { name: "Айдай", age: 15 };\ndelete user.age;\nconsole.log(user.age, user.name);', question: 'Что выведется?', choices: ['undefined Айдай', '15 Айдай', 'null Айдай', 'ошибка'], correct: 0,
        explain: '`delete` убрал свойство целиком. Нет свойства — `undefined`, без ошибки. `name` на месте.', notes: 'Голосование с устройств. Если разброс — вернитесь на слайд «Объект в памяти».' },

      // ── тема 2: скобки
      { self: "Новое: квадратные скобки — второй способ обратиться к свойству. Подумайте, что выведется, и только потом откройте карточку.", type: 'guess', demo: 'brackets', tag: 'как думаете', section: 'Точка и скобки', title: 'Точка или <em>скобки</em>?', lead: 'Новое: user["name"] и ключ из переменной.', minutes: 2, notes: 'Главная — третья карточка: user.key. Пусть объяснят, почему undefined.' },
      { id: 'brackets', focus: [[2, 4], [5, 5], [6, 8]], self: "К свойству можно обратиться двумя способами: `user.name` и `user[\"name\"]` — это одно и то же.\n\nСкобки нужны, когда имя ключа лежит в переменной: `user[key]`. И когда в имени ключа пробел или дефис: `user[\"favorite color\"]`.\n\nГлавная ловушка: `user.key` ищет ключ, который буквально называется «key». Значение переменной через точку не подставляется — только через скобки.\n\n`\"name\" in user` — есть ли такой ключ: `true` или `false`.", type: 'theory', tag: 'тема 2 из 5', section: 'Точка и скобки', title: 'Квадратные скобки — <em>ключ из переменной</em>', lead: 'Когда имя свойства заранее неизвестно — например, его выбрал человек.', minutes: 2,
        code: 'const user = { name: "Айдай", "favorite color": "синий" };\nconst key = "name";\n\nconsole.log(user[key]);       // Айдай\nconsole.log(user.key);        // undefined\nconsole.log("name" in user);  // true\n\nconsole.log(user["favorite color"]);  // синий',
        items: [['Как читать', '`user[key]` — «возьми у `user` свойство, имя которого лежит в `key`».', 'bracket notation — скобочная запись'], ['Ловушка', '`user.key` ищет ключ «key» буквально — значение переменной не подставляется.', 'dot notation — точечная запись'], ['in и пробелы', '`"name" in user` — есть ли ключ. Ключ с пробелом — только в скобках.', 'in — есть ли ключ']],
        notes: 'Частая ошибка: user.key вместо user[key]. Точка всегда ищет буквально написанное имя.' },
      { self: "Лаборатория: объект `user = { name: \"Айдай\", age: 15, isVip: false }`, а ключ лежит в переменной `key`. Выбирайте разные ключи.\n\nСмотрите на `\"city\"`: ключа нет — значение `undefined`, а `key in user` — `false`. Теперь `\"isVip\"`: значение `false`, но ключ ЕСТЬ, поэтому `in` даёт `true`.\n\nПоследняя строка `user.key` всегда `undefined` — это та самая ловушка с точкой.", type: 'lab', tag: 'лаборатория', section: 'Точка и скобки', title: 'Выберите <em>ключ</em>', lead: 'user = { name: "Айдай", age: 15, isVip: false }', minutes: 2, notes: 'Нажмите "city" — undefined, ключа нет. "isVip" — false, но ключ ЕСТЬ: in → true. Последняя строка — ловушка с точкой.' },
      { self: "Откройте VS Code и напишите сами: перепишите данные, заполните заготовку и сверьте консоль с «Проверкой». Потом откройте решение.", type: 'try', tag: 'заполните пропуски', section: 'Точка и скобки', title: 'Цена <em>по выбору</em>', lead: 'Что вписать вместо ___, чтобы ключ взялся из переменной?', minutes: 2,
        code: 'const coffee = { name: "Латте", price: 250, size: "M" };\nconst field = "size";', task: 'Выведите значение свойства, имя которого лежит в `field`. Потом — есть ли у `coffee` ключ "sugar".',
        how: 'console.log(coffee___);\nconsole.log("sugar" ___ coffee);', answer: 'console.log(coffee[field]);\nconsole.log("sugar" in coffee);', expect: ['M', 'false'],
        lines: [['coffee[field]', 'в `field` — «size», значит это `coffee.size`: M.'], ['"sugar" in coffee', 'ключа нет — `false`.']], notes: 'Спросите: «а что выведет coffee.field?» → undefined, ловушка с точкой.' },

      // ── тема 3: вложенные
      { self: "Новое: объект внутри объекта и знак `?.`. Подумайте, что выведется, и только потом откройте карточку.", type: 'guess', demo: 'nested', tag: 'как думаете', section: 'Вложенные', title: 'Как дойти <em>до города</em>?', lead: 'Новое: объект внутри объекта и знак ?. — вопрос и точка.', minutes: 2, notes: 'Третья и четвёртая карточки — пара: без ?. ошибка, с ?. — undefined.' },
      { id: 'nested', focus: [[7, 8], [3, 3], [10, 11]], self: "Значением свойства может быть массив или другой объект. Тогда идём вглубь цепочкой: `user.address.city` — город из адреса, `user.hobbies[0]` — первое увлечение.\n\nОпасный случай: свойства `phone` нет, значит `user.phone` — это `undefined`. А у `undefined` нет никаких свойств, поэтому `user.phone.mobile` падает с ошибкой TypeError, и код дальше не выполняется.\n\nЗащита — `?.` (вопрос и точка): `user.phone?.mobile`. Если слева `undefined`, вместо ошибки получаем `undefined`.", type: 'theory', tag: 'тема 3 из 5', section: 'Вложенные', title: 'Вглубь: <em>цепочка точек</em>', lead: 'Как адрес на конверте: страна → город → улица → дом.', minutes: 3,
        code: 'const user = {\n  name: "Бекзат",\n  hobbies: ["футбол", "шахматы"],\n  address: { city: "Бишкек", house: 12 },\n};\n\nconsole.log(user.hobbies[0]);    // футбол\nconsole.log(user.address.city);  // Бишкек\n\n// user.phone.mobile → ✗ TypeError: phone нет\nconsole.log(user.phone?.mobile); // undefined',
        items: [['Как читать', '`user.address.city` — «у `user` возьми `address`, у него — `city`».', 'nested object — вложенный объект'], ['Массив внутри', '`user.hobbies[0]`, `user.hobbies.length` — как с любым массивом.', 'nested array — вложенный массив'], ['?.', 'Если слева `undefined` — вернёт `undefined` вместо ошибки.', 'optional chaining — опциональная цепочка']],
        notes: 'Cannot read properties of undefined — та же природа, что и null в DOM (урок 14). ?. — защита.' },
      { self: "Откройте VS Code и напишите сами: перепишите данные, заполните заготовку и сверьте консоль с «Проверкой». Потом откройте решение.", type: 'try', tag: 'заполните пропуски', section: 'Вложенные', title: 'Молоко <em>из добавок</em>', lead: 'Что вписать, чтобы пройти вглубь и не упасть на скидке?', minutes: 2,
        code: 'const coffee = {\n  name: "Латте",\n  extras: { syrup: "карамель", milk: "овсяное" },\n};', task: 'Выведите молоко из `extras`. Потом безопасно — процент скидки `percent` из `coffee.discount` (скидки у кофе нет).',
        how: 'console.log(coffee.___.___);\nconsole.log(coffee.discount___percent);', answer: 'console.log(coffee.extras.milk);\nconsole.log(coffee.discount?.percent);', expect: ['овсяное', 'undefined'],
        lines: [['coffee.extras.milk', 'вглубь: `extras`, у него — `milk`.'], ['coffee.discount?.percent', '`discount` нет — `?.` вернул `undefined` без ошибки.']], notes: 'Спросите: «а если убрать вопрос?» → TypeError, страница бы упала.' },
      { self: "Проверьте себя: один путь вглубь есть, другого нет.", type: 'quiz', vote: true, tag: 'проверка', section: 'Вложенные', title: 'Режиссёр <em>и награды</em>', lead: 'Один путь есть, другого нет.', minutes: 2,
        code: 'const film = {\n  director: { name: "Нолан" },\n};\nconsole.log(film.director.name, film.awards?.oscar);', question: 'Что выведется?', choices: ['Нолан undefined', 'Нолан и TypeError', 'undefined undefined', 'TypeError'], correct: 0,
        explain: '`director` есть — «Нолан». `awards` нет, но `?.` остановился без ошибки — `undefined`.', notes: 'Голосование с устройств. Спросите: «что будет без вопроса?»' },

      // ── тема 4: массив объектов
      { self: "Новое: массив, в котором лежат объекты. Подумайте, что выведется, и только потом откройте карточку.", type: 'guess', demo: 'list', tag: 'как думаете', section: 'Массив объектов', title: 'Чей это <em>name</em>?', lead: 'Новое: массив, в котором лежат объекты.', minutes: 2, notes: 'Третья карточка — частая ошибка: menu.price. У массива нет цены — она у каждого объекта.' },
      { id: 'list', focus: [[1, 5], [7, 7], [10, 12]], self: "Массив объектов — главная форма данных: каталог товаров, список учеников, заказы. Так данные приходят и с сервера.\n\n`menu[1].name` читается слева направо: элемент массива с номером 1 (второй, счёт с нуля), у него — свойство `name`.\n\nЦикл `for…of` из урока 10 работает как обычно: в `item` по очереди попадает каждый объект целиком, а дальше читаем его свойства через точку.", type: 'theory', tag: 'тема 4 из 5', section: 'Массив объектов', title: 'Массив <em>объектов</em>', lead: 'Как меню в кафе: у каждой позиции — название и цена.', minutes: 2,
        code: 'const menu = [\n  { name: "Чай", price: 180 },\n  { name: "Кофе", price: 250 },\n  { name: "Какао", price: 220 },\n];\n\nconsole.log(menu[1].name);  // Кофе\nconsole.log(menu.length);   // 3\n\nfor (const item of menu) {\n  console.log(item.name + " — " + item.price);\n}',
        items: [['Как читать', '`menu[1].name` — «второй объект в `menu`, его `name`».', 'array of objects — массив объектов'], ['Один вид', 'У каждого объекта одинаковые ключи — так их удобно перебирать.', 'access path — путь доступа'], ['Цикл', '`for…of` даёт объект целиком — дальше читаем свойства.', 'iteration — перебор']],
        notes: 'Именно в таком виде данные приходят с сервера (fetch, урок 23).' },
      { self: "Тот же цикл в памяти. Массив `menu` хранит стрелки на объекты. На каждом проходе `item` указывает на следующий объект, а `total` копит сумму цен.\n\nНажимайте «Дальше» и до нажатия угадывайте: на какой объект сейчас указывает `item` и сколько в `total`?", type: 'memory', demo: 'list', tag: 'по шагам', section: 'Массив объектов', title: 'Цикл <em>по меню</em>', lead: 'Массив хранит стрелки на объекты, item — по очереди на каждый.', minutes: 2, notes: 'Покажите, что item каждый раз указывает на другой объект.' },
      { self: "Откройте VS Code и напишите сами: перепишите меню, заполните заготовку и сверьте консоль с «Проверкой». Потом откройте решение.", type: 'try', tag: 'заполните пропуски', section: 'Массив объектов', title: 'Сумма <em>за заказ</em>', lead: 'Что вписать, чтобы сложить цены всех позиций?', minutes: 2,
        code: 'const menu = [\n  { name: "Чай", price: 180 },\n  { name: "Кофе", price: 250 },\n  { name: "Какао", price: 220 },\n];', task: 'Циклом `for…of` сложите цены всех позиций и выведите сумму.',
        how: 'let total = 0;\nfor (const item of ___) {\n  total += item.___;\n}\nconsole.log(total);', answer: 'let total = 0;\nfor (const item of menu) {\n  total += item.price;\n}\nconsole.log(total);', expect: ['650'],
        lines: [['for (const item of menu)', 'в `item` по очереди — каждый объект.'], ['total += item.price', 'копилка: 180, 430, 650.'], ['console.log(total)', 'после цикла — 650.']], notes: 'Спросите: «а если написать total += item?» → склеится строка с [object Object].' },

      // ── тема 5: все ключи
      { self: "Новое: как пройтись по объекту целиком. Подумайте, что выведется, и только потом откройте карточку.", type: 'guess', demo: 'keys', tag: 'как думаете', section: 'Все ключи', title: 'Как пройти <em>по всем ключам</em>?', lead: 'Новое: Object.keys и цикл for…in.', minutes: 2, notes: 'Последняя карточка — for…of по объекту. Свяжите: of — для массивов, in — для ключей.' },
      { id: 'keys', focus: [[3, 4], [5, 5], [7, 9]], self: "`Object.keys(coffee)` даёт массив всех ключей, `Object.values(coffee)` — массив всех значений. `\"price\" in coffee` — есть ли такой ключ.\n\nЦикл `for…in` перебирает ключи объекта. В `key` по очереди попадает имя свойства, а значение берём через скобки: `coffee[key]` — ключ ведь лежит в переменной.\n\nНе путайте: `for…of` — для массивов, `for…in` — для ключей объекта. `for…of` по объекту выдаст ошибку «not iterable».", type: 'theory', tag: 'тема 5 из 5', section: 'Все ключи', title: 'Все ключи и <em>значения</em>', lead: 'Как опись вещей в коробке: что лежит и сколько.', minutes: 2,
        code: 'const coffee = { name: "Латте", price: 250, size: "M" };\n\nconsole.log(Object.keys(coffee));   // ["name","price","size"]\nconsole.log(Object.values(coffee)); // ["Латте",250,"M"]\nconsole.log("price" in coffee);     // true\n\nfor (const key in coffee) {\n  console.log(key + ": " + coffee[key]);\n}',
        items: [['Как читать', '`Object.keys(coffee)` — «дай все ключи `coffee` массивом». `Object.values` — все значения.', 'Object.keys — ключи'], ['in', '`"price" in coffee` — есть ли ключ: `true` или `false`.', 'in — есть ли ключ'], ['for…in', 'Перебор ключей объекта. Значение — через `coffee[key]`.', 'for…in — перебор ключей']],
        notes: 'for…of по объекту не работает (TypeError: not iterable). Для объекта — for…in или Object.keys.' },
      { self: "Откройте VS Code и напишите сами: перепишите данные, заполните заготовку и сверьте консоль с «Проверкой». Потом откройте решение.", type: 'try', tag: 'заполните пропуски', section: 'Все ключи', title: 'Состав <em>напитка</em>', lead: 'Что вписать, чтобы вывести все свойства по строке?', minutes: 2,
        code: 'const coffee = { name: "Латте", price: 250, size: "M" };', task: 'Выведите, сколько у `coffee` свойств. Потом циклом `for…in` — каждое свойство строкой «ключ: значение».',
        how: 'console.log(Object.___(coffee).length);\nfor (const key ___ coffee) {\n  console.log(key + ": " + coffee[___]);\n}', answer: 'console.log(Object.keys(coffee).length);\nfor (const key in coffee) {\n  console.log(key + ": " + coffee[key]);\n}', expect: ['3', 'name: Латте', 'price: 250', 'size: M'],
        lines: [['Object.keys(coffee).length', 'массив из трёх ключей — 3 свойства.'], ['for (const key in coffee)', 'в `key` — «name», «price», «size».'], ['coffee[key]', 'значение по ключу из переменной — только скобки.']], notes: 'Спросите: «а если написать coffee.key?» → undefined три раза.' },

      { id: 'debug', self: "Шесть типичных ошибок с объектами. В каждой: что хотели сделать, что получилось и вопрос к вам. Ответьте на вопрос до того, как откроете исправление, — так ошибка запомнится.", type: 'bugs', tag: 'отладка', section: 'Ошибки', title: 'Почему <em>не так</em>?', lead: 'Сначала причина — словами. Потом исправление.', minutes: 3, notes: 'Требуйте называть причину словами.' },
      { self: "В классе этот код пишет преподаватель на экране, а группа подсказывает. Сделайте его сами.\n\nСкачайте ZIP, распакуйте и откройте папку в VS Code, а `index.html` — в браузере. Консоль: F12 → Console. В `script.js` задание написано в комментариях: код пишите под каждым шагом. «Как:» — заготовка: вместо ___ впишите своё.\n\nПосле каждого шага: Ctrl+S → F5 → сравните вывод в консоли со строкой «Проверка». Не совпало — перечитайте шаг и слайды урока.", type: 'practice', practice: 'joint', tag: 'вместе', section: 'Практика', title: 'Напиток <em>в меню</em>', lead: 'Пишет преподаватель, вы подсказываете: точка или скобки и что выведется.', minutes: 18, notes: 'Пишете вы, группа подсказывает. Перед каждым шагом: «точка или скобки?» и «что выведется?» — потом F5. Сценарий — teacher/JOINT-GUIDE.md.' },
      { self: "Проверьте себя: это те же пункты, что были на обложке. Получится сделать каждый без подсказки? Если не уверены — нажмите «К слайду» и вернитесь к теме.\n\nПотом пройдите тест урока — так преподаватель увидит, что тема закрыта. Дальше — самостоятельная работа и домашнее задание.", type: 'end', section: 'Итог', minutes: 3, notes: 'Пусть каждый про себя ответит на 5 пунктов. Потом тест урока — по его ошибкам соберите разминку следующего урока. Дальше — самостоятельная до конца урока. Домашка: профиль пользователя.' },
      { self: "Весь урок на одном экране. Если какая-то строка непонятна — вернитесь к слайду с этой темой (кнопка «Слайды» внизу справа или клавиша G).", type: 'summary', part: 'concepts', tag: 'шпаргалка', section: 'Итог', title: 'Весь урок <em>на одном экране</em>', lead: 'Сфотографируйте или скачайте — она есть в архиве.', minutes: 1, notes: 'Не читайте — покажите и скажите, что она есть в архиве (SUMMARY.md).' },
      { self: "Самостоятельная практика: карточка фильма — свойства, жанры-массив, режиссёр-объект и рейтинг. Перед каждым шагом спросите себя: точка или скобки? где массив, где объект?\n\nПодсказка «Как:» есть только в первом шаге — дальше пишите сами. После каждого шага сравнивайте вывод в консоли со строкой «Проверка».", type: 'practice', practice: 'solo', tag: 'сами', section: 'Практика', title: 'Карточка <em>фильма</em>', lead: 'Свойства, жанры-массив, режиссёр-объект и рейтинг.', minutes: 14, notes: 'После теста — до конца урока. Спрашивайте: «точка или скобки?», «где массив, где объект?». Не успели — доделывают дома.' },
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
})();
