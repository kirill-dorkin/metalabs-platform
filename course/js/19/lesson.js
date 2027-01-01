/* JavaScript #19. Мини-проект: каталог и корзина. Стандарт 2 (как js/22). Пять тем по шагам практики «Вместе»: данные и состояние → каталог
   из данных → итог корзины → «В корзину» по клику → удаление. На «Заполните пропуски» каталог и корзина на слайде рисуются из кода ученика. */
(() => {
  const SHOP_CSS = 'h1{margin:0 0 10px;font-size:24px}'
    + '.wrap{display:grid;grid-template-columns:1.4fr 1fr;gap:12px}#catalog{display:grid;grid-template-columns:1fr 1fr;gap:8px;align-content:start}#catalog article,#catalog>button{border:1px solid #e4e2da;border-radius:12px;padding:10px;background:#fffdf8;font:700 15px Inter,Arial,sans-serif;text-align:left;color:#1d1f24}#catalog>button{cursor:pointer}#catalog article button{display:block;margin-top:6px;border:0;border-radius:8px;padding:5px 10px;background:#86a91a;color:#fff;font:700 12px Inter,Arial,sans-serif;cursor:pointer}'
    + '.cart{border:1px solid #e4e2da;border-radius:12px;padding:10px;background:#fff}.cart h2{margin:0 0 6px;font-size:16px}.cart ul{list-style:none;padding:0;margin:0}.cart li{display:flex;justify-content:space-between;font:600 13px Inter,Arial,sans-serif;padding:4px 0;border-bottom:1px dashed #eee}.cart li button{border:0;background:none;color:#c8364a;cursor:pointer;font:700 14px Inter,Arial,sans-serif}#total{font:800 16px Inter,Arial,sans-serif;margin-top:8px}';
  // данные и код пропусков: данные стоят слева (их переписывают), в окне «Как» только новое; answer = данные + решение (его выполняет тест и страница)
  const D2 = 'const products = [\n  { name: "Чай", cat: "drinks" },\n  { name: "Круассан", cat: "food" },\n  { name: "Сэндвич", cat: "food" },\n];';
  const A2 = 'let filter = "food";\nconst catalog = document.querySelector("#catalog");\nconst renderCatalog = () => {\n  catalog.innerHTML = "";\n  products\n    .filter((p) => filter === "all" || p.cat === filter)\n    .forEach((p) => {\n      const card = document.createElement("article");\n      card.textContent = p.name;\n      catalog.append(card);\n    });\n};\nrenderCatalog();\nrenderCatalog();\nconsole.log(catalog.children.length);';
  const D3 = 'let cart = [\n  { name: "Чай", price: 180 },\n  { name: "Кофе", price: 250 },\n];';
  const A3 = 'const totalEl = document.querySelector("#total");\nconst getTotal = () => {\n  let sum = 0;\n  cart.forEach((p) => { sum += p.price; });\n  return sum;\n};\ntotalEl.textContent = "Итого: " + getTotal() + " сом";\nconsole.log(totalEl.textContent);';
  const D4 = 'const products = [{ name: "Чай" }, { name: "Кофе" }];\nlet cart = [];';
  const A4 = 'const totalEl = document.querySelector("#total");\nconst renderCart = () => {\n  totalEl.textContent = "В корзине: " + cart.length + " шт.";\n  console.log(totalEl.textContent);\n};\nconst addToCart = (p) => {\n  cart.push(p);\n  renderCart();\n};\nproducts.forEach((p) => {\n  const btn = document.createElement("button");\n  btn.textContent = p.name + " · В корзину";\n  btn.addEventListener("click", () => addToCart(p));\n  document.querySelector("#catalog").append(btn);\n});';
  const D5 = 'let cart = ["Чай", "Кофе", "Какао"];\nconst cartList = document.querySelector("#cart");';
  const A5 = 'const renderCart = () => {\n  cartList.innerHTML = "";\n  cart.forEach((name, index) => {\n    const li = document.createElement("li");\n    li.textContent = name + " ";\n    const del = document.createElement("button");\n    del.textContent = "✕";\n    del.addEventListener("click", () => {\n      cart = cart.filter((item, i) => i !== index);\n      renderCart();\n      console.log("Удалено: " + name + ", осталось " + cart.length);\n    });\n    li.append(del);\n    cartList.append(li);\n  });\n};\nrenderCart();';
  const H2 = 'let filter = "food";\nconst catalog = document.querySelector("#catalog");\nconst renderCatalog = () => {\n  catalog.innerHTML = ___;\n  products\n    .filter((p) => filter === "all" || p.cat === ___)\n    .forEach((p) => {\n      const card = document.createElement("article");\n      card.textContent = p.name;\n      catalog.___(card);\n    });\n};\nrenderCatalog();\nrenderCatalog();\nconsole.log(catalog.children.length);';
  const H3 = 'const totalEl = document.querySelector("#total");\nconst getTotal = () => {\n  let sum = ___;\n  cart.forEach((p) => { sum += p.___; });\n  return ___;\n};\ntotalEl.textContent = "Итого: " + getTotal() + " сом";\nconsole.log(totalEl.textContent);';
  const H4 = 'const totalEl = document.querySelector("#total");\nconst renderCart = () => {\n  totalEl.textContent = "В корзине: " + cart.length + " шт.";\n  console.log(totalEl.textContent);\n};\nconst addToCart = (p) => {\n  cart.___(p);\n  ___();\n};\nproducts.forEach((p) => {\n  const btn = document.createElement("button");\n  btn.textContent = p.name + " · В корзину";\n  btn.addEventListener("___", () => addToCart(p));\n  document.querySelector("#catalog").append(btn);\n});';
  const H5 = 'const renderCart = () => {\n  cartList.innerHTML = "";\n  cart.forEach((name, index) => {\n    const li = document.createElement("li");\n    li.textContent = name + " ";\n    const del = document.createElement("button");\n    del.textContent = "✕";\n    del.addEventListener("click", () => {\n      cart = cart.___((item, i) => i !== index);\n      ___();\n      console.log("Удалено: " + name + ", осталось " + cart.length);\n    });\n    li.append(del);\n    cartList.append(li);\n  });\n};\nrenderCart();';
  const shop = (cart = '', total = 'Итого: 0 сом') => '<h1>Кофейня «Утро»</h1>\n<div class="wrap">\n  <div id="catalog"></div>\n  <div class="cart"><h2>Корзина</h2><ul id="cart">' + cart + '</ul><div id="total">' + total + '</div></div>\n</div>';
  const TRY_CSS = 'body{margin:0;padding:12px 16px;font:15px/1.4 Inter,Arial,sans-serif;color:#1d1f24;background:#f6f6f1}' + SHOP_CSS;

  window.LESSON = {
    track: 'js', n: 19, title: 'Мини-проект: каталог и корзина', standard: 2,
    methods: ['filter', 'forEach', 'push', 'createElement', 'append', 'innerHTML', 'find'],
    materials: {
      joint: { title: 'Практика: кофейня — каталог и корзина', files: ['script.js', 'index.html', 'style.css'] },
      solo: { title: 'Дополнительно: список «Посмотреть позже»', files: ['script.js', 'index.html', 'style.css'] },
      homework: { title: 'Домашнее задание: рюкзак в поход', files: ['script.js', 'index.html', 'style.css'] },
    },
    platform: {
      homework: `«Рюкзак в поход»

Соберите страницу, на которой собирают рюкзак: нажали на вещь, она легла в рюкзак. Вторая такая же вещь превращает ×1 в ×2, кнопка «−» вынимает одну штуку. Страница считает вес, а с 5000 г часть вещей несёт друг.

Как делать:
1. Скачайте homework.zip и распакуйте.
2. Откройте папку в VS Code, а index.html в браузере. Консоль: F12 → Console.
3. HTML и CSS не трогаем. Весь код пишите в script.js под каждым шагом:
   «Что:» говорит, какой нужен результат, а чем его сделать, выбираете вы;
   «Действия:» что нажать на странице;
   «Проверка:» что должно появиться в консоли.
4. После каждого шага: Ctrl+S → F5 → выполните «Действия» по порядку, начиная с шага 4, и сверьте консоль.

Что нужно сделать (6 шагов):
• завести список вещей и пустой рюкзак;
• нарисовать кнопку для каждой вещи из массива, без повторов;
• нарисовать рюкзак и посчитать вес с учётом количества;
• класть вещь в рюкзак: новую отдельной строкой, повторную количеством;
• вынимать по одной штуке, а пустую строку убирать целиком;
• от 5000 г отдать другу треть веса и округлить остаток.

После шага 6 письменно ответьте на 3 вопроса. В конце файла бонус по желанию: проверка, унесёте ли вы такой рюкзак.
Если что-то забыли, откройте презентацию урока или шпаргалку SUMMARY.md в архиве.`,
    },

    cover: {
      h1: 'Собираем<br><span>магазин</span>',
      sub: 'Мини-проект: каталог и корзина кофейни из того, что уже знаем. Данные, отрисовка, события.',
      goals: [
        ['Разделить код магазина на данные и состояние', 'parts', "Каталог не меняется (`const`), корзина меняется от кликов (`let`)"],
        ['Нарисовать каталог товаров из массива', 'render', "render стирает блок и рисует его заново из массива"],
        ['Посчитать итог корзины из массива', 'total', "Итог считают заново из `cart` при каждой отрисовке"],
        ['Добавить товар в корзину по клику', 'click', "Клик меняет массив и вызывает `renderCart()`"],
        ['Удалить товар из корзины через массив', 'remove', "Удаляют из массива через `filter`, потом перерисовывают"],
      ],
    },
    end: {
      next: 'деструктуризация, spread и rest: тот же код короче.',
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
      // угадываем ДО объяснения: у каждой карточки свой вопрос и «почему»; код не длиннее 4 строк
      parts: {
        prompt: 'что будет?', cols: 2,
        items: [
          ['const products = [ /* каталог */ ];\nlet cart = [];\nlet filter = "all";', 'cart и filter', 'array', 'Что поменяется от кликов?', 'Корзина и фильтр меняются от кликов: это состояние. Каталог от кликов не меняется: это данные.'],
          ['const cart = [];\ncart = [];', 'ошибка', 'error', 'Что будет?', '`const` нельзя перезаписать. Корзину будем заменять новым массивом, поэтому `let`.'],
        ],
      },
      render: {
        prompt: 'сколько карточек?', cols: 2,
        items: [
          ['products.forEach((p) => catalog.append(makeCard(p)));\n// это render, его вызвали дважды', '6 карточек', 'error', 'Товаров 3. Сколько карточек?', 'Без очистки второй вызов дорисовал ещё 3 карточки к старым.'],
          ['catalog.innerHTML = "";\nproducts.forEach((p) => catalog.append(makeCard(p)));\n// это render, его вызвали дважды', '3 карточки', 'number', 'Товаров 3. Сколько карточек?', 'Стёрли и нарисовали заново: сколько ни вызывай, карточек столько, сколько товаров.'],
          ['let filter = "food";\nproducts.filter((p) => filter === "all" || p.cat === filter);', 'только еда', 'array', 'Какие товары останутся?', '`filter` не равен "all", поэтому остаются товары, у которых `cat` равен "food".'],
          ['let filter = "all";\nproducts.filter((p) => filter === "all" || p.cat === filter);', 'все товары', 'array', 'Какие товары останутся?', '`filter === "all"` верно для любого товара: остаются все.'],
        ],
      },
      total: {
        prompt: 'что получится?', cols: 2,
        items: [
          ['// в корзине Чай 180 и Кофе 250\nlet sum = "0";\ncart.forEach((p) => { sum += p.price; });', '"0180250"', 'string', 'Что в sum?', 'Копилка начиналась со строки "0", и плюс склеил строки. Начинать нужно с числа 0.'],
          ['let cart = [];\nlet sum = 0;\ncart.forEach((p) => { sum += p.price; });\nconsole.log(sum);', '0', 'number', 'Что выведется?', 'Корзина пустая: `forEach` не сработал ни разу, в копилке осталось 0.'],
          ['const getTotal = () => {\n  let sum = 0;\n  cart.forEach((p) => { sum += p.price; });\n};', 'undefined', 'undefined', 'Что вернёт getTotal()?', 'Нет `return sum`. На странице будет «Итого: undefined сом».'],
          ['// в корзине Чай 180 и Чай 180\nconsole.log(cart.length, getTotal());', '2 360', 'number', 'Что выведется?', 'Два чая это две записи в массиве: длина 2, сумма 360.'],
        ],
      },
      click: {
        prompt: 'что будет после клика?', cols: 2,
        items: [
          ['cart.push(product);\n// renderCart() не вызвали', 'на странице старое', 'error', 'Что увидит человек?', 'Массив изменился, а корзину на странице никто не перерисовал.'],
          ['btn.addEventListener("click", addToCart(p));', 'товар добавится сразу', 'error', 'Когда товар попадёт в корзину?', 'Со скобками `addToCart(p)` выполнится сразу, когда рисуют каталог, без клика. Нужно `() => addToCart(p)` (урок 16).'],
          ['btn.addEventListener("click", () => {\n  let cart = [];\n  cart.push(p);\n});', 'всегда 1 товар', 'error', 'Сколько товаров после 3 кликов?', 'Каждый клик создаёт новую пустую корзину. Состояние объявляют один раз, в начале файла.'],
          ['// товары: Чай, Круассан, Сэндвич\nproducts.forEach((p) => catalog.append(makeCard(p)));\n// в makeCard: () => addToCart(p)\n// клик «В корзину» у второй карточки', 'Круассан', 'string', 'Что попадёт в корзину?', 'Каждую карточку создали со своим `p`, и её кнопка его помнит. У второй карточки `p` это Круассан.'],
        ],
      },
      remove: {
        prompt: 'что останется?', cols: 2,
        items: [
          ['// в корзине Чай, Кофе, Какао\ncart = cart.filter((p, i) => i !== 1);', 'Чай и Какао', 'array', 'Что останется в cart?', '`filter` оставил всех, кроме номера 1. Номера идут с нуля: номер 1 у кофе.'],
          ['li.remove();\nrenderCart();\n// cart не меняли', 'товар вернулся', 'error', 'Что будет в корзине?', 'render рисует из `cart`, а там товар остался. Удалять нужно из массива.'],
          ['cart.filter((p, i) => i !== 0);\nrenderCart();', 'ничего не убрали', 'error', 'Что убрали?', '`filter` не меняет массив, он отдаёт новый. Его нужно положить обратно: `cart = cart.filter(…)`.'],
          ['cart = [];\n// renderCart() не вызвали', 'на странице старое', 'error', 'Что видно в корзине?', 'Массив пустой, а страница старая. Кнопка «Очистить» это `cart = []` и сразу `renderCart()`.'],
        ],
      },
    },

    // «Без кода» (шаблон движка scene, docs/STANDARD.md §2.6.2): блокнот официанта это данные, экран заказа рисуют по блокноту целиком
    scene: { main: { steps: [
      { art: 'form', title: 'БЛОКНОТ', rows: [['', 'Латте × 2']], label: 'Заказ в блокноте', say: 'Официант записывает заказ в блокнот. Что записано в блокноте, то гость и заказал.' },
      { art: 'form', title: 'БЛОКНОТ', rows: [['', 'Латте × 2'], ['', 'Чай × 1']], edit: 2, label: 'Дописали чай', say: 'Гость попросил чай. Официант дописывает его в блокнот, а экран заказа пока не трогает.' },
      { art: 'board', screen: true, title: 'ЗАКАЗ', rows: [['Латте', '2'], ['Чай', '1']], label: 'Экран по блокноту', say: 'Экран стирают и пишут заново по блокноту, целиком. На нём ровно то, что записано.' },
      { art: 'board', screen: true, title: 'ЗАКАЗ', rows: [['Латте', '2'], ['Чай', '1'], ['Сок', '1']], stray: 3, label: 'Сок мимо блокнота', say: 'Сок дописали прямо на экране, а в блокноте его нет. При следующей перерисовке строка пропадёт.' },
    ], sum: 'Клик меняет данные, а страницу стирают и рисуют заново из данных.', term: 'render — отрисовка: страница заново из данных' } },

    slides: [
      { self: "Урок 19: мини-проект. Новых команд почти нет: из того, что уже знаем, собираем магазин кофейни с каталогом и корзиной.\n\nНа обложке пять умений, по одному на каждую тему урока. В конце вернётесь к этому списку и проверите себя.", type: 'cover', section: 'Начало', minutes: 1, notes: 'Мини-проект: новых команд почти нет. Пять тем идут в том же порядке, что шаги практики: данные, каталог, итог, «В корзину», удаление. Прочитайте пять пунктов «вы сможете».' },
      { self: "Разминка по уроку 18: элемент создан, но не вставлен, поэтому в списке по-прежнему 2 пункта.\n\nСегодня так будем рисовать карточки товаров: создать, заполнить и обязательно вставить.", type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>createElement</em>', lead: 'Урок 18: создали, но…', minutes: 2,
        code: 'const list = document.querySelector("#cart");\n// в списке было 2 пункта\nconst li = document.createElement("li");\nli.textContent = "Чай";\nconsole.log(list.children.length);', question: 'Что выведется?', choices: ['3', '2', '1', '0'], correct: 1,
        explain: 'Элемент создан, но не вставлен: `append` нет. В списке по-прежнему 2 пункта.', notes: 'Голосование с устройств (кнопка на слайде). Если много «3»: создать ≠ вставить, без append элемент только в памяти.' },
      { self: "Разминка по уроку 12: `filter` вернул новый массив из двух товаров с категорией \"food\". Сам `products` не изменился, в нём по-прежнему 3 товара.\n\nСегодня `filter` покажет в каталоге только еду и уберёт товар из корзины.", type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>filter</em>', lead: 'Урок 12: сегодня так отбираем товары.', minutes: 2,
        code: 'const products = [\n  { name: "Чай", cat: "drinks" },\n  { name: "Круассан", cat: "food" },\n  { name: "Сэндвич", cat: "food" },\n];\nconst food = products.filter((p) => p.cat === "food");\nconsole.log(food.length, products.length);', question: 'Что выведется?', choices: ['2 3', '2 2', '1 3', '3 3'], correct: 0,
        explain: '`filter` отдал новый массив из двух товаров. Старый `products` не изменился: в нём 3.', notes: 'Если много «2 2»: filter не меняет исходный массив, он отдаёт новый. Это понадобится в теме «Удалить»: результат filter кладут обратно в cart.' },

      // ── без кода
      { self: "Прежде чем писать код: как в кафе ведут заказ. Официант записывает заказ в блокнот. Экран заказа не правят по одной строчке: его стирают и пишут заново по блокноту.\n\nВ магазине так же. Клик меняет данные (блокнот), а страницу (экран) рисуют заново из данных. Если поправить только страницу, при следующей перерисовке правка пропадёт.\n\nЛистайте шаги кнопкой «Следующий шаг».", type: 'scene', demo: 'main', id: 'life', tag: 'без кода', section: 'Идея', title: 'Отрисовка: <em>страницу рисуют из данных</em>', lead: 'Как экран заказа в кафе: его переписывают по блокноту.', minutes: 2, notes: 'Без кода. На четвёртом шаге спросите: «Сок написали только на экране. Что будет, когда экран перепишут по блокноту?» Сок пропадёт. В коде это товар, который убрали со страницы, но не из массива.' },

      // ── тема 1: данные и состояние
      { self: "Подумайте, что будет, и только потом откройте карточку: под ответом будет объяснение. Ошибиться не страшно: ответ, который сначала придумали сами, потом легче вспомнить.", type: 'guess', demo: 'parts', tag: 'как думаете', section: 'Данные', title: 'Что <em>меняется</em>?', lead: 'Новое: данные и состояние.', minutes: 1, notes: 'Две карточки. Главное в первой: корзина и фильтр меняются от кликов, каталог нет.' },
      { id: 'parts', focus: [[1, 5], [7, 9], [11, 14]], self: "Код магазина начинается с двух частей. Данные: каталог товаров. Клики его не меняют, поэтому `const`. Состояние: то, что меняется от действий человека. Здесь это корзина и выбранный фильтр, поэтому `let`.\n\nПотом находим пустые блоки страницы. Товаров в HTML нет: их нарисует код из массива.\n\nВ практике порядок в файле такой же: данные, состояние, элементы, потом функции и события.", type: 'theory', tag: 'тема 1 из 5', section: 'Данные', title: 'Данные <em>и состояние</em>', lead: 'Что постоянно, а что меняется от кликов.', minutes: 3,
        code: '// ДАННЫЕ: каталог, от кликов не меняется\nconst products = [\n  { id: 1, name: "Чай", price: 180, cat: "drinks" },\n  { id: 2, name: "Круассан", price: 120, cat: "food" },\n];\n\n// СОСТОЯНИЕ: меняется от кликов\nlet cart = [];        // что лежит в корзине\nlet filter = "all";   // какая кнопка фильтра нажата\n\n// ЭЛЕМЕНТЫ: куда будем рисовать\nconst catalog = document.querySelector("#catalog");\nconst cartList = document.querySelector("#cart");\nconst totalEl = document.querySelector("#total");',
        items: [['Данные', 'Каталог от кликов не меняется: `const`.', 'data — данные'], ['Состояние', 'Корзина и фильтр меняются от кликов: `let`.', 'state — состояние'], ['Элементы', 'Пустые блоки, куда код нарисует товары.', 'element — элемент']],
        notes: 'Спросите: «Что поменяется, если нажать „В корзину“? А „Еда“?» Корзина и фильтр. Каталог прежний. Эту же схему (состояние → отрисовка) потом делает React.' },
      { self: "Проверьте себя: два раза положили чай в корзину. Что стало с каталогом, а что с корзиной?", type: 'quiz', vote: true, tag: 'проверка', section: 'Данные', title: 'Что <em>поменялось</em>?', lead: 'Два клика «В корзину» у чая.', minutes: 1,
        code: 'const products = [{ id: 1, name: "Чай", price: 180 }];\nlet cart = [];\n\n// два клика «В корзину» у чая:\ncart.push(products[0]);\ncart.push(products[0]);\n\nconsole.log(products.length, cart.length);', question: 'Что выведется?', choices: ['1 2', '2 2', '1 1', '0 2'], correct: 0,
        explain: 'Каталог не изменился: в нём 1 товар. Корзина выросла до 2: это состояние, оно меняется от кликов.', notes: 'Голосование. Если много «0 2»: push кладёт в корзину ссылку на тот же товар, из каталога он не уходит.' },

      // ── тема 2: каталог из данных
      { self: "Новое: функция, которая рисует весь каталог заново. Подумайте, сколько будет карточек, и только потом откройте карточку.", type: 'guess', demo: 'render', tag: 'как думаете', section: 'Каталог', title: 'Сколько <em>карточек</em>?', lead: 'Новое: стереть и нарисовать заново.', minutes: 2, notes: 'Первые две карточки главные: без очистки всё задваивается. Вторая пара: как работает условие фильтра.' },
      { id: 'render', focus: [[1, 5], [8, 8], [9, 11]], self: "Одну карточку рисует помощник `makeCard(p)`: создаёт `article`, пишет в неё название и цену и ВОЗВРАЩАЕТ её (урок 18).\n\n`renderCatalog()` не помнит, что было на странице. Каждый раз она начинает с чистого листа: стирает каталог и рисует его заново из массива. Поэтому сколько её ни вызывай, карточек столько, сколько товаров.\n\n`filter` оставляет товары выбранной категории, `forEach` рисует каждый. Первый раз `renderCatalog()` вызывают в конце файла.", type: 'theory', tag: 'тема 2 из 5', section: 'Каталог', title: 'Каталог: <em>стереть и нарисовать</em>', lint: { allow: ['catalog', 'products', 'filter'] }, lead: 'Как экран заказа в кафе.', minutes: 3,
        code: 'const makeCard = (p) => {\n  const card = document.createElement("article");\n  card.textContent = p.name + ": " + p.price + " сом";\n  return card;\n};\n\nconst renderCatalog = () => {\n  catalog.innerHTML = "";                          // стереть\n  products\n    .filter((p) => filter === "all" || p.cat === filter)\n    .forEach((p) => catalog.append(makeCard(p)));  // нарисовать\n};\n\nrenderCatalog();   // первая отрисовка',
        items: [['Одна карточка', '`makeCard(p)` создаёт и возвращает карточку.', 'helper — вспомогательная функция'], ['Стереть', '`innerHTML = ""` убирает старые карточки.', 'render — отрисовка из данных'], ['Отобрать и нарисовать', '`filter` отбирает категорию, `forEach` рисует.', 'filter — отбор']],
        notes: 'filter и forEach с урока 12, createElement с урока 18. Если спросят про скорость: сотню карточек браузер перерисует быстрее, чем моргнёшь.' },
      { self: "Откройте VS Code и напишите сами. Слева данные: перепишите их в script.js. Справа заготовка: вместо ___ впишите своё.\n\nКаталог на слайде пустой. Нажмите «Показать решение», и он нарисуется из массива: функцию вызвали дважды, а дублей нет.", type: 'try', tag: 'заполните пропуски', section: 'Каталог', title: 'Каталог <em>без дублей</em>', lead: 'Чем стереть, по чему отобрать и куда вставить?', minutes: 2, lang: 'js', file: 'script.js', zoom: 1.1,
        code: [['script.js', D2]], task: 'Нарисуйте каталог из `products`: только еда, на каждый товар карточка с названием. Вызовите отрисовку дважды и выведите, сколько карточек.',
        how: H2,
        answer: D2 + '\n' + A2, answerNotes: A2, expect: ['2'],
        page: shop(), base: TRY_CSS, pageOpen: shop() + '<script>' + D2 + '\n' + A2 + '<\/script>',
        lines: [['catalog.innerHTML = ""', 'стёрли старые карточки.'], ['p.cat === filter', 'остались товары с категорией "food".'], ['два вызова', 'карточек 2, а не 4: дублей нет.']], notes: 'Спросите: «Сколько будет без innerHTML = ""?» 4. А если filter = "all"? Тоже 4, но уже все товары.' },

      // ── тема 3: итог корзины
      { self: "Новое в сборке: итог корзины. Подумайте, что получится, и только потом откройте карточку.", type: 'guess', demo: 'total', tag: 'как думаете', section: 'Сумма', title: 'Сколько <em>в итоге</em>?', lead: 'Копилка с урока 10, теперь в корзине.', minutes: 2, notes: 'Первая карточка: частая ошибка, копилка со строки. Третья: забытый return.' },
      { id: 'total', focus: [[1, 5], [8, 13], [14, 14]], self: "Итог считает функция `getTotal()`. Копилка `sum` начинается с числа 0, `forEach` прибавляет цену каждого товара, `return` отдаёт сумму (урок 10).\n\n`renderCart()` рисует корзину так же, как каталог: стёрла список, нарисовала строчку на каждый товар. Последней строкой пишет итог.\n\nСумму не хранят в отдельной переменной. Её считают заново из `cart` при каждой отрисовке, поэтому она не может разойтись с корзиной.", type: 'theory', tag: 'тема 3 из 5', section: 'Сумма', title: 'Итог <em>корзины</em>', lint: { allow: ['cart', 'cartList', 'totalEl'] }, lead: 'Сумму считают, а не хранят.', minutes: 3,
        code: 'const getTotal = () => {\n  let sum = 0;\n  cart.forEach((p) => { sum += p.price; });\n  return sum;\n};\n\nconst renderCart = () => {\n  cartList.innerHTML = "";\n  cart.forEach((p) => {\n    const li = document.createElement("li");\n    li.textContent = p.name + ": " + p.price + " сом";\n    cartList.append(li);\n  });\n  totalEl.textContent = "Итого: " + getTotal() + " сом";\n};',
        items: [['Копилка', '`sum` с нуля, прибавляем каждую цену.', 'accumulator — копилка'], ['Список заново', 'Стёрли, строчка на каждый товар.', 'render — отрисовка'], ['Итог из данных', 'Каждая отрисовка считает сумму заново.', 'derived value — вычисляемое значение']],
        notes: 'Если группа уверенно знает reduce (урок 12), покажите: cart.reduce((sum, p) => sum + p.price, 0). В практике пишем forEach и копилку.' },
      { self: "Откройте VS Code и напишите сами. Слева данные: перепишите их в script.js. Справа заготовка: вместо ___ впишите своё.\n\nВ корзине на слайде два товара, а итог 0. Нажмите «Показать решение»: итог посчитается из массива.", type: 'try', tag: 'заполните пропуски', section: 'Сумма', title: 'Итог <em>на странице</em>', lead: 'С чего начать копилку, что прибавлять и что вернуть?', minutes: 2, lang: 'js', file: 'script.js', zoom: 1.1,
        code: [['script.js', D3]], task: 'Допишите `getTotal()`: сумма цен в `cart`. Выведите итог в `#total` и в консоль.',
        how: H3,
        answer: D3 + '\n' + A3, answerNotes: A3, expect: ['Итого: 430 сом'],
        page: shop('<li>Чай: 180 сом</li><li>Кофе: 250 сом</li>'), base: TRY_CSS, pageOpen: shop('<li>Чай: 180 сом</li><li>Кофе: 250 сом</li>') + '<script>' + D3 + '\n' + A3 + '<\/script>',
        lines: [['let sum = 0', 'копилка начинается с числа, а не со строки.'], ['sum += p.price', 'прибавили цену каждого товара: 180 + 250.'], ['return sum', 'функция отдала 430, его и вывели.']], notes: 'Спросите: «Что будет, если начать с "0"?» Итого: 0180250 сом.' },

      // ── тема 4: «В корзину» по клику
      { self: "Новое: кнопка «В корзину» меняет корзину. Подумайте, что будет после клика, и только потом откройте карточку.", type: 'guess', demo: 'click', tag: 'как думаете', section: 'В корзину', title: 'Что будет <em>после клика</em>?', lead: 'Новое: клик меняет данные.', minutes: 2, notes: 'Первая карточка главная: поменяли массив без render, страница старая. Последняя: кнопка каждой карточки помнит свой товар, поэтому искать его по id не нужно.' },
      { id: 'click', focus: [[9, 12], [2, 2], [3, 3]], self: "Кнопку «В корзину» создаём внутри `makeCard`, вместе с карточкой, и сразу вешаем на неё клик (урок 18). Поэтому обработчик помнит свой товар `p`: искать товар не нужно.\n\nПо клику работает `addToCart(p)` в два шага. Сначала меняем данные: `cart.push(p)`. Потом перерисовываем: `renderCart()`. Страницу руками не правим.\n\nЭто круг любого приложения: событие → изменить данные → отрисовка → страница.", type: 'theory', tag: 'тема 4 из 5', section: 'В корзину', title: 'В корзину <em>по клику</em>', lint: { allow: ['cart', 'renderCart'] }, lead: 'Сначала данные, потом страница.', minutes: 3,
        code: 'const addToCart = (p) => {\n  cart.push(p);   // 1. изменили данные\n  renderCart();   // 2. перерисовали корзину\n};\n\nconst makeCard = (p) => {\n  const card = document.createElement("article");\n  card.textContent = p.name + ": " + p.price + " сом";\n  const btn = document.createElement("button");\n  btn.textContent = "В корзину";\n  btn.addEventListener("click", () => addToCart(p));\n  card.append(btn);\n  return card;\n};',
        items: [['Кнопка в карточке', 'Обработчик помнит свой `p`.', 'event handler — обработчик'], ['Изменить данные', '`cart.push(p)`: товар в массиве.', 'state update — изменение состояния'], ['Перерисовать', '`renderCart()`: товар на странице.', 'event → state → render — круг приложения']],
        notes: 'Спросите: «Почему () => addToCart(p), а не addToCart(p)?» Без стрелки функция выполнится сразу, при рисовании каталога (урок 16). Если есть время, следующий слайд «Круг приложения» показывает то же по шагам.' },
      { optional: true, self: "Пройдём один круг приложения: от пустой корзины до клика и новой страницы. Нажимайте «Дальше» и до нажатия угадывайте, что дальше по кругу.", type: 'cycle', tag: 'цикл', section: 'В корзину', title: 'Круг <em>приложения</em>', lead: 'От клика до новой страницы: один круг.', minutes: 3, steps: 5,
        parts: [
          { node: 'data', say: 'В состоянии пустая корзина. Что в массиве, то и правда о магазине.', term: 'single source of truth — единый источник правды', code: 'let cart = [];' },
          { node: 'render', say: '`renderCart()` стирает список и рисует его заново из `cart`.', term: 'render — отрисовка', code: 'const renderCart = () => {\n  cartList.innerHTML = "";\n  cart.forEach((p) => cartList.append(makeRow(p)));\n};', active: [2, 3] },
          { node: 'page', say: 'Человек видит пустую корзину и кнопки «В корзину».', code: 'renderCatalog();\nrenderCart();' },
          { node: 'event', say: 'Клик по «В корзину»: срабатывает обработчик кнопки.', term: 'event — событие', code: 'btn.addEventListener("click", () => addToCart(p));', active: [1] },
          { node: 'update', say: 'Меняем ДАННЫЕ, а не страницу. Потом зовём render, и круг замкнулся: страница снова совпадает с данными.', term: 'state update — изменение состояния', code: 'const addToCart = (p) => {\n  cart.push(p);   // данные\n  renderCart();   // страница\n};', active: [2, 3] },
        ],
        notes: 'Показывается, если хватает времени. Пусть ученики хором назовут круг: состояние → render → страница → событие → изменить состояние.' },
      { self: "Откройте VS Code и напишите сами. Слева данные: перепишите их в script.js. Справа заготовка: вместо ___ впишите своё.\n\nНажмите «Показать решение» и нажимайте на слайде кнопки «В корзину»: счётчик растёт.", type: 'try', tag: 'заполните пропуски', section: 'В корзину', title: 'Кнопка <em>«В корзину»</em>', lead: 'Какое событие, что сделать с массивом и что вызвать?', minutes: 2, lang: 'js', file: 'script.js', zoom: 1.1,
        code: [['script.js', D4]], task: 'По клику «В корзину» положите товар в `cart` и перерисуйте счётчик. Проверка: клик по чаю, потом по кофе.',
        how: H4,
        answer: D4 + '\n' + A4, answerNotes: A4, expect: ['В корзине: 1 шт.', 'В корзине: 2 шт.'], act: [['click', '#catalog button:first-child'], ['click', '#catalog button:last-child']],
        page: shop('', 'В корзине: 0 шт.'), base: TRY_CSS, pageOpen: shop('', 'В корзине: 0 шт.') + '<script>' + D4 + '\n' + A4 + '<\/script>',
        lines: [['addEventListener("click", …)', 'клик по кнопке запускает addToCart.'], ['cart.push(p)', 'товар попал в массив.'], ['renderCart()', 'счётчик перерисован: 1, потом 2.']], notes: 'Чтобы листать дальше, щёлкните мимо страницы. Спросите: «Что будет, если убрать renderCart()?» Консоль молчит, счётчик на странице прежний.' },

      // ── тема 5: удалить из корзины
      { self: "Новое: убрать товар из корзины. Подумайте, что останется, и только потом откройте карточку.", type: 'guess', demo: 'remove', tag: 'как думаете', section: 'Удаление', title: 'Что <em>останется</em>?', lead: 'Удаляем через filter, как в разминке.', minutes: 2, notes: 'Вторая карточка главная: убрали li, но не из массива, и товар вернулся. Третья: filter без cart = ничего не меняет.' },
      { id: 'remove', focus: [[3, 3], [9, 9], [10, 10]], self: "У каждой строчки корзины своя кнопка «✕». `forEach` даёт второй параметр `index`: номер товара в корзине, с нуля.\n\nПо клику `filter` оставляет всех, кроме этого номера, и отдаёт новый массив. Его кладём обратно в `cart` (поэтому корзина объявлена через `let`). Потом `renderCart()`.\n\nПочему номер, а не название: чай могут положить в корзину дважды. По номеру уйдёт ровно одна строчка.\n\n«Очистить» работает так же: `cart = []`, потом `renderCart()`.", type: 'theory', tag: 'тема 5 из 5', section: 'Удаление', title: 'Удалить <em>из корзины</em>', lint: { allow: ['cartList', 'cart'] }, lead: 'Сначала массив, потом страница.', minutes: 3,
        code: 'const renderCart = () => {\n  cartList.innerHTML = "";\n  cart.forEach((p, index) => {\n    const li = document.createElement("li");\n    li.textContent = p.name + " ";\n    const del = document.createElement("button");\n    del.textContent = "✕";\n    del.addEventListener("click", () => {\n      cart = cart.filter((item, i) => i !== index);\n      renderCart();\n    });\n    li.append(del);\n    cartList.append(li);\n  });\n};',
        items: [['Номер товара', '`forEach` даёт номер, с нуля.', 'index — номер в массиве'], ['Оставить остальных', '`filter` оставляет всех, кроме него.', 'filter — отбор'], ['Перерисовать', '`li.remove()` мало: render вернёт товар.', 'source of truth — источник правды']],
        notes: 'Спросите: «Почему не li.remove()?» Страница рисуется из cart: товар вернётся при следующем render. Очистить корзину: cart = [] и renderCart().' },
      { self: "Откройте VS Code и напишите сами. Слева данные: перепишите их в script.js. Справа заготовка: вместо ___ впишите своё.\n\nНажмите «Показать решение» и нажмите «✕» у кофе в корзине на слайде: строчка исчезнет.", type: 'try', tag: 'заполните пропуски', section: 'Удаление', title: 'Кнопка <em>«✕»</em>', lead: 'Каким методом отобрать и что вызвать потом?', minutes: 2, lang: 'js', file: 'script.js', zoom: 1.1,
        code: [['script.js', D5]], task: 'По клику «✕» уберите товар из `cart` и перерисуйте корзину.',
        how: H5,
        answer: D5 + '\n' + A5, answerNotes: A5, expect: ['Удалено: Кофе, осталось 2'], act: [['click', '#cart li:nth-child(2) button']],
        page: shop('', ''), base: TRY_CSS, pageOpen: shop('', '') + '<script>' + D5 + '\n' + A5 + '<\/script>',
        lines: [['cart.filter(…)', 'остались все, кроме кофе (номер 1).'], ['cart = …', 'новый массив положили в корзину.'], ['renderCart()', 'корзина нарисована заново: Чай и Какао.']], notes: 'Чтобы листать дальше, щёлкните мимо страницы. Спросите: «Как сделать кнопку „Очистить“?» cart = [] и renderCart().' },
      { id: 'debug', self: "Шесть типичных ошибок мини-проекта. Прочитайте, что хотели и что получилось, и ответьте на вопрос до того, как откроете исправление.", type: 'bugs', tag: 'отладка', section: 'Ошибки', title: 'Почему <em>не так</em>?', lead: 'Сначала причина словами, потом исправление.', minutes: 3, notes: 'Требуйте называть причину словами.' },
      { type: 'type', project: 'Викторина «Угадай фильм по эмодзи»', tag: 'проект урока', section: 'Практика', title: 'Викторина <em>по эмодзи</em>', lead: 'Печатаете код и сразу играете: каждый ответ меняет данные.', minutes: 15, self: 'Нажмите «Собрать проект»: код печатают поверх бледного образца, каждый шаг сразу работает. В конце проект можно скачать и добавить в него свои фильмы.', notes: 'Каждый печатает в своём темпе. На слайде видно, сколько собрал каждый. Ждать всех не нужно: не успели, продолжат дома с того же места. После шага «Кнопки с ответами» спросите: «почему билет открылся сам?» Клик поменял данные, а render нарисовала страницу заново.' },
      { self: "В классе эту практику каждый делает сам, шаг за шагом, а преподаватель помогает. Сделайте так же.\n\nСкачайте ZIP, распакуйте и откройте папку в VS Code, а `index.html` — в браузере. Консоль: F12 → Console. HTML и CSS не трогаем — весь код в `script.js`. «Как:» — заготовка: вместо ___ впишите своё.\n\nШаги 1–3 без кликов. С шага 4 проверяйте так: сохраните файл, обновите страницу (F5) и выполните «Действия» по порядку, начиная с шага 4.", type: 'practice', practice: 'joint', tag: 'каждый сам', section: 'Практика', title: 'Каталог <em>и корзина</em>', lead: 'Решите до шага: что поменять в данных и что перерисовать.', minutes: 28, notes: 'Каждый делает сам по шагам ТЗ, вы ходите по классу и помогаете. Сценарий — teacher/JOINT-GUIDE.md. Шаги 1–3 без кликов, с шага 4: F5 и «Действия» по порядку, начиная с шага 4.' },
      { self: "Проверьте себя: это те же пункты, что были на обложке. Получится сделать каждый без подсказки? Если не уверены, нажмите «К слайду» и вернитесь к теме.\n\nДальше самостоятельная работа. Домашнее задание ждёт в кабинете.", type: 'end', section: 'Итог', minutes: 2, notes: 'Пусть каждый про себя ответит на 5 пунктов. Домашка: рюкзак в поход.' },
      { self: "Весь урок на одном экране. Если какая-то строка непонятна, вернитесь к слайду с этой темой (кнопка «Слайды» внизу справа или клавиша G).", type: 'summary', part: 'concepts', tag: 'шпаргалка', section: 'Итог', title: 'Весь урок <em>на одном экране</em>', lead: 'Сфотографируйте или скачайте: она есть в архиве.', minutes: 1, notes: 'Не читайте вслух: покажите и скажите, что она есть в архиве (SUMMARY.md).' },
      { self: "Дополнительное задание: список «Посмотреть позже». Та же схема на фильмах. Перед каждым шагом спросите себя: где состояние? что вызвать после изменения?\n\nПодсказка «Как:» есть только в шаге 1, дальше пишите сами. С шага 4 проверяйте так: обновите страницу (F5) и выполните «Действия» по порядку, начиная с шага 4.", type: 'practice', practice: 'solo', tag: 'по желанию', section: 'Практика', title: '«Посмотреть <em>позже</em>»', lead: 'Та же схема: фильмы, жанры и свой список без повторов.', minutes: 15, notes: 'Для тех, кто сделал практику урока раньше. Спрашивайте: «где состояние?», «что вызвать после изменения?».' },
    ],

    bugs: [
      { title: 'Корзина пустая', problem: 'Добавили товар, а корзина на странице пустая.', ask: 'Какой шаг забыли после изменения данных?', task: 'Товар появляется в корзине на странице.', got: 'В корзине на странице пусто.', bad: 'let cart = [];\nconst renderCart = () => console.log("В корзине:", cart.length);\nconst addToCart = (p) => {\n  cart.push(p);\n};', good: 'let cart = [];\nconst renderCart = () => console.log("В корзине:", cart.length);\nconst addToCart = (p) => {\n  cart.push(p);\n  renderCart();\n};', why: 'Меняем данные → обязательно перерисовываем. Страница сама не узнает.' },
      { title: 'Всё задвоилось', problem: 'Хотели, чтобы каждый товар был в корзине один раз, а с каждым кликом появляются дубли.', ask: 'Что render забыл сделать в начале?', task: 'В корзине каждый товар по одному разу.', got: 'С каждым кликом появляются дубли.', bad: 'let cart = ["Чай"];\nconst list = document.querySelector("#cart");\nconst renderCart = () => {\n  cart.forEach((name) => {\n    const li = document.createElement("li");\n    li.textContent = name;\n    list.append(li);\n  });\n};', good: 'let cart = ["Чай"];\nconst list = document.querySelector("#cart");\nconst renderCart = () => {\n  list.innerHTML = "";\n  cart.forEach((name) => {\n    const li = document.createElement("li");\n    li.textContent = name;\n    list.append(li);\n  });\n};', why: 'render рисует ВСЁ заново, поэтому сначала очищаем список.' },
      { title: 'Товар вернулся', problem: 'Удалили товар из корзины на странице, а после перерисовки он снова на месте.', ask: 'Где источник правды: на странице или в данных?', task: 'Удалить товар из корзины насовсем.', got: 'После перерисовки товар снова на месте.', bad: 'let cart = ["Чай", "Кофе"];\nconst renderCart = () => console.log(cart.join(", "));\ndocument.querySelector("#cart li").remove();\nrenderCart();', good: 'let cart = ["Чай", "Кофе"];\nconst renderCart = () => console.log(cart.join(", "));\ncart = cart.filter((name, i) => i !== 0);\nrenderCart();', why: 'Источник правды это массив. Удаляем из массива, потом render.' },
      { title: 'Корзина не меняется', problem: 'Хотели убрать товар из корзины, а получили TypeError: Assignment to constant variable.', ask: 'Почему состояние нельзя перезаписать?', task: 'Убрать товар из корзины.', got: 'TypeError: Assignment to constant variable.', bad: 'const cart = ["Чай", "Кофе"];\ncart = cart.filter((name, i) => i !== 0);', good: 'let cart = ["Чай", "Кофе"];\ncart = cart.filter((name, i) => i !== 0);', why: 'Корзину перезаписываем новым массивом, поэтому нужен `let`.' },
      { title: 'Товар не нашёлся', problem: 'Хотели найти товар по кнопке, а find вернул undefined.', ask: 'Какого типа id из dataset и id в данных?', task: 'Найти товар по кнопке.', got: 'undefined.', bad: 'const products = [{ id: 3, name: "Круассан" }];\nconst btn = document.querySelector("[data-id]");\nconsole.log(products.find((p) => p.id === btn.dataset.id));', good: 'const products = [{ id: 3, name: "Круассан" }];\nconst btn = document.querySelector("[data-id]");\nconsole.log(products.find((p) => p.id === Number(btn.dataset.id)));', why: '`dataset` даёт строку, а `id` в данных число. `===` их не сравнит.' },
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
      ['Номер в массиве', 'index', '«индекс»', '(p, index) => …'],
      ['Вычисляемое значение', 'derived value', '«считаем из данных»', 'getTotal()'],
    ],

    summary: [
      ['Данные и состояние', 'data · state', ['Каталог не меняется: `const products`.', 'Корзина и фильтр меняются от кликов: `let`.', 'Пустые блоки страницы находим в начале файла.']],
      ['Каталог', 'render', ['Начинает с `innerHTML = ""`.', '`filter` по категории, `forEach` рисует.', '`makeCard(p)` создаёт и возвращает карточку.']],
      ['Итог', 'accumulator', ['Копилка начинается с числа 0.', '`forEach` прибавляет `p.price`, `return sum`.', 'Итог считают при каждой отрисовке.']],
      ['В корзину', 'event → state → render', ['Кнопку создаём вместе с карточкой.', '`cart.push(p)`, потом `renderCart()`.', 'Обработчик: `() => addToCart(p)`.']],
      ['Удалить', 'filter · index', ['`forEach((p, index) => …)` даёт номер.', '`cart = cart.filter((item, i) => i !== index)`.', 'Очистить: `cart = []`, потом `renderCart()`.']],
      ['Правила', 'rules', ['Изменили массив: вызвали render.', 'Удаляем из данных, а не только со страницы.', '`dataset` даёт строку: `Number()` для id.']],
    ],
    exceptions: [
      'Изменили данные и не вызвали render: страница не поменяется.',
      'render без очистки: элементы задвоятся.',
      '`li.remove()` без изменения массива: товар вернётся при следующем render.',
      '`const cart` нельзя перезаписать через `cart = cart.filter(…)`.',
      '`dataset.id` это строка, `p.id` число: сравнивайте через `Number()`.',
      'Копилка суммы начинается с `0`, а не с `"0"`.',
      '`find` ничего не нашёл → `undefined`, у него нет `.name`.',
      'Первый render в конце файла, после объявления функций.',
      'Обработчик кнопки вешаем при создании карточки.',
      '`addEventListener("click", addToCart(p))` выполнит функцию сразу: нужна стрелка `() => addToCart(p)`.',
      '`cart.filter(…)` без `cart =` ничего не убирает: filter отдаёт новый массив.',
      'Одна функция, одно дело: render рисует, addToCart меняет состояние.',
    ],
  };
})();
