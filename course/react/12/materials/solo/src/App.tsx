// ═══════════════════════════════════════════════════════════════
//  React #12 · Самостоятельно · ТЗ: задачи на Redux
//
//  Запуск: в терминале VS Code один раз «npm install»,
//  потом «npm run dev» и откройте адрес из терминала
//  (обычно http://localhost:5173). Сохранили — страница обновилась сама.
//  Проверка типов: «npm run check» — 0 ошибок.
//  Добавили useState или useEffect и сохранили — состояние начнётся
//  сначала. Это нормально: повторите действия.
//
//  Готово: todosSlice.ts, filterSlice.ts, store.ts (с логгером), main.tsx.
// ═══════════════════════════════════════════════════════════════


// ── ШАГ 1 · ХУКИ ───────────────────────────────────────────────
// Что: src/hooks.ts — useAppSelector и useAppDispatch (как вместе).



// ── ШАГ 2 · ФОРМА ──────────────────────────────────────────────
// Что: TodoForm — текст в useState, <form> с <input placeholder="Новая задача">
//      и кнопкой «Добавить»: dispatch(added(text)), очистить поле.
//      В App: <main><h1>Задачи</h1><TodoForm />…</main>.
// Действие: добавьте «Купить хлеб» и «Сделать ДЗ».
// Проверка: → todos/added
//           → todos/added



// ── ШАГ 3 · СПИСОК ─────────────────────────────────────────────
// Что: в todosSlice.ts оберните selectVisible в createSelector:
//        createSelector([(s: RootState) => s.todos, (s: RootState) => s.filter], (todos, filter) => …)
//      (иначе новый массив на каждый вызов — React-Redux предупредит в консоли).
//      TodoList — <ul>: <li className={done ? "done" : ""}> с кнопкой «✓» →
//      dispatch(toggled(id)) и <span>текст</span>.
// Действие: «✓» у «Купить хлеб».
// Проверка: → todos/toggled



// ── ШАГ 4 · УДАЛИТЬ ────────────────────────────────────────────
// Что: кнопка «✕» → dispatch(removed(id)).



// ── ШАГ 5 · ФИЛЬТР ─────────────────────────────────────────────
// Что: кнопки «Все», «Активные», «Готовые» → dispatch(changed("all" | "active" | "done")).
//      Активная — className="active" (filter читаем через useAppSelector).
// Действие: «Активные».
// Проверка: → filter/changed
// Страница: одна задача — Сделать ДЗ



// ── ШАГ 6 · СКОЛЬКО ОСТАЛОСЬ ───────────────────────────────────
// Что: селектор selectLeft — сколько не выполнено.
//      <p className="left">Осталось: N</p>.
// Страница: Осталось: 1



// ── ШАГ 7 · УДАЛИТЬ ВЫПОЛНЕННЫЕ ────────────────────────────────
// Что: в срезе — clearedDone: return state.filter((t) => !t.done).
//      Кнопка «Удалить выполненные».
// Действие: «Все», потом «Удалить выполненные».
// Проверка: → filter/changed
//           → todos/clearedDone
// Страница: одна задача



// ── ШАГ 8 · СОХРАНЕНИЕ ─────────────────────────────────────────
// Что: в store.ts перед стором:
//        type Saved = { todos: Todo[]; filter: Filter };   (типы импортируйте из срезов)
//        const saved = localStorage.getItem("todos-app");
//      в configureStore: preloadedState: saved ? (JSON.parse(saved) as Saved) : undefined,
//      и после создания стора:
//        store.subscribe(() => localStorage.setItem("todos-app", JSON.stringify(store.getState())));
// Действие: обновите страницу (F5).
// Страница: «Сделать ДЗ» на месте, фильтр «Все»
