# 4. Все адреса сервера: `server/api.js`

Один файл на 790 строк. В нём **нет логики**: только «какой адрес → какая защита → какая функция сервиса».
Логика живёт в `server/services/*` (главы 5–8). Это главное правило устройства сервера: маршрут тонкий, сервис толстый.

Всего 313 маршрутов. Они собраны в девять роутеров (роутер это группа маршрутов с общим началом адреса) и ещё 64 маршрута висят прямо на главном.

| Роутер в коде | Начало адреса | Маршрутов | Кто пользуется |
|---|---|---|---|
| `L` | `/api/lesson` | 7 | ученик: тест урока |
| `E` | `/api/exam` | 8 | ученик: итоговый тест |
| `LV` | `/api/live` | 54 | урок: трансляция, посещаемость, голосования |
| `C` | `/api/crm/v1` | 7 | CRM компании |
| `A` | `/api/app/v1` | 3 | приложение: вход |
| `M` | `/api/manager` | 49 | кабинет менеджера: «Сегодня», ученики и их коды, аккаунты и CRM, удержание, подмены, отзывы |
| `K` | `/api/clients` | 4 | менеджер по работе с клиентами: «С кем связаться» (24.12) |
| `T` | `/api/teacher` | 117 | кабинет учителя |
| `api` | `/api` | 64 | кабинет и аккаунт ученика, кабинет родителя, анкета, слайды, практика, служебное |

Обозначения в таблицах ниже. **Защита**: «учитель» значит `requireTeacher`; «рук.» значит ещё и `requireRole('head', 'owner')`;
«база N» значит счётчик в базе, N запросов в минуту с адреса; «память N» значит простой счётчик в памяти.

## 4.1. Начало файла: помощники

| Что | Зачем |
|---|---|
| `safeFileName(s)` | имя файла для скачивания: убирает знаки, запрещённые в именах файлов, пробелы меняет на `_`, режет до 80 знаков |
| `lessonId(req)` | из адреса `/…/:track/:n` собирает номер урока вида `js/20` |
| `OWNER_SQL` | для семи видов записей (группа, ученик, занятие, анкета, тестирование, попытка теста урока, попытка итогового) запрос «какой группе это принадлежит». Нужно для области учителя (глава 3.7). Группа добавлена 08.12: «Вернуть» у занятия чужой группы (`/groups/<чужая>/sessions/…/restore`) проходил мимо проверки |
| `slidesProbe()` | проверка для `/api/health`: видит ли сервер файлы уроков и умеет ли вырезать ответы. Берёт урок `js/20` без ответов и ищет в нём `correct: -1` |

## 4.2. Общие посредники (выполняются для каждого запроса, по порядку)

| № | Что делает | Подробности |
|---|---|---|
| 1 | **Счёт запросов к базе** | подменяет `res.json`: перед ответом ставит заголовок `Server-Timing` («сколько запросов к базе и сколько миллисекунд»). Там же ко всякому отказу дописывает поле `code` (`not_found`, `rate_limited` и т. д.) для приложений. Одно место на все маршруты |
| 2 | **Чужие адреса (CORS)** | по умолчанию браузер не даёт странице с одного сайта читать ответы другого. Если в `CORS_ORIGINS` перечислены адреса, им это разрешается. `Allow-Credentials` не ставится: cookie с чужих адресов не принимаются, там вход только ключом устройства. Предварительный запрос браузера (`OPTIONS`) получает ответ 204 |
| 3 | **Версия приложения** | если приложение прислало `X-App-Platform` и `X-App-Version` старее минимума, ответ 426 «Обновите приложение». Сборку из магазина исправить нельзя, поэтому сервер умеет от неё отказаться |
| 4 | `express.json({ limit: '400kb' })` | разбирает тело запроса из JSON. Больше 400 КБ: ошибка 413 |
| 5 | `Cache-Control: no-store` | ответы сервера по умолчанию не кешируются. Отдельные маршруты это переопределяют |
| 6 | `kitExamsReady()` | до первого запроса тестирования курса становятся «банками» страницы теста (глава 7) |

В конце файла стоят ещё два: «не найдено» (404 для любого неизвестного адреса) и общий обработчик ошибок `errorHandler` (глава 1.8).

## 4.3. `/api/lesson`: тест урока (ученик)

Сервис: `server/services/lesson.js`.

| Метод и адрес | Защита | Функция | Что делает |
|---|---|---|---|
| GET `/lessons` | | `lesson.lessons()` | список уроков, у которых есть тест |
| GET `/info` | | `lesson.testInfo(id, g, device)` | сведения о тесте перед началом |
| POST `/start` | база 200 | `lesson.start(body, ip)` | начать попытку, получить ключ попытки |
| POST `/retake` | база 200 | `lesson.retake(token)` | пройти ещё раз |
| GET `/state` | ключ попытки | `lesson.studentState(token)` | где я остановился |
| PUT `/answer` | ключ попытки | `lesson.saveAnswer(token, body)` | сохранить ответ |
| POST `/finish` | ключ попытки | `lesson.finish(token)` | закончить и получить результат |

## 4.4. `/api/exam`: итоговый тест (ученик)

Сервис: `server/services/exam.js`.

| Метод и адрес | Защита | Функция | Что делает |
|---|---|---|---|
| POST `/check-code` | считаются только **неверные** коды: 25 в минуту с адреса | `exam.checkCode(code, device)` | проверить код тестирования |
| POST `/join` | база 200 | `exam.join(...)` | войти в тестирование: получить ключ попытки |
| GET `/state` | ключ попытки | `exam.studentState(token)` | состояние попытки |
| POST `/start` | ключ попытки | `exam.startAttempt(token)` | запустить таймер |
| PUT `/answers` | ключ попытки | `exam.saveAnswers(token, body)` | сохранить ответы |
| POST `/run` | ключ попытки | `exam.runCode(token, body)` | «▶ Запустить» код в песочнице |
| POST `/event` | ключ попытки | `exam.logEvent(token, body)` | записать событие: ушёл со страницы, вставил текст |
| POST `/finish` | ключ попытки | `exam.saveAnswers` и `exam.finishByStudent` | сохранить последние ответы и закончить |

Про `/check-code`: верный код весь класс вводит без ограничений. Растёт только счёт неверных (`dbExhausted` до проверки, `dbHit` после ошибки 404 или 400).

## 4.5. `/api/live`: урок

Самый большой набор: всё, что происходит во время урока. Сервисы: `live.js` (трансляция), `attendance.js` (посещаемость),
`polls.js`, `questions.js`, `typing.js`, `classbattle.js`, `prep.js`, `recordings.js`, `practice.js`.

В адресах `:code` это код ссылки группы (8 знаков из `?live=`).

**«Учитель» в этом роутере значит `ownRoom`** (08.12): `requireTeacher`, показ пробного только свой (27.12: коллега по ссылке гостей становится гостем) и ещё, для роли `teacher`, ссылка должна быть его группы или группы, которую он сегодня подменяет (`groups.idsOfTeacher`, глава 3.7). Чужая ссылка отвечает 404, как будто её нет. Группа берётся из ссылки (`live.roomInfo`), у `/create` из тела запроса. Ссылка без группы общая, как раньше. До 08.12 любой учитель по ссылке чужой группы видел присутствие с именами, практику и вопросы учеников, а `/rooms` отдавал ссылки всех групп.

**Трансляция (учитель ведёт)**

