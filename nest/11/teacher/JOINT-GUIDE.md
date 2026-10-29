# NestJS #11 · Сценарий совместной практики «Регистрация и вход» (35 мин)

**До старта:** `npm install` (добавился bcryptjs). Команды: `npm run db:migrate -- --name init`, `npm run studio`.
Проверка: `npm run check:api` (пересоздаёт базу). ТЗ — `src/TASK.ts`, решение — `teacher/joint-solution`.
Держите Prisma Studio открытой: после регистрации покажите колонку passwordHash.

| Шаг | Что | Новое | Мин |
|---|---|---|---|
| 1 | Модель | passwordHash, @unique | 4 |
| 2 | Регистрация | bcrypt.hash, select: PUBLIC, P2002 | 10 |
| 3 | Email | @Transform, trim + toLowerCase | 4 |
| 4 | Вход | bcrypt.compare, одна ошибка, @HttpCode(200) | 10 |
| 5 | Смена пароля | старый пароль, новый хэш | 7 |

## Живые демонстрации
- **2.** Сначала сохраните `password` как есть — откройте Studio: «вот что увидит злоумышленник». Потом bcrypt.
- **2.** Уберите `select` — в ответе появится passwordHash. Верните.
- **2.** Зарегистрируйте двоих с одинаковым паролем — в Studio хэши разные. Спросите почему (соль).
- **4.** Сделайте две разные ошибки (404 и 401) — пусть группа «взломает» список email. Потом одна ошибка.
- В конце: `node -e "require('bcryptjs').compare('secret123', '<хэш из Studio>').then(console.log)"` — true.

## Частые ошибки
| Ошибка | Что увидят |
|---|---|
| bcrypt.hash без await | в базе «[object Promise]», вход всегда 401 |
| сравнение === вместо compare | вход всегда 401 |
| нет normalize в LoginDto | регистрировались «Aiperi@…», вход «aiperi@…» — 401 |
| POST входа без @HttpCode(200) | 201 на вход |
