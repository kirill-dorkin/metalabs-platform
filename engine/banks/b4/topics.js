// Темы блока 4 = группы уроков Node.js (1–5) и NestJS (1–16). По ним строится вся аналитика.
export const TOPICS = [
  { id: 'n1', lesson: 'Node 1–2', title: 'Node.js, модули и HTTP', hint: 'Node и браузер, fs и path, JSON-файлы, process.argv, HTTP-запрос и ответ, createServer' },
  { id: 'n2', lesson: 'Node 3', title: 'Express и REST', hint: 'метод + путь, req.params, req.query, req.body и express.json(), порядок маршрутов, коды ответа' },
  { id: 'n3', lesson: 'Node 4–5', title: 'Middleware, слои, валидация', hint: 'next, порядок app.use, обработчик ошибок, слои, zod, helmet, cors, секреты' },
  { id: 's1', lesson: 'Nest 1–2', title: 'Модули, контроллеры, CRUD', hint: 'модуль / контроллер / сервис, декораторы маршрутов, PUT и PATCH, pipes, коды, исключения' },
  { id: 's2', lesson: 'Nest 3', title: 'Внедрение зависимостей', hint: 'providers, exports и imports, один экземпляр сервиса, useValue, useClass, useFactory' },
  { id: 's3', lesson: 'Nest 4', title: 'DTO и валидация', hint: 'class-validator, ValidationPipe, whitelist, PartialType, вложенные DTO, Swagger' },
  { id: 's4', lesson: 'Nest 5', title: 'Жизненный цикл запроса', hint: 'middleware → guard → interceptor → pipe → обработчик → filter, 401 и 403' },
  { id: 's5', lesson: 'Nest 6', title: 'Безопасность и файлы', hint: 'helmet, CORS, лимит запросов, загрузка и проверка файлов' },
  { id: 's6', lesson: 'Nest 8–9', title: 'Prisma: схема, миграции, запросы', hint: 'schema.prisma, PrismaService, findMany / include / select, миграции, сиды, коды ошибок' },
  { id: 's7', lesson: 'Nest 10', title: 'Транзакции и целостность', hint: '$transaction, гонка при списании, атомарные обновления, вложенная запись' },
  { id: 's8', lesson: 'Nest 11', title: 'Пользователи и пароли', hint: 'хэш и соль, bcrypt.hash и compare, хэш не наружу, одна ошибка входа' },
  { id: 's9', lesson: 'Nest 12', title: 'JWT-аутентификация', hint: 'устройство токена, выдача, guard и @Public, только свои данные, refresh' },
  { id: 's10', lesson: 'Nest 13', title: 'Роли и права доступа', hint: 'роль в базе и токене, @Roles и RolesGuard, владелец ресурса, 401 и 403' },
  { id: 's11', lesson: 'Nest 14–15', title: 'Фронтенд и API, сессия', hint: 'CORS и preflight, клиент API, ошибки сети и сервера, хранение токена, закрытые страницы' },
  { id: 's12', lesson: 'Nest 7, 16', title: 'Командный бэкенд и FullStack', hint: 'контракт с фронтендом, минимум бэкенда, безопасный каркас, права на сервере' },
];
