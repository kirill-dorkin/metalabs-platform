# Марафон MetaLabs · Блок 4 · Свой API для Zerno на NestJS

В блоке 3 ваш кабинет бариста работал на учебном сервере в браузере. За 6 часов вы напишете **настоящий** сервер: меню и стоп-лист, приём заказов гостей (цены считает сервер, всё в одной транзакции), доску заказов с защитой от гонки, вход сотрудников по JWT, роли и статистику. В конце вы подключите к нему свой кабинет **одной строкой в `.env`** — и он заработает на вашей базе.

Это четвёртая серия Zerno: блок 1 — витрина, блок 2 — заказы гостей, блок 3 — кабинет персонала, **блок 4 — сервер для всех них**.

**Правила марафона**

- Работаем по этапам. После каждого — `npm run check:api -- N` (N — номер этапа) и сверка с «Проверкой». Коммит.
- Отстали? У преподавателя есть архив «как должно быть после этапа N».
- Код пишем сами; задания — в этом файле. Можно подглядывать в свои решения NestJS #8–#13 — так и работают в жизни.
- Готовое не трогаем: `src/prisma/prisma.service.ts`, `src/seed.ts`, `extra/seed-orders.ts`, `src/check.ts`.

**Контракт** — тот же, что у кабинета (блок 3, файл `src/api/http.ts`). Ваш сервер обязан отвечать ровно так, иначе кабинет не поймёт ответ:

| Метод и адрес | Кто | Ответ |
| --- | --- | --- |
| `GET /products` | все | `Product[]` |
| `PATCH /products/:id` `{ available }` | сотрудник | `Product` · 404 |
| `POST /orders` | все (гость) | `{ id, number, total }` · 400 · 409 |
| `GET /orders` · `GET /orders/:id` | сотрудник | `Order[]` · `Order` · 404 |
| `PATCH /orders/:id/status` `{ status }` | сотрудник | `Order` · 409 |
| `POST /auth/login` `{ email, password }` | все | `{ token, user }` · 401 |
| `GET /auth/me` | сотрудник | `User` · 401 |
| `GET /stats/today` | администратор | `Stats` · 403 |

---

## Этап 0 · Старт (0:00–0:20)

**Что:**

1. Распакуйте архив, откройте папку `zerno-api-start` в VS Code. Нужен Node.js 20.12+ (`node -v`).
2. `npm install`.
3. Скопируйте `.env.example` в `.env` и **замените** `JWT_SECRET` на свою длинную строку (хоть 40 случайных букв). `.env` в `.gitignore` — в git не попадёт.
4. `npm run db:reset` — создаст базу `prisma/dev.db` по миграции и зальёт сид: 14 позиций меню и двух сотрудников.
5. `npm start` → `http://localhost:3000/health` → `{"status":"ok"}`.
6. `npm run studio` — откроется Prisma Studio: посмотрите таблицы `Product` и `User`. Пароли лежат **хэшами** — так и должно быть.
7. `git init`, коммит «Старт марафона».

Посмотрите `prisma/schema.prisma` (модели `Product`, `User`) и `src/app.module.ts` (там уже глобальный `ValidationPipe`).

**Проверка:** `npm run check:api -- 0`:

```
── Этап 0
GET /health → 200 · {"status":"ok"}
```

---

## Этап 1 · Меню и стоп-лист (0:20–1:05)

### 1.1 Модуль меню · *повторяем: модули, контроллеры, сервисы (Nest #1–#3), Prisma (#8–#9)*

**Что:** файл `src/products/products.module.ts` — в одном файле DTO, сервис, контроллер и модуль (как в уроках):

- `AvailableDto` — одно поле `available`, `@IsBoolean({ message: "available: true или false" })`;
- `ProductsService`:
  - `list()` — все позиции по порядку `id`;
  - `setAvailable(id, available)` — нет позиции → `NotFoundException("Позиция 99 не найдена")`, иначе `update`;
- `ProductsController` на `"products"`: `@Get()` и `@Patch(":id")` с `ParseIntPipe` и `@Body() dto: AvailableDto`;
- `ProductsModule` — подключите в `imports` у `AppModule`.

