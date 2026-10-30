// Блок 3 (React): практика. Логика состояния (корзина, редьюсер, селекторы) — на чистом JS, выполняется
// в песочнице. Компоненты — режим read: «исправьте код», критерии проверяют текст без комментариев (c.code).

const has = (re) => (c) => re.test(c.code);
const lacks = (re) => (c) => !re.test(c.code);
const both = (...fs) => (c) => fs.every((f) => f(c));

const CART = `const cart = [
  { id: 1, title: 'Чай', price: 50, qty: 2 },
  { id: 2, title: 'Торт', price: 200, qty: 1 },
];`;

export const PRACTICE = [
  {
    id: 'p1-cart', topic: 'r02', level: 4, type: 'code', mode: 'js', minutes: 9,
    title: 'Корзина без мутаций',
    text: 'Функции для состояния корзины в React: каждая возвращает НОВЫЙ массив и не меняет старый. Товар — { id, title, price }, строка корзины — { id, title, price, qty }.',
    starter: `${CART}

// 1. addItem(cart, product) — товар уже есть: qty + 1; нет — добавить с qty: 1
// 2. removeItem(cart, id) — убрать строку
// 3. changeQty(cart, id, delta) — qty + delta; если стало меньше 1 — строку убрать
// 4. cartTotal(cart) — сумма: price × qty
`,
    checks: [
      { id: 'add-new', topic: 'r03', label: 'addItem добавляет новый товар с qty: 1 в конец', run: "(() => { const n = addItem(cart, { id: 3, title: 'Сок', price: 80 }); return n.length === 3 && n[2].id === 3 && n[2].qty === 1; })()" },
      { id: 'add-same', topic: 'r02', label: 'addItem для товара из корзины увеличивает qty (2 → 3), строк не прибавляется', run: "(() => { const n = addItem(cart, { id: 1, title: 'Чай', price: 50 }); return n.length === 2 && n[0].qty === 3; })()" },
      { id: 'remove', topic: 'r03', label: 'removeItem(cart, 2) оставляет только Чай', run: "__same(removeItem(cart, 2).map((x) => x.id), [1])" },
      { id: 'qty', topic: 'r03', label: 'changeQty: +1 и −1 меняют qty, при qty < 1 строка удаляется', run: "changeQty(cart, 2, 1)[1].qty === 2 && changeQty(cart, 1, -1)[0].qty === 1 && __same(changeQty(cart, 2, -1).map((x) => x.id), [1])" },
      { id: 'total', topic: 'r03', label: 'cartTotal(cart) → 300, для пустой корзины — 0', run: 'cartTotal(cart) === 300 && cartTotal([]) === 0' },
      { id: 'immutable', topic: 'r02', label: 'Исходный массив и объекты не меняются — возвращаются новые', run: "typeof addItem === 'function' && (() => { const before = JSON.stringify(cart); const a = addItem(cart, { id: 1, title: 'Чай', price: 50 }); const b = changeQty(cart, 2, 5); removeItem(cart, 1); return JSON.stringify(cart) === before && a !== cart && a[0] !== cart[0] && b !== cart; })()" },
    ],
  },
  {
    id: 'p2-reducer', topic: 'r09', level: 4, type: 'code', mode: 'js', minutes: 9,
    title: 'Редьюсер корзины',
    text: 'Напишите редьюсер в стиле Redux: чистая функция (state, action) → новое состояние. Без createSlice — на обычном JavaScript.',
    starter: `const initialState = { items: [], promo: null };

// cartReducer(state = initialState, action):
//   'cart/added'      payload: { id, title, price } — добавить (или qty + 1, если уже есть)
//   'cart/removed'    payload: id — убрать строку
//   'cart/cleared'    — пустая корзина, промокод тоже сбросить
//   'cart/promoSet'   payload: строка — сохранить промокод
//   любой другой action — вернуть ТОТ ЖЕ объект state
`,
    checks: [
      { id: 'init', topic: 'r09', label: 'Начальное состояние: { items: [], promo: null }', run: "__same(cartReducer(undefined, { type: '@@init' }), { items: [], promo: null })" },
      { id: 'added', topic: 'r09', label: "'cart/added' добавляет товар с qty: 1, повторно — увеличивает qty", run: "(() => { let s = cartReducer(undefined, { type: '@@init' }); const p = { id: 7, title: 'Чай', price: 50 }; s = cartReducer(s, { type: 'cart/added', payload: p }); s = cartReducer(s, { type: 'cart/added', payload: p }); return s.items.length === 1 && s.items[0].qty === 2 && s.items[0].title === 'Чай'; })()" },
      { id: 'removed', topic: 'r09', label: "'cart/removed' убирает строку по id", run: "(() => { const s = { items: [{ id: 1, qty: 1 }, { id: 2, qty: 1 }], promo: null }; return __same(cartReducer(s, { type: 'cart/removed', payload: 1 }).items.map((x) => x.id), [2]); })()" },
      { id: 'cleared', topic: 'r09', label: "'cart/cleared' очищает товары и промокод", run: "__same(cartReducer({ items: [{ id: 1, qty: 1 }], promo: 'SALE' }, { type: 'cart/cleared' }), { items: [], promo: null })" },
      { id: 'promo', topic: 'r09', label: "'cart/promoSet' сохраняет промокод, товары не трогает", run: "(() => { const items = [{ id: 1, qty: 1 }]; const s = cartReducer({ items, promo: null }, { type: 'cart/promoSet', payload: 'SALE10' }); return s.promo === 'SALE10' && s.items === items; })()" },
      { id: 'pure', topic: 'r09', label: 'Чистая функция: старое состояние не меняется; неизвестный action — тот же объект', run: "(() => { const s = { items: [{ id: 1, title: 'a', price: 1, qty: 1 }], promo: null }; const copy = JSON.stringify(s); const n = cartReducer(s, { type: 'cart/added', payload: { id: 1, title: 'a', price: 1 } }); return JSON.stringify(s) === copy && n !== s && cartReducer(s, { type: 'other' }) === s; })()" },
    ],
  },
  {
    id: 'p3-selectors', topic: 'r03', level: 4, type: 'code', mode: 'js', minutes: 8,
    title: 'Фильтры каталога',
    text: 'Селекторы для страницы каталога: что показать по фильтрам и сводка. Это вычисления — в состоянии их не хранят.',
    starter: `const products = [
  { id: 1, title: 'Зелёный чай', category: 'drinks', price: 60, inStock: true },
  { id: 2, title: 'Кофе', category: 'drinks', price: 120, inStock: false },
  { id: 3, title: 'Медовик', category: 'desserts', price: 250, inStock: true },
  { id: 4, title: 'Чизкейк', category: 'desserts', price: 300, inStock: true },
];

// 1. selectVisible(products, filters) — filters: { query, category, onlyInStock }
//    query — без учёта регистра по title ('' — все); category: 'all' или категория; onlyInStock — только в наличии
// 2. selectStats(list) — { count, total, avg }: число, сумма цен, средняя цена (целое; для пустого — 0)
// 3. sortBy(list, field) — НОВЫЙ массив по возрастанию поля ('price' или 'title')
`,
    checks: [
      { id: 'query', topic: 'r03', label: "selectVisible ищет без учёта регистра: query 'ЧАЙ' → Зелёный чай", run: "__same(selectVisible(products, { query: 'ЧАЙ', category: 'all', onlyInStock: false }).map((p) => p.id), [1])" },
      { id: 'category', topic: 'r03', label: "category 'desserts' → Медовик и Чизкейк; 'all' — все", run: "__same(selectVisible(products, { query: '', category: 'desserts', onlyInStock: false }).map((p) => p.id), [3, 4]) && selectVisible(products, { query: '', category: 'all', onlyInStock: false }).length === 4" },
      { id: 'stock', topic: 'r03', label: 'onlyInStock убирает Кофе; фильтры работают вместе', run: "__same(selectVisible(products, { query: '', category: 'drinks', onlyInStock: true }).map((p) => p.id), [1])" },
      { id: 'stats', topic: 'r09', label: 'selectStats → { count: 4, total: 730, avg: 183 }; для пустого — нули', run: "__same(selectStats(products), { count: 4, total: 730, avg: 183 }) && __same(selectStats([]), { count: 0, total: 0, avg: 0 })" },
      { id: 'sort', topic: 'r03', label: "sortBy(products, 'price') — новый массив по возрастанию, исходный не меняется", run: "(() => { const before = products.map((p) => p.id).join(); const s = sortBy(products, 'price'); return s !== products && __same(s.map((p) => p.price), [60, 120, 250, 300]) && products.map((p) => p.id).join() === before && sortBy(products, 'title')[0].title === 'Зелёный чай'; })()" },
    ],
  },
  {
    id: 'p4-list-fix', topic: 'r03', level: 4, type: 'code', mode: 'read', lang: 'jsx', minutes: 9,
    title: 'Исправьте список товаров',
    text: 'В компоненте пять ошибок React. Исправьте код: список с ключами, рабочая кнопка, состояние без мутаций, счётчик из корзины.',
    starter: `import { useState } from 'react';

export default function ProductList({ products }) {
  const [cart, setCart] = useState([]);
  const [count, setCount] = useState(0);

  function add(product) {
    cart.push(product);
    setCart(cart);
    setCount(count + 1);
  }

  return (
    <ul>
      {products.map((p) => (
        <li>
          {p.title} — {p.price} сом
          <button onClick={add(p)}>В корзину</button>
        </li>
      ))}
      <p>В корзине: {count}</p>
    </ul>
  );
}
`,
    checks: [
      { id: 'key', topic: 'r03', label: 'У каждого <li> есть key={p.id}', test: has(/<li[^>]*\bkey=\{\s*p\.id\s*\}/) },
      { id: 'onclick', topic: 'r02', label: 'onClick получает функцию: onClick={() => add(p)}, а не вызов add(p)', test: both(has(/onClick=\{\s*\(\s*\)\s*=>\s*add\(\s*p\s*\)\s*\}/), lacks(/onClick=\{\s*add\(/)) },
      { id: 'no-push', topic: 'r02', label: 'Без мутации: cart.push убран, setCart получает новый массив [...cart, product]', test: both(lacks(/cart\.push\(/), has(/setCart\(\s*(?:\(?\s*(\w+)\s*\)?\s*=>\s*)?\[\s*\.\.\.\s*\w+\s*,\s*product\s*\]\s*\)/)) },
      { id: 'count', topic: 'r03', label: 'Счётчик не дублирует корзину: показывается cart.length, лишний useState(0) убран', test: both(has(/\{\s*cart\.length\s*\}/), lacks(/useState\(\s*0\s*\)/)) },
      { id: 'markup', topic: 'r01', label: 'Абзац «В корзине» вынесен из <ul> (внутри списка — только <li>), один корневой элемент', test: (c) => { const i = c.code.indexOf('</ul>'); const p = c.code.indexOf('В корзине'); return i > -1 && p > i && /return\s*\(\s*<(?:>|div|section)/.test(c.code); } },
    ],
  },
  {
    id: 'p5-effect-fix', topic: 'r04', level: 4, type: 'code', mode: 'read', lang: 'jsx', minutes: 10,
    title: 'Исправьте загрузку товара',
    text: 'Страница товара грузит данные с ошибками: бесконечные запросы, падение на первом рендере, нет обработки ошибок. Исправьте.',
    starter: `import { useEffect, useState } from 'react';

export default function ProductPage({ id }) {
  const [product, setProduct] = useState(null);

  useEffect(async () => {
    const r = await fetch(\`/api/products/\${id}\`);
    const data = await r.json();
    setProduct(data);
  });

  return (
    <article>
      <h1>{product.title}</h1>
      <p>{product.price} сом</p>
    </article>
  );
}
`,
    checks: [
      { id: 'deps', topic: 'r04', label: 'У эффекта массив зависимостей [id] — запрос при открытии и при смене id', test: has(/\}\s*,\s*\[\s*id\s*\]\s*\)/) },
      { id: 'not-async', topic: 'r04', label: 'Функция эффекта не async: async-функция объявлена внутри и вызвана', test: both(lacks(/useEffect\(\s*async/), has(/useEffect\(\s*\(\s*\)\s*=>\s*\{[\s\S]*async\s+(?:function\s+\w+|\(\s*\)\s*=>)/)) },
      { id: 'ok', topic: 'r04', label: 'Проверка r.ok: при ошибке сервера — throw или состояние ошибки', test: has(/!\s*r\.ok|r\.ok\s*===?\s*false/) },
      { id: 'states', topic: 'r04', label: 'Есть состояния загрузки и ошибки (useState для loading/error) и try/catch или .catch', test: both(has(/useState\([^)]*\)[\s\S]*useState\([^)]*\)[\s\S]*useState\(/), has(/catch\s*[({]/), has(/\b(loading|isLoading|status)\b/), has(/\berror\b/)) },
      { id: 'guard', topic: 'r04', label: 'Первый рендер без падения: пока product нет — «Загрузка…» (if (!product) return …)', test: has(/if\s*\(\s*!\s*product\s*\)\s*return|product\s*\?\s*\.|product\s*&&/) },
    ],
  },
  {
    id: 'p6-form-fix', topic: 'r05', level: 4, type: 'code', mode: 'read', lang: 'jsx', minutes: 9,
    title: 'Исправьте форму добавления',
    text: 'Форма добавления товара: поля не печатают, страница перезагружается, цена уходит строкой, форма не очищается. Исправьте.',
    starter: `import { useState } from 'react';

export default function AddProduct({ onAdd }) {
  const [form, setForm] = useState({ title: '', price: '' });

  function handleChange(e) {
    form[e.target.name] = e.target.value;
    setForm(form);
  }

  function handleSubmit() {
    onAdd(form);
  }

  return (
    <form onSubmit={handleSubmit}>
      <input name="title" value={form.title} />
      <input name="price" type="number" onChange={handleChange} />
      <button>Добавить</button>
    </form>
  );
}
`,
    checks: [
      { id: 'change', topic: 'r05', label: 'handleChange создаёт новый объект: { ...form, [e.target.name]: e.target.value }', test: both(lacks(/form\[\s*e\.target\.name\s*\]\s*=/), has(/\.\.\.\s*(form|prev|f|p)\s*,\s*\[\s*e\.target\.name\s*\]\s*:\s*e\.target\.value/)) },
      { id: 'controlled', topic: 'r05', label: 'Оба поля управляемые: value={form.…} и onChange={handleChange}', test: (c) => { const inputs = c.code.match(/<input[^>]*>/g) || []; return inputs.length >= 2 && inputs.every((i) => /value=\{\s*form\.\w+\s*\}/.test(i) && /onChange=\{\s*handleChange\s*\}/.test(i)); } },
      { id: 'prevent', topic: 'r05', label: 'handleSubmit(e) вызывает e.preventDefault()', test: has(/function\s+handleSubmit\s*\(\s*(\w+)\s*\)\s*\{[\s\S]*\1\.preventDefault\(\)|handleSubmit\s*=\s*\(\s*(\w+)\s*\)\s*=>\s*\{[\s\S]*\2\.preventDefault\(\)/) },
      { id: 'number', topic: 'r05', label: 'Цена передаётся числом: price: Number(form.price)', test: has(/price\s*:\s*(Number|parseFloat|parseInt)\(\s*form\.price/) },
      { id: 'reset', topic: 'r05', label: "После добавления форма очищается: setForm({ title: '', price: '' })", test: has(/setForm\(\s*\{\s*title\s*:\s*(''|"")\s*,\s*price\s*:\s*(''|"")\s*\}\s*\)/) },
      { id: 'empty', topic: 'r05', label: 'Пустое название не отправляется: проверка и return', test: has(/if\s*\(\s*!\s*form\.title(\.trim\(\))?\s*\)\s*(\{[^}]*)?return|if\s*\(\s*form\.title(\.trim\(\))?\s*===?\s*(''|"")\s*\)\s*(\{[^}]*)?return/) },
    ],
  },
];
