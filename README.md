# MetaLabs — платформа курса

Одна платформа вместо трёх сайтов: курс (презентации и материалы), тесты после уроков, итоговые тесты блоков, кабинет преподавателя.

| Адрес | Что | Кто |
|---|---|---|
| `/`, `/html/01/` … | курс: уроки, презентации, ТЗ домашек | все |
| `/quiz/?lesson=html/01` | тест после урока | ученик |
| `/exam/?code=123456` | итоговый тест блока (вход по коду группы) | ученик |
| `/teacher/` | кабинет: уроки · ученики · итоговые · вопросы · база | преподаватель |
| `/api/…` | сервер | — |

## Устройство

```
course/   курс: презентации (свой движок слайдов course/engine), материалы, quiz.json уроков
engine/   движок тестов — без HTTP и базы
  lessons.js        тесты уроков: банк banks/lessons.json (собирается из course/**/quiz.json), строгая оценка
  exam.js           итоговые тесты: defineExam, раскладка, типы заданий, проверка, итог по темам и навыкам
  practice.js       проверщики практики по режимам (html, css; новый язык — новый проверщик)
  graders/          разбор HTML и CSS (каскад, специфичность, @media)
  banks/index.js    все итоговые тесты; banks/b1 — блок 1 «Вёрстка и Git»
server/   один Express
  api.js            все маршруты /api: lesson, exam, teacher
  services/         lesson (тесты уроков), exam (сессии, попытки, таймер), students (общая таблица), admin (копии, перенос)
  reports/          статистика, PDF, CSV итоговых тестов
  db.js             одна база: quiz_attempts, exam_sessions, exam_attempts (схема только растёт)
  auth.js           один вход преподавателя (cookie ml_teacher)
web/      страницы: app/ (стили и помощники), quiz/, exam/, teacher/
api/index.js        функция Vercel (только /api)
scripts/build-site.mjs  сборка dist/: курс без решений и ответов + web/ + банк тестов уроков
```

**Итоговый тест нового блока:** папка `engine/banks/bN/` (topics, questions, practice, skills, solutions, `index.js` с `defineExam`) и строка в `engine/banks/index.js`. Кабинет, отчёты и PDF подхватят его сами. Части теста у всех блоков одинаковые: база · чтение кода · анализ · практика.

**Тест урока:** `course/<трек>/<NN>/quiz.json`; при сборке попадает в `engine/banks/lessons.json`.

## Запуск

```
npm install
npm run build      # dist/
npm start          # http://localhost:3200 (без DATABASE_URL — SQLite в ./data, пароль teacher)
npm test           # движок, сценарии учеников и учителя, сборка
```

Публикация: push в `main` → Vercel собирает и выкладывает. Переменные окружения — `.env.example`.
