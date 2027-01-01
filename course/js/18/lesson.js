/* JavaScript #18. Создание элементов. Стандарт 2 (как js/22): цели, пример из жизни, «Как думаете», пропуски: меню на слайде строится из кода, кнопки «✕» нажимаются.
   23.12: пять тем (создать, место и удаление, список из массива, кнопка у строки, добавить из формы); «без кода» про ценники по списку товаров. */
(() => {
  const LIST_CSS = 'h1{margin:0 0 12px;font-size:26px}ul{list-style:none;padding:0;margin:0;display:grid;gap:8px}li{display:flex;justify-content:space-between;align-items:center;padding:12px 16px;border-radius:12px;background:#fffdf8;border:1px solid #e4e2da;font:600 18px Inter;animation:pop .35s ease}li.new{border-color:#86a91a;background:#f4fbe6}@keyframes pop{from{transform:scale(.9);opacity:0}}button{border:0;border-radius:9px;padding:8px 14px;background:#1d1f24;color:#fff;font:700 15px Inter;cursor:pointer}.del{background:#f1efe8;color:#c8364a}input{font:500 16px Inter;padding:9px 12px;border:2px solid #d9d7cf;border-radius:10px}.row{display:flex;gap:8px;margin-bottom:12px}';
  // меню кофейни: то же, что в практике урока
  const PAGE = '<h1>Меню кофейни «Утро»</h1>\n<ul id="menu">\n  <li>Чай — 180 сом</li>\n  <li>Кофе — 250 сом</li>\n</ul>';
  const EMPTY = '<h1>Меню кофейни «Утро»</h1>\n<ul id="menu"></ul>';
  const TRY_CSS = 'body{margin:0;padding:12px 18px;font:16px/1.4 Inter,Arial,sans-serif;color:#1d1f24;background:#f6f6f1}h1{margin:0 0 10px;font-size:22px}ul{list-style:none;padding:0;margin:0;max-width:460px;display:grid;gap:6px}li{display:flex;justify-content:space-between;align-items:center;padding:8px 14px;background:#fff;border:1px solid #e2e2da;border-radius:10px;font-weight:600}li.new{border-color:#86a91a;background:#f4fbe6}li button{border:0;border-radius:8px;padding:4px 10px;cursor:pointer;font:700 14px Inter,sans-serif;background:#f1efe8;color:#c8364a}';
  const run = (answer, page = PAGE) => page + '<script>' + answer + '<\/script>';

  window.LESSON = {
    track: 'js', n: 18, title: 'Создание элементов', standard: 2,
    methods: ['createElement', 'append', 'prepend', 'remove', 'push', 'preventDefault', 'reset', 'trim'],
    materials: {
      joint: { title: 'Практика: меню кофейни из массива', files: ['script.js', 'index.html', 'style.css'] },
      solo: { title: 'Дополнительно: список гостей', files: ['script.js', 'index.html', 'style.css'] },
      homework: { title: 'Домашнее задание: список задач из массива', files: ['script.js', 'index.html', 'style.css'] },
    },
    platform: {
      homework: `«Список задач из массива»

В HTML пустой список, а все задачи лежат в массиве объектов. Вы рисуете их на странице, отмечаете выполненные по клику, добавляете новые из поля и убираете выполненные. Статистика сверху всегда верная.

Как делать:
1. Скачайте homework.zip и распакуйте.
2. Откройте папку в VS Code, а index.html в браузере. Консоль: F12 → Console.
3. HTML и CSS не трогаем. Весь код в script.js, под каждым шагом ТЗ. Подсказок «Как» нет: пишете сами.
4. После каждого шага: Ctrl+S → F5 → выполните «Действия» с начала и сверьте консоль с «Проверкой».

Что нужно сделать (7 шагов):
• скопировать данные и вывести, сколько задач;
• нарисовать задачи из массива функцией renderTask;
• посчитать статистику «Выполнено: X из Y»;
• менять отметку задачи по клику;
• добавлять новую задачу из поля в массив и на страницу;
• не добавлять пустую задачу;
• убрать выполненные со страницы и из массива.

Бонус по желанию: важная задача встаёт первой. После шага 7 письменно ответьте на 3 вопроса.
Если что-то забыли, откройте презентацию урока или шпаргалку SUMMARY.md в архиве.`,
    },

    cover: {
      h1: 'Из данных<br><span>на страницу</span>',
      sub: 'Создаём новые элементы из JavaScript: рисуем меню из массива и добавляем в него товары из формы.',
      goals: [
        ['Создать новый элемент на странице', 'create', "`createElement` создаёт элемент в памяти, `append` ставит на страницу"],
        ['Удалить элемент со страницы', 'where', "`el.remove()` убирает элемент, `prepend` ставит новый в начало"],
        ['Нарисовать список из массива данных', 'render', "`forEach` вызывает функцию отрисовки для каждой записи массива"],
        ['Дать каждой новой строке кнопку удаления', 'events', "Обработчик кнопке дают сразу, когда создают строку"],
        ['Добавить запись из формы в массив и на страницу', 'add', "Новую запись кладут в массив через `push` и рисуют одну строку"],
      ],
    },
    end: {
      next: 'мини-проект: каталог и корзина. Соберём всё, что знаем, в одно приложение.',
    },

    dom: {
      create: {
        html: '<h1>Покупки</h1>\n<ul id="list">\n  <li>Хлеб</li>\n</ul>', css: LIST_CSS,
        code: 'const list = document.querySelector("#list");\n\nconst li = document.createElement("li");\nli.textContent = "Молоко";\nli.className = "new";\n\nlist.append(li);\n\nconst first = document.createElement("li");\nfirst.textContent = "Сыр";\nlist.prepend(first);\n\nlist.querySelector("li").remove();',
        steps: [
          { line: 1, sel: '#list', logs: [], label: 'Нашли список, куда будем добавлять.' },
          { line: 3, sel: '#list', logs: [['<li>', 'element']], label: '`createElement("li")` создал новый пустой `<li>`. Он есть только в памяти: справа на странице ничего не изменилось.', term: 'createElement — создать элемент' },
          { line: [4, 5], sel: '#list', logs: [['<li>', 'element']], label: 'Заполнили текст и класс, как на уроке 15. Страница всё ещё прежняя.' },
          { line: 7, sel: 'li.new', apply: 'var li=document.createElement("li");li.textContent="Молоко";li.className="new";document.querySelector("#list").append(li)', logs: [['<li>', 'element']], label: '`append` поставил элемент в конец списка. Только теперь «Молоко» видно.', term: 'append — добавить в конец' },
          { line: [9, 10, 11], sel: '#list li', apply: 'var f=document.createElement("li");f.textContent="Сыр";document.querySelector("#list").prepend(f)', logs: [['<li>', 'element']], label: '`prepend` поставил «Сыр» в начало списка.', term: 'prepend — добавить в начало' },
          { line: 13, sel: '#list li', apply: 'document.querySelector("#list li").remove()', logs: [['<li>', 'element']], label: '`remove()` убрал первый пункт: «Сыр» исчез со страницы.', term: 'remove — удалить' },
        ],
      },
    },

    guess: {
      // угадываем ДО объяснения: у каждой карточки свой вопрос и «почему»; код не длиннее 4 строк
      create: {
        prompt: 'что будет?', cols: 2,
        items: [
          ['const li = document.createElement("li");\nli.textContent = "Молоко";\n// append не вызывали', 'ничего: li только в памяти', 'boolean', 'Что появится на странице?', 'Созданный элемент живёт в памяти, пока его не вставили в страницу.'],
          ['const li = document.createElement("li");\nconsole.log(li.textContent);', '"" (пустая строка)', 'string', 'Что выведется?', 'Новый элемент пустой: ни текста, ни класса. Заполняем его сами.'],
          ['list.append(li);', 'li в конце списка', 'element', 'Где появится li?', '`append` вставляет внутрь родителя последним.'],
          ['document.createElement("<li>");', 'ошибка', 'error', 'Что будет?', 'Имя тега пишут без угловых скобок, как в селекторе.'],
        ],
      },
      where: {
        prompt: 'что станет?', cols: 2,
        items: [
          ['list.prepend(li);', 'li в начале списка', 'element', 'Где появится li?', '`prepend` вставляет внутрь родителя первым.'],
          ['li.remove();', 'li исчез', 'element', 'Что станет со страницей?', 'Элемент убрал сам себя со страницы.'],
          ['list.append(li);\nlist.append(li);', 'один li в конце', 'element', 'Сколько li добавится?', 'У элемента одно место: второй `append` его переставил, копии нет.'],
          ['list.innerHTML = "";', 'список пуст', 'element', 'Что станет со списком?', 'Пустая строка внутри: все пункты удалены разом (урок 15).'],
        ],
      },
      render: {
        prompt: 'сколько на странице?', cols: 2,
        items: [
          ['const menu = ["Чай", "Кофе", "Какао"];\nmenu.forEach(renderItem);', '3 пункта', 'number', 'Сколько пунктов будет?', '`forEach` вызвал `renderItem` для каждого элемента массива.'],
          ['const menu = [];\nmenu.forEach(renderItem);', 'ни одного', 'number', 'Сколько пунктов будет?', 'Массив пустой: `forEach` ни разу не вызвал функцию. Список на странице так и остался пустым.'],
          ['const renderItem = (name) => {\n  const li = document.createElement("li");\n  li.textContent = name;\n};', 'ничего', 'boolean', 'Что появится после вызова?', 'Функция создала li, но не вставила: забыли `append`.'],
          ['// в объекте { name: "Чай", price: 180 }\nli.textContent = item.title + " — " + item.price;', 'undefined — 180', 'string', 'Что будет в строке?', 'Поля `title` в объекте нет, и JavaScript подставил `undefined`. Имена полей берут из данных.'],
        ],
      },
      events: {
        prompt: 'что будет?', cols: 2,
        items: [
          ['// кнопок ✕ ещё не создали\nconst del = document.querySelector(".del");', 'null', 'error', 'Что вернёт поиск?', 'Кнопок ещё нет, и `querySelector` ничего не найдёт.'],
          ['del.addEventListener("click", () => li.remove());\nli.append(del);', 'удалится свой li', 'element', 'Что удалит клик по ✕?', 'Обработчик дали при создании строки: он помнит свой li.'],
          ['list.innerHTML += "<li>Чай</li>";', 'старые ✕ перестанут работать', 'error', 'Что с кнопками?', '`+=` пересоздаёт всё содержимое: обработчики старых кнопок теряются.'],
          ['li.remove();\n// в массиве menu запись осталась', 'строка вернётся', 'error', 'Что будет, если нарисовать меню из массива заново?', '`remove` убрал строку только со страницы. Запись в массиве осталась, и `forEach` нарисует её снова.'],
        ],
      },
      add: {
        prompt: 'что будет?', cols: 2,
        items: [
          ['menu.push({ name: "Круассан", price: 120 });\n// renderItem не вызывали', 'на странице ничего нового', 'element', 'Появится ли строка?', 'Массив поменяли, а страницу нет. Новую запись нужно ещё нарисовать: `renderItem(item)`.'],
          ['form.addEventListener("submit", () => {\n  renderItem({ name: "Круассан", price: 120 });\n});', 'мелькнёт и пропадёт', 'error', 'Что увидим после «Добавить»?', 'Нет `event.preventDefault()`: форма перезагрузила страницу (урок 17), и новая строка пропала.'],
          ['// в поле цены ввели 120\nconst price = priceInput.value;\nconsole.log(price + 10);', '"12010"', 'string', 'Что выведется?', '`value` поля всегда строка (урок 17). Цену переводят в число: `Number(priceInput.value)`.'],
          ['// добавили через форму 2 товара\n// и нажали F5', 'их больше нет', 'element', 'Что станет с новыми строками?', 'Страница загрузилась заново из HTML и кода. Добавленное через форму жило только в открытой вкладке.'],
        ],
      },
    },

    // «Без кода» (шаблон движка scene, docs/STANDARD.md §2.6.2). 23.12: одна аналогия вместо двух (доска и меню) и без кода на рисунке.
    // Шаг 2: пустая рейка (tags без items). Рисунка «ценник в руке, рейка пустая» в библиотеке ART пока нет: tags с одним
    // ценником рисует его уже повешенным, и шаги 2 и 3 выглядели одинаково (ревью 23.12)
    scene: { main: { steps: [
      { art: 'form', title: 'СПИСОК', rows: [['Чай', '180 сом'], ['Кофе', '250 сом'], ['Какао', '220 сом']], label: 'Список товаров', say: 'У продавца на планшете список товаров с ценами. Покупатель этот список не видит. В программе такой список называют массивом данных.' },
      { art: 'tags', items: [['Чай', '180']], loose: true, label: 'Ценник в руках', say: 'Продавец написал ценник «Чай, 180», но пока держит его в руках. Рейка пустая: покупатель цену не видит.' },
      { art: 'tags', items: [['Чай', '180']], label: 'Повесили на рейку', say: 'Ценник повесили на рейку. Только теперь покупатель видит цену чая.' },
      { art: 'tags', items: [['Чай', '180'], ['Кофе', '250'], ['Какао', '220']], label: 'По всему списку', say: 'Так проходят весь список: один товар, один ценник. Добавили товар в список, значит пишут и вешают ещё один.' },
    ], sum: 'Элемент создают, заполняют и вставляют на страницу: один на каждую запись.', term: 'render — нарисовать данные на странице' } },

    slides: [
      { self: "Тема урока: создание элементов. До сих пор мы меняли то, что уже есть в HTML. Сегодня создаём новые элементы из данных: строки меню, кнопки, целые списки.\n\nНа обложке то, что вы сможете после урока. В конце вернётесь к этому списку и проверите себя.", type: 'cover', section: 'Начало', minutes: 1, notes: 'До сих пор меняли то, что уже есть в HTML. Сегодня создаём новое из данных: так устроены ленты, каталоги, чаты. Прочитайте 5 пунктов «вы сможете».' },
      { self: "Разминка по уроку 17: `value` любого поля это строка, даже у поля для чисел. Для расчётов нужен `Number()`.\n\nВ конце урока мы будем добавлять товар в меню из такой формы.", type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>формы</em>', lead: 'Урок 17: что лежит в поле?', minutes: 2,
        code: 'const form = document.querySelector("form");\nconst qtyInput = document.querySelector("#qty");\nform.addEventListener("submit", (event) => {\n  event.preventDefault();\n  console.log(typeof qtyInput.value);\n});', question: 'Что выведется, если ввели 3?', choices: ['number', 'string', 'undefined', 'object'], correct: 1,
        explain: '`value` любого поля это строка. Для расчётов её переводят в число: `Number()`.', notes: 'Голосование с устройств (кнопка на слайде). Скажите: в конце урока добавим товар в меню из такой формы.' },
      { self: "Разминка по урокам 11–12: `forEach` перебрал массив объектов и для каждого вывел название.\n\nСегодня вместо `console.log` будем создавать на странице строку меню для каждого объекта.", type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>forEach</em>', lead: 'Сегодня вместо вывода будет строка на странице.', minutes: 2,
        code: 'const menu = [{ name: "Чай" }, { name: "Кофе" }];\nmenu.forEach((item) => console.log(item.name));', question: 'Что выведется?', choices: ['Чай и Кофе', '[object Object] дважды', 'undefined', '0 и 1'], correct: 0,
        explain: '`forEach` вызвал функцию для каждого объекта, `item.name` это его название. Сегодня так же нарисуем меню.', notes: 'Если много «[object Object]», напомните: `item` это объект, `item.name` его поле (урок 11).' },

      // ── без кода
      { self: "Прежде чем писать код, посмотрим, как в магазине появляются ценники. У продавца есть список товаров. Для каждого товара он пишет ценник и вешает его на рейку. Пока ценник в руках, покупатель цену не видит.\n\nСо страницей так же: элемент сначала создают и заполняют, потом вставляют, и только тогда его видно.\n\nЛистайте шаги кнопкой «Следующий шаг».", type: 'scene', demo: 'main', id: 'life', tag: 'без кода', section: 'Идея', title: 'Создать элемент: <em>заполнить и вставить</em>', lead: 'Как ценники в магазине: по одному на каждый товар.', minutes: 2, notes: 'Без кода. На втором шаге спросите: «ценник уже написан, покупатель видит цену?» Нет, пока не повесили. В коде так же: элемент до append на странице не виден. На последнем шаге: «в список добавили товар, что делает продавец?» Пишет ещё один ценник.' },

      // ── тема 1: createElement и append
      { self: "Это новое, его ещё не объясняли. Подумайте, что будет, и только потом откройте карточку: под ответом будет объяснение. Ошибиться не страшно: когда сначала думаешь сам, объяснение запоминается лучше.", type: 'guess', demo: 'create', tag: 'как думаете', section: 'Создать', title: 'Появится <em>или нет</em>?', lead: 'Новое: createElement и append.', minutes: 2, notes: 'Главное: первая карточка. Без append элемента на странице нет.' },
      { id: 'create', focus: [[4, 4], [7, 8], [11, 11]], self: "Раньше мы меняли то, что уже есть в HTML: нашли через `querySelector` и поменяли `textContent` (урок 15). Теперь нужного элемента в HTML нет, его создают сами в три шага.\n\nСоздать: `document.createElement(\"li\")` даёт пустой `<li>`, пока только в памяти. Заполнить: текст и класс. Вставить: `list.append(li)` кладёт его внутрь списка последним.\n\nДо `append` элемента на странице нет: его не видно и не найти через `querySelector`.", type: 'theory', tag: 'тема 1 из 5', section: 'Создать', title: 'Новый элемент: <em>создать и вставить</em>', lead: 'Раньше меняли готовое. Теперь делаем с нуля.', minutes: 3,
        code: 'const list = document.querySelector("#menu");\n\n// 1. создать: пока только в памяти\nconst li = document.createElement("li");\n\n// 2. заполнить (урок 15)\nli.textContent = "Круассан — 120 сом";\nli.className = "new";\n\n// 3. вставить: теперь видно\nlist.append(li);',
        items: [['Как читать', '`document.createElement("li")`: «создай пустой `<li>`». Имя тега без `< >`.', 'createElement — создать элемент'], ['Пока в памяти', 'Заполнили текст и класс, а страница прежняя.', 'detached element — элемент вне страницы'], ['append', '`list.append(li)` кладёт `li` в список последним.', 'append — добавить в конец']],
        notes: 'Связь с картинкой: ценник написали (создали и заполнили), повесили на рейку (append). На втором шаге спросите: «на странице что-то поменялось?» Нет.' },
      { optional: true, self: "Слева код, справа живая страница. Нажимайте «Дальше» и до нажатия угадывайте: появится ли что-то на странице?", type: 'dom', demo: 'create', tag: 'по шагам', section: 'Создать', title: 'Создаём и <em>вставляем</em>', lead: 'Элемент появляется только после append.', minutes: 2, notes: 'Главное: шаги 2 и 3. Элемент уже есть, а страница не изменилась.' },
      { self: "Откройте VS Code и напишите сами. Под данными меню. Справа задание и заготовка: вместо ___ впишите своё. Нажмите «Показать решение», и в меню на слайде появится круассан.", type: 'try', tag: 'заполните пропуски', section: 'Создать', title: 'Круассан <em>в меню</em>', lead: 'Какой метод создаёт и какой вставляет?', minutes: 2, lang: 'js', file: 'script.js', zoom: 1.1,
        code: [['index.html', '<ul id="menu">\n  <li>Чай — 180 сом</li>\n  <li>Кофе — 250 сом</li>\n</ul>']], task: 'Создайте пункт «Круассан — 120 сом», вставьте в конец меню и выведите, сколько теперь пунктов.',
        how: 'const list = document.querySelector("#menu");\nconst li = document.___("li");\nli.textContent = "Круассан — 120 сом";\nlist.___(li);\nconsole.log(list.querySelectorAll("li").length);', answer: 'const list = document.querySelector("#menu");\nconst li = document.createElement("li");\nli.textContent = "Круассан — 120 сом";\nlist.append(li);\nconsole.log(list.querySelectorAll("li").length);', expect: ['3'],
        page: PAGE, pageOpen: run('const li = document.createElement("li");\nli.textContent = "Круассан — 120 сом";\ndocument.querySelector("#menu").append(li);'), base: TRY_CSS,
        lines: [['createElement("li")', 'новый пункт, пока в памяти.'], ['textContent = …', 'подписали.'], ['list.append(li)', 'вставили: пунктов стало 3.']], notes: 'Спросите: «а если убрать append, сколько выведется?» Ответ: 2.' },

      // ── тема 2: место элемента и удаление
      { self: "Новое: вставить в начало, переставить, удалить. Подумайте, что станет, и только потом откройте карточку.", type: 'guess', demo: 'where', tag: 'как думаете', section: 'Вставка и удаление', title: 'Где <em>окажется</em>?', lead: 'Новое: prepend, remove и одно место у элемента.', minutes: 2, notes: 'Третья карточка: повторный append переставляет, копию не делает.' },
      { id: 'where', focus: [[5, 5], [6, 6], [8, 9]], self: "`append` ставит элемент в конец, `prepend` в начало. Новинку в меню обычно ставят первой.\n\nЭлемент может стоять только в одном месте. Если вставить его ещё раз, он переедет, копии не будет.\n\n`li.remove()` убирает элемент со страницы: так убирают блюдо, которое закончилось. `list.innerHTML = \"\"` очищает всё внутри разом (урок 15).", type: 'theory', tag: 'тема 2 из 5', section: 'Вставка и удаление', title: 'Вставить в начало <em>и удалить</em>', lead: 'Новинку ставят первой, закончившееся блюдо убирают.', minutes: 2,
        code: 'const list = document.querySelector("#menu");\nconst latte = document.createElement("li");\nlatte.textContent = "Латте — 200 сом";\n\nlist.prepend(latte);   // в начало списка\nlist.append(latte);    // переехал в конец, копии нет\n\nlist.querySelector("li").remove();   // убрали первый пункт\nlist.innerHTML = "";                 // очистили весь список',
        items: [['Как читать', '`list.prepend(latte)`: «вставь латте в начало списка». Пара к `append`.', 'prepend — добавить в начало'], ['Одно место', 'Вставили тот же элемент ещё раз: он переехал.', 'move — перемещение'], ['Убрать', '`el.remove()` убирает один элемент, `innerHTML = ""` всё внутри.', 'remove — удалить']],
        notes: 'appendChild это старый вариант append, он встречается в старом коде.' },
      { self: "Откройте VS Code и напишите сами. Нажмите «Показать решение»: латте встанет первым, а кофе исчезнет из меню на слайде.", type: 'try', tag: 'заполните пропуски', section: 'Вставка и удаление', title: 'Новинка <em>сверху</em>', lead: 'Какой метод вставит в начало и какой удалит?', minutes: 2, lang: 'js', file: 'script.js', zoom: 1.1,
        code: [['index.html', '<ul id="menu">\n  <li>Чай — 180 сом</li>\n  <li>Кофе — 250 сом</li>\n</ul>']], task: 'Вставьте «Новинка: латте — 200 сом» в начало меню, потом удалите «Кофе». Выведите, сколько пунктов осталось и какой первый.',
        how: 'const list = document.querySelector("#menu");\nconst latte = document.createElement("li");\nlatte.textContent = "Новинка: латте — 200 сом";\nlist.___(latte);\nlist.querySelectorAll("li")[2].___();\nconsole.log(list.querySelectorAll("li").length, list.querySelector("li").textContent);', answer: 'const list = document.querySelector("#menu");\nconst latte = document.createElement("li");\nlatte.textContent = "Новинка: латте — 200 сом";\nlist.prepend(latte);\nlist.querySelectorAll("li")[2].remove();\nconsole.log(list.querySelectorAll("li").length, list.querySelector("li").textContent);', expect: ['2 Новинка: латте — 200 сом'],
        page: PAGE, pageOpen: run('const list = document.querySelector("#menu");\nconst latte = document.createElement("li");\nlatte.textContent = "Новинка: латте — 200 сом";\nlist.prepend(latte);\nlist.querySelectorAll("li")[2].remove();'), base: TRY_CSS,
        lines: [['list.prepend(latte)', 'латте встал первым.'], ['[2]', 'после вставки порядок: латте, чай, кофе. Кофе третий.'], ['.remove()', 'кофе убран со страницы.']], notes: 'Спросите: «почему [2], а не [1]?» Латте встал первым, и кофе сдвинулся.' },

      // ── тема 3: список из массива
      { self: "Новое: рисуем страницу из данных. Подумайте, сколько будет на странице, и только потом откройте карточку.", type: 'guess', demo: 'render', tag: 'как думаете', section: 'Из данных', title: 'Сколько <em>пунктов</em>?', lead: 'Новое: функция отрисовки и forEach.', minutes: 2, notes: 'Четвёртая карточка: частая ошибка в практике. Имя поля берут из данных.' },
      { id: 'render', focus: [[1, 4], [7, 11], [13, 13]], self: "На уроке 12 `forEach` выводил названия в консоль. Теперь вместо `console.log` он будет рисовать строку на странице.\n\nДанные лежат отдельно, в массиве объектов. HTML пустой и не знает, сколько будет товаров.\n\nПишем функцию, которая рисует одну запись: создать, заполнить, вставить. `forEach` вызывает её для каждой записи. Сколько записей в массиве, столько строк на странице.", type: 'theory', tag: 'тема 3 из 5', section: 'Из данных', title: 'Список <em>из массива</em>', lead: 'Тот же forEach, только вместо консоли страница.', minutes: 3,
        code: 'const menu = [\n  { name: "Чай", price: 180 },\n  { name: "Кофе", price: 250 },\n];\nconst list = document.querySelector("#menu");\n\nconst renderItem = (item) => {\n  const li = document.createElement("li");\n  li.textContent = item.name + " — " + item.price + " сом";\n  list.append(li);\n};\n\nmenu.forEach(renderItem);',
        items: [['Как читать', '`menu.forEach(renderItem)`: «для каждого товара вызови `renderItem`».', 'iteration — перебор'], ['Одна запись', '`renderItem(item)` рисует один товар: создать, заполнить, вставить.', 'render function — функция отрисовки'], ['Данные отдельно', 'Сколько записей в массиве, столько строк.', 'data-driven UI — интерфейс из данных']],
        notes: 'Так работают каталоги и ленты: данные пришли, их нарисовали. Спросите: «как добавить в меню круассан?» Один объект в массив, HTML не трогаем.' },
      { self: "Откройте VS Code и напишите сами. Меню на слайде пустое. Нажмите «Показать решение», и оно нарисуется из массива.", type: 'try', tag: 'заполните пропуски', section: 'Из данных', title: 'Меню <em>из массива</em>', lead: 'Как перебрать товары и куда вставить строку?', minutes: 2, lang: 'js', file: 'script.js', zoom: 1.1,
        code: [['index.html', '<ul id="menu"></ul>']], task: 'Нарисуйте меню из массива: для каждого товара строка «название — цена сом». Выведите, сколько строк получилось.',
        how: 'const menu = [\n  { name: "Чай", price: 180 },\n  { name: "Кофе", price: 250 },\n  { name: "Какао", price: 220 },\n];\nconst list = document.querySelector("#menu");\nconst renderItem = (item) => {\n  const li = document.createElement("li");\n  li.textContent = item.___ + " — " + item.price + " сом";\n  list.___(li);\n};\nmenu.___(renderItem);\nconsole.log(list.querySelectorAll("li").length);',
        answer: 'const menu = [\n  { name: "Чай", price: 180 },\n  { name: "Кофе", price: 250 },\n  { name: "Какао", price: 220 },\n];\nconst list = document.querySelector("#menu");\nconst renderItem = (item) => {\n  const li = document.createElement("li");\n  li.textContent = item.name + " — " + item.price + " сом";\n  list.append(li);\n};\nmenu.forEach(renderItem);\nconsole.log(list.querySelectorAll("li").length);', expect: ['3'],
        page: EMPTY, pageOpen: run('const menu = [\n  { name: "Чай", price: 180 },\n  { name: "Кофе", price: 250 },\n  { name: "Какао", price: 220 },\n];\nconst list = document.querySelector("#menu");\nmenu.forEach((item) => {\n  const li = document.createElement("li");\n  li.textContent = item.name + " — " + item.price + " сом";\n  list.append(li);\n});', EMPTY), base: TRY_CSS,
        lines: [['item.name', 'название из объекта.'], ['list.append(li)', 'строка уходит в меню.'], ['menu.forEach(renderItem)', 'для каждого из трёх товаров.']], notes: 'Спросите: «что будет, если написать item.title?» В строках появится undefined.' },

      // ── тема 4: кнопка у новой строки
      { self: "Новое: кнопки внутри созданных строк. Подумайте, что будет, и только потом откройте карточку.", type: 'guess', demo: 'events', tag: 'как думаете', section: 'Кнопки', title: 'Кнопка <em>у новой строки</em>', lead: 'Новое: обработчик при создании.', minutes: 2, notes: 'Первая карточка: кнопок ещё нет, поэтому null. Отсюда правило: обработчик дают при создании.' },
      { id: 'events', focus: [[7, 8], [9, 9], [11, 12]], self: "На уроке 16 мы давали обработчик кнопке, которая уже есть в HTML. Кнопки «✕» в HTML нет: каждую создаёт `renderItem` вместе со строкой.\n\nПоэтому обработчик дают сразу, в той же функции. В этот момент под рукой и кнопка `del`, и её строка `li`: клик убирает именно эту строку. Искать такие кнопки через `querySelector` в начале файла бесполезно: их ещё нет, вернётся `null`.\n\n`li.remove()` убирает строку только со страницы. Запись в массиве `menu` остаётся.", type: 'theory', tag: 'тема 4 из 5', section: 'Кнопки', title: 'Кнопка <em>в каждой строке</em>', lead: 'Её создаёт код, а не HTML.', minutes: 3,
        code: 'const list = document.querySelector("#menu");\n\nconst renderItem = (item) => {\n  const li = document.createElement("li");\n  li.textContent = item.name;\n\n  const del = document.createElement("button");\n  del.textContent = "✕";\n  del.addEventListener("click", () => li.remove());\n\n  li.append(del);\n  list.append(li);\n};',
        items: [['Как читать', '`del.addEventListener("click", () => li.remove())`: «по клику на ✕ убери свою строку».', 'event listener — обработчик события'], ['Своя строка', 'У каждого вызова свои `li` и `del`: клик убирает свою строку.', 'scope — свои переменные у вызова'], ['Кнопка внутри', '`li.append(del)` кладёт кнопку внутрь строки.', 'child — дочерний элемент']],
        notes: 'Покажите на коде: строки 7–9 выполнятся три раза, по разу на товар. Три кнопки, у каждой свой обработчик. innerHTML += здесь не годится: он пересоздаёт всё, и старые кнопки перестают работать.' },
      { self: "Откройте VS Code и напишите сами. Нажмите «Показать решение» и нажимайте «✕» в меню на слайде: строки удаляются.", type: 'try', tag: 'заполните пропуски', section: 'Кнопки', title: 'Удалить <em>из меню</em>', lead: 'Какое событие, что сделать со строкой и куда вставить кнопку?', minutes: 2, lang: 'js', file: 'script.js', zoom: 1.1,
        code: [['index.html', '<ul id="menu"></ul>']], task: 'Нарисуйте меню, у каждой строки кнопка «✕». По клику строка удаляется, в консоль: «Удалено:» и название. Проверка после клика по «✕» у кофе.',
        how: 'const list = document.querySelector("#menu");\nconst renderItem = (name) => {\n  const li = document.createElement("li");\n  li.textContent = name;\n  const del = document.createElement("button");\n  del.textContent = "✕";\n  del.addEventListener("___", () => {\n    li.___();\n    console.log("Удалено: " + name);\n  });\n  li.___(del);\n  list.append(li);\n};\n["Чай", "Кофе", "Какао"].forEach(renderItem);',
        answer: 'const list = document.querySelector("#menu");\nconst renderItem = (name) => {\n  const li = document.createElement("li");\n  li.textContent = name;\n  const del = document.createElement("button");\n  del.textContent = "✕";\n  del.addEventListener("click", () => {\n    li.remove();\n    console.log("Удалено: " + name);\n  });\n  li.append(del);\n  list.append(li);\n};\n["Чай", "Кофе", "Какао"].forEach(renderItem);', expect: ['Удалено: Кофе'], act: [['click', '#menu li:nth-child(2) button']],
        page: EMPTY, pageOpen: run('const list = document.querySelector("#menu");\n["Чай", "Кофе", "Какао"].forEach((name) => {\n  const li = document.createElement("li");\n  li.textContent = name;\n  const del = document.createElement("button");\n  del.textContent = "✕";\n  del.addEventListener("click", () => li.remove());\n  li.append(del);\n  list.append(li);\n});', EMPTY), base: TRY_CSS,
        lines: [['"click"', 'ждём клика по ✕.'], ['li.remove()', 'удаляется своя строка.'], ['li.append(del)', 'кнопка внутри строки.']], notes: 'После решения нажмите ✕ у кофе на слайде. Чтобы листать дальше, щёлкните мимо страницы.' },

      // ── тема 5: добавить из формы в массив и на страницу
      { self: "Новое: товар вводят в форму, и он появляется в меню. Подумайте, что будет, и только потом откройте карточку.", type: 'guess', demo: 'add', tag: 'как думаете', section: 'Из формы', title: 'Появится <em>в меню</em>?', lead: 'Новое: push и renderItem вместе.', minutes: 2, notes: 'Первая карточка главная: массив поменяли, а страницу нет. Третья напоминает урок 17: value это строка.' },
      { id: 'add', focus: [[5, 6], [7, 10], [11, 13]], self: "Последний шаг: новый товар вводят в форму. Отправку без перезагрузки вы знаете с урока 17: событие `submit` и `event.preventDefault()`.\n\nИз полей собираем объект, такой же, как в массиве `menu`. Дальше две строки: `menu.push(item)` кладёт товар в данные, `renderItem(item)` из темы 3 рисует для него одну строку. Нужны обе, иначе массив и страница разойдутся.\n\n`form.reset()` очищает поля для следующего товара.", type: 'theory', tag: 'тема 5 из 5', section: 'Из формы', title: 'Добавить <em>из формы</em>', lint: { allow: ['menu', 'renderItem'] }, lead: 'Форма из урока 17 и две новые строки.', minutes: 3,
        code: 'const form = document.querySelector("#add-form");\nconst nameInput = document.querySelector("#name");\nconst priceInput = document.querySelector("#price");\n\nform.addEventListener("submit", (event) => {\n  event.preventDefault();\n  const item = {\n    name: nameInput.value.trim(),\n    price: Number(priceInput.value),\n  };\n  menu.push(item);     // 1. в массив\n  renderItem(item);    // 2. одну строку на страницу\n  form.reset();\n});',
        items: [['Как читать', '`menu.push(item)` кладёт товар в массив, `renderItem(item)` рисует строку.', 'push — добавить в массив'], ['Одна строка', '`renderItem(item)` рисует только новый товар, старые строки на месте.', 'render — отрисовать'], ['Оба места', 'Без `push` строка есть, а в массиве товара нет.', 'source of truth — главные данные']],
        notes: 'Рисуем одну новую строку, а не весь массив заново: повторный forEach дописал бы старые строки ещё раз. Как рисовать всё заново без дублей, разберём на следующем уроке.' },
      { self: "Проверьте себя: в обработчике формы чего-то не хватает. Посчитайте, что окажется в массиве и что на странице.", type: 'quiz', vote: true, tag: 'проверка', section: 'Из формы', title: 'Массив <em>и страница</em>', lint: { allow: ['form', 'nameInput', 'renderItem', 'menu', 'list'] }, lead: 'В меню было 2 товара, добавили «Круассан».', minutes: 2,
        code: '// в menu 2 товара, на странице 2 строки\nform.addEventListener("submit", (event) => {\n  event.preventDefault();\n  const item = { name: nameInput.value.trim(), price: 120 };\n  renderItem(item);\n  console.log(menu.length, list.querySelectorAll("li").length);\n});', question: 'Что выведется после «Добавить»?', choices: ['2 3', '3 3', '3 2', '2 2'], correct: 0,
        explain: '`renderItem` нарисовал третью строку, а `menu.push(item)` никто не вызвал: в массиве по-прежнему 2 товара. Страница и данные разошлись.', notes: 'Голосование. Спросите: «какой строки не хватает?» `menu.push(item)`.' },

      { id: 'debug', self: "Шесть типичных ошибок при создании элементов. Прочитайте, что хотели и что получилось, и ответьте на вопрос до того, как откроете исправление.", type: 'bugs', tag: 'отладка', section: 'Ошибки', title: 'Почему <em>не появляется</em>?', lead: 'Сначала причина словами. Потом исправление.', minutes: 3, notes: 'Требуйте называть причину словами.' },
      { type: 'type', project: 'Доска стикеров', tag: 'проект урока', section: 'Практика', title: 'Доска <em>стикеров</em>', lead: 'Печатаете код, и на холодильнике появляются записки.', minutes: 13, self: 'Нажмите «Собрать проект»: код печатают поверх бледного образца, каждый шаг сразу работает. В конце проект можно скачать.', notes: 'Каждый печатает в своём темпе. На слайде видно, сколько собрал каждый. Ждать всех не нужно: не успели, продолжат дома с того же места. На шаге «Наверх» спросите: «почему стикер переехал, а не появился второй?» У элемента одно место.' },
      { self: "В классе эту практику каждый делает сам, шаг за шагом, а преподаватель помогает. Сделайте так же.\n\nСкачайте ZIP, распакуйте и откройте папку в VS Code, а `index.html` в браузере. Консоль: F12 → Console. HTML и CSS не трогаем, весь код в `script.js`. «Как:» это заготовка: вместо ___ впишите своё.\n\nШаги 1–5 без кликов. С шага 6 есть «Действия»: дописали шаг, сохраните, обновите страницу (F5) и выполните их по порядку с шага 6.", type: 'practice', practice: 'joint', tag: 'каждый сам', section: 'Практика', title: 'Меню <em>из массива</em>', lead: 'Решите до шага: что создать и куда вставить.', minutes: 16, notes: 'Каждый делает сам по шагам ТЗ, вы ходите по классу и помогаете. Сценарий: teacher/JOINT-GUIDE.md. Сначала шаги без кликов, потом «Действия». После шага 7 спросите: «почему итого прежнее?» Строку убрали со страницы, а запись в массиве осталась.' },
      { self: "Проверьте себя: это те же пункты, что были на обложке. Получится сделать каждый без подсказки? Если не уверены, нажмите «К слайду» и вернитесь к теме.\n\nДальше самостоятельная работа. Домашнее задание ждёт в кабинете.", type: 'end', section: 'Итог', minutes: 3, notes: 'Пусть каждый про себя ответит на 5 пунктов. Домашка: список задач из массива.' },
      { self: "Весь урок на одном экране. Если какая-то строка непонятна, вернитесь к слайду с этой темой (кнопка «Слайды» внизу справа или клавиша G).", type: 'summary', part: 'concepts', tag: 'шпаргалка', section: 'Итог', title: 'Весь урок <em>на одном экране</em>', lead: 'Сфотографируйте или скачайте: она есть в архиве.', minutes: 1, notes: 'Не читайте. Покажите и скажите, что она есть в архиве (SUMMARY.md).' },
      { self: "Дополнительное задание: список гостей. Те же приёмы на другой странице. Перед каждым шагом спросите себя: что создаём? куда вставляем? где вешаем обработчик?\n\nПодсказка «Как:» есть только в первых шагах, дальше пишите сами.", type: 'practice', practice: 'solo', tag: 'по желанию', section: 'Практика', title: 'Список <em>гостей</em>', lead: 'Имена на странице, добавление и удаление.', minutes: 16, notes: 'Для тех, кто сделал практику урока раньше. Спрашивайте: «что создаём?», «куда вставляем?», «где вешаем обработчик?».' },
    ],

    bugs: [
      { title: 'Элемент не создался', problem: 'Хотели создать пункт списка, а получили InvalidCharacterError.', ask: 'Как правильно написать имя тега?', task: 'Создать пункт списка.', got: 'InvalidCharacterError.', bad: 'const li = document.createElement("<li>");', good: 'const li = document.createElement("li");', why: 'Имя тега пишут без угловых скобок, как в селекторе.' },
      { title: 'Пункт не появился', problem: 'Создали пункт «Молоко», а на странице пусто, и ошибок нет.', ask: 'Какой шаг пропустили?', task: 'Пункт «Молоко» в списке.', got: 'На странице пусто, ошибок нет.', bad: 'const list = document.querySelector("#menu");\nconst li = document.createElement("li");\nli.textContent = "Молоко";', good: 'const list = document.querySelector("#menu");\nconst li = document.createElement("li");\nli.textContent = "Молоко";\nlist.append(li);', why: 'Созданный элемент живёт в памяти, пока его не вставили через `append`.' },
      { title: 'Значок только у одной', problem: 'Хотели значок у обеих карточек, а он только у второй.', ask: 'Сколько мест может занимать один элемент?', task: 'Значок у обеих карточек.', got: 'Значок только у второй.', bad: 'const cards = document.querySelectorAll(".card");\nconst badge = document.createElement("b");\ncards[0].append(badge);\ncards[1].append(badge);', good: 'const cards = document.querySelectorAll(".card");\ncards[0].append(document.createElement("b"));\ncards[1].append(document.createElement("b"));', why: 'Элемент стоит только в одном месте. Второй `append` его переставил. Для каждого места нужен свой новый элемент.' },
      { title: 'Кнопки отключились', problem: 'Добавили новые пункты, и старые кнопки перестали реагировать.', ask: 'Что сделал innerHTML +=?', task: 'Добавить пункты, старые кнопки работают.', got: 'Старые кнопки перестали реагировать.', bad: 'const items = ["Чай", "Кофе"];\nconst list = document.querySelector("#menu");\nitems.forEach((t) => {\n  list.innerHTML += "<li>" + t + "</li>";\n});', good: 'const items = ["Чай", "Кофе"];\nconst list = document.querySelector("#menu");\nitems.forEach((t) => {\n  const li = document.createElement("li");\n  li.textContent = t;\n  list.append(li);\n});', why: '`+=` пересоздаёт всё содержимое списка, и обработчики старых элементов теряются.' },
      { title: 'Удаление не работает', problem: 'Хотели повесить клик на кнопку «✕», а получили TypeError: null.', ask: 'Существовала ли кнопка в этот момент?', task: 'Кнопка «✕» реагирует на клик.', got: 'TypeError: Cannot read properties of null.', bad: 'const list = document.querySelector("#menu");\nconst del = document.querySelector(".del");\ndel.addEventListener("click", () => console.log("Удалено"));\nconst btn = document.createElement("button");\nbtn.className = "del";\nlist.append(btn);', good: 'const list = document.querySelector("#menu");\nconst btn = document.createElement("button");\nbtn.className = "del";\nbtn.addEventListener("click", () => console.log("Удалено"));\nlist.append(btn);', why: 'Кнопки ещё нет, и `querySelector` вернул `null`. Обработчик дают в момент создания.' },
      { title: 'Задача вернулась', problem: 'Удалили задачу со страницы, а после перерисовки она вернулась.', ask: 'Откуда её надо было удалить?', task: 'Удалить задачу насовсем.', got: 'Исчезла, но после перерисовки вернулась.', bad: 'let tasks = ["Купить хлеб", "Позвонить"];\nconst li = document.querySelector("#tasks li");\nli.remove();', good: 'let tasks = ["Купить хлеб", "Позвонить"];\nconst li = document.querySelector("#tasks li");\nli.remove();\ntasks = tasks.filter((t) => t !== "Купить хлеб");', why: 'Страницу рисуют из данных. Убирают и элемент, и запись из массива (`filter`, урок 12).' },
    ],

    practice: {
      joint: {
        title: 'Меню кофейни из массива', files: 'index.html · style.css · script.js', tip: 'В HTML пустой список: меню рисуем из массива. Сначала шаги без кликов, потом «Действия» по порядку.',
        tasks: [
          ['Данные', 'const menu = [ {…} ]', 'урок 10–11'],
          ['Один li', 'createElement("li")', 'НОВОЕ'],
          ['Вставить и удалить', 'append / remove', 'НОВОЕ'],
          ['Всё меню', 'menu.forEach(renderItem)', 'НОВОЕ: из данных'],
          ['Итого', 'sum += item.price', 'урок 3'],
          ['Добавить', 'push + renderItem', 'урок 16: click'],
          ['Удалить', 'кнопка ✕ при создании', 'НОВОЕ'],
          ['Очистить', 'innerHTML = ""', 'урок 15'],
        ],
      },
      solo: {
        title: 'Список гостей', files: 'index.html · style.css · script.js', tip: 'Список пуст: гостей рисуем из массива. «Действия» делайте по порядку.',
        tasks: [
          ['Данные', 'const guests = [...]', 'массив'],
          ['Рисуем', 'renderGuest + forEach', 'createElement'],
          ['Счётчик', '"Гостей: " + …', 'textContent'],
          ['Добавить', 'push + render', 'click'],
          ['Пустое имя', 'if (!name) return', 'проверка'],
          ['Ушёл', '"dblclick" → remove', 'событие'],
          ['Enter', 'keydown → click()', 'клавиши'],
        ],
      },
    },

    glossary: [
      ['Создать элемент', 'createElement', '«криэйт элемент»', 'createElement("li")'],
      ['Добавить в конец', 'append', '«аппенд»', 'list.append(li)'],
      ['Добавить в начало', 'prepend', '«препенд»', 'list.prepend(li)'],
      ['Удалить элемент', 'remove', '«ремув»', 'li.remove()'],
      ['Добавить в массив', 'push', '«пуш»', 'menu.push(item)'],
      ['Родитель · потомок', 'parent · child', '«родитель», «дочерний»', 'list > li'],
      ['Отрисовать', 'render', '«рендер», «отрендерить»', 'renderItem(item)'],
      ['Функция отрисовки', 'render function', '«рендер-функция»', 'const renderItem = (item) =>'],
      ['Интерфейс из данных', 'data-driven UI', '«из данных»', 'menu.forEach(renderItem)'],
      ['Источник правды', 'source of truth', '«данные главнее»', 'menu = […]'],
      ['Элемент вне документа', 'detached element', '«в памяти»', 'до append'],
      ['Очистить содержимое', 'clear', '«почистить»', 'list.innerHTML = ""'],
      ['Шаблон разметки', 'template', '«шаблон»', '"<h2>" + name + "</h2>"'],
      ['Межсайтовый скриптинг', 'XSS', '«икс-эс-эс»', 'innerHTML + ввод'],
      ['Узел дерева', 'node', '«нода»', 'li'],
    ],

    summary: [
      ['Три шага', 'create → fill → insert', ['`document.createElement("li")` создаёт пустой элемент.', '`textContent`, `className` заполняют.', '`list.append(li)` вставляет в конец.']],
      ['Место и удаление', 'prepend · remove', ['`prepend` ставит в начало, `append` в конец.', 'Повторная вставка переносит, копии нет.', '`el.remove()` убирает один, `innerHTML = ""` всё.']],
      ['Список из данных', 'render', ['Данные: массив объектов.', '`renderItem(item)` рисует одну запись.', '`menu.forEach(renderItem)` рисует все.']],
      ['Кнопка у новой строки', 'listeners', ['Кнопку создают внутри `renderItem`.', 'Обработчик дают сразу при создании.', '`querySelector` до создания вернёт `null`.']],
      ['Добавить из формы', 'push + render', ['`event.preventDefault()`: без перезагрузки.', '`menu.push(item)` кладёт запись в массив.', '`renderItem(item)` рисует одну строку.']],
      ['Данные и страница', 'createElement vs innerHTML', ['`innerHTML +=` пересоздаёт всё и стирает обработчики.', 'Текст пользователя вставляют через `textContent`.', '`li.remove()` массив не трогает: убирают и там.']],
    ],
    exceptions: [
      '`createElement("<li>")` даёт ошибку: имя тега пишут без `< >`.',
      'Без `append` элемента нет на странице.',
      'Повторный `append` переставляет элемент, копии нет.',
      '`querySelector` не найдёт элемент, которого ещё не создали.',
      '`innerHTML +=` пересоздаёт всё и стирает обработчики.',
      'Обработчик для новых кнопок дают в момент создания.',
      '`li.remove()` убирает только элемент: запись в массиве остаётся.',
      'Новую запись из формы кладут в массив (`push`) и рисуют (`renderItem`).',
      'Текст пользователя вставляют через `textContent`, а не через innerHTML.',
      '`list.innerHTML = ""` удаляет все дочерние элементы разом.',
      'После F5 созданные элементы пропадут: их нет в HTML-файле.',
    ],
  };
})();