| Метод и адрес | Защита | Функция | Что делает |
|---|---|---|---|
| POST `/start` | учитель | `live.start(lesson, state)` | трансляция без группы |
| POST `/create` | учитель | `program.assertLink`, `program.isPassed`, `live.create(...)` | создать ссылку урока для группы. Только по программе группы; пройденный урок сразу в режиме «сам» |
| GET `/rooms` | учитель | `live.rooms(lesson)` | ссылки этого урока; учителю только своих групп и ссылки без группы |
| POST `/:code/go` | учитель | `program.assertTeach`, `live.go`, `attendance.teacherStart`, `warmup.lock`, `pace.log` | «Вести урок»: начать объяснение. Занятие группы началось, разминка закреплена, пошёл счёт времени по слайдам |
| PUT `/:code` | учитель | `live.push`, `attendance.teacherSeen`, `pace.log` | учитель переключил слайд или шаг |
| POST `/:code/mode` | учитель | `live.setMode`, `attendance.practiceStart` | сменить режим. `free` значит «Отпустить на практику»: конец обязательной части |
| POST `/:code/stop` | учитель | `live.stop`, `attendance.teacherStop` | «Завершить» |
| POST `/:code/alive` | учитель | `attendance.teacherSeen` | пульт раз в минуту: «я здесь». Ответ говорит, идёт ли занятие, и какие группы за 5 минут его не открыли (`nobody`, 26.12) |
| POST `/:code/token-teacher` | учитель | `live.ablyTokenRequest(code, 'teacher')` | пропуск в канал Ably для пульта |
| POST, GET `/:code/cursor` | только без Ably; POST учитель | в памяти | курсор учителя для локального просмотра. На сайте курсор идёт через Ably, эти адреса отвечают 404 |

**Трансляция (ученик следует)**

| Метод и адрес | Защита | Функция | Что делает |
|---|---|---|---|
| GET `/:code` | | `live.view(code)` | что сейчас на экране учителя. Ответ кешируется на 2 секунды |
| GET `/:code/token` | | `live.ablyTokenRequest(code, 'student', cid)` | пропуск в канал Ably только на чтение |
| GET `/:code/recording` | | `recordings.forRoom(code)` | запись урока, если учитель её добавил |

Про кеш у `GET /:code`. Заголовки `s-maxage=2` и `Vercel-CDN-Cache-Control: max-age=2` говорят сети доставки: «этот ответ можно отдавать всем 2 секунды, не спрашивая сервер».
Сорок учеников опрашивают адрес раз в секунду, а до сервера доходит примерно один запрос в секунду на класс.

**Посещаемость**

| Метод и адрес | Защита | Функция | Что делает |
|---|---|---|---|
| GET `/:code/who` | | `attendance.who(code, device)` | кто я: знакомо ли устройство, нужна ли отметка |
| POST `/:code/beat` | память 600 | `attendance.beat(...)` | «я здесь» раз в 30 секунд |
| POST `/:code/checkin` | база 120 | `attendance.checkin(...)` | отметка «в классе» по QR или коду |
| POST `/:code/check2` | учитель | `attendance.startCheck2(code)` | вторая отметка в середине пары |
| GET `/:code/checkin-qr` | учитель | `attendance.checkinQr(code, адрес сайта)` | QR для экрана учителя, меняется каждые 30 секунд |
| GET `/:code/trial-guests` | учитель | `trials.count(code)` | пробный урок: сколько пришло по ссылке |
| GET `/:code/guest-qr` | учитель | `attendance.guestQr(...)` | QR «Для гостей» (только урок группы) |
| POST `/:code/guest` | база 40 | `attendance.guest(code, body)` | «я гость»: имя и телефон |
| POST `/:code/guest/knock` | база 40 | `attendance.knock(...)` | гость не в Wi-Fi класса просит учителя впустить (с 24.12) |
| POST `/:code/guest/let` | учитель | `attendance.letGuest(code, body)` | учитель: «Впустить» или «Нет» |
| POST `/:code/place` | учитель | `attendance.setClassPlace(code, body)` | точка класса по ноутбуку учителя |
| POST `/:code/locate` | база 120 | `attendance.locate(...)` | ученик подтверждает «в классе» местоположением |
| POST `/:code/excuse` | база 10 | `attendance.excuse(...)` | «не смогу быть» |
| POST `/:code/forget` | база 120 | `attendance.forgetDevice(code, device)` | «это не я»: отвязать устройство. До 26.12 предел 10: класс с одного адреса школы упирался в него в начале урока |
| POST `/:code/away` | база 120 | `attendance.away(...)` | «Отойти» и «Вернулся» |
| POST `/:code/self-answer` | память 300 | `attendance.selfAnswer(code, body)` | свой вариант в режиме «сам» |
| GET `/:code/attendance` | учитель | `attendance.meetingOf`, `attendance.lessonMeetings` | второй экран учителя: кто в классе, кто онлайн, кто опоздал |

**Голосования, вопросы, набор кода, батл**

| Метод и адрес | Защита | Функция | Что делает |
|---|---|---|---|
| POST `/:code/poll/start` | учитель | `polls.start` | начать голосование на слайде |
| GET `/:code/poll` | учитель | `polls.status` | сколько ответили (`peek=1`: подсмотреть, не закрывая) |
| POST `/:code/poll/extend` | учитель | `polls.extend` | плюс 15 секунд |
| POST `/:code/poll/close` | учитель | `polls.close` | закрыть и показать итог |
| POST `/:code/poll/answer` | память 300 | `polls.answer` | ответ ученика |
| GET `/:code/poll/mine` | | `polls.mine` | мой ответ на этом слайде |
| GET `/:code/poll/my` | | `pollstats.myPolls` | «Мои ответы» за занятие |
| POST `/:code/question` | база 120 | `questions.ask` | «У меня вопрос» |
| POST `/:code/question/mine` | память 900 | `questions.mine` | что с моим вопросом |
| POST `/:code/question/cancel` | память 120 | `questions.cancel` | отменить вопрос |
| GET `/:code/questions` | учитель | `questions.list` | очередь вопросов |
| POST `/:code/questions/:id` | учитель | `questions.setStatus` | «Слушаю», «Ответил» |
| POST `/:code/typing` | база 120 | `typing.save` | «Печатаем код»: итог набора |
| GET `/:code/typing` | учитель | `typing.count` | сколько учеников напечатали |
| POST `/:code/typing/live` | память 2400 | `typing.progress` | ход набора, раз в 2 секунды |
| GET `/:code/typing/board` | учитель | `typing.board` | таблица хода учеников |
| POST `/:code/battle` | учитель | `classbattle.control` | батл группы: начать, дальше, итог |
| GET `/:code/battle` | память 1200 | `classbattle.state` | что сейчас в батле |
| POST `/:code/battle/answer` | память 600 | `classbattle.answer` | ответ с телефона |
| POST `/:code/gitsim` | база 300 | `gitsim.saveByLesson` | тренажёр Git: сохранить ход |
| GET, POST `/:code/prep` | POST: память 120 | `prep.mine`, `prep.confirm` | подготовка к уроку: список и «Всё готово» |
| GET `/:code/practice` | учитель | `practice.groupView` | живая таблица автопроверки практики |

