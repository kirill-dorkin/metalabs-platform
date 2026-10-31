# Марафон MetaLabs · Блок 3 · Кабинет бариста Zerno на React

Гости кофейни уже заказывают на сайте (блок 2). Теперь — **вторая сторона**: за 6 часов вы сделаете кабинет, в котором бариста видит заказы в реальном времени, двигает их по статусам «Новый → Готовится → Готов → Выдан», ставит закончившиеся позиции в стоп-лист, а администратор смотрит выручку за день. Вход по паролю, страницы защищены, роли разные. В конце — ссылка на Vercel в портфолио.

**Сервер уже есть.** В `src/api/fake.ts` живёт учебный сервер прямо в браузере: отвечает с задержкой, хранит данные, проверяет права, раз в 40 секунд «присылает» новый заказ. Его контракт (адреса и типы) — ровно тот, который в блоке 4 вы реализуете на NestJS. Тогда кабинет переключится на настоящий сервер **одной строкой в `.env`**, без правки компонентов.

**Правила марафона**

- Работаем по этапам. После каждого — сверка с фото и коммит.
- Отстали? У преподавателя есть архив «как должно быть после этапа N» — берёте его и идёте дальше со всеми.
- Код пишем сами. Здесь — задания: что сделать, зачем и как проверить.
- Готовое не трогаем: `src/api/*` (сервер и контракт), `src/styles.css` (вся вёрстка — марафон про React), `src/format.ts` (деньги и время), картинки в `public/img`.

---

## Этап 0 · Старт (0:00–0:20)

**Что:**

1. Распакуйте архив, откройте папку `zerno-admin-start` в VS Code.
2. `npm install`, затем `npm run dev` → откройте адрес из терминала (`http://localhost:5173`). Видите «Кабинет Zerno» — всё работает.
3. `git init`, коммит «Старт марафона».
4. Прочитайте `src/api/types.ts` — это **контракт**: какие есть `Order`, `Product`, `User`, `Stats`, какие статусы, какие подписи (`STATUS_TITLES`, `NEXT_STATUS`). Потом шапку `src/api/http.ts` — таблицу адресов будущего сервера.

**Как пользоваться API:** только через `import { api } from "./api"` (или `"../api"` из папок). Функции: `api.getOrders()`, `api.getOrder(id)`, `api.setOrderStatus(id, status)`, `api.getProducts()`, `api.setProductAvailable(id, available)`, `api.login(email, password)`, `api.getStats()`. Все возвращают `Promise`; при ошибке бросают `ApiError` с полями `status` (401, 403, 404, 409) и `message`.

**Проверка:** в консоли браузера наберите `zernoReset()` — страница перезагрузится (это сброс учебных данных к началу, пригодится).

---

## Классы (стили готовы)

| Где | Классы |
| --- | --- |
| Каркас | `app` · `sidebar` · `sidebar__logo` · `sidebar__nav` · `sidebar__link` (NavLink сам добавит `active`) · `sidebar__count` · `sidebar__user` · `main` |
| Общее | `page-head` · `page-title` · `status` (загрузка) · `error` · `empty` · `muted` · `chip` · `chip--delivery` · `chip--live` · `back-link` · `button` · `button--ghost` · `button--danger` · `button--small` · `button--wide` |
| Доска | `board` · `column` · `column__head` · `column__count` · `column__list` |
| Карточка заказа | `order` + `order--new`/`--cooking`/`--ready` + `order--late` · `order__top` · `order__number` · `order__time` · `order__customer` · `order__items` · `order__comment` · `order__bottom` · `order__total` |
| Страница заказа | `detail` · `panel` · `lines` (таблица) · `facts` (`dl`) · `actions` |
| Меню | `toolbar` · `search` · `tabs` · `tab` + `is-active` · `products` · `product` + `product--off` · `product__image` · `product__title` · `product__meta` · `product__price` · `switch` (`role="switch"`, `aria-checked`) |
| Вход | `login` · `login__card` · `login__logo` · `field` · `field__label` · `field__input` · `hint` |
| Статистика | `kpis` · `kpi` · `kpi__value` · `kpi__label` · `bars` · `bar` · `bar__track` · `bar__fill` · `bar__value` |

---

## Этап 1 · Каркас и маршруты (0:20–1:05)

