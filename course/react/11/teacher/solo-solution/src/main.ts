// React #11 · Самостоятельно · Стор задач — решение (запуск)
import { changed } from "./filterSlice";
import { store } from "./store";
import { added, removed, selectVisible, toggled } from "./todosSlice";

const visibleTexts = () => selectVisible(store.getState()).map((t) => t.text).join(", ");

console.log(JSON.stringify(store.getState()));

store.dispatch(added("Купить хлеб"));
store.dispatch(added("Сделать ДЗ"));
store.dispatch(added("Позвонить бабушке"));
store.dispatch(toggled(2));
console.log("Задач: " + store.getState().todos.length);

console.log(visibleTexts());
store.dispatch(changed("active"));
console.log(visibleTexts());

const unsubscribe = store.subscribe(() => {
  console.log("Осталось: " + store.getState().todos.filter((t) => !t.done).length);
});
store.dispatch(toggled(1));
unsubscribe();
store.dispatch(toggled(3));

store.dispatch(removed(1));
store.dispatch(changed("done"));
console.log(visibleTexts());
