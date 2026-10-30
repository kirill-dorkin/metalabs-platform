# React #16. Мутации и инвалидация кэша — шпаргалка

## Мутация (useMutation)
- `useMutation({ mutationFn, onSuccess })`.
- `mutate(vars)` — по событию.
- isPending, isError, variables.

## Перезапрос (invalidate)
- `invalidateQueries({ queryKey })`.
- Активные — перезапрос сразу.
- Все связанные ключи.

## Ответ в кэш (setQueryData)
- Сервер вернул объект — кладём сами.
- `setQueryData(key, (old) => …)`.
- Без лишнего GET.

## Оптимистично (optimistic)
- onMutate: cancel, снимок, setQueryData.
- onError: вернуть снимок.
- onSettled: invalidate.

## Колбэки (callbacks)
- В useMutation — про кэш.
- В mutate(x, {…}) — про форму.
- onSettled — всегда.

## Интерфейс (UX)
- Кнопка disabled при isPending.
- Ошибка сервера — текстом.
- useIsMutating — общий индикатор.

## Исключения и ловушки
1. После мутации кэш сам не обновится — invalidate или setQueryData.
2. Забыли связанный ключ (stats) — счётчик устарел.
3. Без снимка в onMutate нечем откатить.
4. Без cancelQueries старый ответ затрёт оптимистичное изменение.
5. mutate только по событию, не в рендере.
6. Очищайте форму в onSuccess, а не сразу.
7. onSettled вызывается и при успехе, и при ошибке.
8. Мутации не кэшируются и не повторяются сами.
9. invalidateQueries по префиксу задевает все похожие ключи.
10. Учебный server.ts хранит данные в localStorage — очистите его, чтобы начать заново.

## Словарь разработчика
| Термин | English | Как говорят | Пример |
|---|---|---|---|
| Мутация | mutation | «мутейшн» | `useMutation` |
| Запустить | mutate | «мьютейт» | `add.mutate(x)` |
| Функция мутации | mutationFn | «мутейшн фн» | `addItem` |
| Инвалидация | invalidation | «инвалидейт» | `invalidateQueries` |
| Записать в кэш | setQueryData | «сет квери дата» | `ответ → кэш` |
| Прочитать кэш | getQueryData | «гет квери дата» | `снимок` |
| Отменить запросы | cancelQueries | «кэнсел» | `перед оптимистичным` |
| Оптимистичное обновление | optimistic update | «оптимистик» | `onMutate` |
| Откат | rollback | «ролбэк» | `onError → prev` |
| Снимок | snapshot | «снапшот» | `return { prev }` |
| Завершение | onSettled | «он сетлд» | `успех или ошибка` |
| Переменные мутации | variables | «вэриаблз» | `что отправили` |
| Идут мутации | useIsMutating | «из мьютейтинг» | `индикатор` |
| Серверная проверка | server validation | «валидация» | `ошибка от API` |
