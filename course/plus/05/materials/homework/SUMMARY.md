# Тесты кода #2. Тесты компонентов React — шпаргалка

## Страница (render, screen)
- `render(<Card />)` рисует компонент.
- Ищем через `screen`.
- Страницу без браузера даёт `jsdom`.

## Поиск (getByRole)
- Кнопка: `getByRole("button", { name: "Проверить" })`.
- Поле: `getByLabelText("Номер карты")`.
- По классу не ищем: человек его не видит.

## Действия (userEvent)
- `await userEvent.click(button)`.
- `await userEvent.type(field, "77")`.
- Функция теста `async`.

## Три поиска (get, query, find)
- `getBy`: есть сейчас.
- `queryBy`: проверяю, что нет.
- `await findBy`: появится скоро.

## Сервер (vi.fn)
- `vi.fn(async () => Response.json({ sale: 10 }))`.
- `vi.stubGlobal("fetch", fakeFetch)` до нажатия.
- Ошибка: `new Response("", { status: 500 })`.

## Проверка (jest-dom)
- `toBeInTheDocument()`, `toBeDisabled()`.
- `toHaveTextContent("…")`, `toHaveValue("…")`.
- Адрес: `toHaveBeenCalledWith("/api/cards/77")`.

## Исключения и ловушки
1. getBy падает, если не нашёл: для «этого нет» берите queryBy.
2. getByText("Привет") не найдёт «Привет, Айпери!»: строка сравнивается целиком.
3. Нашлось два одинаковых элемента: getBy падает с «Found multiple elements», берите getAllBy или точную надпись.
4. findBy ждёт одну секунду, потом падает.
5. document is not defined: в настройках нет environment: "jsdom".
6. Invalid Chai property: toBeInTheDocument: не подключён src/setup.ts с jest-dom.
7. Без очистки (cleanup в src/setup.ts) второй тест увидит и страницу первого.
8. Подставной fetch не доказывает, что настоящий сервер отвечает так же.
9. jsdom ничего не показывает: цвета и расположение на странице так не проверить.

## Словарь разработчика
| Термин | English | Как говорят | Пример |
|---|---|---|---|
| Тест компонента | component test | «компонент тест» | `render(<Card />)` |
| Нарисовать | render | «рендер» | `render(<Card />)` |
| Страница без браузера | jsdom | «джей-эс-дом» | `environment: "jsdom"` |
| Роль на странице | role | «роль» | `getByRole("button")` |
| Подпись поля | label | «лейбл» | `getByLabelText("Номер карты")` |
| Предупреждение | alert | «алерт» | `role="alert"` |
| Действие человека | user event | «юзер ивент» | `await userEvent.click(button)` |
| Найти сейчас | get | «гет» | `getByText` |
| Проверить, что нет | query | «квери» | `queryByText` |
| Дождаться | find | «файнд» | `await findByText` |
| Подставная функция | mock | «мок» | `vi.fn(async () => …)` |
| Заглушка | stub | «стаб» | `vi.stubGlobal("fetch", …)` |