**Зачем DTO из одного поля:** `ValidationPipe` с `forbidNonWhitelisted` отклонит любое лишнее поле. Попробуйте прислать `{ available: false, price: 1 }` — цену через этот адрес поменять нельзя.

**Проверка:** `npm run check:api -- 1`:

```
── Этап 1 · меню
GET /products → 200 · 14 шт., в стоп-листе: Айс-латте
PATCH /products/6 → 200 · Айс-латте: есть
PATCH /products/6 → 400 · available: true или false
PATCH /products/6 → 400 · property price should not exist
PATCH /products/99 → 404 · Позиция 99 не найдена
PATCH /products/6 → 200 · Айс-латте: стоп-лист
```

**Коммит:** «Этап 1: меню и стоп-лист».

---

## Этап 2 · Заказ гостя (1:05–2:15)

### 2.1 Модели · *повторяем: связи и миграции (#9)*

**Что:** в `prisma/schema.prisma` добавьте:

- `Order`: `id`, `number Int @unique` (номер для гостя), `name`, `phone`, `delivery` (`"pickup"` | `"delivery"`), `address String?`, `comment String @default("")`, `total Int`, `status String @default("new")`, `createdAt DateTime @default(now())`, `items OrderItem[]`;
- `OrderItem`: `id`, `orderId` + связь `order` (`onDelete: Cascade` — удалили заказ, удалились строки), `productId` + связь `product`, `title`, `qty`, `price`;
- в `Product` — обратная связь `orderItems OrderItem[]`.

Затем `npm run db:migrate -- --name orders`.

**Зачем копировать `title` и `price` в строку заказа:** меню меняется (подорожал капучино), а чек — нет. Вчерашний заказ должен показывать вчерашнюю цену.

### 2.2 Заказы в сиде

**Что:** перенесите готовый `extra/seed-orders.ts` в `src/`, а в `src/seed.ts` после сотрудников вызовите `await seedOrders(prisma, PRODUCTS)` (импорт — `import { seedOrders } from "./seed-orders"`). `npm run db:reset` — в Prisma Studio появятся 10 заказов.

### 2.3 DTO заказа · *повторяем: DTO и вложенные объекты (#4)*

**Что:** `src/orders/orders.dto.ts`:

```
CreateOrderDto
├─ customer: CustomerDto          ← @ValidateNested() @Type(() => CustomerDto)
│   ├─ name   — строка, 2–40 символов, без пробелов по краям
│   └─ phone  — @Matches(/^\+?[\d\s()-]{9,20}$/)
├─ delivery   — @IsIn(["pickup", "delivery"])
├─ address?   — только если delivery = "delivery": @ValidateIf(...), 5–120 символов
├─ comment?   — @IsOptional(), до 200 символов
└─ items: ItemDto[]               ← @ArrayMinSize(1, «Корзина пуста»), @ArrayMaxSize(20), @ValidateNested({ each: true })
    ├─ productId — @IsInt() @Min(1)
    └─ qty       — @IsInt(), от 1 до 20
```

Пробелы по краям — `@Transform(({ value }) => typeof value === "string" ? value.trim() : value)`. Сообщения — по-русски, как в «Проверке».

**Главное:** в DTO **нет цены**. Гость присылает только «что и сколько». Сумму считает сервер по своей базе — подделать в браузере нельзя.

### 2.4 Сервис и контроллер · *повторяем: транзакции (#10)*

**Что:** `src/orders/orders.module.ts`: `OrdersService.create(dto)` — **всё внутри `this.prisma.$transaction(async (tx) => { … })`**:

1. одна позиция дважды в корзине → сложить количество (`Map` по `productId`);
2. одним запросом взять из базы все нужные позиции (`where: { id: { in: [...] } }`);
3. нет позиции → `BadRequestException("Позиции 99 нет в меню")`; в стоп-листе → `ConflictException("«Айс-латте» закончился — уберите из корзины")`;
4. строки заказа: `title` и `price` — **из базы**; `total` — сумма;
5. номер: последний `number` (`findFirst`, `orderBy: { number: "desc" }`) + 1, первый — 2501;
6. `tx.order.create` со строками (`items: { create: lines }`); вернуть `{ id, number, total }`.

