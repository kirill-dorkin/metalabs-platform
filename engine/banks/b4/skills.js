// Навыки блока 4 (Node.js и NestJS). advice — что повторить с учеником / группой.
export const SKILLS = {
  'node-basics': { topic: 'n1', title: 'Node.js: модули, файлы, аргументы', advice: 'fs/promises и JSON, process.argv и код выхода; нет DOM.' },
  'http-basics': { topic: 'n1', title: 'HTTP: запрос, ответ, createServer', advice: 'Метод, путь, заголовки, тело; каждый ответ — res.end.' },
  'express-routes': { topic: 'n2', title: 'Маршруты Express: params, query, body', advice: 'Всё из адреса — строки; express.json() до маршрутов; порядок маршрутов.' },
  'rest-codes': { topic: 'n2', title: 'REST: методы и коды ответа', advice: '200, 201, 204, 400, 404, 500 — по ситуации.' },
  'middleware': { topic: 'n3', title: 'Middleware и обработчик ошибок', advice: 'next(), порядок app.use, ошибки в одном месте, async-маршруты.' },
  'layers': { topic: 'n3', title: 'Слои приложения', advice: 'Маршрут → контроллер → сервис → репозиторий.' },
  'api-security': { topic: 'n3', title: 'Валидация и безопасность API', advice: 'zod / DTO на входе, секреты в .env, без stack trace наружу, CORS для своих.' },
  'nest-structure': { topic: 's1', title: 'Модули, контроллеры, сервисы', advice: 'Кто за что отвечает; декораторы маршрутов; префикс контроллера.' },
  'nest-http': { topic: 's1', title: 'CRUD, pipes и коды в Nest', advice: 'ParseIntPipe, NotFoundException, @HttpCode(204), PUT и PATCH.' },
  'di': { topic: 's2', title: 'Внедрение зависимостей', advice: 'Сервис — через конструктор; exports / imports; один экземпляр.' },
  'dto': { topic: 's3', title: 'DTO и ValidationPipe', advice: 'Декораторы class-validator, whitelist, PartialType, вложенные DTO с @Type.' },
  'lifecycle': { topic: 's4', title: 'Guard, interceptor, pipe, filter', advice: 'Порядок обработки; 401 и 403; ошибки базы → понятные коды.' },
  'nest-security': { topic: 's5', title: 'helmet, CORS, лимиты, файлы', advice: 'Защитные заголовки, CORS для своих адресов, лимит на вход, проверка файлов.' },
  'prisma-queries': { topic: 's6', title: 'Prisma: схема и запросы', advice: 'findMany / include / select / _count; миграции; коды P2002 и P2025.' },
  'transactions': { topic: 's7', title: 'Транзакции и атомарность', advice: '$transaction; списание с условием gte и decrement в одном запросе.' },
  'passwords': { topic: 's8', title: 'Пароли: bcrypt, одна ошибка, хэш не наружу', advice: 'hash при регистрации, compare при входе, email в одном виде.' },
  'jwt': { topic: 's9', title: 'JWT: выдача, проверка, свои данные', advice: 'В токене sub и role, без секретов; Bearer; @Public; userId из токена.' },
  'roles': { topic: 's10', title: 'Роли и владелец ресурса', advice: '@Roles + RolesGuard, «моё или я админ», права только на сервере.' },
  'client-api': { topic: 's11', title: 'Фронтенд и API, сессия', advice: 'CORS и preflight, клиент API с res.ok, 401 → refresh или выход, хранение токена.' },
  'team-backend': { topic: 's12', title: 'Контракт, секреты, работа в команде', advice: 'Контракт API, .env в .gitignore, схема и миграции — через одного человека.' },
};