**`kitDeckFor(req, room)`**: помощник внутри роутера. Если учитель запускает урок из презентации, собранной движком курса (в теле запроса есть `kit`),
презентация собирается под эту группу и сохраняется в комнате (`live.setDeck`). Так у учителя и учеников один набор слайдов.
`kit: null` возвращает обычную презентацию; без поля `kit` ничего не меняется.

**`geoOf(req)`**: страна запроса из заголовка Vercel `x-vercel-ip-country`. Нужна, чтобы распознать ученика с VPN.

## 4.6. `/api/crm/v1`: обмен с CRM

Перед всеми маршрутами: память 120 в минуту и проверка ключа. Ключа на сервере нет или он короче 24 знаков: 503 «Обмен с CRM не настроен».
Ключ сравнивается за постоянное время. Сервис: `crm.js`, `trials.js`. Договор описан в `docs/CRM-API.md`.

| Метод и адрес | Функция | Что отдаёт |
|---|---|---|
| GET `/groups` | `crm.groupsList()` | группы |
| GET `/groups/:id/sessions` | `crm.groupSessions(id, адрес сайта)` | занятия группы |
| GET `/attendance` | `crm.attendance(since)` | посещаемость с указанного момента |
| GET `/lessons` | `crm.lessons()` | список уроков курса |
| GET `/lessons/:track/:n` | `crm.lesson(id, адрес сайта)` | один урок |
| PUT `/trials/signups` | `trials.saveSignups(signups)` | **единственная запись**: CRM присылает записанных на пробный |
| GET `/trials` | `trials.results(since)` | кто пришёл на пробный |

## 4.7. `/api/app/v1`: вход приложения

| Метод и адрес | Защита | Функция | Что делает |
|---|---|---|---|
| POST `/auth/student` | база 200 | `access.studentSignIn(link, body)` | ученик: личная ссылка; код из 6 цифр закрыт 27.12 (было: как на сайте, общие счётчики подбора) → ключ устройства |
| POST `/auth/staff` | защита пароля | `passwordLogin`, `access.issue('staff', …)` | сотрудник: логин и пароль → ключ устройства |
| DELETE `/auth/session` | | `access.revoke(...)` | выйти на этом устройстве |

Кабинет ученика для приложения это адреса `/api/app/v1/me/…`. Отдельных маршрутов у них нет: посредник перед роутером переписывает адрес на `/api/me/<секрет>/…` (глава 3.4).

Правило договора (записано в коде): поля ответов `/api/app/v1` только добавляются. Ломающее изменение идёт на новый адрес `/api/app/v2`. Проверяет `tests/lesson/app-api.test.js`.

## 4.8. `/api/manager`: кабинет менеджера

Перед всеми: `requireStaff` и роль `manager`, `head` или `owner`.