Контроллер на `"orders"`: `@Post()` → 201. Модуль — в `AppModule`.

**Зачем транзакция:** два гостя оформили заказ в одну секунду. Без транзакции оба прочитают «последний номер 2510» и оба получат 2511 — второй упадёт на `@unique`. Внутри транзакции — по очереди.

**Проверка:** `npm run check:api -- 2` (этап 1 — как выше):

```
── Этап 2 · заказ гостя
POST /orders → 201 · заказ №2511, 530 сом
POST /orders → 400 · items.0.property price should not exist
POST /orders → 400 · Корзина пуста
POST /orders → 400 · Адрес для доставки: от 5 символов
POST /orders → 400 · items.0.Количество: не больше 20
POST /orders → 409 · «Айс-латте» закончился — уберите из корзины
POST /orders → 400 · Позиции 99 нет в меню
POST /orders → 400 · customer.Имя: от 2 до 40 символов; customer.Телефон: минимум 9 цифр
```

530 = 2 × 190 (капучино) + 150 (круассан) — сервер посчитал сам.

**Коммит:** «Этап 2: заказ гостя».

---

## ☕ Перерыв (2:15–2:30)

---

## Этап 3 · Вход сотрудников (2:30–3:25)

### 3.1 Метки и guards · *повторяем: guards (#5), JWT (#12), роли (#13)*

**Что:**

- `src/auth/decorators.ts`: тип `Role = "barista" | "admin"`, `TokenUser = { sub: number; role: Role }`, метки `@Public()` и `@Roles(...roles)` (`SetMetadata`), `@CurrentUser()` (`createParamDecorator` → `request.user`);
- `src/auth/jwt.guard.ts`: `@Public` → пускаем; иначе заголовок `Authorization: Bearer <token>` → `jwt.verifyAsync` → `request.user`. Нет токена — 401 «Нужно войти», плохой — «Токен недействителен», истёк — «Сессия истекла — войдите снова»;
- `src/auth/roles.guard.ts`: нет метки `@Roles` — пускаем; роль не та — 403 «Только для администратора».

### 3.2 Вход · *повторяем: bcrypt (#11)*

**Что:** `src/auth/auth.module.ts`:

- `LoginDto`: `email` (приводим к нижнему регистру и обрезаем пробелы, `@IsEmail`), `password` (`@IsString`);
- `AuthService.login`: найти по почте, сравнить `bcrypt.compare`. Не нашли **или** пароль не тот — **одна и та же** ошибка 401 «Неверная почта или пароль». Успех — `{ token, user: { id, name, email, role } }`, в токене — только `{ sub, role }`;
- `AuthService.me(id)` — сотрудник без `passwordHash` (`select`);
- контроллер `"auth"`: `@Public() @Post("login") @HttpCode(200)` и `@Get("me")` с `@CurrentUser()`;
- модуль: `JwtModule.register({ global: true, secret: process.env.JWT_SECRET ?? "dev-secret-change-me", signOptions: { expiresIn: "12h" } })`, провайдеры — `AuthService` и **два** `APP_GUARD`: сначала `JwtGuard`, потом `RolesGuard`.

### 3.3 Что открыто без входа

**Что:** guard стал глобальным — теперь закрыто **всё**. Откройте обратно `@Public()`: `GET /health`, `GET /products` (сайт гостей), `POST /orders` (гость не входит в систему), `POST /auth/login`.

**Зачем ответ `{ token, user }`, а не только токен:** так договорились в контракте — кабинет сразу показывает имя и роль, без второго запроса.

**Проверка:** `npm run check:api -- 3` — проверки этапов 1–2 теперь идут с токеном бариста и дают те же ответы, а ещё:

