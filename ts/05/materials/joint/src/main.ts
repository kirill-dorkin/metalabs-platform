// ═══════════════════════════════════════════════════════════════
//  TypeScript #5 · Практика вместе · ТЗ: корзина-класс
//
//  Запуск: в терминале VS Code один раз «npm install»,
//  потом «npm start» — вывод появится в терминале.
//  Проверка типов: «npm run check» — должно быть 0 ошибок.
//  Красное подчёркивание в редакторе — наведите мышь и прочтите.
//  Классы не «поднимаются»: сначала объявляем класс, потом new.
// ═══════════════════════════════════════════════════════════════


// ── ШАГ 1 · ТОВАР (новое: class, constructor, new) ─────────────
// Что: class Product — поля id, title, price; конструктор их заполняет.
//      const tea = new Product(1, "Чай", 180). Вывести название и цену.
// Проверка: Чай 180



// ── ШАГ 2 · СКИДКА (новое: метод и this) ───────────────────────
// Что: метод priceWith(discount: number): number — цена минус процент.
//      Вывести tea.priceWith(10).
// Проверка: 162



// ── ШАГ 3 · КОРЗИНА (новое: private) ───────────────────────────
// Что: class Cart — private items: Product[] = []; методы
//      add(p: Product): void и count(): number.
//      coffee = new Product(2, "Кофе", 250). Добавить оба, вывести count().
//      Попробуйте cart.items — прочитайте ошибку и удалите строку.
// Редактор: Property 'items' is private and only accessible within class 'Cart'.
// Проверка: 2



// ── ШАГ 4 · ИТОГ ───────────────────────────────────────────────
// Что: метод total(): number — сумма цен (reduce).
// Проверка: 430



// ── ШАГ 5 · УДАЛИТЬ ────────────────────────────────────────────
// Что: метод remove(id: number): void (filter). Удалить чай,
//      вывести total().
// Проверка: 250



// ── ШАГ 6 · ХРАНИЛИЩЕ (новое: interface + implements) ──────────
// Что: interface CartStorage { save(items: Product[]): void; load(): Product[] }.
//      class MemoryStorage implements CartStorage — хранит копию массива.
//      Сохранить [tea, coffee], вывести длину load().
// Проверка: 2



// ── ШАГ 7 · ДВЕ КОРЗИНЫ, ОДНО ХРАНИЛИЩЕ (новое: DI) ────────────
// Что: class StoredCart — constructor(private storage: CartStorage) {}.
//      add(p) — load, добавить, save. count() — длина load().
//      const shared = new MemoryStorage(). Две корзины на shared:
//      в первую добавить чай, у второй вывести count().
// Проверка: 1



// ── ШАГ 8 · ДРУГОЕ ХРАНИЛИЩЕ ───────────────────────────────────
// Что: class ConsoleStorage implements CartStorage — хранит массив и
//      при save печатает «Сохранено: N». new StoredCart(new
//      ConsoleStorage()).add(coffee) — StoredCart не меняли!
// Проверка: Сохранено: 1
