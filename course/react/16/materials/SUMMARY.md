# React #16. Мутации и инвалидация кэша — шпаргалка

## Мутация (useMutation)
- `useMutation({ mutationFn })` описывает изменение.
- `mutate(x)` запускает по клику или отправке формы.
- isPending, isError, error, как у запросов.

## Перезапрос (invalidate)
- `invalidateQueries({ queryKey })` в onSuccess.
- Список на экране загрузится заново.
- Поле очищают в `mutate(x, { onSuccess })`.

## Ответ в кэш (setQueryData)
- Сервер вернул объект: кладём его сами.
- `setQueryData(key, (old) => …)`.
- Без лишнего GET.

## Связанные ключи (keys)
- Все экраны с изменёнными данными: все их ключи.
- `["products"]` задевает и `["products", 5]`.
- `useIsMutating()`: сколько изменений идёт.

## Оптимистично (optimistic)
- onMutate: cancelQueries, снимок, setQueryData.
- onError: вернуть снимок из context.
- onSettled: invalidate после успеха и ошибки.

## Интерфейс (UX)
- Кнопка disabled, пока isPending.
- Ошибку сервера показываем текстом.
- `mutate` только по событию, не в теле компонента.

## Исключения и ловушки
1. После мутации кэш сам не обновится: нужен invalidate или setQueryData.
2. Забыли связанный ключ (stats): счётчик устарел.
3. Без снимка в onMutate нечем откатить.
4. Без cancelQueries старый ответ затрёт оптимистичное изменение.
5. mutate только по событию, не в теле компонента.
6. Очищайте форму в onSuccess, а не сразу.
7. onSettled вызывается и при успехе, и при ошибке.
8. Мутации не кэшируются и не повторяются сами.
9. invalidateQueries по префиксу задевает все похожие ключи.
10. Учебный server.ts хранит данные в localStorage: очистите его, чтобы начать заново.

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
| Что передали в mutate | variables | «вэриаблз» | `remove.variables` |
| Идут мутации | useIsMutating | «из мьютейтинг» | `индикатор` |
| Серверная проверка | server validation | «валидация» | `ошибка от API` |
