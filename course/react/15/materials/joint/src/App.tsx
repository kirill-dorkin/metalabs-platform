// ═══════════════════════════════════════════════════════════════
//  React #15 · Практика урока · ТЗ: меню на React Query
//
//  Запуск: в терминале VS Code один раз «npm install»,
//  потом «npm run dev» и откройте адрес из терминала
//  (обычно http://localhost:5173). Сохранили — страница обновилась сама.
//  Проверка типов: «npm run check» — 0 ошибок.
//  Пока файл пустой, страница белая, в консоли ошибка про default: так и
//  надо. Начните шаг 2 с export default function App() { return ( … ); }
//  Добавили useState или useEffect и сохранили — состояние начнётся
//  сначала. Это нормально: повторите действия.
//
//  Готово: main.tsx с QueryClientProvider. «Сервер»: public/coffee.json,
//  public/tea.json (dessert.json НЕТ).
// ═══════════════════════════════════════════════════════════════


// ── ШАГ 1 · ФУНКЦИЯ ЗАПРОСА (src/api.ts) ──────────────────────
// Что: src/api.ts:
//        export type Drink = { id: number; title: string; price: number };
//        export async function fetchMenu(category: string): Promise<Drink[]> {
//          console.log("Запрос: " + category);
//          const r = await fetch("/" + category + ".json");
//          if (!r.ok) throw new Error("HTTP " + r.status);
//          return r.json();
//        }
// Страница: пока белая, функцию ещё никто не зовёт. Так и надо.
// Подсказка: это обычная async-функция — без React и без состояния.



// ── ШАГ 2 · useQuery (новое) ───────────────────────────────────
// Что: в App: const [category, setCategory] = useState("coffee");
//      const menu = useQuery({ queryKey: ["menu", category],
//                              queryFn: () => fetchMenu(category) });
//      <main><h1>Меню</h1>…</main>.
//      useQuery импортируйте из "@tanstack/react-query".
// Проверка: Запрос: coffee



// ── ШАГ 3 · ТРИ СОСТОЯНИЯ — УЖЕ ГОТОВЫ ─────────────────────────
// Что: menu.isPending — <p className="status">Загрузка…</p>;
//      menu.isError — <p className="error">Ошибка: {menu.error.message}</p>;
//      menu.data — <ul className="menu">: «название — цена сом».
//      Всё внутри <main>: {menu.isPending && …}, {menu.isError && …},
//      {menu.data && …}. Не отдельным return: иначе на шаге 7
//      пропадут кнопки.
// Подсказка: ни одного useState и useEffect для загрузки — всё внутри useQuery.



// ── ШАГ 4 · КЛЮЧ С ПАРАМЕТРОМ ──────────────────────────────────
// Что: кнопки «Кофе», «Чай» → setCategory("coffee" / "tea"), у выбранной — active.
//      Новый ключ ["menu", "tea"] — новый запрос и своя запись в кэше.
// Действие: «Чай».
// Проверка: Запрос: tea



// ── ШАГ 5 · КЭШ: staleTime ─────────────────────────────────────
// Что: в useQuery добавьте staleTime: 60_000 — данные «свежие» минуту.
// Действие: «Кофе», «Чай», снова «Кофе» (смотрите последний клик).
// Страница: кофе сразу, без «Загрузка…», в консоли — ничего нового
// Подсказка: без staleTime React Query показал бы кофе из кэша
//            и всё равно тихо перезапросил его в фоне.



// ── ШАГ 6 · ОБНОВИТЬ ВРУЧНУЮ ───────────────────────────────────
// Что: кнопка «Обновить» → menu.refetch().
//      Пока идёт запрос (menu.isFetching) — <span className="badge">обновляется…</span>.
// Действие: «Обновить».
// Проверка: Запрос: coffee



// ── ШАГ 7 · ОШИБКА ─────────────────────────────────────────────
// Что: кнопка «Десерты» → setCategory("dessert").
// Действие: «Десерты».
// Проверка: Запрос: dessert
// Страница: Ошибка: HTTP 404



// ── ШАГ 8 · select — ВЫБРАТЬ ЧАСТЬ ДАННЫХ ──────────────────────
// Что: checkbox «Дешевле 260» (useState cheap). В useQuery:
//        select: (data) => (cheap ? data.filter((d) => d.price < 260) : data)
// Действие: «Кофе», отметьте «Дешевле 260».
// Страница: Латте и Капучино; новых запросов нет — select работает с кэшем
