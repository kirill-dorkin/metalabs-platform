# NestJS #6 · Сценарий совместной практики «Аватар и защита» (35 мин)

**Как идёт практика (с 27.11):** каждый делает её сам по шагам ТЗ и проверяет кнопкой «Проверить работу»; вы ходите по классу и помогаете. Таблица шагов — ориентир по времени, «Живые демонстрации» показывайте на экране, когда многие застряли на одном шаге. Кто закончил раньше, берёт дополнительное задание (solo).

**До старта:** `npm install` (добавились helmet, @nestjs/throttler, @types/multer). Запуск: `npm start`.
Проверка: `npm run check:api`. ТЗ — `src/TASK.ts`, решение — `teacher/joint-solution/src`.
setup.ts вызывается в main.ts и в проверке — туда кладём настройки HTTP.

| Шаг | Что | Новое | Мин |
|---|---|---|---|
| 1 | Заголовки | helmet | 3 |
| 2 | CORS | enableCors({ origin }) | 4 |
| 3 | Лимит | ThrottlerModule, ThrottlerGuard, @Throttle | 7 |
| 4 | Принять и проверить | FileInterceptor, ParseFilePipe | 10 |
| 5 | Сохранить и отдать | randomUUID, writeFile, express.static | 11 |

## Живые ошибки
- **1.** До helmet откройте DevTools → Network → заголовки: видно `X-Powered-By: Express`. После — нет.
- **2.** Откройте консоль браузера на любом сайте и выполните `fetch("http://localhost:3000")` — ошибка CORS. Сервер ответил, браузер не отдал.
- **3.** Подключите только ThrottlerModule без APP_GUARD — /ping бесконечно отвечает 200.
- **5.** Сначала сохраните под `file.originalname` и загрузите «../../server.png» (покажите в Postman/curl) — файл ляжет мимо папки. Потом — randomUUID.

## Частые ошибки
| Ошибка | Что увидят |
|---|---|
| нет "multer" в tsconfig types | Namespace 'Express' has no exported member 'Multer' |
| поле формы не "file" | 400 File is required / Unexpected field |
| нет APP_GUARD | лимит не работает |
| забыли mkdir | ENOENT при первой загрузке |
