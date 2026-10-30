// ═══════════════════════════════════════════════════════════════
//  React #11 · Домашнее задание · ТЗ: стор магазина
//
//  Запуск: в терминале VS Code один раз «npm install»,
//  потом «npm start» — вывод появится в терминале.
//  Проверка типов: «npm run check» — должно быть 0 ошибок.
//  Шпаргалка — SUMMARY.md.
//
//  Файлы: src/productsSlice.ts, src/cartSlice.ts, src/userSlice.ts,
//  src/store.ts и этот src/main.ts (сценарий).
// ═══════════════════════════════════════════════════════════════


// ── ШАГ 1 · ТОВАРЫ ─────────────────────────────────────────────
// Что: productsSlice.ts — type Product = { id: number; title: string; price: number };
//      initialState — 4 товара: 1 Наушники 2500, 2 Лампа 900, 3 Колонка 3200, 4 Uno 450.
//      Редьюсер priceChanged(state, action: PayloadAction<{ id: number; price: number }>).



// ── ШАГ 2 · КОРЗИНА ХРАНИТ ТОЛЬКО id ───────────────────────────
// Что: cartSlice.ts — type CartLine = { id: number; qty: number };
//      initialState: CartLine[] = []. Редьюсеры added(id), removed(id), cleared().
// Зачем: цена и название уже есть в товарах — не копируем (одна правда).



// ── ШАГ 3 · ПОЛЬЗОВАТЕЛЬ ───────────────────────────────────────
// Что: userSlice.ts — { name: string | null }, loggedIn(name), loggedOut().



// ── ШАГ 4 · СТОР И ТИПЫ ────────────────────────────────────────
// Что: store.ts — configureStore с тремя срезами (products, cart, user).
//      export type RootState = ReturnType<typeof store.getState>;
//      export type AppDispatch = typeof store.dispatch;



// ── ШАГ 5 · РЕАКЦИЯ НА ЧУЖОЕ ДЕЙСТВИЕ (extraReducers) ──────────
// Что: в cartSlice — extraReducers: (builder) => {
//        builder.addCase(loggedOut, () => []);   — вышли → корзина пуста
//      }



// ── ШАГ 6 · СЕЛЕКТОРЫ ──────────────────────────────────────────
// Что: в cartSlice:
//        selectLines(s) — строки корзины с товаром: { title, qty, sum };
//        selectTotal(s) — сумма всех sum;
//        selectCount(s) — сумма qty.



// ── ШАГ 7 · СВОЙ MIDDLEWARE (логгер) ───────────────────────────
// Что: в store.ts:
//        const logger: Middleware = () => (next) => (action) => {
//          if (isAction(action)) console.log("→ " + action.type);
//          return next(action);
//        };
//        configureStore({ reducer: …, middleware: (getDefault) => getDefault().concat(logger) })
// Подсказка: middleware видит КАЖДОЕ действие до редьюсера.



// ── ШАГ 8 · СЦЕНАРИЙ ПОКУПКИ ───────────────────────────────────
// Что: в main.ts: dispatch(loggedIn("Айпери")), added(1), added(1), added(4).
//      Выведите каждую строку «название × qty = sum» и «Итого: N».
// Проверка: → user/loggedIn
//           → cart/added
//           → cart/added
//           → cart/added
//           Наушники × 2 = 5000
//           Uno × 1 = 450
//           Итого: 5450



// ── ШАГ 9 · ЦЕНА ИЗМЕНИЛАСЬ ────────────────────────────────────
// Что: dispatch(priceChanged({ id: 1, price: 2400 })) и снова «Итого».
// Проверка: → products/priceChanged
//           Итого: 5250
// Подсказка: корзину не трогали — итог пересчитался сам.



// ── ШАГ 10 · ВЫХОД ─────────────────────────────────────────────
// Что: dispatch(loggedOut()); console.log("В корзине: " + selectCount(…)).
// Проверка: → user/loggedOut
//           В корзине: 0



// ── ВОПРОСЫ (ответьте письменно здесь, в комментарии) ─────────
// 1) Что такое action, reducer и store — по одному предложению.
// 2) Почему корзина хранит только id товара?
// 3) Зачем нужны селекторы, если можно читать getState() напрямую?
//
// Ответы:
//
