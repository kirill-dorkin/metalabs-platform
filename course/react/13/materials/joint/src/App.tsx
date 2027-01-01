// ═══════════════════════════════════════════════════════════════
//  React #13 · Практика урока · ТЗ: меню с сервера на Redux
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
//  Готово: store.ts (логгер «→ type»), hooks.ts, main.tsx с Provider,
//  заготовка menuSlice.ts. «Сервер» — public/menu.json (seasonal.json НЕТ).
// ═══════════════════════════════════════════════════════════════


// ── ШАГ 1 · THUNK (новое: createAsyncThunk) ────────────────────
// Что: в menuSlice.ts:
//        export const fetchMenu = createAsyncThunk("menu/fetch", async (file: string) => {
//          const r = await fetch("/" + file);
//          if (!r.ok) throw new Error("HTTP " + r.status);
//          return (await r.json()) as Drink[];
//        });
// Подсказка: thunk сам отправит три действия: pending → fulfilled или rejected.



// ── ШАГ 2 · ТРИ СОСТОЯНИЯ В СРЕЗЕ (extraReducers) ──────────────
// Что: в createSlice — extraReducers: (builder) => { builder
//        .addCase(fetchMenu.pending, (state) => { status "loading", error null })
//        .addCase(fetchMenu.fulfilled, (state, action) => { items = action.payload, "ok" })
//        .addCase(fetchMenu.rejected, (state, action) => {
//          status "error", error = action.error.message ?? "Ошибка" }); }



// ── ШАГ 3 · ЗАГРУЗИТЬ ПРИ ПОКАЗЕ ───────────────────────────────
// Что: компонент Menu: status, items, error — через useAppSelector.
//      useEffect(() => { dispatch(fetchMenu("menu.json")); }, [dispatch]);
//      В App: <main><h1>Меню</h1><Menu /></main>.
// Проверка: → menu/fetch/pending
//           → menu/fetch/fulfilled



// ── ШАГ 4 · ПОКАЗ ПО СОСТОЯНИЮ ─────────────────────────────────
// Что: loading — <p className="status">Загрузка…</p>;
//      error — <p className="error">Ошибка: {error}</p>;
//      пишите {status === "error" && …} внутри разметки, не отдельным
//      return: иначе на шаге 8 пропадут кнопки;
//      ok — <ul>: «название — цена сом».
// Страница: три напитка
// Подсказка: «Загрузка…» мелькает быстро, рассмотрите её на шаге 8.



// ── ШАГ 5 · ОШИБКА ─────────────────────────────────────────────
// Что: кнопка «Сезонное меню» → dispatch(fetchMenu("seasonal.json")).
// Действие: нажмите её.
// Проверка: → menu/fetch/pending
//           → menu/fetch/rejected
// Страница: Ошибка: HTTP 404



// ── ШАГ 6 · ПОВТОРИТЬ ──────────────────────────────────────────
// Что: при ошибке — кнопка «Повторить» → снова menu.json.
// Действие: «Сезонное меню» (сохранение снова загрузило меню),
//           потом «Повторить».
// Проверка: → menu/fetch/pending
//           → menu/fetch/fulfilled



// ── ШАГ 7 · РЕЗУЛЬТАТ В КОМПОНЕНТЕ (unwrap) ────────────────────
// Что: кнопка «Обновить»:
//        dispatch(fetchMenu("menu.json")).unwrap()
//          .then((items) => console.log("Обновлено: " + items.length))
//          .catch((e: Error) => console.log("Не вышло: " + e.message));
// Зачем: unwrap отдаёт результат прямо в обработчик — для сообщений и переходов.
// Действие: «Обновить».
// Проверка: → menu/fetch/pending
//           → menu/fetch/fulfilled
//           Обновлено: 3



// ── ШАГ 8 · НЕ ЖАТЬ ДВАЖДЫ ─────────────────────────────────────
// Что: у кнопок «Обновить» и «Сезонное меню» — disabled={status === "loading"}.
// Подсказка: откройте F12, вкладка Network, вместо No throttling выберите
//            3G (React #5) и нажмите «Обновить»: пока видно «Загрузка…»,
//            кнопки серые. Потом верните No throttling.
