// ═══════════════════════════════════════════════════════════════
//  React #17 · Практика урока, каждый делает сам · ТЗ: каркас «Привычки»
//
//  Запуск: в терминале VS Code один раз «npm install»,
//  потом «npm run dev» и откройте адрес из терминала
//  (обычно http://localhost:5173). Сохранили — страница обновилась сама.
//  Проверка типов: «npm run check» — 0 ошибок.
//  Пока файл пустой, страница белая, в консоли ошибка про default: так и
//  надо. Начните шаг 1 с export default function App() { return ( … ); }
//
//  Данные учебного сервера живут в браузере и после F5 остаются.
//  Перед началом и чтобы проверить шаг заново: выполните в консоли
//  localStorage.clear(), обновите страницу (F5) и повторите действия
//  шагов по порядку.
//
//  Цель на уроке: шаги 1–5. Шаги 6–8 короткие: успели, сделайте и их,
//  не успели, доделайте дома по желанию.
//
//  Готово: main.tsx (Router + React Query), index.css,
//  src/shared/server.ts — учебный сервер (getHabits, addHabit, checkIn, …),
//  src/pages/Layout.tsx и NotFound.tsx (React #7),
//  src/shared/ErrorBoundary.tsx (React #14).
//  Структура проекта, которую строим:
//    src/App.tsx              — маршруты
//    src/pages/               — страницы (Layout, HabitsPage, HabitPage, StatsPage, NotFound)
//    src/features/habits/     — всё про привычки: api.ts (хуки), AddHabitForm.tsx
//    src/shared/              — общее: server.ts, ErrorBoundary.tsx
// ═══════════════════════════════════════════════════════════════


// ── ШАГ 1 · КАРКАС И МАРШРУТЫ ──────────────────────────────────
// Что: откройте готовый src/pages/Layout.tsx: шапка, две ссылки и <Outlet />.
//      App: Route "/" с Layout; index → HabitsPage, stats → StatsPage,
//      habits/:id → HabitPage. Эти три страницы создайте в src/pages,
//      пока это заглушки с <h1>.
// Страница: шапка «✅ Привычки», ссылка «Статистика» меняет страницу



// ── ШАГ 2 · ХУКИ ДАННЫХ ФИЧИ ───────────────────────────────────
// Что: src/features/habits/api.ts:
//        export const habitKeys = { all: ["habits"] as const };
//        export function useHabits<T = Habit[]>(select?: (list: Habit[]) => T) {
//          return useQuery({ queryKey: habitKeys.all, queryFn: getHabits, staleTime: 30_000, select });
//        }
// Зачем: ключи и запросы — в одном месте. Страницы зовут только хуки.



// ── ШАГ 3 · СПИСОК ПРИВЫЧЕК ────────────────────────────────────
// Что: HabitsPage — <h1>Мои привычки</h1>, <ul className="habits">:
//      <li className={done >= target ? "done" : ""}>: <Link to={"/habits/" + id}>{title}</Link>,
//      <span className="progress">{done}/{target}</span>.
//      Пока данных нет (isPending): <p className="status">Загрузка…</p>.
// Проверка: Сервер: GET /habits



// ── ШАГ 4 · НОВАЯ ПРИВЫЧКА ─────────────────────────────────────
// Что: в api.ts — useAddHabit(): useMutation addHabit, onSuccess → invalidate habitKeys.all.
//      src/features/habits/AddHabitForm.tsx — название, цель (число 1–7), «Добавить»;
//      ошибка сервера — <p className="error">; после успеха — очистить.
// Действие: «Медитация», 3, «Добавить».
// Проверка: Сервер: POST /habits
//           Сервер: GET /habits



// ── ШАГ 5 · ОТМЕТИТЬ СЕГОДНЯ (оптимистично) ────────────────────
// Что: useCheckIn(): onMutate — cancel, снимок, в кэше done + 1 и doneToday: true;
//      onError — откат; onSettled — invalidate.
//      В строке кнопка «✓», disabled если doneToday.
// Действие: «✓» у «Вода 2 литра».
// Проверка: Сервер: PATCH /habits/1/check
//           Сервер: GET /habits
// Страница: 4/7



// ── ШАГ 6 · СТРАНИЦА ПРИВЫЧКИ ──────────────────────────────────
// Что: HabitPage: id из useParams; useHabits((list) => list.find((h) => h.id === Number(id))).
//      <h2>{title}</h2>, <p className="left">Осталось: {target − done}</p> (не меньше 0),
//      <Link to="/">← Все привычки</Link>.
//      Пока данных нет (isPending): <p className="status">Загрузка…</p>.
//      Данные пришли, а такой привычки нет: <p className="muted">Привычка не найдена</p>.
// Подсказка: тот же ключ — данные сразу из кэша. Прошло 30 секунд
//      (staleTime) — в консоли будет ещё GET, это нормально.
// Действие: кликните «Чтение 20 минут».
// Страница: Осталось: 6



// ── ШАГ 7 · СТАТИСТИКА ─────────────────────────────────────────
// Что: StatsPage: useHabits((list) => ({ checks: сумма done, goals: сколько done >= target,
//      total: list.length })). <p className="checks">Отметок за неделю: N</p>,
//      <p className="goals">Выполнено целей: M из K</p>.
//      Пока данных нет: <p className="status">Загрузка…</p>.
// Действие: «Статистика».
// Страница: Отметок за неделю: 10, Выполнено целей: 1 из 4



// ── ШАГ 8 · 404 И ЛОВУШКА ──────────────────────────────────────
// Что: страница NotFound и ловушка ErrorBoundary уже готовы, подключите их.
//      App: Route * → NotFound, внутри Route с Layout.
//      Layout: ErrorBoundary вокруг <Outlet />, тогда ошибка одной
//      страницы не уберёт шапку.
// Действие: откройте /zzz.
// Страница: Страница не найдена
