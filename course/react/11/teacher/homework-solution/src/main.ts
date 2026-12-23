// React #11 · Домашнее задание · Стор магазина — решение (сценарий)
import { added, selectCount, selectLines, selectTotal } from "./cartSlice";
import { priceChanged } from "./productsSlice";
import { store } from "./store";
import { loggedIn, loggedOut } from "./userSlice";

store.subscribe(() => {
  console.log("В корзине: " + selectCount(store.getState()));
});

store.dispatch(loggedIn("Айпери"));
store.dispatch(added(1));
store.dispatch(added(1));
store.dispatch(added(4));

for (const l of selectLines(store.getState())) console.log(l.title + " × " + l.qty + " = " + l.sum);
console.log("Итого: " + selectTotal(store.getState()));

store.dispatch(priceChanged({ id: 1, price: 2400 }));
console.log("Итого: " + selectTotal(store.getState()));

store.dispatch(loggedOut());
