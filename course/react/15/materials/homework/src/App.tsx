// ═══════════════════════════════════════════════════════════════
//  React #15 · Домашнее задание · ТЗ: каталог на React Query
//
//  Запуск: в терминале VS Code один раз «npm install»,
//  потом «npm run dev» и откройте адрес из терминала
//  (обычно http://localhost:5173). Сохранили — страница обновилась сама.
//  Проверка типов: «npm run check» — 0 ошибок.
//  Пока файл пустой, страница белая, в консоли ошибка про default: так и
//  надо. Начните шаг 1 с export default function App() { return ( … ); }
//  Добавили useState или useEffect и сохранили — состояние начнётся
//  сначала. Это нормально: повторите действия.
//  Шпаргалка — SUMMARY.md.
//
//  «Сервер»: public/categories.json, public/products/audio.json и home.json
//  (games.json НЕТ), public/details/1–3.json (у Чайника, id 5, деталей НЕТ).
// ═══════════════════════════════════════════════════════════════


// ── ШАГ 1 · ФУНКЦИИ ЗАПРОСОВ ───────────────────────────────────
// Что: src/api.ts — типы Category, Product, Details { id; specs: string[] } и
//      fetchCategories() — log "Запрос: categories";
//      fetchProducts(cat) — log "Запрос: products " + cat;
//      fetchDetails(id) — log "Запрос: details " + id. Везде проверка r.ok.



// ── ШАГ 2 · СВОИ ХУКИ ЗАПРОСОВ ─────────────────────────────────
// Что: src/hooks/useCatalog.ts —
//        useCategories() → useQuery({ queryKey: ["categories"], … })
//        useProducts(cat: string | null) → ["products", cat], enabled: cat !== null
//        useDetails(id: number | null)  → ["details", id], enabled: id !== null
//      Во всех — staleTime: 60_000. Компоненты зовут хуки, а не useQuery напрямую.



// ── ШАГ 3 · КАТЕГОРИИ ──────────────────────────────────────────
// Что: <main><h1>Каталог</h1>, кнопки категорий <div className="row cats">.
// Проверка: Запрос: categories



// ── ШАГ 4 · ТОВАРЫ ВЫБРАННОЙ ───────────────────────────────────
// Что: состояние cat. <ul className="products">: кнопка
//      <button className="title">название — цена сом</button>.
// Действие: «Звук», потом «Дом».
// Проверка: Запрос: products audio
//           Запрос: products home



// ── ШАГ 5 · БЕЗ МИГАНИЯ (placeholderData) ──────────────────────
// Что: в useProducts — placeholderData: keepPreviousData.
//      Пока грузится новая категория, виден старый список с классом
//      "dim" (если isPlaceholderData), а не «Загрузка…».



// ── ШАГ 6 · СОРТИРОВКА ЧЕРЕЗ select ────────────────────────────
// Что: useProducts(cat, cheapFirst) — select: (d) => cheapFirst
//      ? [...d].sort((a, b) => a.price - b.price) : d.
//      Кнопка «Сначала дешёвые».
// Действие: «Звук» (первой Колонка), «Сначала дешёвые».
// Страница: первыми — Наушники; от сортировки новых запросов нет



// ── ШАГ 7 · ПРЕДЗАГРУЗКА ПРИ НАВЕДЕНИИ ─────────────────────────
// Что: onMouseEnter у названия → queryClient.prefetchQuery({ queryKey: ["details", id],
//      queryFn: () => fetchDetails(id), staleTime: 60_000 }).
//      Клик → setSelectedId(id); панель <div className="details"> из useDetails.
// Действие: наведите на «Лампа», потом кликните.
// Проверка: Запрос: details 2
// Страница: Тёплый свет, USB-C — мгновенно, при клике запроса уже нет



// ── ШАГ 8 · ДЕТАЛЕЙ НЕТ ────────────────────────────────────────
// Что: ошибка — в панели <p className="error">Нет данных: HTTP 404</p>.
// Действие: кликните «Чайник».
// Подсказка: мышью строка запроса выйдет дважды — от наведения и от
//      клика: ошибка в кэш не попадает.
// Проверка: Запрос: details 5



// ── ШАГ 9 · ГЛОБАЛЬНЫЙ ИНДИКАТОР ───────────────────────────────
// Что: const fetching = useIsFetching(); — сколько запросов идёт сейчас.
//      В шапке: {fetching > 0 && <span className="badge">⏳ {fetching}</span>}.



// ── ШАГ 10 · ОШИБКА КАТЕГОРИИ И «ПОВТОРИТЬ» ────────────────────
// Что: при ошибке списка — <p className="error">Ошибка: {message}</p> и
//      кнопка «Повторить» → products.refetch().
// Действие: «Игры», потом «Повторить».
// Проверка: Запрос: products games
//           Запрос: products games



// ── ВОПРОСЫ (ответьте письменно здесь, в комментарии) ─────────
// 1) Что такое queryKey и почему категория должна быть внутри ключа?
// 2) Чем staleTime отличается от кэша? Что будет без staleTime?
// 3) Чем серверное состояние (React Query) отличается от клиентского (useState, Redux)?
//
// Ответы:
//
