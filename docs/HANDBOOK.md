# Справочник: как устроена работа над платформой

> Подробные процедуры. Правила — `CLAUDE.md`, состояние — `docs/STATUS.md`.

---

## 0. Как работать

- Делай сам, не спрашивай очевидное. Спрашивай только то, что решает пользователь. Один вопрос за раз, с рекомендацией.
- После каждой законченной части — короткий отчёт: что сделано, как проверено, что опубликовано. Первым предложением — результат.
- Не выдумывай результаты проверок: не проверено — так и пиши.
- Останавливайся только если блокирует то, что может сделать лишь пользователь (пароль, вход в аккаунт, оплата), или если действие может удалить данные учеников.

---

## 1. Что где

| Что | Где | Публикация |
|---|---|---|
| **Платформа** (курс + тесты уроков + итоговые тесты + кабинет) | `~/metalabs-platform`, GitHub `kirill-dorkin/metalabs-platform` (private) | push в `main` → Vercel-проект `metalabs-platform` (команда `bhvgfs-projects`) выкладывает сам → https://metalabs-platform.vercel.app |
| Старый курс | `~/metalabs-course` (git только локально) | https://metalabs-course.vercel.app — **не трогать** |
| Старые тесты уроков | `~/metalabs-course/ml-quiz` | https://metalabs-quiz.vercel.app — **не трогать** |
| Старый итоговый тест блока 1 | `~/ml-program`, GitHub `kirill-dorkin/ml-program` | https://ml-program.vercel.app — **не трогать** |
| Методический сайт (Nextra) | `~/html-css-platform` | не трогать без запроса |

Старые адреса **не отключать и не перенаправлять**, пока пользователь не скажет (ссылки розданы ученикам). Новые уроки и правки — только в платформе.

Адреса платформы: `/` и `/<трек>/<NN>/` — курс; `/<трек>/<NN>/?live=<код>` — урок по ссылке группы (трансляция); `/quiz/?lesson=html/05` — тест урока; `/exam/?code=123456` — итоговый тест блока; `/teacher/#/l/<трек>/<NN>` — страница урока (ссылка группы и CRM, трансляция и «возврат», результаты теста, вопросы); `/teacher/` — кабинет (шапка: Уроки · Группы · Итоговые · Марафон, справа «База»); `/api/…` — сервер; `/api/health` — состояние (база, песочница, банки).

---

## 2. Безопасность (строго)

1. **Секреты не читать и не выводить**: `.env`, `.env.local` (его создал `vercel link`), `TEACHER_PASSWORD.local.txt`, пароли, `ABLY_API_KEY`, `.env.preview.local` (секрет обхода защиты preview). Переменные окружения на Vercel ставит **пользователь сам** — дай имя и ссылку https://vercel.com/bhvgfs-projects/metalabs-platform/settings/environment-variables.
2. Push в `kirill-dorkin/metalabs-platform` и автодеплой разрешены. Правки платформы (не курса) — через ветку и preview (§5а). Новые репозитории, базы, интеграции — только с согласия.
3. **Данные учеников** в Neon: таблицы `quiz_attempts`, `quiz_reviews`, `exam_sessions`, `exam_attempts`, `study_groups` (служебные: `live_rooms`, `login_attempts`). Группы не удаляются — только архив. Схема только растёт (CREATE IF NOT EXISTS, ADD COLUMN). Никаких DROP / reset / удалений. Перенос из ml-program — кнопкой в кабинете («База»), сначала копии.
4. **Ответы не публикуются**: `scripts/build-site.mjs` не кладёт в `dist/` `lesson.js`, `teacher/`, `quiz.json`, `scripts/` и проверяет это. Слайды отдаёт только сервер (`/api/slides`): без входа и без ссылки группы — `denied`, до урока и на объяснении — без ответов. После изменений сборки проверь curl-ом: `/nest/12/quiz.json`, `/nest/12/teacher/JOINT-GUIDE.md`, `/js/20/lesson.js` → 404; `/api/slides/js/20.js` → `denied: true`.
5. Код учеников (практика JS/TS) выполняется только в песочнице `engine/sandbox` (отдельный процесс без переменных окружения и файлов). На сервере — только `runSandboxAsync` / `prepareAttempt`: синхронный `runSandbox` останавливает весь сервер. Серверный код учеников (Node/Nest) **не запускать** — только проверка текста.
6. Вход преподавателя: 5 неверных паролей за 15 минут с одного адреса → адрес закрыт на 15 минут (счётчик в базе `login_attempts`).