| Метод и адрес | Функция | Что делает |
|---|---|---|
| GET `/trials` | `trials.shows(user)` и `trials.list(user)` | пробные уроки списком (`trials`, 26.12): время из CRM, записались, кто проводит, пришли; прежние `shows` и `signups` остаются |
| PUT `/trials/:at/teacher` | `trials.assign(user, at, teacherId)` | кто проводит пробный (26.12); преподавателю уведомление |
| GET `/people` | `manager.people()` | все ученики для поиска |
| GET `/students/:id` | `manager.card(id)` | карточка ученика |
| GET `/retention` | `retention.overview()`, `clients.risk()`, `retention.leavers()`, `retention.movers()` | «Удержание» (26.12): группы и учителя; `risk` кто может уйти; `left` кто и почему ушёл за этот и два прошлых месяца; `moves` кого и почему перевели за то же время. Всем без сумм оплаты учителя (`withoutPay`, 25.12) |
| PUT `/groups/:id/start` | `retention.setStart(id, date)` | дата старта группы |
| GET `/groups` | `groups.list` | группы для «Групп» менеджера (22.12): название, учитель, расписание, число учеников, с 26.12 следующий урок `lesson` (`lessonOf`: `{ id, name, title }`; `null`, если курс пройден; место не задано: `unplaced`), аудитория `room` и даты `dates` (`{ start, next, end }`, `sessions.dates`); `?archived=1` вместе с архивными; плюс `teachers` для выбора и `slots` (4 смены, сколько аудиторий занято, `groups.slots`) |
| GET `/groups/:id/sessions`; POST `/groups/:id/sessions/:slot/cancel`, `/groups/:id/sessions/:slot/move`, `/groups/:id/sessions/:slot/restore` | `sessions.plan`, `changes`, `cancel`, `move`, `restore` | занятия группы на две недели: отменить, перенести, вернуть (27.12, раньше только у учителя). У пары групп действует на обе; 409, если преподаватель или аудитория в это время заняты |
| GET `/groups/:id` | `groups.get` | группа: то же и ученики (ФИО, формат); `slots` без этой группы |
| POST `/groups` | `groups.create`, `program.setPosition`, `groups.setTeacher`, `groups.setSchedule` | создать группу: название, урок начала (`position`, обязателен), учитель, расписание (до создания проверяется, что это свободная смена: `groups.checkSlot`, 400 или 409). С 24.12 без учеников: непустое `students` — отказ 400 (Кирилл: «Только ученики из crm могут состоять в группах»), учеников ставят по коду CRM |
| PATCH `/groups/:id` | `groups.update`, `program.setPosition`, `program.setStretch`, `groups.setJoint` | название, архив (`archived`), с 25.12 второй месяц HTML&CSS (`stretch`) и «учится вместе с» (`jointWith`, группа или `null`), с 25.12 дата старта (`startsOn`, `groups.setStart`: позже сегодняшней — группа запланирована) и с 24.12 урок группы (`position`: у новой группы из CRM места в программе нет; `GET /groups` и `/groups/:id` отдают `unplaced` от `program.unplaced`) |
| GET `/groups/:id/lms-match` | `crmGroups.candidates` | 25.12: прежние группы LMS без связи с CRM, по числу совпавших имён (подсказка «Связать») |
| POST `/groups/:id/swap` | `crmGroups.swapLms(id, groupId)` | 25.12: две группы CRM поменять местами (связь, название, учителя, ученики); уроки и расписание остаются при записи |
| POST `/groups/:id/link` | `crmGroups.linkLms(id, groupId)` | 25.12: связать группу CRM с прежней группой LMS: связь, название и учитель переходят к прежней, ученики туда же (совпавшие по имени склеиваются: вход, код CRM, устройства), новая в архив |
| PUT `/groups/:id/schedule` | `groups.checkSlot`, `groups.setSchedule` | расписание пар: только свободная смена или пусто; с 26.12 и аудитория (`room`: занятая другой группой 409, связанная группа не мешает) |
| GET `/holidays` | `settings.holidays` | каникулы школы (26.12): `{ list: [{ from, to, title }] }` |
| PUT `/holidays` | `settings.setHolidays` | сохранить весь список каникул (`list`); даты с ошибкой 400. Менеджер, руководитель, владелец |
| POST `/groups/:id/students` | | с 24.12 всегда отказ 400 «В группе только ученики из CRM…»: имена списком менеджер не добавляет (прежний адрес оставлен, чтобы старая страница получила понятный ответ) |
| PUT `/groups/:id/teacher` | `groups.setTeacher(id, teacherId, { onlyTeachers: true })` | основной преподаватель группы (22.12); только преподаватель (`teacher`, старый `support` тоже), не саппорт этой же группы (400), `null` снимает |
| PUT `/groups/:id/support` | `groups.setSupport(id, supportId)` | саппорт группы (22.12, SPEC.md §7.35); с 23.12 (§7.36) любой преподаватель, кроме основного этой группы (400), `null` снимает. В `GET /groups` и `GET /groups/:id` для выбора приходят `teachers` и `supports`: один и тот же список преподавателей |
| POST `/students/:id/contact` | `contacts.mark(id, user, note)`, база 120 | «Связался» с учеником или родителем (22.12): отметку видят учитель, саппорт, менеджер; в карточке (`GET /students/:id`) поля `contacts`, `grades`, `support` |
| POST `/students/:id/move` | `merges.moveStudent(id, groupId, now, user, { reason, note })` | перевести в другую группу (в истории обучения: кто перевёл). С 26.12 причина из `MOVE` обязательна (400); ученик в CRM в другой группе: 409 |
| PATCH `/students/:id` | `groups.updateStudent`, `exam.syncGroupRoster` | отчислить с причиной (поля `archived`, `leftReason`, `leftNote`); вернуть (`archived: false`) с 26.12 только с `backReason` из `BACK` и `backNote` (400) и формат обучения (`mode`: `class`, `online`, `hybrid`; с 24.12). Неизвестный формат: 400 |
| POST `/students/:id/freeze` | `merges.freeze(id, { why, note, until }, user)`, `exam.syncGroupRoster` | заморозить (24.12): причина из `FREEZE`, срок `until` обязателен (400); уже замороженному: новый срок |
| POST `/students/:id/restudy` | `merges.restudy(id, groupId, user, now, { reason, note })` | повторное обучение (24.12; с 26.12 причина из `RESTUDY` обязательна, 400): новая запись в другой группе, ответ `{ id, title, pin }` |
| POST `/students/:id/report-link` | `summary.reportLink(id)` | личная ссылка ученика |
| POST `/students/:id/code` | `groups.updateStudent(id, { newCode: true })` | новый код ученика (21.12: коды выдаёт менеджер, учитель их не видит); ответ `{ code }` |
| GET `/accounts/waiting` | `accounts.waiting()` | аккаунты, активированные кодом из CRM, но без группы |
| GET `/accounts/codes` | `accounts.codes()` | все ученики из CRM с кодами (чей логин, если код активирован; с 24.12 `group` и `groupId`: в какой группе) и аккаунты без кода; экран «Ученики» менеджера: «Ждут код», «Ученики из CRM» (23.12) |
| POST `/accounts/:id/place` | `accounts.placeInGroup`, `groups.addStudents`, `exam.syncGroupRoster` | поставить ученика в группу (`groupId`, `mode`, `name`: фамилия и имя, если в CRM было только имя) |
| POST `/accounts/codes/:code/place` | `accounts.placeCode`, `groups.addStudents`, `exam.syncGroupRoster` | поставить ученика из CRM в группу по коду, в том числе до регистрации (24.12): `groupId`, `name` (если в CRM только имя). Код уже в группе — 409; нет кода — 404. Ответ `{ studentId }` |
| POST `/accounts/:id/reset` | `accounts.resetLink(id)` | ссылка для нового пароля (3 дня); менеджер отправляет её в WhatsApp |
| POST `/students/:id/parent-reset` | `parents.resetLink(id)` | ссылка для нового пароля родителю (3 дня, с 27.12); 404, если родитель ещё не входил |
| GET `/crm/reminders` | `crmEvents.reminders()` | напоминания об оплате из CRM (последние) |
| POST `/crm/sync` | `crmEvents.sync()` | забрать новое из CRM (не чаще раза в минуту на весь сайт) |
| GET `/todo` | `todo.manager()` | «Сегодня» менеджера (26.12): дела из его разделов одним списком (`docs/code/05b-urok-ostalnoe.md` 5б.13) |
| GET `/subs` | `subs.board()` | «Подмены»: занятия всех групп на неделю с просьбами, кого можно попросить, журнал |
| POST `/subs` | `subs.ask(user, { groupId, slot, teacherId })` | попросить подменить: `teacherId` одному, без него всем учителям |
| POST `/subs/:id/cancel` | `subs.cancel(user, id)` | отменить просьбу (строка остаётся со статусом `cancelled`) |
| GET `/notices`, POST `/notices/read` | `notices.list(user)`, `readAll(user)` | колокольчик менеджера: ответы учителей на его просьбы |
| GET `/reviews` | `reviews.list()` | «Отзывы» (26.12): все отзывы учеников, новые сверху (до 500): `items` (`rating`, `text`, `at`, `read`, `student`, `group`, `teacher` на момент отзыва, `reply`), `unread` для числа у пункта меню |
| POST `/reviews/read` | `reviews.readAll(until)` | открыл вкладку: отзывы не новее `until` (самый новый на экране) прочитаны у всех менеджеров (`read_at`) |
| POST `/reviews/:id/reply` | `reviews.reply(user, id, { text })` | ответ ученику, до 1000 знаков; второй ответ заменяет первый и снова приходит ученику как новый. Пустой: 400, нет отзыва: 404 |
| POST `/students/:id/extra` | `extra.create(user, id, body)` | назначить доп. занятие (24.12): `date`, `time`, `teacherId`, `place` (`room`, `online`), `topic`, `note`. Преподаватель занят группой, подменой или другим доп. занятием, обе аудитории заняты: 409. Преподавателю уведомление `extra`. Список и выбор преподавателя: поле `extra` карточки `GET /students/:id` |
| POST `/extra/:id` | `extra.mark(user, id, body)` | отметить доп. занятие: `status` `done` или `absent` (после начала), `cancelled`, `moved` (с новыми `date` и `time`: новая строка с той же проверкой). Отмеченное второй раз: 409 |

Сервис подмен: `server/services/substitutions.js` (глава 5б.14).

## 4.8а. `/api/clients`: менеджер по работе с клиентами (24.12)

Перед всеми: `requireStaff` и роль `client`, `head` или `owner`. Менеджеру (`manager`) закрыто: это разные роли. Кабинет учителя `client` закрыт (`requireTeacher`).

| Метод и адрес | Функция | Что делает |
|---|---|---|
| GET `/list` | `clients.board(user)` | «С кем связаться» (`todo`: имя, группа, `missed` даты пропусков подряд, `contract`, телефоны ученика и родителя, `noAnswerAt`) и «Сделано сегодня» (`done`), `outcomes` для окна |
| POST `/students/:id/contact` | `clients.contact(id, user, { outcome, note })`, база 120 | «Связался» с итогом (обязателен; у `other` обязательна заметка): строка `student_contacts` с `outcome` |
| GET `/notices`, POST `/notices/read` | `notices.list(user)`, `readAll(user)` | колокольчик: сигналы «Не ходит» и «Договор не подписан» (`to_uid = 'clients'`) |

## 4.9. Маршруты на главном роутере

**Пробный урок (`/api/free/…`)**. Сервисы: `trials.js`, `trial-sites.js`.

| Метод и адрес | Защита | Что делает |
|---|---|---|
| GET `/free/mentor` | память 300 | кто ведёт показ (для слайда «о преподавателе») |
| POST `/free/publish` | база 60, тело до 2300 КБ | гость публикует свой сайт с практики |
| POST `/free/delete` | база 60 | удалить свой сайт своим ключом |
| GET `/free/site/:id` | память 300 | открыть сайт гостя. Отдаётся с жёсткой политикой безопасности (`Content-Security-Policy`): чужой HTML не видит платформу |

