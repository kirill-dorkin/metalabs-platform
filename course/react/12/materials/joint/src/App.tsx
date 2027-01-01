// ═══════════════════════════════════════════════════════════════
//  React #12 · Практика урока · ТЗ: кофейня на Redux
//
//  Запуск: в терминале VS Code один раз «npm install»,
//  потом «npm run dev» и откройте адрес из терминала
//  (обычно http://localhost:5173). Сохранили — страница обновилась сама.
//  Проверка типов: «npm run check» — 0 ошибок.
//  Пока файл пустой, страница белая, в консоли ошибка про default: так и
//  надо. Начните шаг 1 с export default function App() { return ( … ); }
//  Добавили useState или useEffect и сохранили — состояние начнётся
//  сначала. Это нормально: повторите действия.
//  Сохранили файл среза (…Slice.ts) или store.ts — страница загрузится
//  заново, стор пустой: сначала повторите действия прошлых шагов.
//
//  Готово: src/cartSlice.ts и src/store.ts (из прошлого урока),
//  src/menu.ts, src/main.tsx (уже с <Provider store={store}>).
//  Логгер в store.ts печатает каждое действие: «→ cart/add».
// ═══════════════════════════════════════════════════════════════


// ── ШАГ 1 · ТИПИЗИРОВАННЫЕ ХУКИ (src/hooks.ts) ─────────────────
// Что: новый файл src/hooks.ts:
//        import { useDispatch, useSelector } from "react-redux";
//        import type { AppDispatch, RootState } from "./store";
//
//        export const useAppSelector = useSelector.withTypes<RootState>();
//        export const useAppDispatch = useDispatch.withTypes<AppDispatch>();
// Зачем: дальше TypeScript знает форму стора без подсказок в каждом компоненте.
// Проверьте: в терминале npm run check, в hooks.ts ошибок нет.



// ── ШАГ 2 · МЕНЮ: ОТПРАВИТЬ ДЕЙСТВИЕ (useDispatch) ─────────────
// Что: компонент Menu: const dispatch = useAppDispatch();
//      <h2>Меню</h2>, <ul className="menu">: «название — цена сом»
//      и кнопка «+» → dispatch(add(drink)). В App: <main><Menu /></main>.
// Действие: «+» у Латте два раза, «+» у Рафа.
// Проверка: → cart/add
//           → cart/add
//           → cart/add



// ── ШАГ 3 · ЗНАЧОК (useSelector) ───────────────────────────────
// Что: компонент Header: const count = useAppSelector(selectCount);
//      <header><span className="logo">☕ Кофейня</span><span className="badge">🛒 {count}</span></header>
// Страница: 🛒 3



// ── ШАГ 4 · КОРЗИНА ────────────────────────────────────────────
// Что: компонент Cart: items = useAppSelector(selectItems), total = …(selectTotal).
//      <h2>Корзина</h2>, <ul className="cart">: «название × qty» и кнопка «✕» →
//      dispatch(remove(id)). <p className="total">Итого: {total} сом</p>.
//      Пусто — <p className="empty">Корзина пуста</p>.
// Действие: «✕» у Рафа.
// Проверка: → cart/remove
// Страница: Итого: 500 сом



// ── ШАГ 5 · ПРОМОКОД: ЛОКАЛЬНОЕ + ГЛОБАЛЬНОЕ ───────────────────
// Что: в Cart — <form>: текст промокода в useState (это НЕ для стора —
//      нужно только форме), кнопка «Применить» → dispatch(applyPromo(code)).
// Действие: введите KOFE10, «Применить».
// Проверка: → cart/applyPromo
// Страница: Итого: 450 сом



// ── ШАГ 6 · НОВЫЙ РЕДЬЮСЕР «−» ─────────────────────────────────
// Что: в cartSlice.ts — decreased(state, action: PayloadAction<number>):
//      qty − 1, если стало 0 — убрать. Экспортируйте. В Cart — кнопка «−».
// Действие: «+» у Латте два раза, промокод KOFE10, «Применить»,
//           потом «−» у Латте.
// Проверка: → cart/decreased
// Страница: Латте × 1, Итого: 225 сом



// ── ШАГ 7 · createSelector: ЗАПОМНИТЬ НОВЫЙ МАССИВ ─────────────
// Что: в cartSlice.ts новый селектор, названия напитков из корзины:
//        export const selectTitles = createSelector(
//          [selectItems],
//          (items) => items.map((i) => …)
//        );
//      В Header перед значком: titles = useAppSelector(selectTitles),
//      <span className="muted">{titles.join(", ")}</span>.
// Зачем: map каждый раз строит новый массив. createSelector отдаёт прежний,
//        пока items те же. Числам (selectCount, selectTotal) он не нужен.
// Действие: «+» у Латте, «+» у Рафа.
// Проверка: → cart/add
//           → cart/add
// Страница: в шапке Латте, Раф
// Проверьте: в консоли нет предупреждения «returned a different result».



// ── ШАГ 8 · ОЧИСТИТЬ КОРЗИНУ ───────────────────────────────────
// Что: в срезе — cleared() → items = [], promo = null.
//      В Cart — кнопка «Очистить».
// Действие: «+» у Латте, потом «Очистить».
// Проверка: → cart/cleared
// Страница: Корзина пуста, 🛒 0
