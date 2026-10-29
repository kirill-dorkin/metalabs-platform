// ═══════════════════════════════════════════════════════════════
//  React #11 · Практика вместе · ТЗ: стор кофейни
//
//  Запуск: в терминале VS Code один раз «npm install»,
//  потом «npm start» — вывод появится в терминале.
//  Проверка типов: «npm run check» — должно быть 0 ошибок.
//  Красное подчёркивание в редакторе — наведите мышь и прочтите.
//
//  Сегодня без React: только стор. Три файла —
//  src/cartSlice.ts (срез), src/store.ts (стор), src/main.ts (этот — запуск).
// ═══════════════════════════════════════════════════════════════


// ── ШАГ 1 · СОСТОЯНИЕ (cartSlice.ts) ───────────────────────────
// Что: в src/cartSlice.ts:
//        export type Drink = { id: number; title: string; price: number };
//        type CartItem = Drink & { qty: number };
//        type CartState = { items: CartItem[]; promo: string | null };
//        const initialState: CartState = { items: [], promo: null };



// ── ШАГ 2 · СРЕЗ (новое: createSlice) ──────────────────────────
// Что: const cartSlice = createSlice({ name: "cart", initialState, reducers: {
//        add(state, action: PayloadAction<Drink>) {
//          const item = state.items.find((i) => i.id === action.payload.id);
//          if (item) item.qty += 1;
//          else state.items.push({ ...action.payload, qty: 1 });
//        },
//      } });
//      export const { add } = cartSlice.actions;
//      export default cartSlice.reducer;
// Подсказка: «мутировать» state здесь можно — Redux Toolkit (Immer)
//            сам сделает новую копию.



// ── ШАГ 3 · СТОР (store.ts) ────────────────────────────────────
// Что: в src/store.ts:
//        export const store = configureStore({ reducer: { cart: cartReducer } });
//        export type RootState = ReturnType<typeof store.getState>;
//      В main.ts: import { store } from "./store";
//      console.log(JSON.stringify(store.getState()));
// Проверка: {"cart":{"items":[],"promo":null}}



// ── ШАГ 4 · ДЕЙСТВИЕ — ЭТО ОБЪЕКТ ──────────────────────────────
// Что: const latte = { id: 1, title: "Латте", price: 250 };
//      const raf = { id: 2, title: "Раф", price: 280 };
//      console.log(JSON.stringify(add(latte)));   — НЕ отправляем, просто смотрим
// Проверка: {"type":"cart/add","payload":{"id":1,"title":"Латте","price":250}}



// ── ШАГ 5 · ПОДПИСКА ───────────────────────────────────────────
// Что: store.subscribe(() => {
//        const n = store.getState().cart.items.reduce((s, i) => s + i.qty, 0);
//        console.log("Подписчик: в корзине " + n);
//      });
// Подсказка: подписчик вызывается после КАЖДОГО dispatch. Позже его роль
//            возьмёт React (useSelector).



// ── ШАГ 6 · ОТПРАВИТЬ ДЕЙСТВИЯ (dispatch) ──────────────────────
// Что: store.dispatch(add(latte)); store.dispatch(add(latte)); store.dispatch(add(raf));
// Проверка: Подписчик: в корзине 1
//           Подписчик: в корзине 2
//           Подписчик: в корзине 3



// ── ШАГ 7 · УДАЛИТЬ И ПРОМОКОД ─────────────────────────────────
// Что: в срезе ещё два редьюсера:
//        remove(state, action: PayloadAction<number>) — убрать по id (filter);
//        applyPromo(state, action: PayloadAction<string>) — state.promo = …
//      dispatch(remove(2)); dispatch(applyPromo("KOFE10"));
// Проверка: Подписчик: в корзине 2
//           Подписчик: в корзине 2



// ── ШАГ 8 · СЕЛЕКТОРЫ ──────────────────────────────────────────
// Что: в cartSlice.ts — функции, которые ЧИТАЮТ стор:
//        export const selectCount = (s: RootState) => …сумма qty;
//        export const selectTotal = (s: RootState) => сумма × (промокод KOFE10 → 0.9);
//      console.log("Итого: " + selectCount(store.getState()) + " шт., " +
//        selectTotal(store.getState()) + " сом");
// Подсказка: RootState импортируйте как тип: import type { RootState } from "./store";
// Проверка: Итого: 2 шт., 450 сом
