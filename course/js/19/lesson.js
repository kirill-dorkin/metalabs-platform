/* JavaScript #19. Мини-проект: каталог и корзина. Стандарт 2 (как js/22): цели, пример из жизни, «Как думаете», пропуски — корзина на слайде рисуется из кода, «В корзину» нажимается. */
(() => {
  const SHOP_CSS = 'h1{margin:0 0 10px;font-size:24px}.filters{display:flex;gap:6px;margin-bottom:10px}.filters button{border:1px solid #d9d7cf;background:#fff;color:#1d1f24;border-radius:9px;padding:6px 12px;font:600 13px Inter;cursor:pointer}.filters button.on{background:#1d1f24;color:#fff}'
    + '.wrap{display:grid;grid-template-columns:1.4fr 1fr;gap:12px}#catalog{display:grid;grid-template-columns:1fr 1fr;gap:8px}.card{border:1px solid #e4e2da;border-radius:12px;padding:10px;background:#fffdf8}.card b{display:block;font:700 15px Inter}.card span{font:800 14px Inter;color:#555}.card button{margin-top:6px;border:0;border-radius:8px;padding:5px 10px;background:#86a91a;color:#fff;font:700 12px Inter;cursor:pointer}'
    + '.cart{border:1px solid #e4e2da;border-radius:12px;padding:10px;background:#fff}.cart h2{margin:0 0 6px;font-size:16px}.cart ul{list-style:none;padding:0;margin:0}.cart li{display:flex;justify-content:space-between;font:600 13px Inter;padding:4px 0;border-bottom:1px dashed #eee}.cart li button{border:0;background:none;color:#c8364a;cursor:pointer}#total{font:800 16px Inter;margin-top:8px}';
  // витрина и корзина — как в практике «Вместе», без фильтров
  const SHOP = '<h1>Кофейня «Утро»</h1>\n<div class="wrap">\n  <div id="catalog">\n    <div class="card"><b>Чай</b><span>180 сом</span><br><button class="add" data-id="1">В корзину</button></div>\n    <div class="card"><b>Кофе</b><span>250 сом</span><br><button class="add" data-id="2">В корзину</button></div>\n  </div>\n  <div class="cart"><h2>Корзина</h2><ul id="cart"></ul><div id="total">Итого: 0 сом</div></div>\n</div>';
  const TRY_CSS = 'body{margin:0;padding:12px 16px;font:15px/1.4 Inter,Arial,sans-serif;color:#1d1f24;background:#f6f6f1}' + SHOP_CSS;
  const run = (answer) => SHOP + '<script>' + answer + '<\/script>';

  window.LESSON = {
    track: 'js', n: 19, title: 'Мини-проект: каталог и корзина', standard: 2,
    methods: ['find', 'filter', 'push', 'createElement', 'append', 'innerHTML'],
    materials: {
      joint: { title: 'Практика: кофейня — каталог и корзина', files: ['script.js', 'index.html', 'style.css'] },
      solo: { title: 'Дополнительно: список «Посмотреть позже»', files: ['script.js', 'index.html', 'style.css'] },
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
      sub: 'Мини-проект: всё, что знаем, в одном приложении — каталог и корзина. Данные, отрисовка, события.',
      goals: [
        ['Разложить приложение на данные, состояние и отрисовку', 'parts', "Данные меняют, потом `render()` рисует страницу из них"],
        ['Перерисовать корзину из данных без дублей', 'render', "`render` сначала очищает корзину, потом рисует заново"],
        ['Посчитать итог корзины', 'logic', "Товар ищут `find`, убирают `filter`, итог копят с нуля"],
      ],
    },
    end: {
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

    guess: {
      // угадываем ДО объяснения: у каждой карточки свой вопрос и «почему»; код — не длиннее 4 строк
      parts: {
        prompt: 'что будет?', cols: 2,
        items: [
          ['cart.push(product);\n// renderCart не вызвали', 'данные есть, страница старая', 'error', 'Что увидит человек?', 'Данные поменяли, а страницу никто не перерисовал.'],
          ['let cart = [];\nconst products = [ /* каталог */ ];', 'cart', 'string', 'Что из этого меняется от кликов?', 'Корзина — состояние, меняется от действий человека. Каталог — данные, не меняется.'],
          ['btn.addEventListener("click", () => {\n  let cart = [];\n  cart.push(product);\n});', 'всегда 1 товар', 'error', 'Сколько товаров после 3 кликов?', 'Состояние объявляем снаружи обработчика (урок 16).'],
          ['const cart = [];\ncart = [];', 'ошибка', 'error', 'Что будет?', '`const` нельзя перезаписать. Состояние, которое перезаписываем, — `let`.'],
        ],
      },
      render: {
        prompt: 'что в списке?', cols: 2,
        items: [
          ['const renderCart = () => {\n  cart.forEach((p) => list.append(makeRow(p)));\n};\n// вызвали дважды', 'всё задвоилось', 'error', 'Что в списке?', 'render без очистки дорисовывает к старому.'],
          ['list.innerHTML = "";\ncart.forEach((p) => list.append(makeRow(p)));\n// вызвали дважды', 'то же — без дублей', 'boolean', 'Что в списке?', 'Стёрли и нарисовали заново: сколько ни вызывай — результат один.'],
          ['// cart пустой\nrenderCart();', 'пустой список', 'array', 'Что нарисует?', 'render рисует из данных: нет товаров — нет строчек.'],
          ['const makeRow = (p) => {\n  const li = document.createElement("li");\n  li.textContent = p.name;\n};', 'undefined', 'undefined', 'Что вернёт makeRow?', 'Забыли `return li` — append получит `undefined`.'],
        ],
      },
      logic: {
        prompt: 'что вернёт?', cols: 2,
        items: [
          ['products.find((p) => p.id === 3);', 'товар с id 3', 'string', 'Что вернёт?', '`find` — первый подходящий элемент (урок 13).'],
          ['products.find((p) => p.id === 9);', 'undefined', 'undefined', 'Что вернёт?', 'Не нашёл — `undefined`. У него нет `.name`.'],
          ['// в корзине Чай, Кофе, Какао\ncart = cart.filter((p, i) => i !== 1);', 'Чай и Какао', 'array', 'Что останется?', 'Удаление — «оставить всех, кроме номера 1» (урок 12).'],
          ['// <button data-id="3">\nproducts.find((p) => p.id === btn.dataset.id);', 'undefined', 'undefined', 'Что вернёт?', '`dataset` — строка "3", а id — число 3. Нужно `Number()`.'],
        ],
      },
    },

    // «Без кода» (шаблон движка scene, docs/STANDARD.md §2.6.2): переведён со своего вида 27.11
    scene: { main: { steps: [{ art: 'form', title: 'БЛОКНОТ', rows: [['Латте', '2'], ['Чизкейк', '1']], edit: 2, label: 'Блокнот официанта', say: 'Заказ записывают в блокнот, а не рисуют сразу на табло. Главный тут блокнот.' }, { art: 'board', screen: true, title: 'ЗАКАЗ', rows: [['Латте', '2'], ['Чизкейк', '1']], label: 'Табло по блокноту', say: 'Табло стирают и переписывают целиком по блокноту. Поэтому оно всегда совпадает с заказом.' }, { art: 'editor', label: 'JavaScript', ok: true, lines: ['cart.push(p);', 'renderCart();'], bad: [2, 0, 10], tip: 'по данным', say: 'Клик меняет данные, это блокнот. Страницу не правят руками, а перерисовывают из данных.' }], sum: 'Данные главные: клик меняет данные, а страница рисуется из них.', term: 'single source of truth — единый источник правды' } },

    slides: [
      { self: "Урок 19 — мини-проект. Новых команд почти нет: собираем всё, что знаем, в одно приложение — каталог и корзину.\n\nНа обложке — что вы сможете после урока. В конце вернётесь к этому списку и проверите себя.", type: 'cover', section: 'Начало', minutes: 1, notes: 'Мини-проект: новых команд почти нет. Главное — порядок: данные, состояние, отрисовка, события. На проект вместе — 38 минут. Прочитайте 3 пункта «вы сможете».' },
      { self: "Разминка по уроку 18: элемент создан, но не вставлен — в списке по-прежнему 2 пункта.", type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>createElement</em>', lead: 'Урок 18: создали, но…', minutes: 2,
        code: 'const list = document.querySelector("#cart");\n// в списке было 2 пункта\nconst li = document.createElement("li");\nli.textContent = "Чай";\nconsole.log(list.children.length);', question: 'Что выведется?', choices: ['3', '2', '1', '0'], correct: 1,
        explain: 'Элемент создан, но не вставлен (`append` нет) — в списке по-прежнему 2 пункта.', notes: 'Голосование с устройств (кнопка на слайде).' },
      { self: "Разминка по уроку 13: `find` вернул первый товар, у которого `id` равен 3.\n\nСегодня так будем находить товар, по которому кликнули «В корзину».", type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>find</em>', lead: 'Урок 13 — сегодня так ищем товар для корзины.', minutes: 2,
        code: 'const products = [\n  { id: 1, name: "Чай" },\n  { id: 3, name: "Какао" },\n];\nconst p = products.find((x) => x.id === 3);\nconsole.log(p.name);', question: 'Что выведется?', choices: ['Какао', 'Чай', 'undefined', '3'], correct: 0,
        explain: '`find` вернул объект с `id: 3`, у него `name` — «Какао».', notes: 'Если много «undefined» — вернитесь к уроку 13: find возвращает сам элемент, а не true / false.' },

      // ── без кода
      { self: "Прежде чем писать код — как в кафе ведут заказы. Официант записывает заказ в блокнот, а не рисует сразу на табло. Табло переписывают по блокноту — целиком: стёрли и написали заново.\n\nВ приложении так же: клик меняет данные (блокнот), а страницу (табло) перерисовываем из данных.\n\nЛистайте шаги кнопкой «Следующий шаг».", type: 'scene', demo: 'main', id: 'life', tag: 'без кода', section: 'Идея', title: 'Данные и отрисовка: <em>блокнот и табло</em>', lead: 'Сначала записать заказ — потом переписать экран.', minutes: 2, notes: 'Без кода. Спросите: «если официант стёр заказ на табло, но не в блокноте — что будет при следующем переписывании?» Заказ вернётся.' },

      // ── тема 1: из чего приложение
      { self: "Подумайте, что будет, и только потом откройте карточку — под ответом будет объяснение. Ошибиться не страшно: когда сначала думаешь сам, объяснение запоминается лучше.", type: 'guess', demo: 'parts', tag: 'как думаете', section: 'Архитектура', title: 'Данные <em>или страница</em>?', lead: 'Новое: состояние и перерисовка.', minutes: 2, notes: 'Главное — первая карточка: поменяли данные без render — страница старая.' },
      { id: 'parts', focus: [[16, 17], [2, 5], [9, 11]], self: "Любой магазин в интернете — четыре части. Данные — каталог, не меняется: `const`. Состояние — корзина, меняется от кликов: `let`. Отрисовка — функция, которая рисует страницу ИЗ состояния. События — меняют состояние и зовут отрисовку.\n\nГлавное правило: страницу руками не правим. Поменяли данные → вызвали render.\n\nПорядок в файле такой же: данные → состояние → элементы → функции → события → первый запуск.", type: 'theory', tag: 'тема 1 из 3', section: 'Архитектура', title: 'Из чего <em>приложение</em>', lead: 'Как блокнот официанта и табло заказов.', minutes: 3,
        code: '// 1. ДАННЫЕ — не меняются\nconst products = [{ id: 1, name: "Чай", price: 180 }];\n\n// 2. СОСТОЯНИЕ — меняется от действий\nlet cart = [];\n\n// 3. ОТРИСОВКА — из состояния на страницу\nconst count = document.querySelector("#count");\nconst renderCart = () => {\n  count.textContent = cart.length;\n};\n\n// 4. СОБЫТИЕ — меняет состояние и зовёт render\nconst btn = document.querySelector(".add");\nbtn.addEventListener("click", () => {\n  cart.push(products[0]);\n  renderCart();\n});',
        items: [['Как читать', '`cart.push(…)` и сразу `renderCart()` — «поменяй данные и перерисуй».', 'event → state → render'], ['Данные и состояние', 'Каталог не меняется — `const`. Корзина меняется — `let`.', 'state — состояние'], ['Отрисовка', 'render рисует ИЗ состояния. Страницу руками не правим.', 'render — отрисовка']],
        notes: 'Это та же схема, что в React. Сегодня строим её руками — потом React будет делать отрисовку за нас.' },
      { self: "Пройдём один круг приложения: от пустой корзины до клика и новой страницы. Нажимайте «Дальше» и до нажатия угадывайте, что дальше по кругу.", type: 'cycle', tag: 'цикл', section: 'Архитектура', title: 'Круг <em>приложения</em>', lead: 'От клика до новой страницы — один круг.', minutes: 3, steps: 5,
        parts: [
          { node: 'data', say: 'В состоянии пустая корзина. Это «правда» о приложении.', term: 'single source of truth — единый источник правды', code: 'let cart = [];' },
          { node: 'render', say: '`renderCart()` стирает список и рисует его заново из `cart`.', term: 'render — отрисовка', code: 'const renderCart = () => {\n  cartList.innerHTML = "";\n  cart.forEach((p) => cartList.append(makeRow(p)));\n};', active: [2, 3] },
          { node: 'page', say: 'Человек видит пустую корзину и кнопки «В корзину».', code: 'renderCatalog();\nrenderCart();' },
          { node: 'event', say: 'Клик по «В корзину» — срабатывает обработчик.', term: 'event — событие', code: 'button.addEventListener("click", () => {\n  addToCart(product);\n});', active: [2] },
          { node: 'update', say: 'Меняем ДАННЫЕ, а не страницу. Потом зовём render — и круг замкнулся: страница снова совпадает с данными.', term: 'state update — изменение состояния', code: 'const addToCart = (p) => {\n  cart.push(p);   // данные\n  renderCart();   // страница\n};', active: [2, 3] },
        ],
        notes: 'Пусть ученики хором назовут круг: состояние → render → страница → событие → изменить состояние.' },
      { self: "Проверьте себя: товар в массив добавили, а на странице корзина пустая.", type: 'quiz', vote: true, tag: 'проверка', section: 'Архитектура', title: 'Почему корзина <em>пустая</em>?', lead: 'Товар в массиве есть.', minutes: 1,
        code: 'const button = document.querySelector(".add");\nlet cart = [];\nbutton.addEventListener("click", () => {\n  cart.push("Чай");\n  console.log(cart.length);\n});\n// консоль растёт, а корзина на странице пустая', question: 'В чём причина?', choices: ['push не работает', 'Не вызвали renderCart() после изменения', 'cart должен быть const', 'Нужно перезагрузить страницу'], correct: 1,
        explain: 'Данные изменились, а страницу никто не перерисовал. После каждого изменения состояния — `renderCart()`.', notes: 'Голосование. Спросите: «что изменилось: данные или страница?» Данные. Страницу никто не перерисовал. Правило урока: изменили состояние, вызвали renderCart().' },

      // ── тема 2: render
      { self: "Новое: функция, которая рисует всё заново. Подумайте, что будет в списке, и только потом откройте карточку.", type: 'guess', demo: 'render', tag: 'как думаете', section: 'Отрисовка', title: 'Задвоится <em>или нет</em>?', lead: 'Новое: стереть и нарисовать заново.', minutes: 2, notes: 'Первые две карточки — главное: без очистки всё задваивается.' },
      { id: 'render', focus: [[11, 12], [11, 11], [4, 8]], self: "render не помнит, что было на странице. Он каждый раз начинает с чистого листа: стёр список и нарисовал его заново из `cart`. Поэтому сколько раз ни вызови — страница совпадёт с данными, без дублей.\n\nЧтобы render был коротким, одну строчку рисует помощник `makeRow(p)` — он создаёт `li` и ВОЗВРАЩАЕТ его (урок 18).", type: 'theory', tag: 'тема 2 из 3', section: 'Отрисовка', title: 'render: <em>стереть и нарисовать</em>', lead: 'Как табло: стёрли и переписали по блокноту.', minutes: 3,
        code: 'let cart = [{ name: "Чай", price: 180 }];\nconst list = document.querySelector("#cart");\n\nconst makeRow = (p) => {\n  const li = document.createElement("li");\n  li.textContent = p.name + " — " + p.price + " сом";\n  return li;\n};\n\nconst renderCart = () => {\n  list.innerHTML = "";                           // стереть\n  cart.forEach((p) => list.append(makeRow(p)));  // нарисовать\n};',
        items: [['Как читать', '`renderCart()` — «стереть корзину и нарисовать заново из `cart`».', 'render function — функция отрисовки'], ['Сначала очистить', 'Без `innerHTML = ""` при повторном вызове всё задвоится.', 'clear — очистить'], ['Помощник', '`makeRow(p)` создаёт одну строчку и возвращает её.', 'helper — вспомогательная функция']],
        notes: 'filter + forEach — уроки 12–13. Если спросят про «медленно» — для сотни строк перерисовка мгновенна.' },
      { self: "Откройте VS Code и напишите сами. Корзина на слайде пустая — нажмите «Показать решение», и она нарисуется из массива. Функцию вызвали дважды — дублей нет.", type: 'try', tag: 'заполните пропуски', section: 'Отрисовка', title: 'Корзина <em>без дублей</em>', lead: 'Чем очистить, как перебрать и куда вставить?', minutes: 2, lang: 'js', file: 'script.js', zoom: 1.1,
        code: [['index.html', '<ul id="cart"></ul>']], task: 'Нарисуйте корзину из массива `cart`: очистить список, для каждого товара — строчка «название — цена сом». Вызовите отрисовку дважды и выведите, сколько строчек.',
        how: 'let cart = [\n  { name: "Чай", price: 180 },\n  { name: "Кофе", price: 250 },\n];\nconst list = document.querySelector("#cart");\nconst renderCart = () => {\n  list.innerHTML = ___;\n  cart.___((p) => {\n    const li = document.createElement("li");\n    li.textContent = p.name + " — " + p.price + " сом";\n    list.___(li);\n  });\n};\nrenderCart();\nrenderCart();\nconsole.log(list.children.length);',
        answer: 'let cart = [\n  { name: "Чай", price: 180 },\n  { name: "Кофе", price: 250 },\n];\nconst list = document.querySelector("#cart");\nconst renderCart = () => {\n  list.innerHTML = "";\n  cart.forEach((p) => {\n    const li = document.createElement("li");\n    li.textContent = p.name + " — " + p.price + " сом";\n    list.append(li);\n  });\n};\nrenderCart();\nrenderCart();\nconsole.log(list.children.length);', expect: ['2'],
        page: SHOP, pageOpen: run('const list = document.querySelector("#cart");\n[{ name: "Чай", price: 180 }, { name: "Кофе", price: 250 }].forEach((p) => {\n  const li = document.createElement("li");\n  li.textContent = p.name + " — " + p.price + " сом";\n  list.append(li);\n});'), base: TRY_CSS,
        lines: [['list.innerHTML = ""', 'стёрли старое.'], ['cart.forEach', 'строчка на каждый товар.'], ['два вызова', 'строчек 2, а не 4 — дублей нет.']], notes: 'Спросите: «сколько будет без innerHTML = ""?» → 4.' },

      // ── тема 3: логика
      { self: "Новое в сборке: найти товар, убрать из корзины, посчитать. Подумайте, что вернёт, и только потом откройте карточку.", type: 'guess', demo: 'logic', tag: 'как думаете', section: 'Логика', title: 'Найдёт <em>или нет</em>?', lead: 'Повторяем find и filter — на корзине.', minutes: 2, notes: 'Последняя карточка — частая ошибка: dataset — строка.' },
      { id: 'logic', focus: [[7, 7], [8, 9], [11, 12]], self: "Работу с данными делают методы массивов. `find` — найти один товар по `id` (урок 13). `filter` — оставить подходящие: только еду или всех, кроме удалённого (урок 12). Сумма — `forEach` и копилка (урок 10).\n\nИз кнопки `id` приходит строкой: `btn.dataset.id` → `\"3\"`. Для сравнения с числом — `Number()`.", type: 'theory', tag: 'тема 3 из 3', section: 'Логика', title: 'Найти, убрать, <em>посчитать</em>', lead: 'Как официант: нашёл блюдо в меню, вычеркнул, сложил.', minutes: 3,
        code: 'const products = [\n  { id: 1, name: "Чай", price: 180, cat: "drinks" },\n  { id: 3, name: "Круассан", price: 120, cat: "food" },\n];\nlet cart = [products[0], products[1]];\n\nconst p = products.find((x) => x.id === 3);           // один товар\nconst food = products.filter((x) => x.cat === "food"); // только еда\ncart = cart.filter((x, i) => i !== 0);                 // убрали первый\n\nlet total = 0;\ncart.forEach((x) => { total += x.price; });\nconsole.log(p.name, food.length, total);',
        items: [['find', '`products.find((x) => x.id === 3)` — «найди товар с id 3». Нет — `undefined`.', 'find — найти первый'], ['filter', 'Новый массив подходящих. Удаление — «оставить всех, кроме».', 'filter — отфильтровать'], ['Сумма', '`forEach` и копилка с нуля (урок 10).', 'accumulator — накопитель']],
        notes: 'Если группа знает reduce — покажите cart.reduce((s, x) => s + x.price, 0). Иначе forEach.' },
      { self: "Откройте VS Code и напишите сами. Нажмите «Показать решение» и нажимайте «В корзину» на слайде — итог растёт.", type: 'try', tag: 'заполните пропуски', section: 'Логика', title: 'В корзину — <em>по клику</em>', lead: 'Как найти товар, куда положить и что сложить?', minutes: 3, lang: 'js', file: 'script.js', zoom: 1.1,
        code: [['index.html', '<button class="add" data-id="1">Чай · В корзину</button>\n<button class="add" data-id="2">Кофе · В корзину</button>\n<p id="total">Итого: 0 сом</p>']], task: 'По клику «В корзину» найдите товар по `data-id`, положите в `cart`, обновите итог. Выведите название и сумму. Проверка — после клика по чаю, потом по кофе.',
        how: 'const products = [\n  { id: 1, name: "Чай", price: 180 },\n  { id: 2, name: "Кофе", price: 250 },\n];\nlet cart = [];\ndocument.querySelectorAll(".add").forEach((btn) => {\n  btn.addEventListener("click", () => {\n    const product = products.___((p) => p.id === Number(btn.dataset.id));\n    cart.___(product);\n    let sum = 0;\n    cart.forEach((p) => { sum += p.___; });\n    document.querySelector("#total").textContent = "Итого: " + sum + " сом";\n    console.log(product.name, sum);\n  });\n});',
        answer: 'const products = [\n  { id: 1, name: "Чай", price: 180 },\n  { id: 2, name: "Кофе", price: 250 },\n];\nlet cart = [];\ndocument.querySelectorAll(".add").forEach((btn) => {\n  btn.addEventListener("click", () => {\n    const product = products.find((p) => p.id === Number(btn.dataset.id));\n    cart.push(product);\n    let sum = 0;\n    cart.forEach((p) => { sum += p.price; });\n    document.querySelector("#total").textContent = "Итого: " + sum + " сом";\n    console.log(product.name, sum);\n  });\n});', expect: ['Чай 180', 'Кофе 430'], act: [['click', '.add[data-id="1"]'], ['click', '.add[data-id="2"]']],
        page: SHOP, pageOpen: run('const products = [{ id: 1, name: "Чай", price: 180 }, { id: 2, name: "Кофе", price: 250 }];\nlet cart = [];\nconst list = document.querySelector("#cart");\ndocument.querySelectorAll(".add").forEach((btn) => {\n  btn.addEventListener("click", () => {\n    cart.push(products.find((p) => p.id === Number(btn.dataset.id)));\n    list.innerHTML = "";\n    let sum = 0;\n    cart.forEach((p) => {\n      const li = document.createElement("li");\n      li.textContent = p.name + " — " + p.price + " сом";\n      list.append(li);\n      sum += p.price;\n    });\n    document.querySelector("#total").textContent = "Итого: " + sum + " сом";\n  });\n});'), base: TRY_CSS,
        lines: [['products.find(…)', 'товар с id из кнопки.'], ['Number(btn.dataset.id)', 'id из кнопки — строка, превращаем в число.'], ['cart.push + копилка', 'положили и пересчитали: 180, потом 430.']], notes: 'На слайде после решения корзина ещё и рисуется списком — это будет в практике (renderCart). Чтобы листать дальше, щёлкните мимо страницы.' },

      { id: 'debug', self: "Шесть типичных ошибок мини-проекта. Прочитайте, что хотели и что получилось, и ответьте на вопрос до того, как откроете исправление.", type: 'bugs', tag: 'отладка', section: 'Ошибки', title: 'Почему <em>не так</em>?', lead: 'Сначала причина — словами. Потом исправление.', minutes: 3, notes: 'Требуйте называть причину словами.' },
      { type: 'type', tag: 'на время', section: 'Практика', title: 'Печатаем <em>код</em>', lead: 'Код из тем урока: наберите его сами и сравните с прошлым разом.', minutes: 5, self: "Нажмите на код и печатайте прямо по нему, пока идёт время. Ещё не набранное — бледное, набранное верно — ярким цветом, ошибка — красным. Раскладка — английская. Отступы в начале строк можно не ставить. Результат — знаков в минуту: в следующий раз сравните с собой.", notes: 'Выберите время на код (− и +) и нажмите «Старт» — у всех пойдёт время; самим печатать не нужно. Под кодом видно, кто сколько набрал. «Закончить» — остановить раньше, «Следующий код» — дальше. Цель — привычка печатать код быстро, а не соревнование: результат каждый видит только свой.' },
      { self: "В классе эту практику каждый делает сам, шаг за шагом, а преподаватель помогает. Сделайте так же.\n\nСкачайте ZIP, распакуйте и откройте папку в VS Code, а `index.html` — в браузере. Консоль: F12 → Console. HTML и CSS не трогаем — весь код в `script.js`. «Как:» — заготовка: вместо ___ впишите своё.\n\nШаги 1–3 — без кликов. С шага 4 — «Действия» по порядку, не обновляя страницу.", type: 'practice', practice: 'joint', tag: 'каждый сам', section: 'Практика', title: 'Каталог <em>и корзина</em>', lead: 'Решите до шага: что поменять в данных и что перерисовать.', minutes: 38, notes: 'Каждый делает сам по шагам ТЗ, вы ходите по классу и помогаете. Сценарий — teacher/JOINT-GUIDE.md. Шаги 1–3 без кликов, дальше «Действия» по порядку.' },
      { self: "Проверьте себя: это те же пункты, что были на обложке. Получится сделать каждый без подсказки? Если не уверены — нажмите «К слайду» и вернитесь к теме.\n\nПотом пройдите тест урока — так преподаватель увидит, что тема закрыта. Дальше — самостоятельная работа и домашнее задание.", type: 'end', section: 'Итог', minutes: 2, notes: 'Пусть каждый про себя ответит на 3 пункта. Потом тест урока. Домашка: магазин с количеством и промокодом.' },
      { self: "Весь урок на одном экране. Если какая-то строка непонятна — вернитесь к слайду с этой темой (кнопка «Слайды» внизу справа или клавиша G).", type: 'summary', part: 'concepts', tag: 'шпаргалка', section: 'Итог', title: 'Весь урок <em>на одном экране</em>', lead: 'Сфотографируйте или скачайте — она есть в архиве.', minutes: 1, notes: 'Не читайте — покажите и скажите, что она есть в архиве (SUMMARY.md).' },
      { self: "Дополнительное задание: список «Посмотреть позже». Та же схема на фильмах. Перед каждым шагом спросите себя: где состояние? что вызвать после изменения?\n\nПодсказка «Как:» есть только в первых шагах — дальше пишите сами.", type: 'practice', practice: 'solo', tag: 'по желанию', section: 'Практика', title: '«Посмотреть <em>позже</em>»', lead: 'Та же схема: фильмы, жанры и свой список без повторов.', minutes: 15, notes: 'Для тех, кто сделал практику урока раньше. Спрашивайте: «где состояние?», «что вызвать после изменения?».' },
    ],

    bugs: [
      { title: 'Корзина пустая', problem: 'Добавили товар, а корзина на странице пустая.', ask: 'Какой шаг забыли после изменения данных?', task: 'Товар появляется в корзине на странице.', got: 'В корзине на странице пусто.', bad: 'let cart = [];\nconst renderCart = () => console.log("В корзине:", cart.length);\nconst addToCart = (p) => {\n  cart.push(p);\n};', good: 'let cart = [];\nconst renderCart = () => console.log("В корзине:", cart.length);\nconst addToCart = (p) => {\n  cart.push(p);\n  renderCart();\n};', why: 'Меняем данные → обязательно перерисовываем. Страница сама не узнает.' },
      { title: 'Всё задвоилось', problem: 'Хотели, чтобы каждый товар был в корзине один раз, а с каждым кликом появляются дубли.', ask: 'Что render забыл сделать в начале?', task: 'В корзине каждый товар — по одному разу.', got: 'С каждым кликом — дубли.', bad: 'let cart = ["Чай"];\nconst list = document.querySelector("#cart");\nconst renderCart = () => {\n  cart.forEach((name) => {\n    const li = document.createElement("li");\n    li.textContent = name;\n    list.append(li);\n  });\n};', good: 'let cart = ["Чай"];\nconst list = document.querySelector("#cart");\nconst renderCart = () => {\n  list.innerHTML = "";\n  cart.forEach((name) => {\n    const li = document.createElement("li");\n    li.textContent = name;\n    list.append(li);\n  });\n};', why: 'render рисует ВСЁ заново — сначала очищаем.' },
      { title: 'Товар вернулся', problem: 'Удалили товар из корзины на странице, а после перерисовки он снова на месте.', ask: 'Где источник правды — на странице или в данных?', task: 'Удалить товар из корзины насовсем.', got: 'После перерисовки товар снова на месте.', bad: 'let cart = ["Чай", "Кофе"];\nconst renderCart = () => console.log(cart.join(", "));\ndocument.querySelector("#cart li").remove();\nrenderCart();', good: 'let cart = ["Чай", "Кофе"];\nconst renderCart = () => console.log(cart.join(", "));\ncart = cart.filter((name) => name !== "Чай");\nrenderCart();', why: 'Источник правды — массив. Удаляем из данных, страница перерисуется.' },
      { title: 'Корзина не меняется', problem: 'Хотели убрать товар из корзины, а получили TypeError: Assignment to constant variable.', ask: 'Почему состояние нельзя перезаписать?', task: 'Убрать товар из корзины.', got: 'TypeError: Assignment to constant variable.', bad: 'const cart = [{ price: 180 }, { price: 0 }];\ncart = cart.filter((p) => p.price > 0);', good: 'let cart = [{ price: 180 }, { price: 0 }];\ncart = cart.filter((p) => p.price > 0);', why: 'Состояние перезаписываем — нужен `let`.' },
      { title: 'Товар не нашёлся', problem: 'Хотели найти товар по кнопке, а find вернул undefined.', ask: 'Какого типа id из dataset и id в данных?', task: 'Найти товар по кнопке.', got: 'undefined.', bad: 'const products = [{ id: 3, name: "Круассан" }];\nconst btn = document.querySelector("[data-id]");\nconsole.log(products.find((p) => p.id === btn.dataset.id));', good: 'const products = [{ id: 3, name: "Круассан" }];\nconst btn = document.querySelector("[data-id]");\nconsole.log(products.find((p) => p.id === Number(btn.dataset.id)));', why: '`dataset` — строка, а `id` в данных — число. `===` их не сравнит.' },
      { title: 'Сумма склеилась', problem: 'Хотели сумму корзины 430, а получилось «0180250».', ask: 'С чего начинается копилка?', task: 'Сумма корзины: 430.', got: '«0180250».', bad: 'const cart = [{ price: 180 }, { price: 250 }];\nlet total = "0";\ncart.forEach((p) => { total += p.price; });\nconsole.log(total);', good: 'const cart = [{ price: 180 }, { price: 250 }];\nlet total = 0;\ncart.forEach((p) => { total += p.price; });\nconsole.log(total);', why: 'Копилка должна начинаться с числа 0, а не со строки.' },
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
