# Тесты кода #3. Тесты сервера NestJS — шпаргалка

## Сервис (createTestingModule)
- В `providers` сервис и подставная зависимость.
- `{ provide: Clock, useValue: night }`.
- `module.get(ShopService)` достаёт сервис.

## Сервер (createNestApplication)
- `imports: [AppModule]` берёт всё приложение.
- `setupApp(app)`, потом `await app.init()`.
- Порт и `npm start` не нужны.

## Запрос (supertest)
- `await request(app.getHttpServer()).get("/boats")`.
- Данные: `.send({ name: "Бриз" })`.
- Ключ: `.set("x-api-key", "harbor")`.

## Ответ (status, body)
- `.expect(404)` проверяет код.
- `res.status`, `res.body`.
- Отказы проверяем отдельно: 400, 401, 404.

## Чистые данные (beforeEach)
- `beforeEach`: новый сервер.
- `afterEach(() => app.close())`.
- Порядок тестов не важен.

## Подмена в приложении (overrideProvider)
- `.overrideProvider(Clock)`
- `.useValue(night).compile()`
- Остальное приложение настоящее.

## Исключения и ловушки
1. Запрос без await: тест зелёный, что бы ни ответил сервер.
2. Без app.init() любой адрес отвечает 404.
3. main.ts в тесте не выполняется: общие проверки включает setupApp(app).
4. APP_PIPE и APP_GUARD в AppModule работают и в тесте.
5. В тесте сервиса отказ ловит toThrow, в тесте по сети смотрят код ответа.
6. У подставного объекта нужны только те методы, которые сервис вызывает.
7. Vitest должен смотреть только в src: в dist лежат копии после npm start.
8. В старых статьях для Nest и Vitest просят плагин unplugin-swc. С Vitest 5 и Vite 8 он не нужен: настройки берутся из tsconfig.json.
9. Если данные в базе: для тестов нужна отдельная база. Рабочую не трогать.

## Словарь разработчика
| Термин | English | Как говорят | Пример |
|---|---|---|---|
| Тест сервера | server test | «сервер тест» | `GET /boats отвечает 200` |
| Подставная зависимость | mock | «мок» | `{ wind: () => 15 }` |
| Модуль для теста | testing module | «тестинг модуль» | `Test.createTestingModule({ … })` |
| Вместо класса этот объект | use value | «юз вэлью» | `{ provide: Clock, useValue: night }` |
| Подставить целому приложению | override | «оверрайд» | `.overrideProvider(Clock).useValue(night)` |
| Запросы из теста | supertest | «супертест» | `request(app.getHttpServer())` |
| Включить сервер | init | «инит» | `await app.init()` |
| Перед каждым тестом | before each | «бифо ич» | `beforeEach(async () => { … })` |
| После каждого теста | after each | «афтер ич» | `afterEach(() => app.close())` |
| Плохие данные | bad request | «бэд реквест» | `400` |
| Нет ключа | unauthorized | «анавторайзд» | `401` |
| Не нашли | not found | «нот фаунд» | `404` |
