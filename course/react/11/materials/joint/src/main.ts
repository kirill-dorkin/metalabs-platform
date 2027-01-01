// ═══════════════════════════════════════════════════════════════
//  React #11 · Практика вместе · ТЗ: стор кофейни
//
//  Запуск: в терминале VS Code один раз «npm install»,
//  потом «npm start» — вывод появится в терминале.
//  Проверка типов: «npm run check» — должно быть 0 ошибок.
//  Красное подчёркивание в редакторе — наведите мышь и прочтите.
//
//  Сегодня без React: только стор. Три файла: src/cartSlice.ts (срез,
//  начало готово), src/store.ts (стор, создадите сами) и src/main.ts (этот, запуск).
// ═══════════════════════════════════════════════════════════════


// ── ШАГ 1 · СОСТОЯНИЕ (cartSlice.ts) ───────────────────────────
// Что: откройте src/cartSlice.ts. Импорт, тип напитка Drink и тип
//      строки корзины CartItem уже готовы. Ниже допишите:
//        type CartState = { items: CartItem[]; promo: string | null };
//        const initialState: CartState = { items: [], promo: null };



// ── ШАГ 2 · СРЕЗ (новое: createSlice) ──────────────────────────
// Что: в cartSlice.ts, под шагом 1:
//        const cartSlice = createSlice({ name: "cart", initialState, reducers: {
//          add(state, action: PayloadAction<Drink>) {
//            const item = state.items.find((i) => i.id === action.payload.id);
//            if (item) item.qty += 1;
//            else state.items.push({ ...action.payload, qty: 1 });
//          },
//        } });
//        export const { add } = cartSlice.actions;
//        export default cartSlice.reducer;
// Подсказка: «мутировать» state здесь можно: Redux Toolkit (Immer)
//            сам сделает новую копию.



// ── ШАГ 3 · СТОР (store.ts) ────────────────────────────────────
// Что: создайте файл src/store.ts:
//        import { configureStore } from "@reduxjs/toolkit";
//        import cartReducer from "./cartSlice";
//
//        export const store = configureStore({ reducer: { cart: cartReducer } });
//        export type RootState = ReturnType<typeof store.getState>;
//      В main.ts: import { store } from "./store";
//      console.log(JSON.stringify(store.getState()));
// Проверка: {"cart":{"items":[],"promo":null}}



// ── ШАГ 4 · ДЕЙСТВИЕ — ЭТО ОБЪЕКТ ──────────────────────────────
// Что: import { add } from "./cartSlice";
//      const latte = { id: 1, title: "Латте", price: 250 };
//      const raf = { id: 2, title: "Раф", price: 280 };
//      console.log(JSON.stringify(add(latte)));
//      Действие пока не отправляем, только смотрим на него.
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



// ── ШАГ 7 · УДАЛИТЬ ────────────────────────────────────────────
// Что: в срезе ещё один редьюсер, под add:
//        remove(state, action: PayloadAction<number>): убрать по id (filter).
//      Допишите remove в строку export const { add, remove } = …
//      и в import в main.ts.
//      В main.ts отправьте: store.dispatch(remove(2));
// Проверка: Подписчик: в корзине 2



// ── ШАГ 8 · СЕЛЕКТОРЫ ──────────────────────────────────────────
// Что: в конце cartSlice.ts функции, которые ЧИТАЮТ стор:
//        export const selectCount = (s: RootState) => …сумма qty;
//        export const selectTotal = (s: RootState) => …сумма qty × price;
//      В main.ts импортируйте обе и выведите:
//        console.log("Итого: " + selectCount(store.getState()) + " шт., " +
//          selectTotal(store.getState()) + " сом");
// Подсказка: RootState импортируйте в cartSlice.ts как тип:
//            import type { RootState } from "./store";
// Проверка: Итого: 2 шт., 500 сом



// ── БОНУС · ПРОМОКОД ───────────────────────────────────────────
// По желанию.
// Что: в срезе редьюсер applyPromo(state, action: PayloadAction<string>):
//      он кладёт промокод в state.promo. Допишите applyPromo в export
//      в cartSlice.ts и в import в main.ts.
//      В selectTotal: если промокод "KOFE10", сумма × 0.9.
//      В main.ts отправьте applyPromo("KOFE10") и снова выведите «Итого».
// Проверка: Подписчик: в корзине 2
//           Итого: 2 шт., 450 сом