| Каркас | Нет такой страницы |
| --- | --- |
| ![](photos/stage-1-layout-desktop.png) | ![](photos/stage-1-404-desktop.png) |

### 1.1 Провайдеры · *повторяем: React Router (урок 7), TanStack Query (15)*

**Что:** в `src/main.tsx` создайте `queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })` и оберните `<App />`: снаружи `QueryClientProvider`, внутри `BrowserRouter`.

**Зачем:** `QueryClient` — общий кэш всех запросов: две страницы, которые просят заказы, получат их из одного места. `retry: false` — ошибка видна сразу, без трёх повторов.

### 1.2 Каркас `components/Layout.tsx`

**Что:** `div.app` → `aside.sidebar` + `main.main`:

- в `aside`: `NavLink.sidebar__logo` на `/` (картинка `/img/logo.svg` и текст «Zerno» + `<small>кабинет бариста</small>`), затем `nav.sidebar__nav` с двумя `NavLink.sidebar__link`: «Заказы» (`to="/"` **с атрибутом `end`**) и «Меню и стоп-лист» (`/menu`);
- в `main` — `<Outlet />`: сюда роутер подставит текущую страницу.

**Зачем `end`:** без него ссылка на `/` считается активной на любой странице — все адреса начинаются с `/`.

### 1.3 Маршруты в `App.tsx`

**Что:** замените заглушку на `<Routes>`: один родительский `<Route element={<Layout />}>`, внутри — `index` → `OrdersPage`, `menu` → `MenuPage`, `*` → `NotFound`. Создайте в `pages/` три компонента: `OrdersPage` и `MenuPage` пока возвращают только `h1.page-title`; `NotFound` — заголовок «Такой страницы нет», текст и `Link.button` «К заказам».

**Проверка:** боковая панель на всех страницах, активный пункт подсвечен карамельным. Адрес `/nope` — «Такой страницы нет» **внутри** каркаса. F5 на `/menu` — открывается меню (Vite отдаёт `index.html` на любой адрес).

**Коммит:** «Этап 1: каркас и маршруты».

---

## Этап 2 · Доска заказов (1:05–2:10)

![Доска заказов](photos/stage-2-board-desktop.png)

### 2.1 Свой хук `useOrders` · *повторяем: свои хуки (14), useQuery (15)*

**Что:** файл `src/hooks.ts`:

```ts
export function useOrders() {
  return useQuery({ queryKey: ["orders"], queryFn: api.getOrders, refetchInterval: 5000 });
}
```

**Зачем:** компоненты не знают про ключи кэша и функции API — они просят «дай заказы». Когда в блоке 4 сменится сервер, хуки останутся теми же. `refetchInterval` — опрашиваем сервер каждые 5 секунд: новые заказы появятся сами (в блоке 5 заменим опрос на WebSocket).

### 2.2 Доска `pages/OrdersPage.tsx` · *повторяем: списки и ключи (4), условный рендер (1)*

**Что:**

- `div.page-head`: `h1` «Заказы» и `span.chip.chip--live` «обновляется каждые 5 с»;
- пока грузится — `p.status` «Загружаем заказы…»; ошибка — `p.error` с `error.message`;
- `div.board` из трёх колонок для статусов `["new", "cooking", "ready"]`: `section.column` → `h2.column__head` (`STATUS_TITLES[status]` и `span.column__count` с количеством) → `ul.column__list` с карточками. Пустая колонка — `p.empty` «Пусто»;
- внутри колонки **старые сверху** (кто раньше заказал, тот раньше получит): `.sort((a, b) => a.createdAt.localeCompare(b.createdAt))`.

**Важно:** колонки — это `filter` по одному массиву `orders.data`, а не три разных состояния. Данные одни — представлений сколько угодно.

### 2.3 Карточка `components/OrderCard.tsx` · *повторяем: props (2), шаблонные строки*

**Что:** `({ order }: { order: Order })` → `li` с классами `order order--${order.status}` и `order--late`, если заказ не готов и прошло больше 15 минут (`minutesAgo` из `format.ts`):

