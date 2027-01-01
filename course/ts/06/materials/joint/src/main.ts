// ═══════════════════════════════════════════════════════════════
//  TypeScript #6 · Практика · ТЗ: каталог на TypeScript
//
//  Запуск: в терминале VS Code один раз «npm install»,
//  потом «npm run dev» и откройте адрес из терминала
//  (обычно http://localhost:5173). Консоль: F12 → Console.
//  Проверка типов: «npm run check» — должно быть 0 ошибок.
//  Данные — public/products.json, загружаем fetch("/products.json").
//  В классе шаги 1–4. Шаги 5–8 кто успел, остальные дома по желанию.
// ═══════════════════════════════════════════════════════════════


// ── ШАГ 1 · ЭЛЕМЕНТЫ (новое: querySelector<T> и null) ──────────
// Что: function $<T extends Element>(selector: string): T —
//      querySelector<T>(selector); если null — throw new Error
//      («Нет элемента …»), иначе вернуть элемент (уже без null!).
//      Найти: catalog = $<HTMLDivElement>("#catalog"), а также
//      cartList — #cart (HTMLUListElement; имя cart займёт
//      массив на шаге 5), #total (HTMLParagraphElement),
//      #search (HTMLFormElement), #query (HTMLInputElement),
//      #clear (HTMLButtonElement). Вывести id каталога.
// Проверка: catalog



// ── ШАГ 2 · ЗАГРУЗКА (новое: Promise<T>) ───────────────────────
// Что: в types.ts — export interface Product (id, title, price, category).
//      async function loadProducts(): Promise<Product[]> — fetch,
//      проверка res.ok, res.json(). Дальше весь код — внутри
//      async function init() { … }, вызов init() — в конце файла.
//      В init: products = await loadProducts(), вывести длину.
// Проверка: 4



// ── ШАГ 3 · КАРТОЧКИ ───────────────────────────────────────────
// Что: function render(list: Product[]): void — очистить каталог,
//      на каждый товар article.card: h3 название, p «цена сом»,
//      button «В корзину». В init — render(products) и вывести,
//      сколько .card на странице.
// Проверка: 4



// ── ШАГ 4 · ОШИБКА ЗАГРУЗКИ (дженерик) ─────────────────────────
// Что: async function loadJSON<T>(url: string): Promise<T> — то же,
//      но для любых данных. В init: try — loadJSON<string[]>(
//      "/categories.json") (такого файла нет), catch —
//      «Ошибка: текст ошибки». В catch (e) тип e — unknown:
//      сначала if (e instanceof Error), потом e.message.
// Проверка: Ошибка: HTTP 404



// ── ШАГ 5 · В КОРЗИНУ (новое: события с типами) ────────────────
// Что: let cart: Product[] = []. Кнопке «В корзину» — click
//      (e: MouseEvent) → addToCart(p): новый массив, renderCart(),
//      вывести «+ название → текст #total».
//      renderCart: li «название — цена» + button «✕», в #total —
//      «Итого: N сом».
// Действие: «В корзину» у Uno, потом у Дюна.
// Проверка: + Uno → Итого: 450 сом
//           + Дюна → Итого: 1350 сом



// ── ШАГ 6 · УБРАТЬ ─────────────────────────────────────────────
// Что: «✕» в корзине — убрать товар по id (filter), renderCart(),
//      вывести «− название → текст #total».
// Действие: уберите Uno.
// Проверка: − Uno → Итого: 900 сом



// ── ШАГ 7 · ПОИСК (новое: SubmitEvent) ─────────────────────────
// Что: submit формы (e: SubmitEvent) — preventDefault, отобрать
//      товары, где название содержит текст поиска (без учёта
//      регистра), render, вывести «Найдено: N».
// Действие: введите «ш» и нажмите «Найти».
// Проверка: Найдено: 1



// ── ШАГ 8 · ОЧИСТИТЬ ───────────────────────────────────────────
// Что: #clear — cart = [], renderCart(), вывести «Корзина пуста».
// Действие: нажмите «Очистить».
// Проверка: Корзина пуста