**Вход ученика (`/api/enter/…`)**. Сервис: `enter.js` (глава 3.5).

| Метод и адрес | Защита | Что делает |
|---|---|---|
| POST `/enter/device` | база 120 | знакомо ли устройство |

**Аккаунт ученика (`/api/account/…`, 21.12)**. Сервис: `accounts.js` (глава 3.5а). Ключ аккаунта `a` идёт в теле запроса, не в адресе.

| Метод и адрес | Защита | Что делает |
|---|---|---|
| POST `/account/register` | база 100 (класс за одним Wi-Fi; было 20) | регистрация: логин и пароль (с 23.12; ФИО приходит из CRM при активации); ответ `{ a }` |
| POST `/account/login` | база 120, плюс счётчики по логину и адресу | вход по логину (или почте старого аккаунта) и паролю; номер телефона без ученика, но записанный родителем в анкете, входит родителем: ответ `{ p }` вместо `{ a }` (24.12, глава 3.5б) |
| POST `/account/state` | память 600 | шаг: `code` / `blocked` / `group` / `ready` (с ключом кабинета `k`); перед ответом забирает новое из CRM |
| POST `/account/activate` | база 60, плюс счётчики | код из CRM (прежний код из 6 цифр `oldCode` сервер принимает, сайт с 24.12 не спрашивает); на шаге `name` фамилия и имя |
| POST `/account/password` | база 60 | свой пароль вместо 0000 после первого входа по телефону (24.12): `a`, `password` (от 8 знаков); только пока пароль 0000 (иначе 403); `pass_default` сбрасывается, ключ устройства новый: ответ `{ a }`, прежние входы с 0000 закрыты |
| POST `/account/mode` | база 60 | формат обучения, один раз (24.12): `a`, `mode` (`class`, `online`, `hybrid`); ученик ещё не в группе: 409; формат уже указан (учеником, в анкете или менеджером): 403 «поменять может менеджер». Ответ `{ ok, mode }` |
| POST `/account/reset` | база 20 | новый пароль по ссылке (из письма или от менеджера); прежние входы закрываются, почта считается подтверждённой |
| POST `/account/verify` | база 30 | подтвердить почту по ссылке из письма (22.12) |
| POST `/account/verify/resend` | база 20 | письмо подтверждения ещё раз, не чаще раза в минуту |
| POST `/account/forgot` | база 20 | «Забыли пароль?» старого аккаунта с почтой: письмо со ссылкой; ответ один, есть аккаунт или нет; без почты или для логина `{ mail: false }` (кабинет эту форму больше не показывает: «Напишите менеджеру») |

**Кабинет родителя (`/api/parent/…`, 24.12)**. Сервис: `parents.js` (глава 3.5б). Ключ родителя `p` идёт в теле запроса. Только чтение.

| Метод и адрес | Защита | Что делает |
|---|---|---|
| POST `/parent/state` | память 600 | `{ phone, newPassword, children: [{ id, name }] }`: дети, у которых этот номер записан телефоном родителя |
| POST `/parent/password` | база 60 | свой пароль вместо 0000, как `/account/password`: ответ `{ p }`, прежние входы с 0000 закрыты |
| POST `/parent/child` | память 600 | один ребёнок (`id` из `children`, чужой: 404): оплата из CRM (`payment`: `blocked`, `reason`, `reminders`), группа, прогресс, оценки блоков, уроки с посещением, тестом и домашним заданием |

**Кабинет ученика (`/api/me/:token/…`)**. `:token` это секрет личной ссылки.
Перед всеми (21.12): блокировка из CRM у аккаунта этого ученика, ответ 403 «Доступ приостановлен». Прогресс не трогается.

| Метод и адрес | Защита | Что делает |
|---|---|---|
| GET `/me/:token/open/:track/:n` | память 600 | открыть любую презентацию программы группы: пройденный урок — ссылкой группы, ещё не пройденный — общей ссылкой «сам» без группы (`cabinet.selfLink`) |


| Метод и адрес | Защита | Функция | Что делает |
|---|---|---|---|
| GET `/me/:token` | память 600 | `summary.personalReport` | личная страница: все уроки ученика |
| GET `/me/:token/cabinet` | память 600 | `cabinet.cabinet` | главная кабинета (`look=1`: посмотреть, не засчитывая визит) |
| POST `/me/:token/goal` | база 30 | `cabinet.setGoal` | своя цель и её картинка |
| POST `/me/:token/exit` | база 10 | `cabinet.exitReason` | ушедший ученик: почему ушёл |
| POST `/me/:token/excuse` | база 10 | `cabinet.excuse` | «не смогу быть» |
| POST `/me/:token/reviews` | база 30 | `reviews.add` | отзыв о курсе (26.12): `rating` целое 1–5, `text` до 1000 знаков; в ответе `reviews` (свои, новые сверху). Свои отзывы с ответами: поле `reviews` кабинета |
| POST `/me/:token/reviews/seen` | база 120 | `reviews.seen` | открыл «Профиль»: ответы на отзывы прочитаны (`reply.seen`), колокольчик их больше не показывает |
| POST `/me/:token/gitsim` | база 300 | `gitsim.saveByToken` | тренажёр Git |
| GET `/me/:token/practice/:track/:n` | память 600 | `cabinet.practiceOf` | что ученик уже сдал по практике урока: лучшая попытка каждой части и сделанные шаги (страница урока, с 02.12) |
| POST `/me/:token/practice/:track/:n/:part` | база 120, тело до 4 МБ | `cabinet.check` | проверить практику: архив ZIP или список файлов. Домашнее задание — только после теста урока на все верные (403 `reason: 'test'`, 22.12) |
| GET `/me/:token/work/:track/:n` | память 600 | `work.lessonWork` | работы урока (22.12, SPEC.md §7.35): тест (`ok` — все верные), самостоятельное и домашнее (`current` — последняя сдача, `mark` — последняя оценка), `homework.locked`, `who` — имя (страница теста «Это вы») |
| POST `/me/:token/work/:track/:n/:part` | база 60, тело до 4 МБ (архив `application/zip`) | `work.submit` | сдать самостоятельное (`joint`) или домашнее (`homework`) архивом. Отказы: 403 ДЗ до теста, 409 ушёл из группы, 400 пустой архив, 413 больше 3 МБ, 415 не архив; та же работа второй раз — `same: true` |
| GET `/me/:token/homework/:track/:n/*file` | память 600 | `work.homeworkFile` | архив `homework.zip` или файл домашнего задания: только после теста на все верные (иначе 403). В `dist/` домашних заданий нет |
| GET `/me/:token/learn` | память 600 | `learn.home` | тренировка на сегодня |
| POST `/me/:token/learn/answer` | база 1200 | `learn.answer` | ответ на упражнение |
| GET `/me/:token/learn/skills` | память 600 | `learn.skills` | мои навыки |
| GET `/me/:token/learn/roadmap` | память 600 | `learn.roadmap` | карта курса |
| POST `/me/:token/learn/rating` | база 30 | `learn.setRating` | участвовать в рейтинге или нет |
| GET `/me/:token/battles` | память 600 | `battles.home` | батлы: одноклассники и мои дуэли |
| GET `/me/:token/battles/incoming` | память 600 | `battles.incoming` | вызовы мне |
| POST `/me/:token/battles` | база 30 | `battles.challenge` | вызвать одноклассника |
| POST `/me/:token/battles/:id/play` | память 600 | `battles.play` | получить следующий вопрос |
| POST `/me/:token/battles/:id/answer` | база 600 | `battles.answer` | ответить |
| POST `/me/:token/battles/:id/decline` | база 60 | `battles.decline` | отказаться |
| GET, POST `/me/:token/speed` | память 600, база 300 | `speed.next`, `speed.save` | «Скорость кода»: кусок кода и результат |
| POST, DELETE `/me/:token/push` | база 60 | `push.register`, `push.unregister` | ключ устройства для уведомлений |
| GET, PUT `/me/:token/push/prefs` | память 600, база 120 | `push.prefs`, `push.setPrefs` | настройки уведомлений |
| POST `/me/:token/data-request` | база 10 | `push.requestDeletion` | просьба удалить данные |