- `div.order__top`: `Link.order__number` «№2508» на `/orders/${order.id}` и `span.order__time` — `timeAgo(order.createdAt)`;
- `div.order__customer`: имя и `chip` — «доставка» (`chip--delivery`) или «с собой»;
- `ul.order__items`: `<b>2 ×</b> Капучино`;
- комментарий, если есть: `p.order__comment` «💬 …»;
- `div.order__bottom`: `span.order__total` — `money(order.total)`.

### 2.4 Счётчик новых в меню

**Что:** в `Layout` вызовите тот же `useOrders()` и посчитайте заказы со статусом `new`. Если больше нуля — `span.sidebar__count` рядом со словом «Заказы».

**Зачем:** второй `useOrders` **не делает** второй запрос — данные берутся из общего кэша по ключу `["orders"]`. Откройте вкладку Network и убедитесь.

**Проверка:** 3 колонки как на фото, у новых — красная полоса, у готовящихся — карамельная. Подождите 40 секунд — сам появится новый заказ, счётчик в меню увеличится. В консоли каждые 5 секунд — `Сервер: GET /orders`.

**Коммит:** «Этап 2: доска заказов».

---

## ☕ Перерыв (2:10–2:25)

---

## Этап 3 · Статусы и страница заказа (2:25–3:20)

| Кнопки статусов | Страница заказа |
| --- | --- |
| ![](photos/stage-3-board-desktop.png) | ![](photos/stage-3-order-desktop.png) |

### 3.1 Мутация `useSetStatus` · *повторяем: мутации и инвалидация (16)*

**Что:** в `hooks.ts`:

```ts
export function useSetStatus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, status }: { id: number; status: OrderStatus }) => api.setOrderStatus(id, status),
    onSuccess: (order) => {
      qc.setQueryData(["orders", order.id], order);               // карточка заказа — сразу
      qc.invalidateQueries({ queryKey: ["orders"], exact: true });  // список — перезапросить
    },
  });
}
```

И `useOrder(id)` — `useQuery` с ключом `["orders", id]` и `queryFn: () => api.getOrder(id)`.

**Зачем `exact: true`:** без него инвалидируются **все** ключи, начинающиеся с `"orders"`, — и каждая открытая страница заказа тоже уйдёт на сервер.

### 3.2 Кнопка на карточке

**Что:** в `OrderCard`: `const setStatus = useSetStatus()` и `const next = NEXT_STATUS[order.status]`. Если `next` есть — в `order__bottom` кнопка `button.button--small` с текстом `next.action` («Начать готовить», «Готово», «Выдан гостю»), по клику — `setStatus.mutate({ id: order.id, status: next.to })`. Пока идёт запрос — `disabled` и текст «…». Ошибка — `p.error` под карточкой.

**Зачем мутация в каждой карточке:** у каждой своя `isPending` — заблокируется только нажатая кнопка, а не вся доска.

### 3.3 Страница заказа `pages/OrderPage.tsx` · *повторяем: useParams (7)*

**Что:** маршрут `orders/:id` в `App.tsx`. В странице: `const id = Number(useParams().id)` (из адреса приходит **строка**), `useOrder(id)`.

- загрузка — `p.status`; ошибка (например, `/orders/999` → 404) — `Link.back-link` «← Все заказы» и `p.error`;
- `Link.back-link`, `div.page-head` с `h1` «Заказ №…» и `chip` — `STATUS_ONE[o.status]`;
- `div.detail` из двух `section.panel`: «Состав» — `table.lines` (название, `2 × 190 сом`, сумма; в `tfoot` — «Итого») и `div.actions` с кнопкой следующего статуса и `button.button--danger` «Отменить заказ» (только для `new` и `cooking`, через `confirm()`); «Гость» — `dl.facts`: имя, телефон-ссылка `tel:`, получение (доставка с адресом или «заберёт сам»), время `clock(...)` · `timeAgo(...)`, комментарий.

**Проверка:**
1. «Начать готовить» → карточка переезжает в «Готовятся» без перезагрузки.
2. Откройте заказ, нажмите кнопку там, вернитесь «← Все заказы» — доска уже обновлена.
3. Откройте **две вкладки**, в одной переведите заказ, в другой нажмите ту же кнопку — сервер ответит 409 «Заказ уже в другом статусе — обновите доску», и вы увидите это сообщение.

**Коммит:** «Этап 3: статусы и страница заказа».

---

## Этап 4 · Меню и стоп-лист (3:20–4:15)