```
── Этап 3 · вход
PATCH /products/1 → 401 · Нужно войти
GET /auth/me → 401 · Нужно войти
POST /auth/login → 401 · Неверная почта или пароль
POST /auth/login → 401 · Неверная почта или пароль
GET /auth/me → 200 · Айпери · barista · есть passwordHash: false
GET /auth/me → 401 · Токен недействителен
GET /products → 200 · 14 шт., в стоп-листе: Айс-латте
```

Две строки «Неверная почта или пароль» — неверный пароль и несуществующая почта. Ответ одинаковый **специально**: по нему нельзя узнать, кто работает в кофейне.

**Коммит:** «Этап 3: вход сотрудников».

---

## Этап 4 · Доска заказов (3:25–4:25)

### 4.1 Ответ по контракту

**Что:** в `orders.module.ts` — функция `toOrder(row)`, которая превращает строку базы в объект контракта: `name` и `phone` → `customer: { name, phone }`, строки → `items: [{ productId, title, qty, price }]`, остальное как есть. Запросы — с `include: { items: { orderBy: { id: "asc" } } }`. Тип строки — `Prisma.OrderGetPayload<{ include: … }>`.

**Зачем:** база хранит, как удобно базе; клиент получает, как договорились. Поменяете таблицы — контракт останется.

### 4.2 Чтение

**Что:**

- `list()` — заказы **сегодня** или любые незакрытые (`status in ["new", "cooking", "ready"]` — вчерашний «готовится» не должен потеряться), по возрастанию `createdAt`;
- `get(id)` — 404 «Заказ 999 не найден»;
- `@Get()` и `@Get(":id")` — без `@Public`: только сотрудники.

### 4.3 Смена статуса · *повторяем: атомарность (#10)*

**Что:** `StatusDto` — `@IsIn(["new", "cooking", "ready", "done", "canceled"])`. Таблица переходов:

```
new     → cooking, canceled
cooking → ready, canceled
ready   → done
done, canceled → (никуда)
```

`setStatus(id, status)`: взять заказ, проверить переход (нельзя → 409 «Заказ уже в другом статусе — обновите доску»), затем **`updateMany({ where: { id, status: старый }, data: { status } })`**. Если `count === 0` — тоже 409. `@Patch(":id/status")`.

**Зачем условие на старый статус:** двое бариста одновременно жмут «Начать готовить» на одном заказе. Оба прочитали `new`, оба прошли проверку… но `updateMany` с условием `status: "new"` сработает только у первого — у второго `count` будет 0. Проверка и запись — одним запросом к базе.

**Проверка:** `npm run check:api -- 4`:

```
── Этап 4 · доска
GET /orders → 401 · Нужно войти
GET /orders → 200 · 11 шт.: new 4, cooking 2, ready 1, done 3, canceled 1
GET /orders/8 → 200 · №2508 · new · Мээрим · 2×Капучино
PATCH /orders/8/status → 200 · №2508 · cooking · Мээрим · 2×Капучино
PATCH /orders/8/status → 409 · Заказ уже в другом статусе — обновите доску
PATCH /orders/8/status → 400 · status: new, cooking, ready, done, canceled
PATCH /orders/1/status → 409 · Заказ уже в другом статусе — обновите доску
GET /orders/999 → 404 · Заказ 999 не найден
```

(Если запускаете вскоре после полуночи — «выданных» будет меньше: часть сида окажется вчерашней.)

**Коммит:** «Этап 4: доска заказов».

---

## Этап 5 · Статистика для администратора (4:25–5:05)

**Что:** `src/stats/stats.module.ts`: `@Roles("admin") @Get("today")` на контроллере `"stats"`. Сервис считает **в базе**, тремя запросами параллельно (`Promise.all`):

- `order.aggregate` — сегодня, без отменённых: `_count` (заказов) и `_sum.total` (выручка);
- `order.groupBy({ by: ["status"] })` — сколько в каждом статусе сегодня (все пять ключей, даже нулевые);
- `orderItem.groupBy({ by: ["title"] })` по сегодняшним неотменённым заказам: `_sum.qty`, сортировка по убыванию, `take: 5`.

