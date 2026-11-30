/* JavaScript #18. Создание элементов. Стандарт 2 (как js/22): цели, пример из жизни, «Как думаете», пропуски — меню на слайде строится из кода, кнопки «✕» нажимаются. */
(() => {
  const LIST_CSS = 'h1{margin:0 0 12px;font-size:26px}ul{list-style:none;padding:0;margin:0;display:grid;gap:8px}li{display:flex;justify-content:space-between;align-items:center;padding:12px 16px;border-radius:12px;background:#fffdf8;border:1px solid #e4e2da;font:600 18px Inter;animation:pop .35s ease}li.new{border-color:#86a91a;background:#f4fbe6}@keyframes pop{from{transform:scale(.9);opacity:0}}button{border:0;border-radius:9px;padding:8px 14px;background:#1d1f24;color:#fff;font:700 15px Inter;cursor:pointer}.del{background:#f1efe8;color:#c8364a}input{font:500 16px Inter;padding:9px 12px;border:2px solid #d9d7cf;border-radius:10px}.row{display:flex;gap:8px;margin-bottom:12px}';
  const CARDS_CSS = 'h1{margin:0 0 12px;font-size:26px}#catalog{display:grid;grid-template-columns:repeat(3,1fr);gap:12px}.card{padding:16px;border-radius:14px;background:#fffdf8;border:1px solid #e4e2da;animation:pop .4s ease}.card h2{margin:0 0 6px;font-size:20px}.card .price{font:800 18px Inter}.card.sale{background:#fff4e6;border-color:#f3c99a}@keyframes pop{from{transform:translateY(12px) scale(.94);opacity:0}}';
  // меню кофейни — то же, что в практике «Вместе»
  const PAGE = '<h1>Меню кофейни «Утро»</h1>\n<ul id="menu">\n  <li>Чай — 180 сом</li>\n  <li>Кофе — 250 сом</li>\n</ul>';
  const EMPTY = '<h1>Меню кофейни «Утро»</h1>\n<ul id="menu"></ul>';
  const TRY_CSS = 'body{margin:0;padding:12px 18px;font:16px/1.4 Inter,Arial,sans-serif;color:#1d1f24;background:#f6f6f1}h1{margin:0 0 10px;font-size:22px}ul{list-style:none;padding:0;margin:0;max-width:460px;display:grid;gap:6px}li{display:flex;justify-content:space-between;align-items:center;padding:8px 14px;background:#fff;border:1px solid #e2e2da;border-radius:10px;font-weight:600}li.new{border-color:#86a91a;background:#f4fbe6}button{border:0;border-radius:8px;padding:4px 10px;cursor:pointer;font:700 14px Inter,sans-serif}.del{background:#f1efe8;color:#c8364a}';
  const run = (answer, page = PAGE) => page + '<script>' + answer + '<\/script>';

  window.LESSON = {
    track: 'js', n: 18, title: 'Создание элементов', standard: 2,
    methods: ['createElement', 'append', 'prepend', 'remove', 'push', 'tagName'],
    materials: {
      joint: { title: 'Практика: меню кофейни из массива', files: ['script.js', 'index.html', 'style.css'] },
      solo: { title: 'Дополнительно: список гостей', files: ['script.js', 'index.html', 'style.css'] },
      homework: { title: 'Домашнее задание: список задач из массива', files: ['script.js', 'index.html', 'style.css'] },
    },
    platform: {
      homework: `«Список задач из массива»

В HTML пустой список — все задачи лежат в массиве объектов. Нужно отрисовать их на странице через createElement, отмечать выполненные, добавлять новые и удалять выполненные, обновляя статистику.

Как делать:
1. Скачайте homework.zip и распакуйте.
2. Откройте папку в VS Code, а index.html — в браузере. Консоль: F12 → Console.
3. HTML и CSS не трогаем. Весь код — в script.js, под каждым шагом ТЗ.
4. После каждого шага: Ctrl+S → F5 → выполните «Действие» и сверьте консоль с «Проверкой».

Что нужно сделать (7 шагов):
• функция renderTask: createElement → заполнить → append;
• отрисовать массив через forEach;
• статистика «Выполнено: X из Y»;
• отметка задачи по клику (обработчик на созданном элементе);
• добавление новой задачи из поля ввода;
• удаление выполненных со страницы и из массива.

В конце файла письменно ответьте на 3 вопроса.
Если что-то забыли — презентация урока или шпаргалка SUMMARY.md в архиве.`,
    },

    cover: {
      h1: 'Из данных —<br><span>в страницу</span>',
      sub: 'Создаём новые элементы из JavaScript и рисуем меню, списки и карточки прямо из массива.',
      goals: [
        ['Создать элемент на странице', 'create', "`createElement`, заполнить, `append`: элемент появился на странице"],
        ['Удалить элемент со страницы', 'where', "`prepend` вставляет в начало, `el.remove()` удаляет"],
        ['Нарисовать список из массива', 'render', "Список рисуют из массива: функция на один элемент и `forEach`"],
        ['Дать новой строке свою кнопку', 'events', "Обработчик кнопке дают при создании строки, не через `innerHTML +=`"],
      ],
    },
    end: {
      next: 'мини-проект: каталог и корзина — соберём всё, что знаем, в одно приложение.',
    },

    dom: {
      create: {
        html: '<h1>Покупки</h1>\n<ul id="list">\n  <li>Хлеб</li>\n</ul>', css: LIST_CSS,
        code: 'const list = document.querySelector("#list");\n\nconst li = document.createElement("li");\nli.textContent = "Молоко";\nli.className = "new";\n\nlist.append(li);\n\nconst first = document.createElement("li");\nfirst.textContent = "Сыр";\nlist.prepend(first);\n\nlist.querySelector("li").remove();',
        steps: [
          { line: 1, sel: '#list', logs: [], label: 'Нашли список, куда будем добавлять.' },
          { line: 3, sel: '#list', logs: [['<li>', 'element']], label: '`createElement("li")` создал новый `<li>` — но только В ПАМЯТИ. На странице его ещё нет.', term: 'createElement — создать элемент' },
          { line: [4, 5], sel: '#list', logs: [['<li>', 'element']], label: 'Заполняем: текст и класс — всё, что знаем с урока 15. Страница всё ещё без изменений.' },
          { line: 7, sel: 'li.new', apply: 'var li=document.createElement("li");li.textContent="Молоко";li.className="new";document.querySelector("#list").append(li)', logs: [['<li>', 'element']], label: '`append` вставил элемент В КОНЕЦ списка. Только теперь его видно.', term: 'append — добавить в конец' },
          { line: [9, 10, 11], sel: '#list li', apply: 'var f=document.createElement("li");f.textContent="Сыр";document.querySelector("#list").prepend(f)', logs: [['<li>', 'element']], label: '`prepend` — вставить В НАЧАЛО.', term: 'prepend — добавить в начало' },
          { line: 13, sel: '#list li', apply: 'document.querySelector("#list li").remove()', logs: [['<li>', 'element']], label: '`remove()` — удалить элемент со страницы. «Сыр» исчез.', term: 'remove — удалить' },
        ],
      },
      render: {
        html: '<h1>Каталог</h1>\n<div id="catalog"></div>', css: CARDS_CSS + '.card{font:700 20px Inter}',
        code: 'const products = [\n  { name: "Чай", price: 180 },\n  { name: "Кофе", price: 250 },\n  { name: "Какао", price: 220, sale: true },\n];\nconst catalog = document.querySelector("#catalog");\n\nconst renderCard = (p) => {\n  const card = document.createElement("article");\n  card.className = p.sale ? "card sale" : "card";\n  card.textContent = p.name + " — " + p.price + " сом";\n  catalog.append(card);\n};\n\nproducts.forEach(renderCard);',
        steps: [
          { line: [1, 2, 3, 4, 5], sel: '#catalog', logs: [], label: 'Данные — массив объектов (уроки 9–11). HTML пустой: карточек в нём нет.', term: 'data — данные' },
          { line: [8, 13], sel: '#catalog', logs: [], label: '`renderCard` — функция, которая рисует ОДНУ карточку. Пока только объявлена.', term: 'render — отрисовать' },
          { line: 15, sel: '.card', all: true, apply: 'var mk=function(n,p,s){var c=document.createElement("article");c.className=s?"card sale":"card";c.textContent=n+" — "+p+" сом";document.querySelector("#catalog").append(c)};mk("Чай",180)', logs: [], label: '`forEach` вызвал `renderCard` для первого товара — появилась карточка «Чай».' },
          { line: 15, sel: '.card', all: true, apply: 'var mk=function(n,p,s){var c=document.createElement("article");c.className=s?"card sale":"card";c.textContent=n+" — "+p+" сом";document.querySelector("#catalog").append(c)};mk("Кофе",250)', logs: [], label: 'Второй — «Кофе».' },
          { line: 15, sel: '.card', all: true, apply: 'var mk=function(n,p,s){var c=document.createElement("article");c.className=s?"card sale":"card";c.textContent=n+" — "+p+" сом";document.querySelector("#catalog").append(c)};mk("Какао",220,true)', logs: [['3', 'number']], label: 'Третий — «Какао» со скидкой: класс зависит от данных. Добавим товар в массив — появится ещё карточка. HTML трогать не нужно.', term: 'data-driven UI — интерфейс из данных' },
        ],
      },
    },

    guess: {
      // угадываем ДО объяснения: у каждой карточки свой вопрос и «почему»; код — не длиннее 4 строк
      create: {
        prompt: 'что на странице?', cols: 2,
        items: [
          ['const li = document.createElement("li");\nli.textContent = "Молоко";\n// append не вызывали', 'ничего — li только в памяти', 'boolean', 'Что появится на странице?', 'Созданный элемент живёт в памяти, пока его не вставили.'],
          ['const li = document.createElement("li");\nconsole.log(li.tagName);', 'LI', 'string', 'Что выведется?', '`tagName` — имя тега заглавными буквами.'],
          ['list.append(li);', 'li в конце списка', 'element', 'Где появится li?', '`append` вставляет внутрь родителя, в конец.'],
          ['document.createElement("<li>");', 'ошибка', 'error', 'Что будет?', 'Имя тега пишут без угловых скобок, как в селекторе.'],
        ],
      },
      where: {
        prompt: 'что станет?', cols: 2,
        items: [
          ['list.prepend(li);', 'li в начале списка', 'element', 'Где появится li?', '`prepend` — внутрь родителя, в начало.'],
          ['li.remove();', 'li исчез', 'element', 'Что станет со страницей?', 'Элемент удалил сам себя.'],
          ['list.append(li);\nlist.append(li);', 'один li — в конце', 'element', 'Сколько li добавится?', 'Один элемент — одно место: второй `append` его переставил, а не скопировал.'],
          ['list.innerHTML = "";', 'список пуст', 'element', 'Что станет со списком?', 'Пустая строка внутри — все пункты удалены разом (урок 15).'],
        ],
      },
      render: {
        prompt: 'сколько на странице?', cols: 2,
        items: [
          ['const menu = ["Чай", "Кофе", "Какао"];\nmenu.forEach(renderItem);', '3 пункта', 'number', 'Сколько пунктов будет?', '`forEach` вызвал `renderItem` для каждого элемента массива.'],
          ['menu.push("Круассан");\n// renderItem не вызывали', 'по-прежнему 3', 'number', 'Сколько пунктов на странице?', 'Массив поменяли, а страницу — нет. Новый пункт нужно нарисовать.'],
          ['const renderItem = (name) => {\n  const li = document.createElement("li");\n  li.textContent = name;\n};', 'ничего', 'boolean', 'Что появится после вызова?', 'Функция создала li, но не вставила — забыли `append`.'],
          ['card.className = p.sale ? "card sale" : "card";', 'класс — по данным', 'string', 'Что решает класс?', 'Вид зависит от данных: `sale: true` — карточка со скидкой (урок 6: тернарный оператор).'],
        ],
      },
      events: {
        prompt: 'что будет?', cols: 2,
        items: [
          ['// кнопок ✕ ещё не создали\nconst del = document.querySelector(".del");', 'null', 'error', 'Что вернёт поиск?', 'Кнопок ещё нет — `querySelector` ничего не найдёт.'],
          ['del.addEventListener("click", () => li.remove());\nli.append(del);', 'удалится свой li', 'element', 'Что удалит клик по ✕?', 'Обработчик повесили при создании — он помнит свой li.'],
          ['list.innerHTML += "<li>Чай</li>";', 'старые ✕ перестанут работать', 'error', 'Что с кнопками?', '`+=` пересоздаёт всё содержимое — обработчики старых кнопок теряются.'],
          ['li.remove();\n// в массиве menu запись осталась', 'после перерисовки вернётся', 'error', 'Что будет при перерисовке?', 'Данные главнее: удаляем и со страницы, и из массива.'],
        ],
      },
    },

    // «Без кода» (шаблон движка scene, docs/STANDARD.md §2.6.2): переведён со своего вида 27.11
    scene: { main: { steps: [{ art: 'form', title: 'КАРТОЧКА', rows: [['Блюдо', 'плов'], ['Цена', '350']], label: 'Пишут на столе', say: 'Карточку для доски сначала пишут на столе. На доске её ещё нет, никто не видит.' }, { art: 'tags', items: [['Плов', '350'], ['Лагман', '300'], ['Чай', '50']], label: 'Повесили на доску', say: 'Повесили на доску, и все видят. Меню пишут по списку блюд: одно блюдо, одна карточка.' }, { art: 'editor', label: 'JavaScript', ok: true, lines: ['li = document', '  .createElement("li");', 'list.append(li);'], bad: [3, 5, 11], tip: 'повесили', say: 'Новый элемент создают «на столе»: на странице его нет. Заполнили, вставили через append, и он появился.' }], sum: 'Элемент сначала создают и заполняют, потом вставляют на страницу.', term: 'render — отрисовать' } },

    slides: [
      { self: "Тема урока — создание элементов. До сих пор меняли то, что уже есть в HTML. Сегодня создаём новое из данных: меню, списки, карточки.\n\nНа обложке — что вы сможете после урока. В конце вернётесь к этому списку и проверите себя.", type: 'cover', section: 'Начало', minutes: 1, notes: 'До сих пор меняли то, что уже есть в HTML. Сегодня создаём новое из данных — так устроены ленты, каталоги, чаты. Прочитайте 4 пункта «вы сможете».' },
      { self: "Разминка по уроку 17: `value` любого поля — строка, даже у числового. Для расчётов — `Number()`.", type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>формы</em>', lead: 'Урок 17: что лежит в поле?', minutes: 2,
        code: 'const form = document.querySelector("form");\nconst qtyInput = document.querySelector("#qty");\nform.addEventListener("submit", (event) => {\n  event.preventDefault();\n  console.log(typeof qtyInput.value);\n});', question: 'Что выведется, если ввели 3?', choices: ['number', 'string', 'undefined', 'object'], correct: 1,
        explain: '`value` любого поля — строка. Для расчётов — `Number()`.', notes: 'Голосование с устройств (кнопка на слайде).' },
      { self: "Разминка по урокам 11–12: `forEach` перебрал массив объектов и для каждого вывел название.\n\nСегодня вместо `console.log` будем создавать на странице строчку меню для каждого объекта.", type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>forEach</em>', lead: 'Сегодня вместо вывода — строчка на странице.', minutes: 2,
        code: 'const menu = [{ name: "Чай" }, { name: "Кофе" }];\nmenu.forEach((item) => console.log(item.name));', question: 'Что выведется?', choices: ['Чай и Кофе', '[object Object] дважды', 'undefined', '0 и 1'], correct: 0,
        explain: '`forEach` вызвал функцию для каждого объекта, `item.name` — его название. Сегодня так же нарисуем меню.', notes: 'Если много «[object Object]» — напомните: `item` — объект, `item.name` — его поле (урок 11).' },

      // ── без кода
      { self: "Прежде чем писать код — как появляется новое на доске объявлений. Карточку сначала пишут на столе — на доске её ещё нет. Повесили — все видят.\n\nА меню в кафе переписывают по списку блюд: блюдо в списке — строчка в меню. Со страницей так же.\n\nЛистайте шаги кнопкой «Следующий шаг».", type: 'scene', demo: 'main', id: 'life', tag: 'без кода', section: 'Идея', title: 'Создать элемент: <em>доска и меню</em>', lead: 'Сначала написать, потом повесить.', minutes: 2, notes: 'Без кода. Спросите: «карточку уже написали, но не повесили — её видно?» Нет. Так и с элементом до append.' },

      // ── тема 1: createElement и append
      { self: "Это новое — его ещё не объясняли. Подумайте, что будет на странице, и только потом откройте карточку — под ответом будет объяснение. Ошибиться не страшно: когда сначала думаешь сам, объяснение запоминается лучше.", type: 'guess', demo: 'create', tag: 'как думаете', section: 'Создать', title: 'Появится <em>или нет</em>?', lead: 'Новое: createElement и append.', minutes: 2, notes: 'Главное — первая карточка: без append элемента на странице нет.' },
      { id: 'create', focus: [[4, 4], [7, 8], [11, 11]], self: "Новый элемент — в три шага. Создать: `document.createElement(\"li\")` — пустой `<li>`, пока только в памяти. Заполнить: текст и класс, как на уроке 15. Вставить: `list.append(li)` — внутрь списка, в конец.\n\nДо `append` элемента на странице нет: его не видно и не найти через `querySelector`.", type: 'theory', tag: 'тема 1 из 4', section: 'Создать', title: 'Новый элемент — <em>три шага</em>', lead: 'Как карточка: написать на столе, потом повесить.', minutes: 3,
        code: 'const list = document.querySelector("#menu");\n\n// 1. создать — пока только в памяти\nconst li = document.createElement("li");\n\n// 2. заполнить (урок 15)\nli.textContent = "Круассан — 120 сом";\nli.className = "new";\n\n// 3. вставить — теперь видно\nlist.append(li);',
        items: [['Как читать', '`document.createElement("li")` — «создай новый пустой `<li>`». Имя тега — без `< >`.', 'createElement — создать элемент'], ['Пока в памяти', 'Заполнили текст и класс — страница ещё не изменилась.', 'detached element — элемент вне страницы'], ['append', 'Вставляет внутрь родителя, в конец. Сразу видно на странице.', 'append — добавить в конец']],
        notes: 'Аналогия: написали карточку (создали), подписали (заполнили), повесили на доску (вставили).' },
      { self: "Слева код, справа — живая страница. Нажимайте «Дальше» и до нажатия угадывайте: появится ли что-то на странице?", type: 'dom', demo: 'create', tag: 'по шагам', section: 'Создать', title: 'Создаём и <em>вставляем</em>', lead: 'Элемент появляется только после append.', minutes: 3, notes: 'Главный момент — шаги 2–3: элемент уже есть, но страница не изменилась.' },
      { self: "Откройте VS Code и напишите сами. Под данными — меню. Справа: что сделать и заготовка, где вместо ___ впишите своё. Нажмите «Показать решение» — в меню на слайде появится круассан.", type: 'try', tag: 'заполните пропуски', section: 'Создать', title: 'Круассан <em>в меню</em>', lead: 'Какой метод создаёт и какой вставляет?', minutes: 2, lang: 'js', file: 'script.js', zoom: 1.1,
        code: [['index.html', '<ul id="menu">\n  <li>Чай — 180 сом</li>\n  <li>Кофе — 250 сом</li>\n</ul>']], task: 'Создайте пункт «Круассан — 120 сом», вставьте в конец меню и выведите, сколько теперь пунктов.',
        how: 'const list = document.querySelector("#menu");\nconst li = document.___("li");\nli.textContent = "Круассан — 120 сом";\nlist.___(li);\nconsole.log(list.querySelectorAll("li").length);', answer: 'const list = document.querySelector("#menu");\nconst li = document.createElement("li");\nli.textContent = "Круассан — 120 сом";\nlist.append(li);\nconsole.log(list.querySelectorAll("li").length);', expect: ['3'],
        page: PAGE, pageOpen: run('const li = document.createElement("li");\nli.textContent = "Круассан — 120 сом";\ndocument.querySelector("#menu").append(li);'), base: TRY_CSS,
        lines: [['createElement("li")', 'новый пункт — пока в памяти.'], ['textContent = …', 'подписали.'], ['list.append(li)', 'повесили: пунктов стало 3.']], notes: 'Спросите: «а если убрать append — сколько выведется?» → 2.' },

      // ── тема 2: куда вставить и как удалить
      { self: "Новое: вставить в начало, удалить, очистить. Подумайте, что станет, и только потом откройте карточку.", type: 'guess', demo: 'where', tag: 'как думаете', section: 'Вставка и удаление', title: 'Где <em>окажется</em>?', lead: 'Новое: prepend, remove и одно место у элемента.', minutes: 2, notes: 'Третья карточка: повторный append переставляет, а не копирует.' },
      { id: 'where', focus: [[5, 5], [6, 6], [8, 9]], self: "`append` — в конец, `prepend` — в начало. Элемент может быть только в одном месте: если вставить его ещё раз, он ПЕРЕЕДЕТ, а не скопируется.\n\n`li.remove()` — элемент удаляет сам себя. `list.innerHTML = \"\"` — очистить всё внутри разом (урок 15).", type: 'theory', tag: 'тема 2 из 4', section: 'Вставка и удаление', title: 'Куда <em>вставить</em> и как удалить', lead: 'Как карточку на доске: повесить сверху, перевесить, снять.', minutes: 2,
        code: 'const list = document.querySelector("#menu");\nconst first = document.createElement("li");\nfirst.textContent = "Новинка";\n\nlist.prepend(first);   // в начало\nlist.append(first);    // переехал в конец — не копия\n\nlist.querySelector("li").remove();   // удалили первый\nlist.innerHTML = "";                 // очистили всё',
        items: [['Как читать', '`list.prepend(first)` — «вставь в начало списка».', 'prepend — добавить в начало'], ['Одно место', 'Повторная вставка того же элемента ПЕРЕМЕЩАЕТ его.', 'move — перемещение'], ['remove и очистка', '`el.remove()` — удалить один, `innerHTML = ""` — всё.', 'remove — удалить']],
        notes: 'appendChild — старый вариант append, встречается в старом коде.' },
      { optional: true, self: "Проверьте себя: абзац создали и подписали.", type: 'quiz', vote: true, tag: 'проверка', section: 'Вставка и удаление', title: 'Где <em>абзац</em>?', lead: 'Создали, заполнили…', minutes: 1,
        code: 'const p = document.createElement("p");\np.textContent = "Привет";\nconsole.log(document.querySelectorAll("p").length);\n// на странице раньше не было <p>', question: 'Что выведется?', choices: ['1', '0', 'undefined', 'Ошибка'], correct: 1,
        explain: 'Элемент создан, но не вставлен — на странице его нет, `querySelectorAll` его не найдёт: `0`.', notes: 'Голосование. Многие выбирают 1. Спросите: «где сейчас этот абзац?» Только в памяти: пока его не вставили через append, на странице его нет.' },
      { self: "Откройте VS Code и напишите сами. Нажмите «Показать решение» — новинка встанет первой, а кофе исчезнет из меню на слайде.", type: 'try', tag: 'заполните пропуски', section: 'Вставка и удаление', title: 'Новинка <em>сверху</em>', lead: 'Какой метод вставит в начало и какой удалит?', minutes: 2, lang: 'js', file: 'script.js', zoom: 1.1,
        code: [['index.html', '<ul id="menu">\n  <li>Чай — 180 сом</li>\n  <li>Кофе — 250 сом</li>\n</ul>']], task: 'Вставьте «Новинка: латте — 200 сом» в начало меню, потом удалите «Кофе». Выведите, сколько пунктов осталось и какой первый.',
        how: 'const list = document.querySelector("#menu");\nconst latte = document.createElement("li");\nlatte.textContent = "Новинка: латте — 200 сом";\nlist.___(latte);\nlist.querySelectorAll("li")[2].___();\nconsole.log(list.querySelectorAll("li").length, list.querySelector("li").textContent);', answer: 'const list = document.querySelector("#menu");\nconst latte = document.createElement("li");\nlatte.textContent = "Новинка: латте — 200 сом";\nlist.prepend(latte);\nlist.querySelectorAll("li")[2].remove();\nconsole.log(list.querySelectorAll("li").length, list.querySelector("li").textContent);', expect: ['2 Новинка: латте — 200 сом'],
        page: PAGE, pageOpen: run('const list = document.querySelector("#menu");\nconst latte = document.createElement("li");\nlatte.textContent = "Новинка: латте — 200 сом";\nlist.prepend(latte);\nlist.querySelectorAll("li")[2].remove();'), base: TRY_CSS,
        lines: [['list.prepend(latte)', 'латте — первым.'], ['[2]', 'после вставки: латте, чай, кофе — кофе третий.'], ['.remove()', 'кофе удалил сам себя.']], notes: 'Спросите: «почему [2], а не [1]?» → латте встал первым, кофе сдвинулся.' },

      // ── тема 3: список из массива
      { self: "Новое: рисуем страницу из данных. Подумайте, сколько будет на странице, и только потом откройте карточку.", type: 'guess', demo: 'render', tag: 'как думаете', section: 'Из данных', title: 'Сколько <em>пунктов</em>?', lead: 'Новое: функция отрисовки и forEach.', minutes: 2, notes: 'Вторая карточка: поменяли массив — страница сама не меняется.' },
      { id: 'render', focus: [[13, 13], [7, 11], [1, 4]], self: "Данные — отдельно, в массиве объектов. HTML пустой и не знает, сколько будет товаров.\n\nПишем функцию, которая рисует ОДНУ запись: создать, заполнить, вставить. `forEach` вызывает её для каждой записи (урок 12).\n\nДобавили товар в массив и нарисовали его — появилась строчка. HTML трогать не нужно.", type: 'theory', tag: 'тема 3 из 4', section: 'Из данных', title: 'Из массива — <em>в меню</em>', lead: 'Как меню в кафе: переписали по списку блюд.', minutes: 3,
        code: 'const menu = [\n  { name: "Чай", price: 180 },\n  { name: "Кофе", price: 250 },\n];\nconst list = document.querySelector("#menu");\n\nconst renderItem = (item) => {\n  const li = document.createElement("li");\n  li.textContent = item.name + " — " + item.price + " сом";\n  list.append(li);\n};\n\nmenu.forEach(renderItem);',
        items: [['Как читать', '`menu.forEach(renderItem)` — «для каждого товара нарисуй строчку».', 'iteration — перебор'], ['Функция одной записи', '`renderItem(item)` — как нарисовать один товар.', 'render function — функция отрисовки'], ['Данные отдельно', 'Товары — в массиве. HTML не знает, сколько их.', 'data-driven UI — интерфейс из данных']],
        notes: 'Так работают все каталоги и ленты: данные пришли — нарисовали.' },
      { optional: true, self: "Слева код, справа — пустой каталог. Нажимайте «Дальше» и следите: карточки появляются по одной из массива.", type: 'dom', demo: 'render', tag: 'по шагам', section: 'Из данных', title: 'Каталог из <em>массива</em>', lead: 'Пустой HTML + данные = готовые карточки.', minutes: 3, notes: 'Класс sale ставится по данным (p.sale). Вид зависит от данных, а не написан руками.' },
      { self: "Откройте VS Code и напишите сами. Меню на слайде пустое — нажмите «Показать решение», и оно нарисуется из массива.", type: 'try', tag: 'заполните пропуски', section: 'Из данных', title: 'Меню <em>из массива</em>', lead: 'Как перебрать товары и куда вставить строчку?', minutes: 2, lang: 'js', file: 'script.js', zoom: 1.1,
        code: [['index.html', '<ul id="menu"></ul>']], task: 'Нарисуйте меню из массива: для каждого товара — строчка «название — цена сом». Выведите, сколько строчек получилось.',
        how: 'const menu = [\n  { name: "Чай", price: 180 },\n  { name: "Кофе", price: 250 },\n  { name: "Какао", price: 220 },\n];\nconst list = document.querySelector("#menu");\nconst renderItem = (item) => {\n  const li = document.createElement("li");\n  li.textContent = item.___ + " — " + item.price + " сом";\n  list.___(li);\n};\nmenu.___(renderItem);\nconsole.log(list.querySelectorAll("li").length);',
        answer: 'const menu = [\n  { name: "Чай", price: 180 },\n  { name: "Кофе", price: 250 },\n  { name: "Какао", price: 220 },\n];\nconst list = document.querySelector("#menu");\nconst renderItem = (item) => {\n  const li = document.createElement("li");\n  li.textContent = item.name + " — " + item.price + " сом";\n  list.append(li);\n};\nmenu.forEach(renderItem);\nconsole.log(list.querySelectorAll("li").length);', expect: ['3'],
        page: EMPTY, pageOpen: run('const menu = [\n  { name: "Чай", price: 180 },\n  { name: "Кофе", price: 250 },\n  { name: "Какао", price: 220 },\n];\nconst list = document.querySelector("#menu");\nmenu.forEach((item) => {\n  const li = document.createElement("li");\n  li.textContent = item.name + " — " + item.price + " сом";\n  list.append(li);\n});', EMPTY), base: TRY_CSS,
        lines: [['item.name', 'название из объекта.'], ['list.append(li)', 'строчка — в меню.'], ['menu.forEach(renderItem)', 'для каждого из трёх товаров.']], notes: 'Спросите: «как добавить в меню круассан?» → один объект в массив, HTML не трогаем.' },

      // ── тема 4: кнопки у новых элементов
      { self: "Новое: кнопки внутри созданных строчек. Подумайте, что будет, и только потом откройте карточку.", type: 'guess', demo: 'events', tag: 'как думаете', section: 'Кнопки', title: 'Кнопка <em>у новой строчки</em>', lead: 'Новое: обработчик при создании.', minutes: 2, notes: 'Первая карточка: кнопок ещё нет — null. Поэтому обработчик вешаем при создании.' },
      { id: 'events', focus: [[8, 10], [6, 11], [15, 16]], self: "Кнопку «✕» создаём внутри `renderItem` — вместе со строчкой. И обработчик вешаем СРАЗУ, при создании: тогда он помнит свою строчку `li` и удаляет именно её.\n\nИскать такие кнопки через `querySelector` в начале скрипта бесполезно — их ещё нет, вернётся `null`.\n\n`innerHTML +=` для добавления не годится: он пересоздаёт всё содержимое, и старые кнопки перестают работать.", type: 'theory', tag: 'тема 4 из 4', section: 'Кнопки', title: 'Кнопка <em>при создании</em>', lead: 'Как бирка «снять» на каждой карточке доски.', minutes: 3,
        code: 'const list = document.querySelector("#menu");\n\nconst renderItem = (item) => {\n  const li = document.createElement("li");\n  li.textContent = item.name;\n  const del = document.createElement("button");\n  del.textContent = "✕";\n  del.addEventListener("click", () => {\n    li.remove();\n  });\n  li.append(del);\n  list.append(li);\n};\n\n// list.innerHTML += "<li>…</li>"\n// — пересоздаёт всё: старые ✕ перестанут работать',
        items: [['Как читать', '`del.addEventListener("click", () => li.remove())` — «по клику на ✕ удали свою строчку».', 'event on created element — событие у нового элемента'], ['Кнопка внутри', 'Создали кнопку и вставили в `li`: `li.append(del)`.', 'child — дочерний элемент'], ['Не innerHTML +=', 'Он пересоздаёт всё — обработчики пропадают.', 'innerHTML — HTML строкой']],
        notes: 'Комбинируют: каркас карточки innerHTML (свой текст), данные пользователя — textContent.' },
      { self: "Откройте VS Code и напишите сами. Нажмите «Показать решение» и нажимайте «✕» в меню на слайде — строчки удаляются.", type: 'try', tag: 'заполните пропуски', section: 'Кнопки', title: 'Удалить <em>из меню</em>', lead: 'Какое событие, что сделать со строчкой и куда вставить кнопку?', minutes: 3, lang: 'js', file: 'script.js', zoom: 1.1,
        code: [['index.html', '<ul id="menu"></ul>']], task: 'Нарисуйте меню, у каждой строчки — кнопка «✕». По клику строчка удаляется, в консоль — слово «Удалено:» и название. Проверка — после клика по «✕» у кофе.',
        how: 'const menu = [{ name: "Чай" }, { name: "Кофе" }, { name: "Какао" }];\nconst list = document.querySelector("#menu");\nconst renderItem = (item) => {\n  const li = document.createElement("li");\n  li.textContent = item.name;\n  const del = document.createElement("button");\n  del.textContent = "✕";\n  del.className = "del";\n  del.addEventListener("___", () => {\n    li.___();\n    console.log("Удалено: " + item.name);\n  });\n  li.___(del);\n  list.append(li);\n};\nmenu.forEach(renderItem);',
        answer: 'const menu = [{ name: "Чай" }, { name: "Кофе" }, { name: "Какао" }];\nconst list = document.querySelector("#menu");\nconst renderItem = (item) => {\n  const li = document.createElement("li");\n  li.textContent = item.name;\n  const del = document.createElement("button");\n  del.textContent = "✕";\n  del.className = "del";\n  del.addEventListener("click", () => {\n    li.remove();\n    console.log("Удалено: " + item.name);\n  });\n  li.append(del);\n  list.append(li);\n};\nmenu.forEach(renderItem);', expect: ['Удалено: Кофе'], act: [['click', '#menu li:nth-child(2) .del']],
        page: EMPTY, pageOpen: run('const list = document.querySelector("#menu");\n["Чай", "Кофе", "Какао"].forEach((name) => {\n  const li = document.createElement("li");\n  li.textContent = name;\n  const del = document.createElement("button");\n  del.textContent = "✕";\n  del.className = "del";\n  del.addEventListener("click", () => li.remove());\n  li.append(del);\n  list.append(li);\n});', EMPTY), base: TRY_CSS,
        lines: [['"click"', 'ждём клика по ✕.'], ['li.remove()', 'удаляется своя строчка.'], ['li.append(del)', 'кнопка — внутри строчки.']], notes: 'После решения нажмите ✕ у кофе на слайде. Чтобы листать дальше, щёлкните мимо страницы.' },

      { id: 'debug', self: "Шесть типичных ошибок при создании элементов. Прочитайте, что хотели и что получилось, и ответьте на вопрос до того, как откроете исправление.", type: 'bugs', tag: 'отладка', section: 'Ошибки', title: 'Почему <em>не появляется</em>?', lead: 'Сначала причина — словами. Потом исправление.', minutes: 4, notes: 'Требуйте называть причину словами.' },
      { type: 'type', tag: 'на время', section: 'Практика', title: 'Печатаем <em>код</em>', lead: 'Код из тем урока: наберите его сами и сравните с прошлым разом.', minutes: 5, self: "Нажмите на код и печатайте прямо по нему, пока идёт время. Ещё не набранное — бледное, набранное верно — ярким цветом, ошибка — красным. Раскладка — английская. Отступы в начале строк можно не ставить. Результат — знаков в минуту: в следующий раз сравните с собой.", notes: 'Выберите время на код (− и +) и нажмите «Старт» — у всех пойдёт время; самим печатать не нужно. Под кодом видно, кто сколько набрал. «Закончить» — остановить раньше, «Следующий код» — дальше. Цель — привычка печатать код быстро, а не соревнование: результат каждый видит только свой.' },
      { self: "В классе эту практику каждый делает сам, шаг за шагом, а преподаватель помогает. Сделайте так же.\n\nСкачайте ZIP, распакуйте и откройте папку в VS Code, а `index.html` — в браузере. Консоль: F12 → Console. HTML и CSS не трогаем — весь код в `script.js`. «Как:» — заготовка: вместо ___ впишите своё.\n\nШаги 1–5 — без кликов. С шага 6 — «Действия» по порядку, не обновляя страницу.", type: 'practice', practice: 'joint', tag: 'каждый сам', section: 'Практика', title: 'Меню <em>из массива</em>', lead: 'Решите до шага: что создать и куда вставить.', minutes: 24, notes: 'Каждый делает сам по шагам ТЗ, вы ходите по классу и помогаете. Сценарий — teacher/JOINT-GUIDE.md. Сначала шаги без кликов, потом — «Действия».' },
      { self: "Проверьте себя: это те же пункты, что были на обложке. Получится сделать каждый без подсказки? Если не уверены — нажмите «К слайду» и вернитесь к теме.\n\nПотом пройдите тест урока — так преподаватель увидит, что тема закрыта. Дальше — самостоятельная работа и домашнее задание.", type: 'end', section: 'Итог', minutes: 3, notes: 'Пусть каждый про себя ответит на 4 пункта. Потом тест урока. Домашка: список задач из массива.' },
      { self: "Весь урок на одном экране. Если какая-то строка непонятна — вернитесь к слайду с этой темой (кнопка «Слайды» внизу справа или клавиша G).", type: 'summary', part: 'concepts', tag: 'шпаргалка', section: 'Итог', title: 'Весь урок <em>на одном экране</em>', lead: 'Сфотографируйте или скачайте — она есть в архиве.', minutes: 1, notes: 'Не читайте — покажите и скажите, что она есть в архиве (SUMMARY.md).' },
      { self: "Дополнительное задание: список гостей. Те же приёмы на другой странице. Перед каждым шагом спросите себя: что создаём? куда вставляем? где вешаем обработчик?\n\nПодсказка «Как:» есть только в первых шагах — дальше пишите сами.", type: 'practice', practice: 'solo', tag: 'по желанию', section: 'Практика', title: 'Список <em>гостей</em>', lead: 'Имена — на страницу, добавление и удаление.', minutes: 16, notes: 'Для тех, кто сделал практику урока раньше. Спрашивайте: «что создаём?», «куда вставляем?», «где вешаем обработчик?».' },
    ],

    bugs: [
      { title: 'Элемент не создался', problem: 'Хотели создать пункт списка, а получили InvalidCharacterError.', ask: 'Как правильно написать имя тега?', task: 'Создать пункт списка.', got: 'InvalidCharacterError.', bad: 'const li = document.createElement("<li>");', good: 'const li = document.createElement("li");', why: 'Имя тега — без угловых скобок, как в селекторе.' },
      { title: 'Пункт не появился', problem: 'Создали пункт «Молоко», а на странице пусто, и ошибок нет.', ask: 'Какой шаг пропустили?', task: 'Пункт «Молоко» в списке.', got: 'На странице пусто, ошибок нет.', bad: 'const list = document.querySelector("#menu");\nconst li = document.createElement("li");\nli.textContent = "Молоко";', good: 'const list = document.querySelector("#menu");\nconst li = document.createElement("li");\nli.textContent = "Молоко";\nlist.append(li);', why: 'Созданный элемент живёт в памяти, пока его не вставили через `append`.' },
      { title: 'Значок только у одной', problem: 'Хотели значок у обеих карточек, а он только у второй.', ask: 'Сколько мест может занимать один элемент?', task: 'Значок у обеих карточек.', got: 'Значок только у второй.', bad: 'const cards = document.querySelectorAll(".card");\nconst badge = document.createElement("b");\ncards[0].append(badge);\ncards[1].append(badge);', good: 'const cards = document.querySelectorAll(".card");\ncards[0].append(document.createElement("b"));\ncards[1].append(document.createElement("b"));', why: 'Элемент может быть только в одном месте. Второй `append` его переместил. Нужен новый элемент для каждого места.' },
      { title: 'Кнопки отключились', problem: 'Добавили новые пункты — и старые кнопки перестали реагировать.', ask: 'Что сделал innerHTML +=?', task: 'Добавить пункты, старые кнопки работают.', got: 'Старые кнопки перестали реагировать.', bad: 'const items = ["Чай", "Кофе"];\nconst list = document.querySelector("#menu");\nitems.forEach((t) => {\n  list.innerHTML += "<li>" + t + "</li>";\n});', good: 'const items = ["Чай", "Кофе"];\nconst list = document.querySelector("#menu");\nitems.forEach((t) => {\n  const li = document.createElement("li");\n  li.textContent = t;\n  list.append(li);\n});', why: '`+=` пересоздаёт всё содержимое — обработчики старых элементов теряются.' },
      { title: 'Удаление — ошибка', problem: 'Хотели повесить клик на кнопку «✕», а получили TypeError: null.', ask: 'Существовала ли кнопка в этот момент?', task: 'Кнопка «✕» реагирует на клик.', got: 'TypeError: Cannot read properties of null.', bad: 'const list = document.querySelector("#menu");\nconst del = document.querySelector(".del");\ndel.addEventListener("click", () => console.log("Удалено"));\nconst btn = document.createElement("button");\nbtn.className = "del";\nlist.append(btn);', good: 'const list = document.querySelector("#menu");\nconst btn = document.createElement("button");\nbtn.className = "del";\nbtn.addEventListener("click", () => console.log("Удалено"));\nlist.append(btn);', why: 'Кнопки ещё нет — `querySelector` вернул `null`. Обработчик вешаем в момент создания.' },
      { title: 'Задача вернулась', problem: 'Удалили задачу со страницы, а после перерисовки она вернулась.', ask: 'Откуда её надо было удалить?', task: 'Удалить задачу насовсем.', got: 'Исчезла, но после перерисовки вернулась.', bad: 'let tasks = ["Купить хлеб", "Позвонить"];\nconst li = document.querySelector("#tasks li");\nli.remove();', good: 'let tasks = ["Купить хлеб", "Позвонить"];\nconst li = document.querySelector("#tasks li");\nli.remove();\ntasks = tasks.filter((t) => t !== "Купить хлеб");', why: 'Данные — источник правды. Удаляем и элемент, и запись из массива.' },
    ],

    practice: {
      joint: {
        title: 'Меню кофейни из массива', files: 'index.html · style.css · script.js', tip: 'В HTML пустой список — меню рисуем из массива. Сначала шаги без кликов, потом «Действия» по порядку.',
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
        title: 'Список гостей', files: 'index.html · style.css · script.js', tip: 'Список пуст — гостей рисуем из массива. «Действия» — по порядку.',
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
      ['Родитель · потомок', 'parent · child', '«родитель», «дочерний»', 'list > li'],
      ['Отрисовать', 'render', '«рендер», «отрендерить»', 'renderCard(p)'],
      ['Функция отрисовки', 'render function', '«рендер-функция»', 'const render = (x) =>'],
      ['Интерфейс из данных', 'data-driven UI', '«из данных»', 'items.forEach(render)'],
      ['Источник правды', 'source of truth', '«данные главнее»', 'tasks = […]'],
      ['Элемент вне документа', 'detached element', '«в памяти»', 'до append'],
      ['Очистить содержимое', 'clear', '«почистить»', 'list.innerHTML = ""'],
      ['Шаблон разметки', 'template', '«шаблон»', '"<h2>" + name + "</h2>"'],
      ['Межсайтовый скриптинг', 'XSS', '«икс-эс-эс»', 'innerHTML + ввод'],
      ['Узел дерева', 'node', '«нода»', 'li'],
    ],

    summary: [
      ['Три шага', 'create → fill → insert', ['`document.createElement("li")` — создать.', '`textContent`, `className` — заполнить.', '`list.append(li)` — вставить.']],
      ['Вставка', 'append · prepend', ['`append` — в конец, `prepend` — в начало.', 'Можно несколько: `append(a, b)`.', 'Повторный `append` того же — перемещение.']],
      ['Удаление', 'remove', ['`el.remove()` — удалить элемент.', '`list.innerHTML = ""` — очистить всё.', 'Удаляем и из данных, и со страницы.']],
      ['Список из данных', 'render', ['Данные — массив объектов.', '`render(item)` рисует одну запись.', '`items.forEach(render)` — все.']],
      ['События у новых', 'listeners', ['Обработчик вешаем при создании.', 'Он «помнит» свой элемент и данные.', '`querySelector` до создания вернёт `null`.']],
      ['Способы', 'createElement vs innerHTML', ['innerHTML — коротко, для своей разметки.', '`+=` в цикле ломает обработчики.', 'Данные пользователя — только `textContent`.']],
    ],
    exceptions: [
      '`createElement("<li>")` — ошибка: имя тега без `< >`.',
      'Без `append` элемента нет на странице.',
      'Повторный `append` перемещает элемент, а не копирует.',
      '`querySelector` не найдёт элемент, которого ещё не создали.',
      '`innerHTML +=` пересоздаёт всё и стирает обработчики.',
      'Обработчик для новых кнопок вешаем в момент создания.',
      '`li.remove()` удаляет только элемент — запись в массиве остаётся.',
      'Текст пользователя — через `textContent`, не через innerHTML.',
      '`list.innerHTML = ""` удаляет все дочерние элементы разом.',
      'После F5 созданные элементы пропадут — их нет в HTML-файле.',
    ],
  };
})();
