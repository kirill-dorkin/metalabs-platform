# NestJS #1. Зачем NestJS: модули, контроллеры, сервисы — шпаргалка

## Модуль (module)
- `@Module({ imports, controllers, providers })`.
- AppModule — корень.
- Фича — свой модуль.

## Контроллер (controller)
- `@Controller("menu")` — префикс.
- `@Get(":id")`, `@Post()`, `@Patch`, `@Delete`.
- Только пути и вызовы сервиса.

## Параметры (params)
- `@Param("id", ParseIntPipe)`.
- `@Query("max")`, `@Body()`.
- Строки из адреса — через pipe.

## Сервис (service)
- `@Injectable()`.
- Данные и правила.
- Бросает исключения.

## DI (injection)
- `constructor(private readonly s: S)`.
- Сервис — в providers.
- Один экземпляр на модуль.

## Ответы (responses)
- return объект → JSON 200.
- POST → 201, `@HttpCode(204)`.
- Исключения → код и JSON.

## Исключения и ловушки
1. Сервис не в providers — приложение не запустится.
2. Модуль не в imports — его маршруты 404.
3. Тип number у @Param не превращает строку — нужен ParseIntPipe.
4. new Service() в контроллере ломает DI.
5. Порядок маршрутов важен: «stats» выше «:id».
6. POST отвечает 201 сам, DELETE — @HttpCode(204).
7. Не используйте @Res без нужды — Nest строит ответ сам.
8. Неожиданная ошибка → 500 без подробностей.
9. Nest собирается через tsc: изменили код — пересоберите (npm start).
10. Декораторам нужен reflect-metadata и emitDecoratorMetadata.

## Словарь разработчика
| Термин | English | Как говорят | Пример |
|---|---|---|---|
| Фреймворк | framework | «фреймворк» | `NestJS` |
| Модуль | module | «модуль» | `@Module` |
| Контроллер | controller | «контроллер» | `@Controller` |
| Сервис / провайдер | provider | «провайдер» | `@Injectable` |
| Декоратор | decorator | «декоратор» | `@Get()` |
| Внедрение зависимостей | dependency injection | «ди-ай» | `constructor(…)` |
| Контейнер | IoC container | «контейнер» | `Nest создаёт объекты` |
| Один экземпляр | singleton | «синглтон» | `один сервис на всех` |
| Канал преобразования | pipe | «пайп» | `ParseIntPipe` |
| Исключение | exception | «эксепшн» | `NotFoundException` |
| Конфликт | ConflictException | «конфликт» | `409` |
| Код ответа | HttpCode | «хттп код» | `@HttpCode(204)` |
| Корневой модуль | root module | «рут модуль» | `AppModule` |
| Запуск | bootstrap | «бутстрап» | `NestFactory.create` |