| Стоп-лист | Поиск |
| --- | --- |
| ![](photos/stage-4-menu-desktop.png) | ![](photos/stage-4-search-desktop.png) |

### 4.1 Хуки меню · *повторяем: оптимистичное обновление (16)*

**Что:** `useProducts()` — ключ `["products"]`. `useToggleProduct()` — мутация `(p: Product) => api.setProductAvailable(p.id, !p.available)` **с оптимистичным обновлением**:

- `onMutate`: отменить текущие запросы `["products"]`, запомнить старый список, сразу положить в кэш список, где у этой позиции `available` перевёрнут; вернуть `{ prev }`;
- `onError`: вернуть `prev` в кэш (откат);
- `onSettled`: инвалидировать `["products"]`.

**Зачем:** переключатель двигается **мгновенно**, а не через 300 мс ожидания сервера. Если сервер откажет — вернётся назад.

### 4.2 Страница `pages/MenuPage.tsx` · *повторяем: управляемые формы (6), useState (3)*

**Что:**

- состояние: `query` (строка поиска) и `category` (`Category | "all"`);
- `div.page-head`: заголовок и `chip` «в стоп-листе: N» (сколько `available === false`);
- `div.toolbar`: `input.search` (`type="search"`, управляемый) и `div.tabs` — кнопки `tab` «Всё», «Кофе», «Не кофе», «Десерты», «Зерно домой» (`CATEGORY_TITLES`), у выбранной — `is-active`;
- `ul.products`: `li.product` (+ `product--off`, если закончилось): картинка, название и `product__meta` «Кофе · 300 мл · есть/закончилось», цена, и переключатель:

```tsx
<button className="switch" role="switch" aria-checked={p.available}
        aria-label={`${p.title}: ${p.available ? "есть" : "в стоп-листе"}`}
        onClick={() => toggle.mutate(p)} />
```

- ничего не нашли — `p.empty` «Ничего не нашли».

**Важно:** отфильтрованный список — **не состояние**. Это вычисление при каждом рендере: `products.data.filter(...)` по `query` и `category`. Состояние — только то, что ввёл человек.

**Проверка:** «Айс-латте» уже в стоп-листе (серый). Переключите любую позицию — переключатель двигается сразу, счётчик меняется, после F5 — сохранилось. Поиск «латте» → Латте, Айс-латте, Матча-латте; вместе с вкладкой «Не кофе» → только Матча-латте.

**Коммит:** «Этап 4: меню и стоп-лист».

---

## Этап 5 · Вход и защита страниц (4:15–5:15)

| Вход | Телефон после входа |
| --- | --- |
| ![](photos/stage-5-login-desktop.png) | ![](photos/stage-5-board-mobile.png) |

### 5.1 Контекст входа `auth/AuthContext.tsx` · *повторяем: Context API (9)*

**Что:**

- `AuthContext` с типом `{ user: User | null; login(email, password): Promise<void>; logout(): void }`;
- `AuthProvider`: состояние `session` (`Session | null`). Начальное значение — **функция**, которая читает `localStorage["zerno-session"]` и сразу вызывает `setToken(s?.token ?? null)` — чтобы после F5 первый же запрос ушёл с токеном;
- `login`: `await api.login(...)` → `setToken(s.token)` → сохранить в `localStorage` → `setSession(s)`. Ошибку **не ловим** — её покажет форма;
- `logout`: `setToken(null)`, удалить из `localStorage`, `setSession(null)` и `queryClient.clear()` — данные прошлого сотрудника не должны увидеть следующие;
- `useAuth()` — `useContext` + понятная ошибка, если вызвали вне провайдера.

В `main.tsx` оберните `<App />` в `<AuthProvider>` **внутри** `QueryClientProvider` (провайдер берёт `useQueryClient`).

### 5.2 Охрана `auth/RequireAuth.tsx`

**Что:** `({ children })`: нет `user` → `<Navigate to="/login" replace state={{ from: location.pathname }} />`, иначе — `children`.
В `App.tsx`: маршрут `/login` → `LoginPage` **снаружи** каркаса, а каркас — `element={<RequireAuth><Layout /></RequireAuth>}`.

### 5.3 Страница входа `pages/LoginPage.tsx` · *повторяем: формы (6)*

