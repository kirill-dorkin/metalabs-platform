// React #11 · Вместе · Стор кофейни — решение (запуск)
import { add, applyPromo, remove, selectCount, selectTotal } from "./cartSlice";
import { store } from "./store";

console.log(JSON.stringify(store.getState()));

const latte = { id: 1, title: "Латте", price: 250 };
const raf = { id: 2, title: "Раф", price: 280 };
console.log(JSON.stringify(add(latte)));

store.subscribe(() => {
  const n = store.getState().cart.items.reduce((s, i) => s + i.qty, 0);
  console.log("Подписчик: в корзине " + n);
});

store.dispatch(add(latte));
store.dispatch(add(latte));
store.dispatch(add(raf));

store.dispatch(remove(2));

console.log("Итого: " + selectCount(store.getState()) + " шт., " + selectTotal(store.getState()) + " сом");

// БОНУС
store.dispatch(applyPromo("KOFE10"));
console.log("Итого: " + selectCount(store.getState()) + " шт., " + selectTotal(store.getState()) + " сом");