**Остальное**

| Метод и адрес | Защита | Функция | Что делает |
|---|---|---|---|
| GET `/cron/push` | ключ `CRON_SECRET` | `push.run()` | рассылка уведомлений по расписанию. Нет переменной: 503 |
| GET `/anketa/:token` | память 60 | `enroll.open` | открыть анкету |
| POST `/anketa/:token/sent` | память 120 | `enroll.mark` | помощник рассылки отметил «отправлено» |
| POST `/anketa/:token` | база 120 | `enroll.submit` | отправить анкету |
| GET `/practice/:track/:n` | | `practice.available` | какие части практики урока проверяются |
| POST `/practice/:track/:n/:part/check` | база 120, тело до 4 МБ | `practice.check` | проверить практику без кабинета |
| GET `/slides/:track/:file` | | см. ниже | файл урока |
| GET `/kit/deck/:track/:file` | учитель (иначе уход в кабинет) | `learn.deckScript` | презентация, собранная движком курса |
| GET `/teacher/me` | | `currentUser`, `groups.idsOfTeacher`, `idsOfSupport` | кто вошёл; у преподавателя ещё `teachGroups` (где основной, с подменами) и `supportGroups` (где только саппорт), 23.12 |
| POST `/teacher/login` | защита пароля | `passwordLogin`, `issueCookie` | вход |
| POST `/teacher/logout` | | `clearCookie` | выход |
| GET `/time` | | | точное время сервера: таймеры голосований идут по нему, а не по часам телефона |
| POST `/oops` | память 60 | | ошибка JavaScript из браузера (`web/app/oops.js`): строка «client error» в журнал сайта, без базы (26.12) |
| GET `/health` | | см. ниже | состояние сервера |

### `/api/slides/:track/:file`: как отдаются слайды

Это один из самых важных маршрутов. Файл урока (`course/<трек>/<NN>/lesson.js`) содержит ответы, поэтому в `dist/` он не попадает. Его отдаёт только сервер и решает, какую версию дать.

1. Из адреса `/api/slides/js/20.js` собирается номер урока `js/20`.
2. `live.slidesAccess(id, k, isTeacher)` решает: кто спрашивает и что ему можно. `k` это код ссылки группы.
   Отказ (403 или 400) превращается в ответ `window.LESSON_ACCESS = { denied: true };` с кодом 200: страница урока сама покажет «нужна ссылка группы». Любая другая ошибка (база не отвечает) превращается в `{ denied: true, down: true }`: страница пишет «Сервер временно недоступен», а не «нужна ссылка» (23.12).
3. Если у комнаты есть собранная движком презентация (`live.deckOf`), отдаётся она.
4. Если своего файла урока нет (вводные уроки «Старт», уроки второго месяца), слайды собирает движок курса (`learn.deckData`).
5. Иначе берётся файл урока: полный или без ответов (`lessonSource(id, variant)`).
6. К файлу дописывается разминка под группу (`warmupFor`) и строка `window.LESSON_ACCESS = {…}`: что этому посетителю можно.

Ответ это обычный JavaScript, который страница урока подключает тегом `<script>`.

### `passwordLogin(req, res)`: вход по паролю

Общий для кабинета (cookie) и приложения (ключ устройства): одни и те же отказы и одна защита от подбора.

1. На сайте с паролем по умолчанию вход запрещён: 503 с объяснением, что добавить.
2. `checkPassword` (глава 3.2). Вход закрыт: 429 и заголовок `Retry-After`. Неверно: 401.

### `/api/health`: состояние сервера

Собирает в один ответ: версия Node, работает ли песочница (запускает в ней `2 + 2` на TypeScript), видны ли файлы уроков, сколько тестов уроков,
какие итоговые тесты, какая база (`sqlite` или `postgres`), сообщает ли Vercel страну запроса (`geo`), регион сервера и базы,
и сколько миллисекунд стоит один запрос к базе (лучшее из трёх `SELECT 1`). Адресов и паролей в ответе нет.
`crm` (21.12): есть ли ключ `STUDENT_EVENTS_TOKEN` (`on`) и до какого события дочитан каждый канал CRM; с `?crm=1` сервер сначала забирает новое
(`crmEvents.sync`, не чаще раза в минуту) и пишет, сколько событий принял и была ли ошибка. Кодов и имён учеников в ответе нет.
`groups` (25.12): сколько групп всего, без урока (`noLesson`), без расписания (`noSchedule`) (`plannedNoSchedule`: ещё не начавшихся без расписания) и совместных пар на разных уроках (`pairsApart`); только числа.
`ready` (26.12): занятий в ближайшие сутки (`next24h`) и сколько из них не готовы начаться (`problems`), `server/services/ready.js`.
`roster` (25.12, только с `?crm=1`): сверка состава групп CRM со списками LMS числами (`group-setup.js`, `studentsCheck`): на месте `ok`, не поставлены `notPlaced`, в другой группе `otherGroup`, убраны в LMS `removedInLms`, нет карточки CRM `noCard`, без телефона `noPhone`, есть только в LMS `lmsOnly`.
Этот адрес открывают после каждой выкладки.

## 4.10. `/api/teacher`: кабинет учителя

Перед всеми маршрутами стоят два посредника:

1. `requireTeacher`: вошёл ли сотрудник (менеджеру отказ).
2. **Область учителя**: для роли `teacher` читает его группы: где он основной, те, что он сегодня подменяет, и где он саппорт (`groups.idsOfSupport`; 23.12, SPEC.md §7.36), отказывает, если в запросе названа чужая группа или запись чужой группы, и запускает остаток запроса в области (глава 3.7).
   Адрес сравнивается без учёта регистра и после раскодирования: иначе `/STUDENTS/…` и `%61bc` проходили бы мимо проверки.
   Там же для учителя подменяется `res.json`: из любого ответа на любой глубине вырезаются ключи `TEACHER_HIDDEN` (код ученика `pin`, `parentName`, `parentPhone`, `birthDate`) и текст родителю `parent` (21.12, Кирилл: учителю только успеваемость, посещаемость и WhatsApp ученика; люди у менеджера). Вырезка стоит на весь роутер, поэтому новый маршрут не откроет их случайно. Проверка: `tests/lesson/teacher-private.test.js`. Саппорту вырезаются только `SUPPORT_HIDDEN` (код ученика и дата рождения): родителю он пишет сам, это его работа (`tests/lesson/support.test.js`).
   **Права по месту в группе** (23.12): если все группы, названные в запросе (`?group`, тело, запись по адресу), те, где он только саппорт, запрос идёт с копией `req.user` с ролью `support`: вырезка `SUPPORT_HIDDEN`, «Всё верно» по посещаемости (`requireRole('support', …)`), «связался» и проверка записываются как саппорт. Область такого запроса сужается до названных групп, `GET /support` у того, кто где-то только саппорт, считает только эти группы: в ответ саппорта не попадают родители групп, где он основной. Остальное (списки по всем группам) идёт с вырезкой учителя: она строже, `SUPPORT_HIDDEN` обязан входить в `TEACHER_HIDDEN` (сервер не запустится иначе). Проверка: `tests/lesson/teacher-and-support.test.js`.