**Что:** `div.login` → `form.login__card`: логотип, `h1` «Вход для сотрудников», два управляемых поля (`type="email"` с `autoComplete="username"`, `type="password"` с `autoComplete="current-password"`), `p.error`, кнопка «Войти» (на время запроса — `disabled` и «Входим…»). Если `isFake` — `p.hint` с учебными входами.

На `submit`: `preventDefault`, `try { await login(...); navigate(from, { replace: true }) } catch (err) { показать err.message }`. `from` — из `useLocation().state`, иначе `"/"`. Если уже вошли — сразу `<Navigate to={from} replace />`.

### 5.4 Кто вошёл

**Что:** в `Layout` — `div.sidebar__user`: имя, роль («бариста» / «администратор») и `button.button--ghost.button--small` «Выйти».

**Проверка:**
1. Откройте `/menu` без входа — перекинет на `/login`. Неверный пароль — «Неверная почта или пароль».
2. Войдите как бариста — откроется **`/menu`** (туда, куда шли), а не главная.
3. F5 — вы всё ещё внутри. «Выйти» — снова `/login`, кнопка «Назад» в браузере не пускает обратно.
4. Телефон 390px — панель сверху, пункты листаются, всё помещается.

**Коммит:** «Этап 5: вход и защита страниц».

---

## Этап 6 · Статистика, роли, Vercel (5:15–6:00)

| Администратор | Бариста на `/stats` |
| --- | --- |
| ![](photos/stage-6-stats-desktop.png) | ![](photos/stage-6-forbidden-desktop.png) |

### 6.1 Статистика

**Что:** `useStats()` — ключ `["stats"]`, `refetchInterval: 30_000`. Страница `pages/StatsPage.tsx`: `page-head` с заголовком «Сегодня» и чипами по статусам (`byStatus`); `div.kpis` из трёх `kpi` — заказов, выручка, средний чек (`money`); `section.panel` «Топ-5 позиций» — `ul.bars`, у каждого `li.bar`: название, `span.bar__track` → `span.bar__fill` с `style={{ display: "block", width: `${(t.qty / max) * 100}%` }}`, число.

### 6.2 Роли

**Что:** у `RequireAuth` — необязательный `role?: Role`: если роль не та — `p.error` «Эта страница — только для администратора». Маршрут `stats` — `<RequireAuth role="admin"><StatsPage /></RequireAuth>`. В `Layout` ссылку «Статистика» видит только `user?.role === "admin"`.

**Главное:** скрыть ссылку и закрыть страницу — это **удобство**, а не защита. Любой может вызвать `api.getStats()` из консоли. Защищает **сервер**: учебный отвечает 403 бариста — попробуйте в консоли. В блоке 4 эту проверку вы напишете сами на NestJS.

### 6.3 Публикация · *повторяем: GitHub (HTML #15)*

1. Репозиторий `zerno-admin` на GitHub, `git push`.
2. **Vercel:** Add New → Project → Import → Framework: **Vite** → Deploy. Файл `vercel.json` уже в проекте: он отдаёт `index.html` на любой адрес, иначе F5 на `/menu` даст 404.
3. Откройте ссылку с телефона, войдите как бариста.
4. `README.md` — шаблон уже в проекте: вставьте свою ссылку и скриншот доски.

**Своя тема:** если в блоках 1–2 у вас была своя тема (цветы, барбершоп) — поменяйте цвета в `:root` файла `styles.css` (это единственная разрешённая правка в нём) и подписи в `STATUS_TITLES`.

---

## Чек-лист готового проекта

- [ ] Каркас с боковой панелью, активный пункт, страница 404 внутри каркаса
- [ ] Доска из трёх колонок обновляется сама, новый заказ приходит без F5, счётчик в меню
- [ ] Кнопки статусов на карточке и на странице заказа, отмена с подтверждением, ошибка 409 видна
- [ ] Стоп-лист: поиск и вкладки вместе, переключатель двигается сразу и переживает F5
- [ ] Без входа — на `/login`, после входа — туда, куда шли; выход чистит данные
- [ ] Статистика только администратору, бариста видит отказ
- [ ] `npm run build` проходит без ошибок TypeScript
- [ ] Сайт на Vercel, F5 на любой странице работает, README со ссылкой и скриншотом
