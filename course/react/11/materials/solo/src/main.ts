// ═══════════════════════════════════════════════════════════════
//  React #11 · Самостоятельно · ТЗ: стор задач
//
//  Запуск: в терминале VS Code один раз «npm install»,
//  потом «npm start» — вывод появится в терминале.
//  Проверка типов: «npm run check» — должно быть 0 ошибок.
//  Красное подчёркивание в редакторе — наведите мышь и прочтите.
//
//  Файлы: src/todosSlice.ts, src/filterSlice.ts, src/store.ts, src/main.ts.
// ═══════════════════════════════════════════════════════════════


// ── ШАГ 1 · СРЕЗ ЗАДАЧ ─────────────────────────────────────────
// Что: todosSlice.ts — type Todo = { id: number; text: string; done: boolean };
//      initialState: Todo[] = []. Редьюсер added(state, action: PayloadAction<string>):
//      id = длина + 1, done: false — state.push(…).



// ── ШАГ 2 · ОТМЕТИТЬ И УДАЛИТЬ ─────────────────────────────────
// Что: toggled(state, action: PayloadAction<number>) — найти и done = !done;
//      removed(state, action: PayloadAction<number>) — return state.filter(…).
// Подсказка: можно или менять state, или вернуть новый — но не оба сразу.



// ── ШАГ 3 · СРЕЗ ФИЛЬТРА ───────────────────────────────────────
// Что: filterSlice.ts — type Filter = "all" | "active" | "done";
//      initialState: Filter = "all" (как тип: "all" as Filter);
//      редьюсер changed(_state, action: PayloadAction<Filter>) — return action.payload.



// ── ШАГ 4 · СТОР ИЗ ДВУХ СРЕЗОВ ────────────────────────────────
// Что: store.ts — configureStore({ reducer: { todos: …, filter: … } }), RootState.
//      В main.ts: console.log(JSON.stringify(store.getState()));
// Проверка: {"todos":[],"filter":"all"}



// ── ШАГ 5 · ДОБАВИТЬ ТРИ ЗАДАЧИ ────────────────────────────────
// Что: dispatch(added("Купить хлеб")), «Сделать ДЗ», «Позвонить бабушке».
//      Отметьте вторую: dispatch(toggled(2)).
//      console.log("Задач: " + store.getState().todos.length);
// Проверка: Задач: 3



// ── ШАГ 6 · СЕЛЕКТОР ВИДИМЫХ ───────────────────────────────────
// Что: в конце todosSlice.ts:
//        export const selectVisible = (s: RootState) => фильтр задач по s.filter.
//      RootState импортируйте там как тип, из "./store". В main.ts
//      импортируйте selectVisible из "./todosSlice" и changed из "./filterSlice".
//      Выведите тексты видимых через join(", ").
//      dispatch(changed("active")) — и снова вывод.
// Проверка: Купить хлеб, Сделать ДЗ, Позвонить бабушке
//           Купить хлеб, Позвонить бабушке



// ── ШАГ 7 · ПОДПИСКА И ОТПИСКА ─────────────────────────────────
// Что: const unsubscribe = store.subscribe(() =>
//        console.log("Осталось: " + задач с done === false));
//      dispatch(toggled(1)); unsubscribe(); dispatch(toggled(3));
// Проверка: Осталось: 1
// Подсказка: после unsubscribe подписчик молчит — второй строки нет.



// ── ШАГ 8 · УДАЛЕНИЕ И ИТОГ ────────────────────────────────────
// Что: dispatch(removed(1)); dispatch(changed("done"));
//      console.log(selectVisible(store.getState()).map((t) => t.text).join(", "));
// Проверка: Сделать ДЗ, Позвонить бабушке
