// ═══════════════════════════════════════════════════════════════
//  React #13 · Домашнее задание · ТЗ: загрузка через thunk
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
//  Шпаргалка — SUMMARY.md.
//
//  Готово: store.ts (логгер), hooks.ts, main.tsx, заготовка catalogSlice.ts.
//  «Сервер»: public/categories.json, public/products/audio.json и home.json
//  (games.json НЕТ — на нём проверим ошибку).
// ═══════════════════════════════════════════════════════════════


// ── ШАГ 1 · КАТЕГОРИИ ──────────────────────────────────────────
// Что: fetchCategories = createAsyncThunk("catalog/fetchCategories", …) — /categories.json.
//      fulfilled → state.categories. В App при показе — dispatch(fetchCategories()).
//      Кнопки категорий: <div className="row cats">.
// Проверка: → catalog/fetchCategories/pending
//           → catalog/fetchCategories/fulfilled



// ── ШАГ 2 · ВЫБОР КАТЕГОРИИ (обычный редьюсер) ─────────────────
// Что: reducers: { selected(state, action: PayloadAction<string>) { state.selected = … } }.
//      Выбранная кнопка — className="active".



// ── ШАГ 3 · ТОВАРЫ КАТЕГОРИИ: THUNK С АРГУМЕНТОМ ───────────────
// Что: fetchProducts = createAsyncThunk<Product[], string, { rejectValue: string }>(
//        "catalog/fetchProducts", async (cat, { rejectWithValue }) => {
//          /products/{cat}.json; !r.ok → rejectWithValue("Не удалось загрузить: " + cat) });
//      extraReducers — по аргументу action.meta.arg:
//        pending   → status[arg] = "loading"
//        fulfilled → byCategory[arg] = payload, status[arg] = "ok"
//        rejected  → status[arg] = "error", errors[arg] = action.payload ?? "Ошибка"



// ── ШАГ 4 · КЛИК ПО КАТЕГОРИИ ──────────────────────────────────
// Что: клик → dispatch(selected(id)) и dispatch(fetchProducts(id)).
//      Ниже — <ul className="products">: «название — цена сом» для выбранной.
//      Выбранную назовите cat (имя selected занято действием):
//      const cat = useAppSelector((s) => s.catalog.selected);
// Действие: «Звук», потом «Дом».
// Проверка: → catalog/selected
//           → catalog/fetchProducts/pending
//           → catalog/fetchProducts/fulfilled
//           → catalog/selected
//           → catalog/fetchProducts/pending
//           → catalog/fetchProducts/fulfilled



// ── ШАГ 5 · КЭШ (condition) ────────────────────────────────────
// Что: у fetchProducts — { condition: (cat, { getState }) =>
//        (getState() as RootState).catalog.status[cat] !== "ok" }.
//      Загруженную категорию не грузим второй раз.
// Действие: «Звук», «Дом», потом снова «Звук» (смотрите последний клик).
// Проверка: → catalog/selected
// Страница: Наушники, Колонка — сразу, без «Загрузка…»



// ── ШАГ 6 · СОСТОЯНИЯ ВЫБРАННОЙ ────────────────────────────────
// Что: для выбранной: loading — <p className="status">Загрузка…</p>,
//      error — <p className="error">{errors[cat]}</p>.
// Действие: «Игры».
// Проверка: → catalog/selected
//           → catalog/fetchProducts/pending
//           → catalog/fetchProducts/rejected
// Страница: Не удалось загрузить: games



// ── ШАГ 7 · ПОВТОРИТЬ ──────────────────────────────────────────
// Что: при ошибке кнопка «Повторить» → dispatch(fetchProducts(cat)).
//      (condition пропустит: статус "error", не "ok".)



// ── ШАГ 8 · СКОЛЬКО В КЭШЕ (createSelector) ────────────────────
// Что: selectCachedCount = createSelector([(s: RootState) => s.catalog.byCategory],
//        (by) => Object.values(by).reduce((n, list) => n + list.length, 0)).
//      <p className="cache">В кэше: N товаров</p>.
// Действие: откройте «Звук» и «Дом».
// Страница: В кэше: 4 товаров



// ── ШАГ 9 · ИДЁТ ЛИ ЗАГРУЗКА ───────────────────────────────────
// Что: selectIsLoading — есть ли хоть один статус "loading"
//      (Object.values(…).includes("loading")). В шапке —
//      <span className="badge">⏳</span>, пока что-то грузится.



// ── ШАГ 10 · СБРОСИТЬ КЭШ ──────────────────────────────────────
// Что: редьюсер cacheCleared — byCategory {}, status {}, errors {}.
//      Кнопка «Сбросить кэш»: dispatch(cacheCleared()) и, если есть выбранная,
//      dispatch(fetchProducts(cat)).
// Действие: «Звук», снова «Звук», потом «Сбросить кэш»
//           (смотрите с последнего «Звука»).
// Проверка: → catalog/selected
//           → catalog/cacheCleared
//           → catalog/fetchProducts/pending
//           → catalog/fetchProducts/fulfilled
// Страница: В кэше: 2 товаров



// ── ВОПРОСЫ (ответьте письменно здесь, в комментарии) ─────────
// 1) Какие три действия отправляет thunk и что делает каждое в срезе?
// 2) Зачем condition и что будет без него при повторном клике?
// 3) Чем rejectWithValue отличается от throw new Error?
//
// Ответы:
//
