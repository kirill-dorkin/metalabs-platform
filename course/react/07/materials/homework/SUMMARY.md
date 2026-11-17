# React #7. React Router: страницы и параметры — шпаргалка

## Маршруты (routes)
- `<Routes>` + `<Route path element>`.
- BrowserRouter — в main.tsx.
- `path="*"` — 404, если ничего не подошло.

## Ссылки (links)
- `<Link to="/menu">` — без перезагрузки.
- `<NavLink>` — класс active.
- `end` — для «/».

## Каркас (layout)
- Route внутри Route.
- Дочерний — в `<Outlet />`.
- `index` — страница по умолчанию.

## Параметры (:id)
- `path="product/:id"`.
- `const { id } = useParams()`.
- Строка → `Number(id)`, проверка undefined.

## Переходы (navigate)
- `const navigate = useNavigate()`.
- `navigate("/")`, `navigate(-1)`.
- После формы, заказа, входа.

## Адрес-фильтр (?query)
- `useSearchParams()`.
- `params.get("sort")` — строка или null.
- `setParams({ sort: "price" })`.

## Исключения и ловушки
1.  перезагружает страницу — состояние пропадает.
2. useParams всегда отдаёт строки — Number(id).
3. Адрес можно ввести любой — проверяйте «не найдено».
4. Нет  в Layout — дочерние страницы не видны.
5. NavLink на «/» без end активна везде.
6. Порядок Route не важен: выбирается самый точный путь, «*» — если ничего не подошло.
7. Хуки (useParams, useEffect) — до раннего return.
8. params.get(…) возвращает null, если параметра нет.
9. Состояние, нужное нескольким страницам, — выше Routes (в App).
10. Vite в режиме SPA отдаёт index.html на любой путь — так и нужно.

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
| Строка запроса | query string | «квери» | `?sort=price` |
| Переход из кода | programmatic navigation | «навигейт» | `navigate("/")` |
| Вложенные маршруты | nested routes | «вложенные» | `Route в Route` |
| Главный дочерний | index route | «индекс» | `<Route index />` |
| Ловушка всего | catch-all | «звёздочка» | `path="*"` |
| История | history | «хистори» | `navigate(-1)` |
