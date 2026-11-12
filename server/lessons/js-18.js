/* JavaScript #18. Создание элементов */
(() => {
  const LIST_CSS = 'h1{margin:0 0 12px;font-size:26px}ul{list-style:none;padding:0;margin:0;display:grid;gap:8px}li{display:flex;justify-content:space-between;align-items:center;padding:12px 16px;border-radius:12px;background:#fffdf8;border:1px solid #e4e2da;font:600 18px Inter;animation:pop .35s ease}li.new{border-color:#86a91a;background:#f4fbe6}@keyframes pop{from{transform:scale(.9);opacity:0}}button{border:0;border-radius:9px;padding:8px 14px;background:#1d1f24;color:#fff;font:700 15px Inter;cursor:pointer}.del{background:#f1efe8;color:#c8364a}input{font:500 16px Inter;padding:9px 12px;border:2px solid #d9d7cf;border-radius:10px}.row{display:flex;gap:8px;margin-bottom:12px}';
  const CARDS_CSS = 'h1{margin:0 0 12px;font-size:26px}#catalog{display:grid;grid-template-columns:repeat(3,1fr);gap:12px}.card{padding:16px;border-radius:14px;background:#fffdf8;border:1px solid #e4e2da;animation:pop .4s ease}.card h2{margin:0 0 6px;font-size:20px}.card .price{font:800 18px Inter}.card.sale{background:#fff4e6;border-color:#f3c99a}@keyframes pop{from{transform:translateY(12px) scale(.94);opacity:0}}';
  window.LESSON = {
    track: 'js', n: 18, title: 'Создание элементов',
    methods: ['createElement', 'append', 'prepend', 'appendChild', 'remove', 'push'],
    materials: {
      joint: { title: 'Вместе: меню кофейни из массива', files: ['script.js', 'index.html', 'style.css'] },
      solo: { title: 'Самостоятельно: список гостей', files: ['script.js', 'index.html', 'style.css'] },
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
      sub: 'Создаём элементы из JavaScript: createElement, append и remove. Рисуем список и карточки прямо из массива.',
      pills: ['createElement', 'append', 'prepend', 'remove()', 'массив → карточки', 'forEach'],
      console: [['createElement("li")', '<li>', 'element'], ['list.append(li)', 'на странице', 'element'], ['li.remove()', 'удалён', 'element'], ['items.forEach(render)', '3 карточки', 'number']],
      input: 'const li = document.createElement("li");',
    },
    end: {
      h1: 'Данные →<br><em>элементы на странице.</em>',
      p: 'createElement создаёт элемент в памяти, append вставляет его на страницу, remove удаляет. Список из массива — это forEach и функция, которая рисует одну запись.',
      tags: ['document.createElement("li")', 'el.textContent = …', 'list.append(el)', 'el.remove()', 'items.forEach(render)'],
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

    play: {
      todo: {
        html: '<h1>Задачи</h1>\n<div class="row"><input id="text" placeholder="Новая задача"><button id="add">Добавить</button></div>\n<ul id="list"></ul>',
        css: LIST_CSS,
        code: 'const input = document.querySelector("#text");\nconst addTask = (title) => {\n  const li = document.createElement("li");\n  li.textContent = title;\n  const del = document.createElement("button");\n  del.textContent = "✕";\n  del.addEventListener("click", () => {\n    li.remove();\n    console.log("удалено:", title);\n  });\n  li.append(del);\n  document.querySelector("#list").append(li);\n  console.log("добавлено:", title);\n};\ndocument.querySelector("#add").addEventListener("click", () => {\n  addTask(input.value);\n  input.value = "";\n});',
        flash: { 'добавлено': [2, 14], 'удалено': [7, 10] }, hint: 'Введите задачу и нажмите «Добавить», потом ✕', zoom: 1.2,
      },
    },

    guess: {
      main: {
        prompt: 'что на странице?', cols: 4,
        items: [['createElement("li") без append', 'ничего — только в памяти', 'boolean'], ['list.append(li)', 'li в конце списка', 'element'], ['list.prepend(li)', 'li в начале', 'element'], ['li.remove()', 'li исчез', 'element'],
          ['append одного li дважды', 'один li — переместился', 'element'], ['createElement("<li>")', 'ошибка: без < >', 'error'], ['list.innerHTML = ""', 'список пуст', 'string'], ['items.forEach(render)', 'по элементу на запись', 'number']],
      },
    },

    slides: [
      { type: 'cover', section: 'Начало', minutes: 1, notes: 'Урок 18. До сих пор меняли то, что уже есть в HTML. Сегодня создаём новое из данных. Это основа любого интерфейса: ленты, каталоги, чаты. План: 5 — разминка, 40 — теория с демо, 25 — вместе, 15 — сами, 5 — шпаргалка.' },
      { type: 'quiz', tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>формы</em>', lead: 'Прошлый урок.', minutes: 2,
        code: 'form.addEventListener("submit", (e) => {\n  e.preventDefault();\n  const qty = qtyInput.value;\n  console.log(typeof qty);\n});', question: 'Что выведется, если ввели 3?', choices: ['number', 'string', 'undefined', 'object'], correct: 1,
        explain: '`value` любого поля — строка. Для расчётов — `Number()`.', notes: '' },
      { type: 'theory', tag: 'три шага', section: 'createElement', title: 'Новый элемент — <em>три шага</em>', lead: 'Создать в памяти → заполнить → вставить на страницу.', minutes: 3,
        code: '// 1. создать\nconst li = document.createElement("li");\n\n// 2. заполнить (урок 15)\nli.textContent = "Молоко";\nli.className = "new";\n\n// 3. вставить\nlist.append(li);',
        items: [['createElement', 'Создаёт пустой элемент. Имя тега — без `< >`.', 'createElement — создать элемент'], ['Пока в памяти', 'До вставки элемента НЕТ на странице — его не видно и не найти через querySelector.', 'detached element — элемент вне документа'], ['append', 'Вставляет внутрь родителя, в конец. Сразу видно на странице.', 'append — добавить']],
        notes: 'Аналогия: напечатали карточку (создали), подписали (заполнили), повесили на доску (вставили). Пока не повесили — никто не видит.' },
      { type: 'dom', demo: 'create', tag: 'по шагам', section: 'createElement', title: 'Создаём и <em>вставляем</em>', lead: 'Смотрите: элемент появляется на странице только после append.', minutes: 4, notes: 'Главный момент — шаги 2–3: элемент уже есть, но страница не изменилась.' },
      { type: 'theory', tag: 'куда', section: 'Вставка и удаление', title: 'Куда <em>вставить</em> и как удалить', lead: 'Несколько методов — на все случаи.', minutes: 2,
        code: 'list.append(li);     // в конец\nlist.prepend(li);    // в начало\nlist.append(a, b);   // сразу несколько\n\nli.remove();         // удалить себя\nlist.innerHTML = ""; // очистить всё внутри\n\n// один элемент — одно место:\nlist2.append(li);    // li ПЕРЕЕХАЛ в list2',
        items: [['append · prepend', 'В конец или в начало родителя.', 'append / prepend'], ['remove', 'Элемент удаляет сам себя со страницы.', 'remove — удалить'], ['Один элемент — одно место', 'Повторный `append` того же элемента ПЕРЕМЕЩАЕТ его, а не копирует.', 'move — перемещение']],
        notes: 'appendChild — старый вариант append, встречается в старом коде. Делает почти то же самое.' },
      { type: 'quiz', tag: 'проверка', section: 'Вставка и удаление', title: 'Где <em>элемент</em>?', lead: 'Создали, заполнили…', minutes: 1,
        code: 'const p = document.createElement("p");\np.textContent = "Привет";\nconsole.log(document.querySelectorAll("p").length);\n// на странице раньше не было <p>', question: 'Что выведется?', choices: ['1', '0', 'undefined', 'Ошибка'], correct: 1,
        explain: 'Элемент создан, но не вставлен — на странице его нет, `querySelectorAll` его не найдёт: `0`.', notes: '' },
      { type: 'theory', tag: 'из массива', section: 'Список из данных', title: 'Из массива — <em>в карточки</em>', lead: 'Функция рисует одну запись. forEach вызывает её для каждой.', minutes: 3,
        code: 'const products = [\n  { name: "Чай", price: 180 },\n  { name: "Кофе", price: 250 },\n];\n\nconst renderCard = (p) => {\n  const card = document.createElement("article");\n  card.textContent = p.name + " — " + p.price;\n  catalog.append(card);\n};\n\nproducts.forEach(renderCard);',
        items: [['Данные отдельно', 'Товары — в массиве объектов. HTML не знает, сколько их.', 'data — данные'], ['Функция одной записи', '`renderCard(p)` — как нарисовать один товар.', 'render function — функция отрисовки'], ['forEach', 'Передаём функцию — она сработает для каждого товара (урок 7: функция как аргумент).', 'iteration — перебор']],
        notes: 'Добавили объект в массив и снова вызвали отрисовку — карточка появилась. Так работают все каталоги и ленты.' },
      { type: 'dom', demo: 'render', tag: 'по шагам', section: 'Список из данных', title: 'Каталог из <em>массива</em>', lead: 'Пустой HTML + данные = готовый каталог.', minutes: 4, notes: 'Обратите внимание: класс sale ставится по данным (p.sale). Вид зависит от данных, а не написан руками.' },
      { type: 'play', demo: 'todo', tag: 'живая страница', section: 'Список из данных', title: 'Задачи — <em>добавляйте и удаляйте</em>', lead: 'Каждая задача — новый li с кнопкой удаления. Обработчик вешаем при создании.', minutes: 4, say: 'Кнопке ✕ вешаем обработчик СРАЗУ при создании — она знает «свой» `li`.', term: 'event on created element — событие у нового элемента',
        notes: 'Добавьте 3 задачи, удалите среднюю. Подсветка покажет, какая часть кода сработала.' },
      { type: 'theory', tag: 'innerHTML', section: 'Способы', title: '<em>createElement</em> или <em>innerHTML</em>', lead: 'Можно собрать разметку строкой. Но осторожно.', minutes: 3,
        code: '// строкой — коротко\ncatalog.innerHTML += "<article>" + p.name + "</article>";\n\n// ⚠ += в цикле пересоздаёт ВСЁ содержимое:\n// старые обработчики событий пропадают\n\n// createElement — надёжно\nconst card = document.createElement("article");\ncard.textContent = p.name;   // безопасно для любых данных\ncatalog.append(card);',
        items: [['innerHTML', 'Удобно для простой разметки из своих данных.', 'innerHTML — HTML строкой'], ['Минусы innerHTML', '`+=` пересоздаёт всё, обработчики пропадают. Чужие данные — риск XSS.', 'XSS — межсайтовый скриптинг'], ['createElement', 'Надёжно: элементы не пересоздаются, текст безопасен, события работают.', 'DOM API — работа с DOM']],
        notes: 'Комбинируют: каркас карточки innerHTML (свой текст), а данные пользователя — textContent.' },
      { type: 'guess', tag: 'игра', section: 'Закрепление', title: 'Что на <em>странице</em>?', lead: 'Ученик отвечает — кликните по карточке.', minutes: 3, notes: 'Главное: без append ничего нет; повторный append перемещает.' },
      { type: 'bugs', tag: 'отладка', section: 'Ошибки', title: 'Почему <em>не появляется</em>?', lead: 'Сначала группа объясняет причину. Потом откройте исправление.', minutes: 4, notes: 'Требуйте называть причину словами.' },
      { type: 'practice', practice: 'joint', tag: 'вместе', section: 'Практика', title: 'Вместе: <em>меню из массива</em>', lead: 'HTML почти пустой — меню рисуем из данных, добавляем и удаляем позиции.', minutes: 25, notes: 'Сценарий — teacher/JOINT-GUIDE.md. Сначала шаги без кликов, потом — «Действия».' },
      { type: 'practice', practice: 'solo', tag: 'сами', section: 'Практика', title: 'Самостоятельно: <em>список гостей</em>', lead: 'Массив имён → список, добавление через поле, удаление двойным кликом.', minutes: 15, notes: 'Спрашивайте: «что создаём?», «куда вставляем?», «где вешаем обработчик?».' },
      { type: 'glossary', tag: 'словарь', section: 'Итог', title: 'Словарь <em>разработчика</em>', lead: 'Как это называют в документации, на собеседованиях и в команде.', minutes: 3, notes: 'Вы говорите русский термин — группа хором английский.' },
      { type: 'summary', part: 'concepts', tag: 'шпаргалка 1/2', section: 'Итог', title: 'Шпаргалка: <em>главное</em>', lead: 'Весь урок на одном экране.', minutes: 3, notes: 'Пусть сфотографируют или скачают.' },
      { type: 'summary', part: 'exceptions', tag: 'шпаргалка 2/2', section: 'Итог', title: 'Шпаргалка: <em>ловушки</em>', lead: 'Именно эти случаи дают ошибки в домашке.', minutes: 2, notes: 'Спросите 2–3 пункта: «почему так?»' },
      { type: 'end', section: 'Итог', minutes: 1, notes: 'Домашнее задание: список задач из массива. Сначала шаги без кликов, потом действия по порядку.' },
    ],

    bugs: [
      { title: 'Элемент не создался', problem: 'Хотели создать пункт списка, а получили InvalidCharacterError.', ask: 'Как правильно написать имя тега?', task: 'Создать пункт списка.', got: 'InvalidCharacterError.', bad: 'const li = document.createElement("<li>");\n// InvalidCharacterError', good: 'const li = document.createElement("li");', why: 'Имя тега — без угловых скобок, как в селекторе.' },
      { title: 'Пункт не появился', problem: 'Создали пункт «Молоко», а на странице пусто, и ошибок нет.', ask: 'Какой шаг пропустили?', task: 'Пункт «Молоко» в списке.', got: 'На странице пусто, ошибок нет.', bad: 'const li = document.createElement("li");\nli.textContent = "Молоко";\n// на странице пусто', good: 'const li = document.createElement("li");\nli.textContent = "Молоко";\nlist.append(li);', why: 'Созданный элемент живёт в памяти, пока его не вставили через `append`.' },
      { title: 'Значок только у одной', problem: 'Хотели значок у обеих карточек, а он только у второй.', ask: 'Сколько мест может занимать один элемент?', task: 'Значок у обеих карточек.', got: 'Значок только у второй.', bad: 'const badge = document.createElement("b");\ncard1.append(badge);\ncard2.append(badge);\n// значок только у card2', good: 'card1.append(document.createElement("b"));\ncard2.append(document.createElement("b"));', why: 'Элемент может быть только в одном месте. Второй `append` его переместил. Нужен новый элемент для каждого места.' },
      { title: 'Кнопки отключились', problem: 'Добавили новые пункты — и старые кнопки перестали реагировать.', ask: 'Что сделал innerHTML +=?', task: 'Добавить пункты, старые кнопки работают.', got: 'Старые кнопки перестали реагировать.', bad: 'items.forEach((t) => {\n  list.innerHTML += "<li>" + t + "</li>";\n});\n// старые кнопки перестали реагировать', good: 'items.forEach((t) => {\n  const li = document.createElement("li");\n  li.textContent = t;\n  list.append(li);\n});', why: '`+=` пересоздаёт всё содержимое — обработчики старых элементов теряются.' },
      { title: 'Удаление — ошибка', problem: 'Хотели повесить клик на кнопки «удалить», а получили TypeError: null.', ask: 'Существовали ли кнопки в этот момент?', task: 'Кнопки «удалить» у каждой задачи.', got: 'TypeError: null.', bad: 'const del = document.querySelector(".del");\ndel.addEventListener("click", …);\nrender();\n// TypeError: null', good: 'render();\n// обработчик — внутри render,\n// при создании кнопки', why: 'Кнопок ещё нет — `querySelector` вернул `null`. Обработчик вешаем в момент создания.' },
      { title: 'Задача вернулась', problem: 'Удалили задачу со страницы, а после перерисовки она вернулась.', ask: 'Откуда её надо было удалить?', task: 'Удалить задачу насовсем.', got: 'Исчезла, но после перерисовки вернулась.', bad: 'li.remove();\n// а в массиве задача осталась —\n// при перерисовке вернётся', good: 'li.remove();\ntasks = tasks.filter((t) => t !== task);', why: 'Данные — источник правды. Удаляем и элемент, и запись из массива.' },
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