export const QUESTION_SKILLS = {
  'n1-what': 'node-basics', 'n1-json-file': 'node-basics', 'n1-http-text': 'http-basics', 'n1-exit': 'node-basics', 'n1-create-server': 'http-basics', 'n1-no-end': 'http-basics',
  'n2-rest': 'rest-codes', 'n2-codes': 'rest-codes', 'n2-body': 'express-routes', 'n2-query': 'express-routes', 'n2-order': 'express-routes', 'n2-params': 'express-routes',
  'n3-next': 'middleware', 'n3-layers': 'layers', 'n3-error-handler': 'middleware', 'n3-zod': 'api-security', 'n3-secrets': 'api-security', 'n3-async': 'middleware',
  's1-parts': 'nest-structure', 's1-route': 'nest-structure', 's1-put-patch': 'nest-http', 's1-exception': 'nest-http', 's1-pipe': 'nest-http', 's1-httpcode': 'nest-http',
  's2-di': 'di', 's2-exports': 'di', 's2-singleton': 'di', 's2-provide': 'di',
  's3-dto': 'dto', 's3-whitelist': 'dto', 's3-decorators': 'dto', 's3-partial': 'dto', 's3-nested': 'dto',
  's4-order': 'lifecycle', 's4-401-403': 'lifecycle', 's4-guard': 'lifecycle', 's4-interceptor': 'lifecycle', 's4-filter': ['lifecycle', 'prisma-queries'],
  's5-helmet': 'nest-security', 's5-throttle': 'nest-security', 's5-file-check': 'nest-security', 's5-cors': 'nest-security',
  's6-orm': 'prisma-queries', 's6-migrate': 'prisma-queries', 's6-include': 'prisma-queries', 's6-select': 'prisma-queries', 's6-p2025': 'prisma-queries', 's6-soft-delete': 'prisma-queries',
  's7-tx': 'transactions', 's7-race': 'transactions', 's7-atomic': 'transactions', 's7-contract': 'team-backend',
  's8-hash': 'passwords', 's8-compare': 'passwords', 's8-one-error': 'passwords', 's8-email': 'passwords',
  's9-jwt': 'jwt', 's9-header': 'jwt', 's9-public': 'jwt', 's9-own': ['jwt', 'roles'], 's9-refresh': 'jwt',
  's10-roles': 'roles', 's10-client-role': 'roles', 's10-owner': 'roles', 's10-fresh': ['roles', 'jwt'],
  's11-preflight': 'client-api', 's11-client': 'client-api', 's11-401': 'client-api', 's11-storage': 'client-api',
  's12-contract': 'team-backend', 's12-env': ['team-backend', 'api-security'], 's12-mvp': 'team-backend', 's12-merge': 'team-backend',
  // запасные
  'n1-alt-path': 'node-basics', 'n2-alt-created': 'rest-codes', 'n3-alt-order': 'middleware', 's1-alt-post-code': 'nest-http', 's2-alt-injectable': 'di',
  's3-alt-transform': 'dto', 's4-alt-unauthorized': 'lifecycle', 's5-alt-filename': 'nest-security', 's6-alt-where': 'prisma-queries', 's7-alt-nested': 'transactions',
  's8-alt-salt': 'passwords', 's9-alt-expired': 'jwt', 's10-alt-403': 'roles', 's11-alt-network': 'client-api', 's12-alt-swagger': 'team-backend',
};

export const CHECK_SKILLS = {
  'p1-express:json': 'express-routes', 'p1-express:params': 'express-routes', 'p1-express:not-found': 'rest-codes', 'p1-express:validate': 'api-security', 'p1-express:created': 'rest-codes', 'p1-express:order': 'middleware',
  'p2-controller:di': 'di', 'p2-controller:parse': 'nest-http', 'p2-controller:not-found': 'nest-http', 'p2-controller:dto': 'dto', 'p2-controller:imports': 'nest-structure',
  'p3-dto:name': 'dto', 'p3-dto:phone': 'dto', 'p3-dto:items': 'dto', 'p3-dto:comment': 'dto', 'p3-dto:item-rules': 'dto', 'p3-dto:pipe': 'dto',
  'p4-prisma:tx': 'transactions', 'p4-prisma:not-found': 'nest-http', 'p4-prisma:atomic': 'transactions', 'p4-prisma:http-error': 'lifecycle', 'p4-prisma:own': 'jwt', 'p4-prisma:include': 'prisma-queries',
  'p5-auth:hash': 'passwords', 'p5-auth:compare': 'passwords', 'p5-auth:one-error': 'passwords', 'p5-auth:no-hash-out': 'passwords', 'p5-auth:email': 'passwords', 'p5-auth:payload': 'jwt',
  'p6-access:user': 'jwt', 'p6-access:not-found': 'nest-http', 'p6-access:owner': 'roles', 'p6-access:roles': 'roles', 'p6-access:no-header': 'roles', 'p6-access:no-content': 'nest-http',
};
