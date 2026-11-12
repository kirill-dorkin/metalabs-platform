/* JavaScript #19. Мини-проект: каталог и корзина */
(() => {
  const SHOP_CSS = 'h1{margin:0 0 10px;font-size:24px}.filters{display:flex;gap:6px;margin-bottom:10px}.filters button{border:1px solid #d9d7cf;background:#fff;color:#1d1f24;border-radius:9px;padding:6px 12px;font:600 13px Inter;cursor:pointer}.filters button.on{background:#1d1f24;color:#fff}'
    + '.wrap{display:grid;grid-template-columns:1.4fr 1fr;gap:12px}#catalog{display:grid;grid-template-columns:1fr 1fr;gap:8px}.card{border:1px solid #e4e2da;border-radius:12px;padding:10px;background:#fffdf8}.card b{display:block;font:700 15px Inter}.card span{font:800 14px Inter;color:#555}.card button{margin-top:6px;border:0;border-radius:8px;padding:5px 10px;background:#86a91a;color:#fff;font:700 12px Inter;cursor:pointer}'
    + '.cart{border:1px solid #e4e2da;border-radius:12px;padding:10px;background:#fff}.cart h2{margin:0 0 6px;font-size:16px}.cart ul{list-style:none;padding:0;margin:0}.cart li{display:flex;justify-content:space-between;font:600 13px Inter;padding:4px 0;border-bottom:1px dashed #eee}.cart li button{border:0;background:none;color:#c8364a;cursor:pointer}#total{font:800 16px Inter;margin-top:8px}';
  window.LESSON = {
    track: 'js', n: 19, title: 'Мини-проект: каталог и корзина',
    methods: ['find', 'filter', 'push', 'createElement', 'append', 'render', 'renderCatalog', 'renderCart'],
    materials: {
      joint: { title: 'Вместе: кофейня — каталог и корзина', files: ['script.js', 'index.html', 'style.css'] },
      solo: { title: 'Самостоятельно: список «Посмотреть позже»', files: ['script.js', 'index.html', 'style.css'] },
      homework: { title: 'Домашнее задание: магазин с количеством и промокодом', files: ['script.js', 'index.html', 'style.css'] },
    },
    platform: {
      homework: `«Магазин с количеством и промокодом»

Соберите мини-магазин электроники: каталог из массива, корзина с количеством (повторное добавление увеличивает ×2, ×3), удаление по одному, итог и промокод на скидку. Всё — через данные, функции отрисовки и события.

Как делать:
1. Скачайте homework.zip и распакуйте.
2. Откройте папку в VS Code, а index.html — в браузере. Консоль: F12 → Console.
3. HTML и CSS не трогаем. Весь код — в script.js, под каждым шагом ТЗ.
4. После каждого шага: Ctrl+S → F5 → выполните «Действия» по порядку и сверьте консоль.

Что нужно сделать (8 шагов):
• данные и состояние (products, cart, promo);
• renderCatalog и renderCart — отрисовка из данных;
• добавление в корзину с количеством (find);
• уменьшение количества и удаление (filter);
• итог с учётом количества и промокода.

В конце файла письменно ответьте на 3 вопроса.
Если что-то забыли — презентация урока или шпаргалка SUMMARY.md в архиве.`,
    },

    cover: {
      h1: 'Собираем<br><span>магазин</span>',
      sub: 'Мини-проект: всё, что знаем, в одном приложении. Данные → состояние → отрисовка → события → снова отрисовка.',
      pills: ['данные', 'состояние', 'render()', 'события', 'find · filter', 'корзина'],
      console: [['products.length', '4', 'number'], ['cart.push(item)', 'состояние ↑', 'element'], ['renderCart()', 'страница ↻', 'element'], ['getTotal()', '410', 'number']],
      input: 'cart.push(p); renderCart();',
    },
    end: {
      h1: 'Меняем данные —<br><em>перерисовываем страницу.</em>',
      p: 'Приложение — это данные, состояние, функции отрисовки и обработчики событий. Событие меняет состояние, после этого вызываем render — и страница всегда совпадает с данными.',
      tags: ['const products = […]', 'let cart = []', 'renderCart()', 'cart.push(p) → render', 'products.filter(…)'],
      next: 'деструктуризация, spread и rest — пишем то же самое короче и современнее.',
    },

    views: {
      // Цикл приложения: состояние → render → страница → событие → изменить состояние
      cycle(s, st, h) {
        const P = s.parts, idx = Math.max(0, Math.min(st.step || 0, P.length - 1)), t = P[idx];
        const nodes = [['data', 'Состояние', 'let cart = []'], ['render', 'render()', 'рисуем из данных'], ['page', 'Страница', 'что видит человек'], ['event', 'Событие', 'клик, ввод'], ['update', 'Изменить данные', 'cart.push(…)']];
        const ring = nodes.map(([k, title, sub], i) => '<div class="cy-node cy-' + i + ' ' + (t.node === k ? 'on' : '') + '"><b>' + title + '</b><span>' + h.esc(sub) + '</span></div>').join('');
        return '<div class="cy-wrap"><div class="cy-ring"><div class="cy-center">' + (t.node ? '↻' : '') + '<small>цикл приложения</small></div>' + ring + '<svg class="cy-arrows" viewBox="0 0 600 600"><circle cx="300" cy="300" r="218" /></svg></div>'
          + '<div class="cy-side"><div class="mem-step">' + h.rich(t.say) + h.term(t.term) + '</div>' + h.codeWindow(t.code, { active: t.active || [] }) + h.stepButtons(idx, P.length) + '</div></div>';
      },
    },

    play: {
      shop: {
        html: '<h1>Кофейня «Утро»</h1>\n<div class="filters"><button data-cat="all" class="on">Все</button><button data-cat="drinks">Напитки</button><button data-cat="food">Еда</button></div>\n<div class="wrap"><div id="catalog"></div><div class="cart"><h2>Корзина</h2><ul id="cart"></ul><div id="total">0 сом</div></div></div>',
        css: SHOP_CSS,
        code: 'let cart = [];\nlet filter = "all";\nconst renderCatalog = () => {\n  catalog.innerHTML = "";\n  products\n    .filter((p) => filter === "all" || p.cat === filter)\n    .forEach((p) => catalog.append(makeCard(p)));\n};\nconst renderCart = () => {\n  cartList.innerHTML = "";\n  cart.forEach((p, i) => cartList.append(makeRow(p, i)));\n  total.textContent = getTotal() + " сом";\n};\nconst addToCart = (p) => {\n  cart.push(p);\n  renderCart();\n  console.log("+", p.name, "=", getTotal());\n};',
        realCode: 'var products=[{id:1,name:"Чай",price:180,cat:"drinks"},{id:2,name:"Кофе",price:250,cat:"drinks"},{id:3,name:"Круассан",price:120,cat:"food"},{id:4,name:"Сэндвич",price:290,cat:"food"}];var cart=[];var filter="all";var catalog=document.querySelector("#catalog"),cartList=document.querySelector("#cart"),total=document.querySelector("#total");'
          + 'function getTotal(){var s=0;cart.forEach(function(p){s+=p.price});return s}function makeCard(p){var c=document.createElement("div");c.className="card";c.innerHTML="<b>"+p.name+"</b><span>"+p.price+" сом</span><br>";var b=document.createElement("button");b.textContent="В корзину";b.onclick=function(){addToCart(p)};c.append(b);return c}'
          + 'function makeRow(p,i){var li=document.createElement("li");li.textContent=p.name+" — "+p.price;var x=document.createElement("button");x.textContent="✕";x.onclick=function(){cart=cart.filter(function(_,k){return k!==i});renderCart();console.log("−",p.name,"=",getTotal())};li.append(x);return li}'
          + 'function renderCatalog(){catalog.innerHTML="";products.filter(function(p){return filter==="all"||p.cat===filter}).forEach(function(p){catalog.append(makeCard(p))})}function renderCart(){cartList.innerHTML="";cart.forEach(function(p,i){cartList.append(makeRow(p,i))});total.textContent=getTotal()+" сом"}'
          + 'function addToCart(p){cart.push(p);renderCart();console.log("+",p.name,"=",getTotal())}document.querySelectorAll(".filters button").forEach(function(b){b.onclick=function(){filter=b.dataset.cat;document.querySelectorAll(".filters button").forEach(function(x){x.classList.toggle("on",x===b)});renderCatalog();console.log("фильтр:",filter)}});renderCatalog();renderCart();',
        flash: { '+': [14, 18], '−': [9, 13], 'фильтр': [3, 8] }, hint: 'Добавляйте товары, удаляйте ✕, меняйте фильтр', zoom: 1.05,
      },
    },

    guess: {
      main: {
        prompt: 'что будет?', cols: 4,
        items: [['cart.push(p) без render', 'данные есть, страница старая', 'error'], ['renderCart() дважды', 'то же самое — без дублей', 'boolean'], ['products.find(p => p.id === 9)', 'undefined', 'undefined'], ['filter(p => p.cat === "food")', 'массив из 2', 'array'],
          ['cart = []', 'корзина пуста (после render)', 'array'], ['innerHTML = "" в начале render', 'старые карточки стёрты', 'string'], ['let cart внутри функции', 'теряется каждый раз', 'error'], ['getTotal() пустой корзины', '0', 'number']],
      },
    },

    slides: [
      { type: 'cover', section: 'Начало', minutes: 1, notes: 'Урок 19 — мини-проект. Новых команд почти нет: собираем изученное в одно приложение. Главная идея — архитектура: данные, состояние, отрисовка, события. План: 5 — разминка, 25 — архитектура и демо, 40 — проект вместе, 15 — сами, 5 — итоги.' },
      { type: 'quiz', tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>createElement</em>', lead: 'Прошлый урок.', minutes: 2,
        code: 'const li = document.createElement("li");\nli.textContent = "Чай";\nconsole.log(list.children.length);\n// в списке было 2 пункта', question: 'Что выведется?', choices: ['3', '2', '1', '0'], correct: 1,
        explain: 'Элемент создан, но не вставлен (`append` нет) — в списке по-прежнему 2 пункта.', notes: '' },
      { type: 'theory', tag: 'архитектура', section: 'Архитектура', title: 'Из чего состоит <em>приложение</em>', lead: 'Любой интернет-магазин — это четыре части.', minutes: 3,
        code: '// 1. ДАННЫЕ — что продаём\nconst products = [ { id: 1, name: "Чай", price: 180 }, … ];\n\n// 2. СОСТОЯНИЕ — что меняется\nlet cart = [];\nlet filter = "all";\n\n// 3. ОТРИСОВКА — данные → страница\nconst renderCart = () => { … };\n\n// 4. СОБЫТИЯ — меняют состояние → render\nbtn.addEventListener("click", () => {\n  cart.push(product);\n  renderCart();\n});',
        items: [['Данные', 'Не меняются во время работы: каталог, цены.', 'data — данные'], ['Состояние', 'Меняется от действий пользователя: корзина, фильтр.', 'state — состояние'], ['Отрисовка и события', 'render рисует ИЗ состояния. Событие меняет состояние и зовёт render.', 'render · event']],
        notes: 'Это та же схема, что в React. Сегодня строим её руками — потом React будет делать отрисовку за нас.' },
      { type: 'cycle', tag: 'цикл', section: 'Архитектура', title: 'Цикл <em>приложения</em>', lead: 'Нажимайте «Следующий шаг» — пройдём один круг: от клика до новой страницы.', minutes: 4, steps: 5,
        parts: [
          { node: 'data', say: 'В состоянии пустая корзина. Это «правда» о приложении.', term: 'single source of truth — единый источник правды', code: 'let cart = [];' },
          { node: 'render', say: '`renderCart()` стирает список и рисует его заново из `cart`.', term: 'render — отрисовка', code: 'const renderCart = () => {\n  cartList.innerHTML = "";\n  cart.forEach((p) => cartList.append(makeRow(p)));\n};', active: [2, 3] },
          { node: 'page', say: 'Человек видит пустую корзину и кнопки «В корзину».', code: 'renderCatalog();\nrenderCart();' },
          { node: 'event', say: 'Клик по «В корзину» — срабатывает обработчик.', term: 'event — событие', code: 'button.addEventListener("click", () => {\n  addToCart(product);\n});', active: [2] },
          { node: 'update', say: 'Меняем ДАННЫЕ, а не страницу. Потом зовём render — и круг замкнулся: страница снова совпадает с данными.', term: 'state update — изменение состояния', code: 'const addToCart = (p) => {\n  cart.push(p);   // данные\n  renderCart();   // страница\n};', active: [2, 3] },
        ],
        notes: 'Пусть ученики хором назовут круг: состояние → render → страница → событие → изменить состояние.' },
      { type: 'theory', tag: 'render', section: 'Отрисовка', title: 'render: <em>стереть и нарисовать</em>', lead: 'Функция отрисовки всегда начинает с чистого листа.', minutes: 3,
        code: 'const renderCatalog = () => {\n  catalog.innerHTML = "";                 // стереть\n  const visible = products.filter(\n    (p) => filter === "all" || p.cat === filter\n  );\n  visible.forEach((p) => {\n    catalog.append(makeCard(p));          // нарисовать\n  });\n};',
        items: [['Сначала очистить', 'Иначе при повторном вызове всё задвоится.', 'clear — очистить'], ['Рисуем из данных', 'Функция не помнит, что было на странице, — только состояние.', 'idempotent — повтор даёт тот же результат'], ['Маленькие помощники', '`makeCard(p)` создаёт одну карточку — render только собирает.', 'helper — вспомогательная функция']],
        notes: 'filter + forEach — уроки 11–12. find по id — урок 12.' },
      { type: 'play', demo: 'shop', tag: 'живой магазин', section: 'Отрисовка', title: 'Магазин — <em>попробуйте!</em>', lead: 'Это рабочее приложение. Добавляйте, удаляйте, меняйте фильтр.', minutes: 5, say: 'Каждое действие: изменить `cart` или `filter` → вызвать render. Подсветка показывает, какая часть кода сработала.', term: 'event → state → render',
        notes: 'Пусть 2–3 ученика выйдут и «купят» что-нибудь. Обратите внимание на консоль: каждая операция пишет итог.' },
      { type: 'theory', tag: 'логика', section: 'Логика', title: 'Найти, отфильтровать, <em>посчитать</em>', lead: 'Методы массивов делают всю работу с данными.', minutes: 3,
        code: '// найти товар по id\nconst p = products.find((p) => p.id === 3);\n\n// только еда\nconst food = products.filter((p) => p.cat === "food");\n\n// убрать из корзины по номеру\ncart = cart.filter((item, i) => i !== index);\n\n// сумма\nlet total = 0;\ncart.forEach((p) => { total += p.price; });',
        items: [['find', 'Один элемент или `undefined`.', 'find — найти первый'], ['filter', 'Новый массив подходящих. Удаление — «оставить всех, кроме».', 'filter — отфильтровать'], ['Сумма', '`forEach` и копилка — урок 10.', 'accumulator — накопитель']],
        notes: 'Если группа знает reduce — покажите cart.reduce((s, p) => s + p.price, 0). Иначе forEach.' },
      { type: 'quiz', tag: 'проверка', section: 'Логика', title: 'Почему корзина <em>не обновилась</em>?', lead: 'Товар добавлен в массив.', minutes: 1,
        code: 'button.addEventListener("click", () => {\n  cart.push(product);\n  console.log(cart.length);   // 1, 2, 3…\n});\n// а на странице корзина пустая', question: 'В чём причина?', choices: ['push не работает с объектами', 'Не вызвали renderCart() после изменения', 'cart должен быть const', 'Нужно перезагрузить страницу'], correct: 1,
        explain: 'Данные изменились, а страницу никто не перерисовал. После каждого изменения состояния — `renderCart()`.', notes: '' },
      { type: 'theory', tag: 'структура', section: 'Структура', title: 'Порядок в <em>script.js</em>', lead: 'Одна и та же структура для любого проекта — легко читать и искать.', minutes: 2,
        code: '// 1. данные\nconst products = [ … ];\n// 2. состояние\nlet cart = [];\n// 3. элементы страницы\nconst catalog = document.querySelector("#catalog");\n// 4. помощники и подсчёты\nconst getTotal = () => { … };\n// 5. отрисовка\nconst renderCart = () => { … };\n// 6. действия и события\nconst addToCart = (p) => { … };\n// 7. первый запуск\nrenderCatalog();\nrenderCart();',
        items: [['Сверху вниз', 'Данные → состояние → элементы → функции → события → запуск.', 'code structure — структура кода'], ['Первый render', 'В конце файла — нарисовать начальное состояние.', 'initial render — первая отрисовка'], ['Имена-глаголы', '`renderCart`, `addToCart`, `getTotal` — по имени ясно, что делает.', 'naming — именование']],
        notes: 'Эту схему они будут использовать в финальном проекте курса JS и в React.' },
      { type: 'guess', tag: 'игра', section: 'Закрепление', title: 'Что <em>будет</em>?', lead: 'Ученик отвечает — кликните по карточке.', minutes: 3, notes: 'Главное: изменение данных без render ничего не меняет на странице.' },
      { type: 'bugs', tag: 'отладка', section: 'Ошибки', title: 'Почему <em>не так</em>?', lead: 'Сначала группа объясняет причину. Потом откройте исправление.', minutes: 4, notes: 'Требуйте называть причину словами.' },
      { type: 'practice', practice: 'joint', tag: 'вместе', section: 'Практика', title: 'Вместе: <em>каталог и корзина</em>', lead: 'Собираем приложение по ТЗ: данные, отрисовка, фильтры, корзина.', minutes: 40, notes: 'Сценарий — teacher/JOINT-GUIDE.md. Шаги 1–3 без кликов, дальше «Действия» по порядку. На проект — 40 минут.' },
      { type: 'practice', practice: 'solo', tag: 'сами', section: 'Практика', title: 'Самостоятельно: <em>«Посмотреть позже»</em>', lead: 'Та же архитектура: фильмы, жанры и свой список без повторов.', minutes: 15, notes: 'Спрашивайте: «где состояние?», «что вызвать после изменения?».' },
      { type: 'glossary', tag: 'словарь', section: 'Итог', title: 'Словарь <em>разработчика</em>', lead: 'Как это называют в документации, на собеседованиях и в команде.', minutes: 3, notes: 'Вы говорите русский термин — группа хором английский.' },
      { type: 'summary', part: 'concepts', tag: 'шпаргалка 1/2', section: 'Итог', title: 'Шпаргалка: <em>главное</em>', lead: 'Весь урок на одном экране.', minutes: 3, notes: 'Пусть сфотографируют или скачают.' },
      { type: 'summary', part: 'exceptions', tag: 'шпаргалка 2/2', section: 'Итог', title: 'Шпаргалка: <em>ловушки</em>', lead: 'Именно эти случаи дают ошибки в домашке.', minutes: 2, notes: 'Спросите 2–3 пункта: «почему так?»' },
      { type: 'end', section: 'Итог', minutes: 1, notes: 'Домашнее задание: магазин с количеством и промокодом. Действия — по порядку.' },
    ],

    bugs: [
      { title: 'Корзина пустая', problem: 'Добавили товар, а корзина на странице пустая.', ask: 'Какой шаг забыли после изменения данных?', task: 'Товар появляется в корзине на странице.', got: 'В корзине на странице пусто.', bad: 'const addToCart = (p) => {\n  cart.push(p);\n};\n// корзина на странице пустая', good: 'const addToCart = (p) => {\n  cart.push(p);\n  renderCart();\n};', why: 'Меняем данные → обязательно перерисовываем. Страница сама не узнает.' },
      { title: 'Всё задвоилось', problem: 'Хотели, чтобы каждый товар был в корзине один раз, а с каждым кликом появляются дубли.', ask: 'Что render забыл сделать в начале?', task: 'В корзине каждый товар — по одному разу.', got: 'С каждым кликом — дубли.', bad: 'const renderCart = () => {\n  cart.forEach((p) => list.append(makeRow(p)));\n};\n// каждый клик — дубли', good: 'const renderCart = () => {\n  list.innerHTML = "";\n  cart.forEach((p) => list.append(makeRow(p)));\n};', why: 'render рисует ВСЁ заново — сначала очищаем.' },
      { title: 'Товар вернулся', problem: 'Удалили товар из корзины, а после фильтра он снова на месте.', ask: 'Где источник правды — на странице или в данных?', task: 'Удалить товар из корзины насовсем.', got: 'После фильтра товар снова на месте.', bad: 'removeBtn.addEventListener("click", () => {\n  li.remove();\n});\n// после фильтра товар вернулся', good: 'removeBtn.addEventListener("click", () => {\n  cart = cart.filter((_, i) => i !== index);\n  renderCart();\n});', why: 'Источник правды — массив. Удаляем из данных, страница перерисуется.' },
      { title: 'Корзина не меняется', problem: 'Хотели убрать товар из корзины, а получили TypeError: Assignment to constant.', ask: 'Почему состояние нельзя перезаписать?', task: 'Убрать товар из корзины.', got: 'TypeError: Assignment to constant.', bad: 'const cart = [];\ncart = cart.filter(…);\n// TypeError: Assignment to constant', good: 'let cart = [];\ncart = cart.filter(…);', why: 'Состояние перезаписываем — нужен `let`.' },
      { title: 'Товар не нашёлся', problem: 'Хотели найти товар по кнопке, а find вернул undefined.', ask: 'Какого типа id из dataset и id в данных?', task: 'Найти товар по кнопке.', got: 'undefined.', bad: '// <button data-id="3">\nproducts.find((p) => p.id === btn.dataset.id);\n// undefined', good: 'products.find((p) => p.id === Number(btn.dataset.id));', why: '`dataset` — строка, а `id` в данных — число. `===` их не сравнит.' },
      { title: 'Сумма склеилась', problem: 'Хотели сумму корзины 430, а получилось «0180250».', ask: 'С чего начинается копилка?', task: 'Сумма корзины: 430.', got: '«0180250».', bad: 'let total = "0";\ncart.forEach((p) => { total += p.price; });\n// "0180250"', good: 'let total = 0;\ncart.forEach((p) => { total += p.price; });', why: 'Копилка должна начинаться с числа 0, а не со строки.' },
    ],

    practice: {
      joint: {
        title: 'Каталог и корзина', files: 'index.html · style.css · script.js', tip: 'Пустые блоки — всё рисуем из данных. Шаги 1–3 без кликов, затем <b>«Действия»</b> по порядку.',
        tasks: [
          ['Данные и состояние', 'products, cart, filter', 'уроки 9–11'],
          ['Каталог', 'renderCatalog()', 'урок 18'],
          ['Корзина', 'renderCart() + getTotal()', 'урок 18 + 10'],
          ['Фильтр', 'filter = dataset.cat', 'урок 16 + 12'],
          ['В корзину', 'cart.push → render', 'НОВОЕ: цикл'],
          ['Удалить', 'cart.filter → render', 'НОВОЕ'],
          ['Очистить', 'cart = [] → render', 'состояние'],
          ['Все товары', 'filter = "all"', 'повтор'],
        ],
      },
      solo: {
        title: '«Посмотреть позже»', files: 'index.html · style.css · script.js', tip: 'Та же архитектура. Шаги 1–3 без кликов, затем «Действия» по порядку.',
        tasks: [
          ['Фильмы', 'films, watch, genre', 'данные'],
          ['Каталог', 'renderFilms()', 'render'],
          ['Список', 'renderWatch()', 'render'],
          ['Жанр', 'filter', 'событие'],
          ['Добавить', 'watch.push', 'цикл'],
          ['Без повторов', 'some', 'проверка'],
          ['Убрать', 'filter', 'цикл'],
        ],
      },
    },

    glossary: [
      ['Данные', 'data', '«данные»', 'const products'],
      ['Состояние', 'state', '«стейт»', 'let cart = []'],
      ['Отрисовка', 'render', '«рендер»', 'renderCart()'],
      ['Первая отрисовка', 'initial render', '«первый рендер»', 'renderCatalog()'],
      ['Единый источник правды', 'single source of truth', '«правда в данных»', 'cart'],
      ['Изменение состояния', 'state update', '«обновить стейт»', 'cart.push(p)'],
      ['Вспомогательная функция', 'helper', '«хелпер»', 'makeCard(p)'],
      ['Идентификатор', 'id', '«айди»', 'p.id === 3'],
      ['Найти', 'find', '«файнд»', 'products.find(…)'],
      ['Отфильтровать', 'filter', '«фильтр»', 'cart.filter(…)'],
      ['Накопитель', 'accumulator', '«копилка»', 'total += p.price'],
      ['Интерфейс из данных', 'data-driven UI', '«UI из данных»', 'render(state)'],
      ['Архитектура', 'architecture', '«архитектура»', 'data → render'],
      ['Структура кода', 'code structure', '«порядок в файле»', '1 данные … 7 запуск'],
    ],

    summary: [
      ['Четыре части', 'architecture', ['Данные — не меняются (каталог).', 'Состояние — меняется (`let cart`).', 'Отрисовка и события.']],
      ['Цикл', 'event → state → render', ['Событие меняет состояние.', 'После изменения — render.', 'Страница всегда совпадает с данными.']],
      ['render', 'render function', ['Начинает с `innerHTML = ""`.', 'Рисует из состояния, не из страницы.', 'Помощник `makeCard(p)` — одна карточка.']],
      ['Логика', 'find · filter', ['`find` — товар по id.', '`filter` — по категории и для удаления.', 'Сумма — `forEach` + копилка.']],
      ['Порядок в файле', 'structure', ['Данные → состояние → элементы.', 'Помощники → render → действия → события.', 'В конце — первый render.']],
      ['Правила', 'rules', ['Удаляем из данных, а не только со страницы.', 'Состояние — `let`, данные — `const`.', '`dataset` — строка: `Number()` для id.']],
    ],
    exceptions: [
      'Изменили данные и не вызвали render — страница не поменяется.',
      'render без очистки — элементы задвоятся.',
      '`li.remove()` без изменения массива — товар вернётся при следующем render.',
      '`const cart` нельзя перезаписать через `cart = cart.filter(…)`.',
      '`dataset.id` — строка, `p.id` — число: сравнивайте через `Number()`.',
      'Копилка суммы начинается с `0`, а не с `"0"`.',
      '`find` ничего не нашёл → `undefined`, у него нет `.name`.',
      'Первый render — в конце файла, после объявления функций.',
      'Обработчик кнопки вешаем при создании карточки.',
      'Одна функция — одно дело: render рисует, add меняет состояние.',
    ],
  };
})();
