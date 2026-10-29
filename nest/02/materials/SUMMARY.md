# NestJS #2. Контроллеры и маршруты: полный CRUD — шпаргалка

## REST (resource)
- `/products` — существительное.
- Метод — действие: GET, POST, PUT, PATCH, DELETE.
- Код — результат.

## PUT и PATCH (update)
- PUT — объект целиком, нет поля → 400.
- PATCH — только присланное.
- id — из адреса.

## Pipes (pipes)
- Слева направо: `DefaultValuePipe` → `ParseIntPipe`.
- `new ParseEnumPipe(Sort)` — только из enum.
- `ParseBoolPipe({ optional: true })`.

## Страницы (pagination)
- Фильтр → сортировка (копия) → slice.
- `{ items, total, page, pages }`.
- `?page=2&limit=3`.

## Вложенные (nested)
- `@Get(":id/products")`.
- categoryId — из адреса.
- Два контроллера — один сервис.

## Коды (status)
- 200 · 201 сам · `@HttpCode(204)`.
- 400 данные · 404 нет записи.
- 409 — мешают другие данные.

## Исключения и ловушки
1. PUT без всех полей — 400, иначе часть данных пропадёт.
2. stock: 0 — тоже значение: проверяйте === undefined, а не !stock.
3. DefaultValuePipe — раньше ParseIntPipe, иначе пустой параметр даст 400.
4. ParseEnumPipe не пустит значение не из enum — 400 до вызова метода.
5. Без { optional: true } ParseBoolPipe требует параметр всегда.
6. sort меняет массив — сортируйте копию [...list].
7. DELETE с @HttpCode(204) ничего не возвращает.
8. id не меняем через PATCH — берём из адреса.
9. Слова (stats) — выше :id и :id/products.
10. 409 — запрос верный, но мешают данные: slug занят, есть товары.

## Словарь разработчика
| Термин | English | Как говорят | Пример |
|---|---|---|---|
| Ресурс | resource | «ресурс» | `/products` |
| Создать · прочитать · изменить · удалить | CRUD | «крад» | `POST GET PATCH DELETE` |
| Заменить целиком | PUT | «пут» | `@Put(":id")` |
| Изменить часть | PATCH | «патч» | `@Patch(":id")` |
| Нет содержимого | No Content | «ноу контент» | `204` |
| Конфликт | Conflict | «конфликт» | `409` |
| Постраничный вывод | pagination | «пагинация» | `?page&limit` |
| Значение по умолчанию | default value | «дефолт» | `DefaultValuePipe` |
| Перечисление | enum | «енам» | `ParseEnumPipe` |
| Необязательный | optional | «опшнл» | `{ optional: true }` |
| Вложенный маршрут | nested route | «нестед роут» | `/categories/:id/products` |
| Параметр пути | path param | «пас парам» | `@Param("id")` |
| Строка запроса | query string | «квери» | `@Query("page")` |
| Тело запроса | request body | «боди» | `@Body()` |