Ответ — как `Stats` в контракте: `{ orders, revenue, avgCheck, top: [{ title, qty }], byStatus }`. Средний чек — `Math.round(revenue / orders)`, при нуле заказов — 0.

**Зачем считать в базе:** выгрузить 10 000 заказов в JavaScript и сложить — медленно и тяжело. `aggregate` и `groupBy` вернут три числа.

**Проверка:** `npm run check:api -- 5`:

```
── Этап 5 · статистика
GET /stats/today → 403 · Только для администратора
POST /auth/login → 200 · Тимур · admin · есть passwordHash: false
GET /stats/today → 200 · заказов 10, выручка 4390, средний чек 439, топ: Капучино 7
```

**Коммит:** «Этап 5: статистика».

---

## Этап 6 · Подключаем кабинет (5:05–6:00)

![Кабинет из блока 3 на вашем API](photos/stage-6-cabinet-live-desktop.png)

### 6.1 CORS · *повторяем: связка React и NestJS (#14)*

**Что:** в `src/main.ts` перед `listen`:

```ts
app.enableCors({ origin: (process.env.CORS_ORIGIN ?? "http://localhost:5173").split(",").map((s) => s.trim()) });
```

**Зачем:** кабинет живёт на `localhost:5173`, API — на `localhost:3000`. Это разные адреса, и браузер без разрешения сервера не отдаст странице ответ. Разрешаем **только свои** адреса, не `*`.

### 6.2 Кабинет — на свой сервер

1. `npm run db:reset`, затем `npm start` (API на 3000).
2. В папке своего кабинета из блока 3: создайте `.env` со строкой `VITE_API_URL=http://localhost:3000` и перезапустите `npm run dev`.
3. Войдите `barista@zerno.kg` / `zerno123`. Подсказки «Учебный сервер» больше нет — значит, кабинет ходит в **ваш** API.
4. Пройдите всё: доска, «Начать готовить», страница заказа, стоп-лист, выход, вход админом, статистика. Откройте Prisma Studio — изменения в базе.
5. Оформите заказ «гостем» — `POST /orders` из Thunder Client / Postman (или `curl`) — через 5 секунд он появится на доске.

Кабинет вы **не меняли**: он писался под контракт, сервер этот контракт выполнил.

### 6.3 README и (по желанию) публикация

- `README.md` — шаблон в проекте: заполните ссылки и таблицу адресов.
- **Render** (по желанию): New → Web Service → репозиторий → Build `npm install`, Start `npm start` → Environment: `JWT_SECRET`, `DATABASE_URL=file:./prod.db`, `CORS_ORIGIN=https://ваш-кабинет.vercel.app`. ⚠️ На бесплатном тарифе диск временный: база обнуляется при перезапуске, после деплоя запустите сид из Shell (`node dist/seed.js`). Настоящая база (PostgreSQL), Docker и CI — в блоке 5. Если не успели — запишите 2-минутное видео: кабинет на вашем API.
- На Vercel в кабинете — переменная `VITE_API_URL` с адресом API и Redeploy.

**Хардкор** (дома): сайт гостей из блока 2 — меню с `GET /products` вместо `products.js` (позиции в стоп-листе — серые, «закончилось»), заказ — `POST /orders` на ваш API, а Telegram-уведомление отправлять с сервера после транзакции.

---

## Чек-лист готового проекта

- [ ] `npm run check:api` выдаёт ответы как в «Проверках» всех этапов
- [ ] Цены и сумма заказа — только с сервера, лишние поля отклоняются (400)
- [ ] Заказ создаётся в транзакции, позиция из стоп-листа — 409
- [ ] Без токена — 401 на всё, кроме меню, заказа гостя, входа и `/health`
- [ ] Повторная смена статуса — 409 (условие в `updateMany`)
- [ ] Статистика — только администратору (403 бариста), считается в базе
- [ ] Кабинет из блока 3 работает на вашем API без правки компонентов
- [ ] `.env` не в git, `JWT_SECRET` свой; README с таблицей адресов
