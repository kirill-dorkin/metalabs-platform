// Блок 2: практика (часть 4). Код ученика выполняется в песочнице (engine/sandbox).
// Критерий { run } — выражение после кода ученика, { test } — проверка текста кода на сервере.
// Помощники в run: __$ __$$ __text __click __type __submit __same __plain (см. sandbox/prelude.js).

const typed = (re) => (c) => re.test(c.code); // без комментариев: в них подписи уже написаны
const body = (raw, re) => (raw.match(re) || [])[1] || '';

const ORDER = `const order = [
  { name: 'Лагман', price: 350, qty: 2 },
  { name: 'Чай', price: 60, qty: 3 },
  { name: 'Самса', price: 90, qty: 1 },
];`;

const STUDENTS = `const students = [
  { name: 'Айжан', grades: [5, 4, 5] },
  { name: 'Бекзат', grades: [3, 3, 4] },
  { name: 'Нурлан', grades: [2, 3, 2] },
];`;

export const PRACTICE = [
  {
    id: 'p1-receipt', topic: 'j04', level: 4, type: 'code', mode: 'js', minutes: 7,
    title: 'Чек в кафе',
    text: 'Напишите функции для чека. Позиция заказа — объект { name, price, qty }. Массив order уже есть.',
    starter: `${ORDER}

// 1. lineTotal(item) — сумма позиции: цена × количество
// 2. orderTotal(items) — сумма всего заказа (для пустого массива — 0)
// 3. withService(sum, percent = 10) — сумма с обслуживанием, округлённая до целого
// 4. receiptLine(item) — строка «Лагман × 2 = 700 сом»
`,
    checks: [
      { id: 'line', topic: 'j04', label: 'lineTotal(item) возвращает цену × количество', run: "lineTotal({ name: 'x', price: 350, qty: 2 }) === 700 && lineTotal({ name: 'y', price: 60, qty: 0 }) === 0" },
      { id: 'total', topic: 'j08', label: 'orderTotal(order) возвращает 970, для пустого массива — 0', run: "orderTotal(order) === 970 && orderTotal([]) === 0 && orderTotal([{ name: 'a', price: 5, qty: 4 }]) === 20" },
      { id: 'service', topic: 'j04', label: 'withService(970) → 1067, withService(1000, 15) → 1150; результат — целое число', run: 'withService(970) === 1067 && withService(1000, 15) === 1150 && withService(999) === 1099' },
      { id: 'text', topic: 'j05', label: 'receiptLine(item) → «Лагман × 2 = 700 сом» (шаблонная строка)', run: "__plain(receiptLine(order[0])) === __plain('Лагман × 2 = 700 сом') && __plain(receiptLine({ name: 'Чай', price: 60, qty: 3 })) === __plain('Чай × 3 = 180 сом')" },
      { id: 'pure', topic: 'j08', label: 'Функции не меняют массив order', run: "typeof orderTotal === 'function' && typeof receiptLine === 'function' && (() => { const before = JSON.stringify(order); orderTotal(order); order.forEach(receiptLine); return JSON.stringify(order) === before; })()" },
    ],
  },
  {
    id: 'p2-grades', topic: 'j08', level: 4, type: 'code', mode: 'js', minutes: 9,
    title: 'Журнал оценок',
    text: 'Посчитайте успеваемость группы методами массивов. Массив students уже есть.',
    starter: `${STUDENTS}

// 1. average(grades) — средний балл, округлённый до десятых (число): [5, 4, 5] → 4.7
// 2. best(list) — имя ученика с лучшим средним
// 3. failing(list) — массив имён, у кого средний ниже 3
// 4. withAverage(list) — НОВЫЙ массив объектов { name, avg }; исходный не меняется
`,
    checks: [
      { id: 'avg', topic: 'j08', label: 'average([5, 4, 5]) → 4.7, average([3, 4]) → 3.5', run: 'average([5, 4, 5]) === 4.7 && average([3, 4]) === 3.5 && average([2]) === 2' },
      { id: 'best', topic: 'j08', label: 'best(students) → «Айжан»', run: "best(students) === 'Айжан' && best([{ name: 'A', grades: [3] }, { name: 'B', grades: [4] }]) === 'B'" },
      { id: 'failing', topic: 'j08', label: 'failing(students) → ["Нурлан"], для пустого списка — []', run: "__same(failing(students), ['Нурлан']) && __same(failing([]), [])" },
      { id: 'with-avg', topic: 'j07', label: 'withAverage(students) → [{ name: "Айжан", avg: 4.7 }, …]', run: "withAverage(students).map((s) => s.name + ':' + s.avg).join() === 'Айжан:4.7,Бекзат:3.3,Нурлан:2.3'" },
      { id: 'pure', topic: 'j08', label: 'Исходный массив students не меняется', run: "typeof withAverage === 'function' && (() => { const b = JSON.stringify(students); withAverage(students); best(students); failing(students); return JSON.stringify(students) === b && withAverage(students) !== students; })()" },
      { id: 'methods', topic: 'j08', label: 'Используются map / filter / reduce, а не цикл for', test: (c) => /\.(map|filter|reduce)\(/.test(c.code) && !/\b(for|while)\s*\(/.test(c.code) },
    ],
  },
  {
    id: 'p3-counter', topic: 'j10', level: 4, type: 'code', mode: 'js', minutes: 8,
    title: 'Карточка: количество и избранное',
    text: 'Оживите карточку товара. Цена — 3500 сом. HTML готов, пишите только JavaScript.',
    page: `<div class="product">
  <h3 class="title">Наушники</h3>
  <button class="fav" type="button">♡</button>
  <div class="qty">
    <button class="minus" type="button">−</button>
    <span class="count">1</span>
    <button class="plus" type="button">+</button>
  </div>
  <p class="total">3500 сом</p>
</div>`,
    starter: `const PRICE = 3500;

// Найдите элементы и повесьте обработчики:
// «+» — количество +1, «−» — −1, но не меньше 1; сумма в .total — «10500 сом»
// ♡ — переключает класс active и текст: в избранном «♥», иначе «♡»
`,
    checks: [
      { id: 'plus', topic: 'j10', label: '«+» увеличивает количество: после двух нажатий — 3', run: "(() => { __click('.plus'); __click('.plus'); return __text('.count') === '3'; })()" },
      { id: 'total', topic: 'j09', label: 'Сумма пересчитывается: количество × 3500, «10500 сом»', run: "(() => { const n = Number(__text('.count')); return n >= 2 && __text('.total') === n * 3500 + ' сом'; })()" },
      { id: 'minus', topic: 'j10', label: '«−» уменьшает, но не ниже 1 (и сумма — «3500 сом»)', run: "(() => { __click('.plus'); __click('.plus'); const n = Number(__text('.count')); __click('.minus'); if (Number(__text('.count')) !== n - 1) return false; for (let i = 0; i < 8; i++) __click('.minus'); return __text('.count') === '1' && __text('.total') === '3500 сом'; })()" },
      { id: 'fav-class', topic: 'j09', label: '♡ переключает класс active (повторный клик снимает)', run: "(() => { __click('.fav'); const on = __$('.fav').classList.contains('active'); __click('.fav'); return on && !__$('.fav').classList.contains('active'); })()" },
      { id: 'fav-text', topic: 'j09', label: 'В избранном текст кнопки «♥», без — «♡»', run: "(() => { __click('.fav'); const a = __text('.fav'); __click('.fav'); return a === '♥' && __text('.fav') === '♡'; })()" },
      { id: 'listener', topic: 'j10', label: "Обработчики назначены через addEventListener('click', …)", test: (c) => /addEventListener\(\s*['"]click['"]/.test(c.raw) },
    ],
  },
  {
    id: 'p4-order-form', topic: 'j10', level: 4, type: 'code', mode: 'js', minutes: 10,
    title: 'Форма заказа с проверкой',
    text: 'Обработайте отправку формы: проверка, добавление заказа в список, очистка. HTML готов.',
    page: `<form class="order">
  <input name="name" placeholder="Имя">
  <input name="qty" type="number" value="1">
  <button type="submit">Заказать</button>
  <p class="error"></p>
</form>
<ul class="orders"></ul>`,
    starter: `const form = document.querySelector('.order');

// По submit:
// — страница не перезагружается
// — пустое имя или количество меньше 1 → текст ошибки в .error, заказ не добавляется
// — иначе: в .orders новый li «Айжан × 2», ошибка стирается, форма очищается
`,
    checks: [
      { id: 'prevent', topic: 'j10', label: 'Отправка не перезагружает страницу (preventDefault)', run: "(() => { const ev = new Event('submit'); __$('.order').dispatchEvent(ev); return ev.defaultPrevented; })()" },
      { id: 'empty', topic: 'j10', label: 'Пустое имя → текст в .error, заказ не добавляется', run: "(() => { __type('[name=name]', '   '); __submit('.order'); return __text('.error') !== '' && __$$('.orders li').length === 0; })()" },
      { id: 'add', topic: 'j11', label: 'Заказ добавляется в список строкой «Айжан × 2»', run: "(() => { __type('[name=name]', 'Айжан'); __type('[name=qty]', '2'); __submit('.order'); const li = __$$('.orders li'); return li.length === 1 && __plain(li[0].textContent) === __plain('Айжан × 2'); })()" },
      { id: 'clear', topic: 'j10', label: 'После успешного заказа ошибка стёрта, поле имени пустое', run: "(() => { __type('[name=name]', ''); __submit('.order'); __type('[name=name]', 'Бекзат'); __type('[name=qty]', '1'); __submit('.order'); return __text('.error') === '' && __$('[name=name]').value === '' && __$$('.orders li').length >= 2; })()" },
      { id: 'qty', topic: 'j10', label: 'Количество меньше 1 → ошибка, заказ не добавляется', run: "(() => { const n = __$$('.orders li').length; __type('[name=name]', 'Нурлан'); __type('[name=qty]', '0'); __submit('.order'); return __text('.error') !== '' && __$$('.orders li').length === n; })()" },
      { id: 'create', topic: 'j11', label: "Строка заказа создаётся через createElement('li') и textContent", test: (c) => /createElement\(\s*['"]li['"]\s*\)/.test(c.raw) && /\.textContent\s*=/.test(c.raw) },
    ],
  },
  {
    id: 'p5-catalog', topic: 'j13', level: 4, type: 'code', mode: 'js', minutes: 10,
    title: 'Каталог с сервера',
    text: 'Загрузите товары с сервера и покажите те, что есть в наличии. Сервер: GET /api/products → [{ id, title, price, inStock }].',
    page: `<p class="status"></p>
<ul class="catalog"></ul>`,
    fetch: {
      '/api/products': [
        { id: 1, title: 'Чай', price: 50, inStock: true },
        { id: 2, title: 'Кофе', price: 120, inStock: false },
        { id: 3, title: 'Торт', price: 200, inStock: true },
      ],
      '/api/broken': { __status: 500, data: { error: 'fail' } },
    },
    starter: `// 1. async getProducts(url) — fetch + проверка res.ok (иначе throw) + res.json()
// 2. inStock(products) — только товары в наличии
// 3. async showCatalog(url) — пока грузится, в .status «Загрузка…»;
//    успех: .status пустой, в .catalog по li «Чай — 50 сом» на каждый товар в наличии (без повторов при повторном вызове);
//    ошибка: в .status «Не удалось загрузить»
// 4. При запуске: showCatalog('/api/products')
`,
    checks: [
      { id: 'get', topic: 'j13', label: 'getProducts(url) возвращает массив товаров с сервера', run: "getProducts('/api/products').then((x) => Array.isArray(x) && x.length === 3)" },
      { id: 'ok', topic: 'j13', label: 'Ответ с ошибкой (res.ok = false) — getProducts выбрасывает ошибку', run: "getProducts('/api/broken').then(() => false, () => true)" },
      { id: 'filter', topic: 'j08', label: 'inStock(products) оставляет только товары в наличии', run: "__same(inStock([{ title: 'a', inStock: true }, { title: 'b', inStock: false }]).map((p) => p.title), ['a'])" },
      { id: 'render', topic: 'j11', label: 'При запуске в .catalog — 2 строки, первая «Чай — 50 сом»', run: "__$$('.catalog li').length === 2 && __plain(__$$('.catalog li')[0].textContent) === __plain('Чай — 50 сом')" },
      { id: 'error', topic: 'j13', label: 'Ошибка сервера → в .status «Не удалось загрузить»', run: "showCatalog('/api/broken').then(() => __text('.status') === 'Не удалось загрузить')" },
      { id: 'rerender', topic: 'j11', label: 'Повторная загрузка: .status пустой, строк снова 2 (без повторов)', run: "showCatalog('/api/products').then(() => __text('.status') === '' && __$$('.catalog li').length === 2)" },
    ],
  },
  {
    id: 'p6-orders-ts', topic: 'ts2', level: 4, type: 'code', mode: 'ts', minutes: 10,
    title: 'Заказы на TypeScript',
    text: 'Опишите типы заказа и напишите типизированные функции и класс. Код проверяется и по поведению, и по типам в записи.',
    starter: `// 1. type OrderStatus — одна из строк: 'new' | 'paid' | 'shipped' | 'cancelled'
// 2. interface Order: id — число только для чтения, customer — строка, total — число,
//    status — OrderStatus, comment — необязательная строка
// 3. nextStatus(status: OrderStatus): OrderStatus — new → paid → shipped; shipped и cancelled не меняются
// 4. sumByStatus(orders: Order[], status: OrderStatus): number — сумма total заказов с этим статусом
// 5. class OrderBook: приватный список заказов, add(order), count(), paidTotal()

const orders: Order[] = [
  { id: 1, customer: 'Айжан', total: 1200, status: 'paid' },
  { id: 2, customer: 'Бекзат', total: 800, status: 'new' },
  { id: 3, customer: 'Нурлан', total: 500, status: 'paid', comment: 'без лука' },
];
`,
    checks: [
      { id: 'union', topic: 'ts2', label: "type OrderStatus — объединение 'new' | 'paid' | 'shipped' | 'cancelled'", test: (c) => { const u = body(c.raw, /type\s+OrderStatus\s*=([^;]+)/); return ['new', 'paid', 'shipped', 'cancelled'].every((s) => new RegExp(`['"]${s}['"]`).test(u)); } },
      { id: 'interface', topic: 'ts1', label: 'interface Order: readonly id: number, status: OrderStatus, comment?: string', test: (c) => { const b = body(c.raw, /interface\s+Order\s*\{([^}]*)\}/); return /readonly\s+id\s*:\s*number/.test(b) && /status\s*:\s*OrderStatus/.test(b) && /comment\s*\?\s*:\s*string/.test(b) && /total\s*:\s*number/.test(b); } },
      { id: 'next', topic: 'ts2', label: 'nextStatus: new → paid → shipped, shipped и cancelled не меняются', run: "nextStatus('new') === 'paid' && nextStatus('paid') === 'shipped' && nextStatus('shipped') === 'shipped' && nextStatus('cancelled') === 'cancelled'" },
      { id: 'sum', topic: 'ts2', label: "sumByStatus(orders, 'paid') → 1700, для 'shipped' — 0", run: "sumByStatus(orders, 'paid') === 1700 && sumByStatus(orders, 'shipped') === 0" },
      { id: 'signatures', topic: 'ts2', label: 'Параметры и результат функций типизированы (OrderStatus, Order[], number)', test: (c) => typed(/nextStatus\s*(?::\s*)?=?\s*(?:function\s*)?\(\s*\w+\s*:\s*OrderStatus\s*,?\s*\)\s*(?::|=>)\s*OrderStatus/)(c) && typed(/sumByStatus\s*(?::\s*)?=?\s*(?:function\s*)?\(\s*\w+\s*:\s*(?:readonly\s+)?(?:Order\[\]|Array<Order>)\s*,\s*\w+\s*:\s*OrderStatus\s*,?\s*\)\s*(?::|=>)\s*number/)(c) },
      { id: 'class', topic: 'ts3', label: 'class OrderBook: add(order), count() → 3, paidTotal() → 1700', run: '(() => { const b = new OrderBook(); orders.forEach((o) => b.add(o)); return b.count() === 3 && b.paidTotal() === 1700; })()' },
      { id: 'private', topic: 'ts3', label: 'Список заказов в классе объявлен как private', test: (c) => /class\s+OrderBook[\s\S]*private\s+(readonly\s+)?\w+\s*(:\s*(Order\[\]|Array<Order>)|=\s*\[\]\s*as\s*Order\[\])/.test(c.code) },
    ],
  },
];
