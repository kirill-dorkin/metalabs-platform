// ═══════════════════════════════════════════════════════════════
//  React #16 · Практика урока · ТЗ: список покупок с сервером
//
//  Запуск: в терминале VS Code один раз «npm install»,
//  потом «npm run dev» и откройте адрес из терминала
//  (обычно http://localhost:5173). Сохранили — страница обновилась сама.
//  Проверка типов: «npm run check» — 0 ошибок.
//  Пока файл пустой, страница белая, в консоли ошибка про default: так и
//  надо. Начните шаг 1 с export default function App() { return ( … ); }
//  Добавили useState или useEffect и сохранили — состояние начнётся
//  сначала. Это нормально: повторите действия.
//
//  Готово: main.tsx (QueryClientProvider), src/server.ts — учебный «сервер»:
//  getItems, addItem, toggleItem, deleteItem. Каждый запрос он печатает в консоль.
// ═══════════════════════════════════════════════════════════════


// ── ШАГ 1 · СПИСОК (useQuery — повтор) ─────────────────────────
// Что: const items = useQuery({ queryKey: ["items"], queryFn: getItems });
//      <main><h1>Покупки</h1>, <ul className="items">: <span>название</span>.
// Проверка: Сервер: GET /items
// Страница: Хлеб, Молоко



// ── ШАГ 2 · ДОБАВИТЬ (новое: useMutation) ──────────────────────
// Что: const queryClient = useQueryClient();
//      const add = useMutation({
//        mutationFn: addItem,
//        onSuccess: () => queryClient.invalidateQueries({ queryKey: ["items"] }),
//      });
//      <form>: input (title в useState) и кнопка «Добавить» → add.mutate(title).
// Действие: введите «Сыр», «Добавить».
// Проверка: Сервер: POST /items
//           Сервер: GET /items
// Подсказка: invalidateQueries помечает список устаревшим — и он перезапрашивается.



// ── ШАГ 3 · ПОКА СОХРАНЯЕМ ─────────────────────────────────────
// Что: add.isPending — кнопка disabled и <span className="saving">Сохраняем…</span>.
// Действие: в консоли localStorage.clear(), обновите страницу (F5) и снова
//           добавьте «Сыр».
// Страница: на миг «Сохраняем…», кнопка бледная. Потом Хлеб, Молоко, Сыр



// ── ШАГ 4 · ОШИБКА МУТАЦИИ ─────────────────────────────────────
// Что: add.isError — <p className="error">{add.error.message}</p>.
// Действие: нажмите «Добавить» с пустым полем.
// Проверка: Сервер: POST /items
// Страница: Пустое название (GET не было — onSuccess не вызвался)



// ── ШАГ 5 · ОТМЕТИТЬ: ОТВЕТ СРАЗУ В КЭШ (setQueryData) ─────────
// Что: const toggle = useMutation({ mutationFn: toggleItem,
//        onSuccess: (updated) => queryClient.setQueryData<Item[]>(["items"],
//          (old) => old?.map((i) => (i.id === updated.id ? updated : i))) });
//      Кнопка «✓» в строке; купленное — <li className="bought">.
// Действие: «✓» у Хлеба.
// Проверка: Сервер: PATCH /items/1
// Подсказка: GET не нужен — сервер вернул обновлённый товар, кладём его сами.



// ── ШАГ 6 · УДАЛИТЬ СРАЗУ (оптимистичное обновление) ───────────
// Что: const remove = useMutation({ mutationFn: deleteItem,
//        onMutate: async (id) => {
//          await queryClient.cancelQueries({ queryKey: ["items"] });
//          const prev = queryClient.getQueryData<Item[]>(["items"]);
//          queryClient.setQueryData<Item[]>(["items"], (old) => old?.filter((i) => i.id !== id));
//          return { prev };                         // снимок — на случай ошибки
//        },
//        onError: (_e, _id, ctx) => queryClient.setQueryData(["items"], ctx?.prev),
//        onSettled: () => queryClient.invalidateQueries({ queryKey: ["items"] }),
//      });
//      Кнопка «✕» в строке.
// Действие: «✕» у Молока — строка исчезает сразу, до ответа сервера.
// Проверка: Сервер: DELETE /items/2
//           Сервер: GET /items



// ── ШАГ 7 · ОЧИСТИТЬ ПОЛЕ ПОСЛЕ УСПЕХА ─────────────────────────
// Что: add.mutate(title, { onSuccess: () => setTitle("") }) — колбэк одного вызова.
// Действие: «Масло», «Добавить».
// Проверка: Сервер: POST /items
//           Сервер: GET /items
// Страница: поле снова пустое



// ── ШАГ 8 · ДАННЫЕ НА «СЕРВЕРЕ» ────────────────────────────────
// Действие: обновите страницу (F5).
// Проверка: Сервер: GET /items
// Страница: Хлеб (куплен), Сыр, Масло — всё сохранилось на сервере