---

## 3. Устройство платформы

Подробно — `README.md`. Коротко:

```
course/    курс: движок презентаций, course.js, <трек>/<NN>/ (lesson.js, quiz.json, materials, teacher)
engine/    движок тестов: lessons.js (тесты уроков), exam.js (итоговые), practice.js (режимы html, css, js, ts, read),
           sandbox/ (запуск кода учеников), banks/b1…b4 (итоговые тесты блоков)
server/    один Express: api.js, services/ (lesson, exam, live, students, admin), slides/ (уроки для /api/slides),
           reports/ (stats, PDF, CSV), db.js, auth.js
web/       страницы: app/ (стили, помощники), quiz/, exam/, teacher/
tests/     npm test: тесты уроков, итоговые (правила для КАЖДОГО банка — tests/exam/banks.test.js), платформа целиком
```

Блоки курса и итоговые тесты (все готовы):

| Блок | Уроки | Банк | Практика |
|---|---|---|---|
| 1 · Вёрстка и Git | HTML&CSS #1–13, Git & GitHub #1–4 (`git/01–04`, бывшие `html/14–17` — редирект), тест — Git #5 | `engine/banks/b1` | html / css |
| 2 · JavaScript и TypeScript | JS 1–24, TS 1–6 | `b2` | js / ts в песочнице, кнопка «▶ Запустить» |
| 3 · React | React 1–18 | `b3` | 3 js в песочнице + 3 «исправьте компонент» (read) |
| 4 · Node.js и NestJS | Node 1–5, Nest 1–16 | `b4` | 6 «найдите и исправьте» (read) |

Проекты блоков — **марафоны «Zerno»**: один продукт кофейни растёт через весь курс (решение пользователя 31.10: один продукт, марафон 6 часов в конце блока). Серия 1 — сайт кофейни (HTML&CSS/Git, Pages), 2 — мини-шоп с заказами в Telegram (исходник — `~/metalabs-marathon`, эталон zerno-demo-six.vercel.app), 3 — кабинет бариста на React + TanStack Query (учебный сервер в браузере с контрактом будущего API), 4 — свой API на NestJS + Prisma (кабинет из серии 3 подключается строкой `VITE_API_URL`), 5 — Zerno Live (WebSocket, PostgreSQL, Docker, CI) — готовится вместе с блоком 5.

```
course/projects/index.html, projects.js   страница /projects/ (обзор) и /projects/?b=N (MARATHON.md + архивы)
course/projects/bN/MARATHON.md, photos/    инструкция ученику с фото этапов (публикуется)
course/projects/bN/files/*.zip             старт и «после этапа N» (публикуются)
course/projects/bN/teacher/                TEACHER.md (сценарий), ref/ (эталон с метками ЭТАП N / ДО N), stages/ — НЕ публикуются
course/scripts/projects/make-stages.mjs    срезы и архивы: node course/scripts/projects/make-stages.mjs b3
course/scripts/projects/shot.mjs           снимки страниц в Chrome для photos/
```

Правите эталон → `make-stages.mjs bN` → проверить этапы (b3: `npm run build` в каждом stage; b4: `npm run check:api -- N`) → при изменении вида переснять фото.

Правила банка (проверяет `npm test`): у каждой темы ≥ 4 вопросов, время 105–135 мин, эталоны проходят все критерии, заготовка — не больше трети, у каждого вопроса и критерия есть навык, ответы «что выведет код» (`verify: 'log'`) сверяются запуском. Правите банк — меняйте `version` в его `index.js`. Попытки пересчитываются по текущему банку при ручной оценке — id вопросов и критериев **не переименовывать**, лишнее — в `reserve: true`.

---

## 4. Планка качества уроков (пользователь много раз поправлял)

