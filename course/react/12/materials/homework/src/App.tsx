// ═══════════════════════════════════════════════════════════════
//  React #12 · Домашнее задание · ТЗ: корзина на Redux
//
//  Запуск: в терминале VS Code один раз «npm install»,
//  потом «npm run dev» и откройте адрес из терминала
//  (обычно http://localhost:5173). Сохранили — страница обновилась сама.
//  Проверка типов: «npm run check» — 0 ошибок.
//  Добавили useState или useEffect и сохранили — состояние начнётся
//  сначала. Это нормально: повторите действия.
//  Шпаргалка — SUMMARY.md.
//
//  Готово (из прошлого урока): productsSlice.ts, cartSlice.ts, userSlice.ts,
//  store.ts с логгером «→ type». main.tsx — уже с Provider.
// ═══════════════════════════════════════════════════════════════


// ── ШАГ 1 · ХУКИ ───────────────────────────────────────────────
// Что: src/hooks.ts — useAppSelector, useAppDispatch.



// ── ШАГ 2 · КАТАЛОГ ────────────────────────────────────────────
// Что: ProductList — товары из useAppSelector((s) => s.products).
//      <ul className="catalog">: «название — цена сом», кнопка «В корзину» →
//      dispatch(added(id)).
// Действие: «В корзину» у Наушников дважды, у Uno один раз.
// Проверка: → cart/added
//           → cart/added
//           → cart/added



// ── ШАГ 3 · ШАПКА ──────────────────────────────────────────────
// Что: Header — <span className="user">{имя ?? "Гость"}</span>,
//      <span className="badge">🛒 {selectCount}</span>.
// Страница: Гость, 🛒 3



// ── ШАГ 4 · ВХОД (форма — локально, имя — в стор) ──────────────
// Что: LoginForm (показываем, если имени нет): input в useState,
//      «Войти» → dispatch(loggedIn(name)). Если имя есть — кнопка «Выйти».
// Действие: «Айпери», «Войти».
// Проверка: → user/loggedIn



// ── ШАГ 5 · КОРЗИНА + createSelector ───────────────────────────
// Что: в cartSlice.ts перепишите selectLines через createSelector
//      ([(s) => s.cart, (s) => s.products], (cart, products) => …) —
//      он возвращает новый массив, без memo React-Redux предупредит.
//      Cart — <ul className="cart">: <span>название × qty = sum</span>;
//      <p className="total">Итого: N сом</p>; пусто — <p className="empty">Корзина пуста</p>.
// Страница: Итого: 5450 сом



// ── ШАГ 6 · МЕНЬШЕ ─────────────────────────────────────────────
// Что: в cartSlice — decreased(id): qty − 1, ноль — убрать. Кнопка «−» в строке.
// Подсказка: последний — return state.filter(…) ДО изменения черновика:
//            Immer не разрешает и менять state, и возвращать новый.
// Действие: «−» у Наушников.
// Проверка: → cart/decreased
// Страница: Итого: 2950 сом



// ── ШАГ 7 · СКИДКА НА ТОВАР ────────────────────────────────────
// Что: в каталоге кнопка «−10%» → dispatch(priceChanged({ id, price: Math.round(price * 0.9) })).
// Действие: «−10%» у Uno. Потом «В корзину» у Лампы и сразу «−» у неё.
// Проверка: → products/priceChanged
//           → cart/added
//           → cart/decreased
// Страница: Итого: 2905 сом — корзина пересчиталась сама, Лампы нет



// ── ШАГ 8 · ОФОРМИТЬ ───────────────────────────────────────────
// Что: «Оформить»: console.log("Заказ на " + total + " сом"), dispatch(cleared()).
// Действие: «Оформить».
// Проверка: Заказ на 2905 сом
//           → cart/cleared



// ── ШАГ 9 · ВЫХОД ОЧИЩАЕТ КОРЗИНУ ──────────────────────────────
// Что: ничего нового — extraReducers уже в cartSlice. Проверяем.
// Действие: «В корзину» у Лампы, потом «Выйти».
// Проверка: → cart/added
//           → user/loggedOut
// Страница: Гость, 🛒 0



// ── ШАГ 10 · КОРЗИНА ПЕРЕЖИВАЕТ F5 ─────────────────────────────
// Что: в store.ts — const saved = localStorage.getItem("cart");
//      preloadedState: saved ? { cart: JSON.parse(saved) as CartLine[] } : undefined
//      (экспортируйте тип CartLine из cartSlice) и
//      store.subscribe(() => localStorage.setItem("cart", JSON.stringify(store.getState().cart))).
// Действие: «В корзину» у Колонки, F5.
// Проверка: → cart/added
// Страница: 🛒 1



// ── ВОПРОСЫ (ответьте письменно здесь, в комментарии) ─────────
// 1) Что делают Provider, useSelector и useDispatch?
// 2) Почему текст в поле входа хранится в useState, а имя — в сторе?
// 3) Зачем createSelector для selectLines?
//
// Ответы:
//
