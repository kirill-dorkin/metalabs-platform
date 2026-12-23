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



// ── ШАГ 3 · КОРЗИНА (новое: private и геттер get) ──────────────
// Что: class Cart — private items: Product[] = []; метод
//      add(p: Product): void и геттер get count(): number.
//      coffee = new Product(2, "Кофе", 250). Добавить оба,
//      вывести cart.count (без скобок).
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



// ── ШАГ 6 · ЛОГГЕР (новое: interface + implements) ─────────────
// Что: interface Logger { log(message: string): void }.
//      class ConsoleLogger implements Logger — печатает «[LOG] сообщение».
//      Вызвать new ConsoleLogger().log("Корзина готова").
// Проверка: [LOG] Корзина готова



// ── ШАГ 7 · СЕРВИС ЗАКАЗА (новое: помощник через конструктор) ──
// Что: class OrderService — constructor(private logger: Logger) {}.
//      checkout(total: number): void — пишет в логгер «Заказ на N сом».
//      new OrderService(new ConsoleLogger()).checkout(cart.total()).
// Проверка: [LOG] Заказ на 250 сом



// ── ШАГ 8 · ДРУГОЙ ЛОГГЕР ──────────────────────────────────────
// Что: class MemoryLogger implements Logger — публичный массив
//      messages: string[] = [], log кладёт сообщение в массив.
//      const memory = new MemoryLogger(); new OrderService(memory)
//      .checkout(cart.total()) — OrderService не меняли!
//      Вывести количество сообщений и первое сообщение.
// Проверка: 1 Заказ на 250 сом
