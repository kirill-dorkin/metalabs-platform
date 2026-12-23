# NestJS #1. Зачем NestJS: модули, контроллеры, сервисы — шпаргалка

## Контроллер (controller)
- `@Controller("menu")`: начало пути.
- `@Get()`, `@Post()`, `@Patch`, `@Delete` над методом.
- `return` объекта даёт JSON и 200.

## Данные запроса (params)
- `@Param("id", ParseIntPipe)`: число из пути.
- `@Query("max")`: строка запроса.
- `@Body()`: тело, POST отвечает 201.

## Модуль (module)
- `@Module({ imports, controllers, providers })`.
- AppModule это корень, разделы в imports.
- main.ts: `NestFactory.create(AppModule)`.

## Сервис (service)
- `@Injectable()`: данные и правила.
- `constructor(private readonly s: S)`.
- Сервис в providers, создан один раз.

## Исключения (exceptions)
- `NotFoundException` 404, `BadRequestException` 400.
- `ConflictException` 409.
- `throw new Error` даёт 500 без подробностей.

## Ответы (responses)
- GET отвечает 200, POST 201.
- `@HttpCode(204)` для DELETE.
- Ответ строит Nest, `@Res` не нужен.

## Исключения и ловушки
1. Сервис не в providers: приложение не запустится.
2. Модуль не в imports: его маршруты отвечают 404.
3. Тип number у @Param не превращает строку: нужен ParseIntPipe.
4. new Service() в контроллере ломает DI.
5. Порядок маршрутов важен: «stats» выше «:id».
6. POST отвечает 201 сам, для DELETE пишут @HttpCode(204).
7. Не используйте @Res без нужды: Nest строит ответ сам.
8. Неожиданная ошибка даёт 500 без подробностей.
9. Nest собирается через tsc: изменили код, пересоберите (npm start).
10. Декораторам нужен reflect-metadata и emitDecoratorMetadata.

## Словарь разработчика
| Термин | English | Как говорят | Пример |
|---|---|---|---|
| Фреймворк | framework | «фреймворк» | `NestJS` |
| Декоратор | decorator | «декоратор» | `@Get()` |
| Контроллер | controller | «контроллер» | `@Controller` |
| Модуль | module | «модуль» | `@Module` |
| Сервис / провайдер | provider | «провайдер» | `@Injectable` |
| Внедрение зависимостей | dependency injection | «ди-ай» | `constructor(…)` |
| Контейнер | IoC container | «контейнер» | `Nest создаёт объекты` |
| Один экземпляр | singleton | «синглтон» | `один сервис на всех` |
| Канал преобразования | pipe | «пайп» | `ParseIntPipe` |
| Исключение | exception | «эксепшн» | `NotFoundException` |
| Конфликт | ConflictException | «конфликт» | `409` |
| Код ответа | HttpCode | «хттп код» | `@HttpCode(204)` |
| Корневой модуль | root module | «рут модуль» | `AppModule` |
| Запуск | bootstrap | «бутстрап» | `NestFactory.create` |