- В файлах практики и ДЗ — **только ТЗ в комментариях**, ноль строк решения. Каркас уже готов. Каждое ТЗ закрепляет прошлые уроки, только пройденные темы.
- Презентация: светлая тема по умолчанию, код цветной и крупный, рядом с русским термином — английский, в конце «главное» + «ловушки».
- Перед словом «готово» — каждый слайд и каждый шаг интерактивного вида в **обеих темах** без обрезки. Автоскан ловит не всё — смотри скриншоты глазами.
- Решения учителя дают **ровно** «Проверку» из ТЗ.
- Лимиты: код рядом с видом — до ~16 строк и ~56–62 символов; `cover.h1` в `<span>` ≤ ~13 символов; в `h.rich()` нет `**жирного**`.
- Название на платформе: «HTML&CSS #3. Контент: заголовки, ссылки, картинки», «JavaScript #14. DOM: поиск элементов».

Как устроен урок (`lesson.js`, типы слайдов, `quiz.json`, ТЗ с «Проверкой», режимы `verify.mjs` — js, jsdom, ts, react, nest, prisma, fullstack, html, git) — см. `course/README.md` и свежие уроки `html/14`–`html/17`, `nest/12`–`nest/16`.

---

## 5. Конвейер одного урока

1. План: темы, свой интерактивный вид, совместная (35 мин) / самостоятельная (15 мин) / ДЗ — по 3–6 шагов.
2. Решения → `course/<трек>/<NN>/teacher/…`, каркасы → `materials/…`, ТЗ с «Проверкой».
3. `cd ~/metalabs-platform/course && node scripts/verify.mjs <трек>/<NN>` → «N из N решений совпали». (Один раз в новой копии: `npm install` в `course/` — нужны jsdom, esbuild, typescript, prisma.)
4. `lesson.js`, CSS вида — в `course/<трек>/<NN>/view.css` (уникальный префикс; страница урока подключает его сама; старые виды остаются в `engine.css`), `teacher/JOINT-GUIDE.md`, `quiz.json`, `index.html`, `ready: true` в `course.js`. Копии урока для сервера больше не нужны: сервер читает `lesson.js` сам и сам делает версию без ответов.
5. Скан и глазами: `python3 -m http.server 3180` в `course/`, `./scripts/dev/scan.sh <трек>/<NN>` → `{"problems":[],"warnings":[]}`; скриншоты — `scripts/dev/shot.sh`, `sheet.sh`.
6. **Публикация одной командой** (из `main`, в рабочей копии только `course/`): `./scripts/dev/publish.sh <трек>/<NN> "JavaScript #5 «Условия»"` — build → verify → scan → `npm test` → коммит → push → ждёт выкладку → проверяет: урок 200, `quiz.json` и `teacher/` 404, архив 200, тест урока появился в `/api/lesson/lessons`. Банк тестов уроков собирается при сборке сам. Если есть правки вне `course/`, скрипт откажется — сначала §5а.
7. Раз в несколько уроков — полный `node scripts/verify.mjs` (31.10.2026: 256 из 256).

Платформа локально: `npm run build && npm start` → http://localhost:3200 (без `DATABASE_URL` — SQLite в `./data`, пароль кабинета `teacher`).

---

## 5а. Правки платформы: сначала preview

Всё, что не курс (`server/`, `engine/`, `web/`, `scripts/`, `vercel.json`, `package.json`), — в отдельной ветке:

1. `git checkout -b <ветка>` → правки → коммиты.
2. `./scripts/preview.sh` — `npm test` → push ветки → ждёт preview-выкладку Vercel → проверяет её (health: база, песочница, `slides: ok`; курс; утечки ответов; слайды без ссылки).
   Preview закрыт входом Vercel. Чтобы скрипт мог его проверить, **пользователь** один раз создаёт секрет: Vercel → Settings → Deployment Protection → Protection Bypass for Automation — и кладёт его в `.env.preview.local` строкой `VERCEL_AUTOMATION_BYPASS_SECRET=…`. Без секрета скрипт останавливается и говорит об этом.
3. Всё хорошо → `git checkout main && git merge --ff-only <ветка> && git push` → проверить https://metalabs-platform.vercel.app/api/health.
   Ловушка: после слияния у коммита уже стоит статус success от preview (коммит тот же) — выкладку сайта ждать по самому сайту (новый файл или поле в `/api/health`), а не по статусу в GitHub.

Preview работает с той же базой, что и сайт (если `DATABASE_URL` задан для Preview), — схема там только растёт, но данные учеников настоящие: в preview ничего не удалять.

---