**Уроки и тесты уроков**

| Метод и адрес | Функция | Что делает |
|---|---|---|
| GET `/lessons` | `lesson.lessons()` | уроки с тестами |
| GET `/groups-board` | `sessions.prepareRooms`, `program.program`, `analytics.overview`, `lesson.overview`, `live.rooms` | «Сегодня» и «Группы» одним запросом. Заодно сами создаются ссылки ближайших уроков |
| GET `/lessons/:track/:n/bank` | `lesson.lessonBank` | вопросы теста урока |
| GET `/lessons/:track/:n/results`, `/lessons/:track/:n/results.csv` | `lesson.lessonResults`, `lesson.lessonCsv` | результаты теста, в том числе таблицей |
| GET, DELETE `/lesson-attempts/:id` | `lesson.attemptDetail`, `lesson.deleteAttempt` | одна попытка |
| GET, POST `/reviews`, GET `/reviews/:rid` | `lesson.reviewsList`, `createReview`, `reviewView` | «возврат» к прошлым темам |
| GET `/lessons/:track/:n/prep` | `prep.forGroup` | кто подготовился к уроку |
| GET `/lessons/:track/:n/rules` | `pace.lessonRules` | отчёт проверки слайдов урока по правилам |
| GET, POST `/lessons/:track/:n/warmup` | `warmup.forLesson`, `warmup.edit` | разминка под группу |
| GET `/lessons/:track/:n/pace` | `pace.lessonReport` | «Как прошёл урок»: план и факт по слайдам |
| GET `/lessons/:track/:n/program` | `analytics.lessonForGroups` | урок глазами каждой группы |
| GET `/lessons/:track/:n/summary` | `summary.lessonSummary` | сводка «ученик на уроке» |
| GET `/lessons/:track/:n/polls` | `pollstats.lessonPolls` | разбор голосований |
| GET `/lessons/:track/:n/attendance` | `attendance.lessonMeetings` | посещаемость урока |

**Группы**

| Метод и адрес | Защита | Функция | Что делает |
|---|---|---|---|
| GET `/groups` | | `groups.list` | группы (`archived=1`: архив) |
| POST `/groups` | рук. | `groups.create`, `program.setPosition` | новая группа |
| POST `/test-student` | рук. | `groups.testStudent`, `program.setPosition`, `summary.reportLink` | тестовые ученики преподавателя: группа «Тестовая группа» из четверых, коды `000000`–`000003`, ссылка на кабинет первого и список `students` (имя и код каждого). Повтор ничего не создаёт |
| GET `/groups/:id` | | `groups.get`, `studentsTable`, `attendance.groupAttendance`, `merges.mergesOf` | страница группы: журнал и посещаемость |
| PATCH `/groups/:id` | рук. | `groups.update`, `exam.syncGroupRoster` | изменить группу |
| GET, POST `/groups/:id/students` | | `groups.get`, `groups.addStudents` | ученики группы; добавить списком |
| PUT `/groups/:id/teacher` | рук. | `groups.setTeacher` | назначить учителя |
| PUT `/groups/:id/schedule` | рук. | `groups.setSchedule` | расписание пар; смена, где обе аудитории заняты, 409 (с 24.12); своё время вне смен можно |
| GET `/groups/:id/sessions` | | `sessions.plan`, `sessions.changes` | занятия на две недели |
| POST `/groups/:id/sessions/:slot/cancel`, `/groups/:id/sessions/:slot/move`, `/groups/:id/sessions/:slot/restore` | | `sessions.cancel`, `move`, `restore` | отменить, перенести, вернуть пару |
| GET, POST `/groups/:id/program` | | `program.program`, `setPosition`, `setTrack`, `markDone`, `setStretch` | программа группы и её правка |
| POST `/groups/:id/lessons/:track/:n/continue` | | `program.markContinue` | «Не закончили, продолжим» |
| GET, POST `/groups/:id/lessons/:track/:n/recording` | | `recordings.list`, `others`, `markNone`, `borrow`, `setPart` | запись урока |
| GET `/groups/:id/analytics` | | `analytics.groupAnalytics` | аналитика группы |
| GET `/groups/:id/profile`, POST `/groups/:id/notes` | | `profile.groupProfile`, `profile.addNote` | профиль группы и заметки |
| GET `/groups/:id/practice` | | `practice.groupView` | автопроверка практики |
| GET `/groups/:id/skills` | | `skills.groupSkills` | навыки группы |
| GET, POST `/groups/:id/invites`, GET `/groups/:id/invites/queue` | рук. | `enroll.list`, `create`, `queue` | анкеты: ссылки и очередь для помощника рассылки |
| GET `/groups/:id/anketa.csv` | рук. | `enroll.csv` | всё из анкет таблицей |
| GET `/groups/:id/merge-preview` | | `merges.preview` | что будет при объединении |
| POST `/groups/:id/merge`, `/merges/:mid/undo` | рук. | `merges.merge`, `merges.undo` | объединить и отменить |
| GET `/groups-overview` | | `analytics.overview` | сводка по всем группам |

**Движок курса для учителя** (сервис `learn.js`, глава 8)

| Метод и адрес | Функция | Что делает |
|---|---|---|
| GET `/kit/report` | `learn.report` | что мешает каждому уроку в пакете курса |
| GET `/kit/tree` | `learn.tree` | дерево навыков |
| GET `/kit/program` | `learn.courseProgram` | программа курса блоками |
| GET `/kit/lessons/:track/:n/skills` | `learn.lessonSkills` | навыки урока |
| GET `/groups/:id/kit/lesson/:track/:n` | `learn.lessonPlan` | план урока под группу |
| GET `/groups/:id/kit/deck/:track/:file` | `learn.deckScript` | презентация под группу |
| GET `/groups/:id/kit/exam/:exam` | `learn.examPlan` | состав тестирования |
| GET, PUT `/groups/:id/kit/extras/:track/:n` | `learn.groupExtras`, `setGroupExtras` | дополнительные навыки группы в уроке |
| GET `/groups/:id/kit/review/:exam`, `/groups/:id/kit/review-deck/:file` | `learn.reviewPlan`, `reviewDeckScript` | урок повторения и его презентация |

**Ученики**

