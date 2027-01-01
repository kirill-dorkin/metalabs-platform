// React #11 · Домашнее задание · Стор магазина: решение
import cartReducer, { added, selectCount, selectDelivery, selectLines, selectTotal } from "./cartSlice";
import { priceChanged } from "./productsSlice";
import { store } from "./store";
import { loggedIn, loggedOut } from "./userSlice";

// Шаг 1
store.dispatch(loggedIn("Айпери"));
console.log("Покупатель: " + store.getState().user.name);

// Шаги 2 и 3
console.log("Товаров: " + store.getState().products.length);
console.log("Строк в корзине: " + store.getState().cart.length);

// Шаг 4
store.subscribe(() => {
  console.log("В корзине: " + selectCount(store.getState()));
});
store.dispatch(added(1));
store.dispatch(added(1));
store.dispatch(added(4));

// Шаг 5
selectLines(store.getState()).forEach((l) => console.log(l.title + " × " + l.qty + " = " + l.sum));
console.log("Итого: " + selectTotal(store.getState()));

// Шаг 6
store.dispatch(priceChanged({ id: 1, price: 2400 }));
console.log("Итого: " + selectTotal(store.getState()));

// Шаг 7
store.dispatch(loggedOut());
console.log("Покупатель: " + store.getState().user.name);

// Шаг 8
store.dispatch(loggedIn("Нурлан"));
store.dispatch(added(3));
console.log("Доставка: " + selectDelivery(store.getState()));
store.dispatch(added(2));
store.dispatch(added(2));
console.log("Доставка: " + selectDelivery(store.getState()));

// БОНУС
const actions = [added(2), added(2), added(3)];
const cart = actions.reduce(cartReducer, cartReducer(undefined, { type: "start" }));
console.log(JSON.stringify(cart));
console.log("Штук в сторе: " + selectCount(store.getState()));

// ОТВЕТЫ
// 1) Действие это объект: что случилось и с чем. Редьюсер по старому состоянию и действию считает новое. Стор хранит состояние и вызывает редьюсер.
// 2) Цена и название лежат в товарах. Цена поменялась в одном месте, и итог корзины сразу верный.
// 3) Срез корзины ловит чужое действие loggedOut через extraReducers.
