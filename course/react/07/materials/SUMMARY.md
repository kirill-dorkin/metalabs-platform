# React #7. React Router: страницы и параметры — шпаргалка

## Маршруты (routes)
- `<Routes>` и `<Route path element>`.
- BrowserRouter уже в main.tsx.
- `path="*"`: «не найдено», если ничего не подошло.

## Ссылки (links)
- `<Link to="/menu">`: без перезагрузки.
- `<NavLink>`: класс active на своей странице.
- `end` у NavLink: горит только на точном адресе.

## Каркас (layout)
- Route внутри Route.
- Вложенная страница в `<Outlet />`.
- `index`: страница по адресу каркаса.

## Параметры (:id)
- `path="film/:id"`.
- `const { id } = useParams()`.
- Строка: `Number(id)`, проверка «не найден».

## Переходы (navigate)
- `const navigate = useNavigate()`.
- `navigate("/thanks")`, `navigate(-1)`.
- После заказа, оплаты, входа.

## Адрес-фильтр (?sort)
- `useSearchParams()`.
- `params.get("sort")`: строка или null.
- `setParams({ sort: "year" })`, `setParams({})`.

## Исключения и ловушки
1. `<a href>` перезагружает страницу: состояние пропадает.
2. useParams всегда отдаёт строки: Number(id).
3. Адрес можно ввести любой: проверяйте «не найдено».
4. Нет `<Outlet />` в Layout: вложенные страницы не видны.
5. NavLink без end горит и на вложенных адресах: «Меню» на /menu/2.
6. Порядок Route не влияет: выбирается самый точный путь, «*» срабатывает, если ничего не подошло.
7. Хуки (useParams, useNavigate) вызывают до раннего return.
8. params.get(…) возвращает null, если параметра нет.
9. setParams с объектом заменяет все параметры: чтобы сохранить остальные, меняют копию.
10. Состояние, нужное нескольким страницам, держат выше Routes (в App) и передают пропсами: `element={<Menu city={city} />}`.
11. Vite в режиме разработки отдаёт index.html на любой путь: так и нужно.

## Словарь разработчика
| Термин | English | Как говорят | Пример |
|---|---|---|---|
| Маршрутизация | routing | «роутинг» | `<Routes>` |
| Маршрут | route | «роут» | `<Route path="menu" />` |
| Одностраничное приложение | SPA | «эс-пи-эй» | `single page app` |
| Ссылка | link | «линк» | `<Link to="/menu">` |
| Активная ссылка | active link | «актив» | `<NavLink> → .active` |
| Каркас | layout | «лейаут» | `<Layout />` |
| Место для страницы | outlet | «аутлет» | `<Outlet />` |
| Параметр адреса | URL param | «парам» | `:id → useParams()` |
| Параметры поиска | query string | «квери» | `?sort=year` |
| Переход из кода | programmatic navigation | «навигейт» | `navigate("/")` |
| Вложенные маршруты | nested routes | «вложенные» | `Route в Route` |
| Страница по умолчанию | index route | «индекс» | `<Route index />` |
| Маршрут «всё остальное» | catch-all | «звёздочка» | `path="*"` |
| История переходов | history | «хистори» | `navigate(-1)` |