| Метод и адрес | Функция | Что делает |
|---|---|---|
| PATCH `/students/:id` | `groups.updateStudent`, `exam.syncGroupRoster` | изменить ученика, убрать из группы; вернуть с 27.12 только с `backReason`, как у менеджера. `newCode` учителю 403 с 21.12: новый код выдаёт менеджер |
| PUT `/students/:id/care` | `groups.setCare` | «нужно внимание»: заметка и «не беспокоить до» |
| GET `/students/:id/report` | `analytics.studentReport` | карточка ученика |
| GET `/students/:id/grades` | `grades.ofStudent(id, слабые навыки)` | оценки (22.12): уроки, блоки, рекомендации |
| GET `/students/:id/contacts`, POST `/students/:id/contact` | `contacts.history`, `contacts.mark` | «Связался»: история отметок и новая отметка (база 120) |
| GET `/students/:id/practice` | `practice.studentAttempts` | его попытки практики |
| POST `/students/:id/report-link` | `summary.reportLink` | личная ссылка (`renew`: новая, старая перестаёт работать). Учителю 403 с 21.12: ссылку ученику и родителю даёт менеджер |
| GET `/feedback` | `groups.feedback` | зачем пришли и почему ушли (внизу «Групп») |
| POST `/invites/:token/sent`, DELETE `/invites/:token` | `enroll.mark`, `enroll.revoke` | отметить «отправил», убрать ссылку анкеты (учителю 403 с 21.12) |
| POST `/meetings/:id/mark` | `attendance.mark` | ручная отметка посещаемости (с 22.12 пишет, кто поставил и что было) |
| POST `/meetings/:id/confirm` | `checks.confirm` | «Всё верно» по посещаемости урока: саппорт этой группы (роль по месту в группе, 23.12), руководитель, владелец; урок, который идёт, нельзя (409) С 27.12 `groupId`: у урока двух групп проверяется каждая |
| POST `/meetings/:id/class-net` | `attendance.confirmClassNet` | «Да, это Wi-Fi класса» |

**Работы учеников и саппорт** (22.12, SPEC.md §7.35; сервисы `work.js`, `grades.js`, `contacts.js`)

| Метод и адрес | Функция | Что делает |
|---|---|---|
| GET `/work` | `work.queue()` | «На проверке»: последние сдачи без оценки по своим группам, старые сверху; ушедшие из группы не попадают |
| GET `/work/:id` | `work.detail(id)` | работа: имена файлов, автопроверка, все сдачи этого задания |
| GET `/work/:id/download` | `work.download(id)` | архив работы, как его прислал ученик |
| POST `/work/:id/grade` | `work.grade(id, user, { grade, comment })` | оценка 2–5; у 3 и 2 комментарий обязателен; не последнюю сдачу оценить нельзя (409 `reason: 'newer'`) |
| GET `/homework/:track/:n/*file` | `work.homeworkFile` | файлы домашнего задания для сотрудника («ТЗ домашки», «Практика в браузере») |
| GET `/support` | `groups.list`, `analytics.groupAnalytics`, `work.queue` | кабинет саппорта: кто требует внимания по всем группам, где он саппорт (без отметки «связался» — сверху), сколько работ ждёт оценки, группы |
| GET `/groups/:id/grades` | `grades.ofGroup` | оценки всех учеников группы |

**Сотрудники, настройки, прочее**

| Метод и адрес | Защита | Функция | Что делает |
|---|---|---|---|
| GET, POST `/staff`, POST `/staff/:id`, `/staff/:id/active`, `/staff/:id/password` | рук. | `staff.list`, `create`, `update`, `setActive`, `resetPassword` | сотрудники; `POST /staff/:id` исправляет имя и роль (23.12) |
| GET, PUT `/settings/attendance` | | `settings.attendance`, `setAttendance` | пороги посещаемости |
| GET, PUT `/settings/networks` | | `attendance.networks`, `setNetwork` | сети класса |
| POST `/helper-key` | | `helperKey(req.authUid)` | ключ для помощника рассылки на 6 часов |
| GET `/todo` | | `todo.list` | «Дела» |
| GET `/extra` | | `extra.ofTeacher(user.id)` | мои доп. занятия (24.12): «Доп. занятия» на «Сегодня», только назначенные и ещё не прошедшие |
| GET `/notices`, POST `/notices/read` | | `notices.list(user)`, `readAll(user)` | колокольчик: каждому своё и своё «прочитано» (глава 5б.12) |
| POST `/subs/:id` | | `subs.answer(user, id, yes)` | ответ на просьбу о подмене: `{ answer: 'yes' }` «Согласен» или «Беру», иначе «Не могу» |
| POST `/trial`, GET `/trials`, GET, PUT `/about` | | `trials.start`, `shows` + `list`, `about`, `setAbout` | пробный урок и «О себе» |

**Итоговые тесты**

| Метод и адрес | Функция | Что делает |
|---|---|---|
| GET `/exams`, `/exams/:block/bank` | `exam.examList`, `exam.bankView` | банки итоговых тестов |
| GET `/sessions` | `exam.expireDue`, `listSessions` | тестирования (заодно закрывает те, чей срок вышел) |
| POST `/sessions` | `program.assertExam`, `exam.createSession` | создать. Для группы только по пройденному блоку |
| GET, PATCH, DELETE `/sessions/:id` | `exam.getSession`, `attemptsOfSession`, `updateSession`, `deleteSession` | одно тестирование |
| POST `/sessions/:id/finish-all` | `exam.finishAll` | закончить у всех |
| GET `/sessions/:id/stats` | `buildStats` | статистика, облегчённая для браузера |
| GET `/sessions/:id/report.pdf` | `buildStats`, `renderPdf` | отчёт в PDF |
| GET `/sessions/:id/export.csv` | `buildStats`, `renderCsv` | данные таблицей |
| GET `/exam-attempts/:id` | `exam.attemptDetail` | одна попытка |
| POST `/exam-attempts/:id/:action` | `exam.teacherAction` | действие учителя с попыткой |

**База (только руководитель и владелец)**

| Метод и адрес | Функция | Что делает |
|---|---|---|
| GET `/admin/status` | `admin.status` | состояние базы |
| GET `/admin/backup/:which` | `admin.backup` | скачать копию: `target` (наша: все таблицы схемы, кроме исключений, [глава 6б.12](06b-lyudi-kabinety.md)) или `source` (старая). Сначала всё читается из базы, потом файл отдаётся по таблице за раз (`res.write`): у Vercel предел 4,5 МБ на ответ, отправленный целиком, на ответ частями он не действует |
| POST `/admin/sync` | `admin.syncFromSource` | перенос итоговых тестов из старой базы |

## 4.11. Как добавить свой маршрут

Порядок, которому следует весь файл:

1. Написать функцию в сервисе (`server/services/что-то.js`): принимает простые значения, возвращает объект, при ошибке бросает `HttpError`.
2. Добавить строку в нужный роутер:
   `T.get('/что-то/:id', wrap(async (req, res) => res.json(await сервис.функция(req.params.id))));`
3. Выбрать защиту: кто может вызывать и как часто. Для ученика подумать про класс за одним Wi-Fi.
4. Написать тест сценария в `tests/lesson/` и строку в `docs/SCENARIOS.md`.
5. Обновить эту главу и главу сервиса.

## Проверь себя

1. Почему `GET /api/live/:code` кешируется, а почти всё остальное нет?
2. Маршрут `/api/slides/…` при отказе отвечает кодом 200, а не 403. Почему? (Подсказка: кто получает этот ответ и как он его подключает.)
3. Чем `dbLimit('practice', 120)` отличается от `rateLimit(600)`? Когда какой выбрать?
4. Учитель открыл `/api/teacher/students/<номер чужого ученика>/report`. В каком месте файла он получит отказ и какой?
5. Задание руками: найдите в файле все маршруты с `requireRole('head', 'owner')` (в том числе через константу `HEAD`) и объясните, что у них общего.
