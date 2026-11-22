# Обмен данными: платформа MetaLabs → CRM

Платформа уроков MetaLabs (https://metalabs-platform.vercel.app) отдаёт CRM данные по запросу: группы с учениками,
занятия групп на две недели вперёд (какой урок в какой день), материалы и описание каждого урока со ссылками на презентацию
и тест, посещаемость прошедших занятий. Обмен только на чтение: CRM спрашивает, платформа отвечает.

## Как всё привязывается само (коротко)

1. Один раз: сопоставить группы и учеников (`GET /groups`, раздел 1).
2. Раз в час: `GET /groups/{id}/sessions` — у каждого будущего занятия группы есть урок, ссылка на презентацию для группы,
   ссылка на тест и адрес материалов. Привязывайте к своему занятию по группе и дате (`at`).
3. Раз в 10–15 минут: `GET /attendance` — посещаемость прошедших занятий (раздел 2).

## Доступ

- Адрес: `https://metalabs-platform.vercel.app/api/crm/v1`
- Каждый запрос — с заголовком `Authorization: Bearer <ключ>`. Ключ передаёт Кирилл, храните его только на сервере CRM.
- Ответы — JSON (UTF-8). Время — в миллисекундах с 1970 года (UTC), как `Date.now()`.
- Ошибки: `401` — неверный ключ; `503` — обмен на платформе выключен; `404` — нет такого урока; `429` — больше 120 запросов в минуту.

```bash
curl -H "Authorization: Bearer $KEY" https://metalabs-platform.vercel.app/api/crm/v1/groups
```

## 1. Группы и ученики — `GET /groups`

Группы, которые сейчас учатся (архивные не отдаются).

```json
{
  "groups": [{
    "id": "8hqOKp1s",
    "title": "15 группа",
    "schedule": [{ "d": 2, "t": "19:00" }, { "d": 4, "t": "19:00" }, { "d": 6, "t": "19:00" }],
    "students": [{
      "id": "u5SzXR4H",
      "fullName": "Асанова Алина Бакытовна",
      "mode": "class",
      "phone": "+996700111222",
      "parentName": "",
      "parentPhone": ""
    }]
  }]
}
```

- `schedule.d` — день недели: 1 — понедельник … 7 — воскресенье; `t` — начало пары (Бишкек).
- `mode`: `class` — очно, `online` — онлайн.
- Телефоны — из анкеты ученика, могут быть пустыми.

**Как сопоставить учеников с CRM.** `id` ученика в платформе не меняется. Один раз сопоставьте по телефону (а где его нет — по ФИО
и группе), сохраните у себя `id` платформы и дальше связывайте только по нему.

## 2. Посещаемость — `GET /attendance?since=<время>`

Занятия, которые закончились позже `since`. Идущее занятие не отдаётся: оно появится после окончания.
Короткие трансляции (меньше 15 минут — проверка, не урок) не отдаются.

**Как опрашивать.** Раз в 10–15 минут с `since` = сейчас минус 3 дня, и каждое занятие записывать у себя по `id` (новое — добавить,
уже известное — перезаписать). Так доходят и поздние исправления: преподаватель может поправить отметку после урока, а время
окончания занятия при этом не меняется. В первый раз можно взять `since=0` — придёт вся история.

```json
{
  "meetings": [{
    "id": "c1Xb9…",
    "groupId": "8hqOKp1s",
    "lessonId": "js/21",
    "lessonTitle": "JavaScript #21. Модули: import и export",
    "startedAt": 1794677400000,
    "endedAt": 1794682800000,
    "minutes": 88,
    "students": [
      { "studentId": "u5SzXR4H", "fullName": "Асанова Алина", "status": "present", "place": "class", "minutes": 88, "lateMin": 0, "leftEarly": false, "reason": null },
      { "studentId": "Q2…", "fullName": "Беков Тимур", "status": "excused", "place": null, "minutes": 0, "lateMin": 0, "leftEarly": false, "reason": "заболел" },
      { "studentId": null, "fullName": "Иванова Айпери", "status": "present", "place": "online", "minutes": 74, "lateMin": 7, "leftEarly": false, "reason": null }
    ]
  }]
}
```

- `status`: `present` — был; `partial` — был онлайн, но меньше нужного времени; `excused` — отпросился (`reason` — причина); `absent` — не был.
- `place`: `class` — в классе, `online` — онлайн.
- `lateMin` — на сколько минут опоздал (0 — вовремя); `leftEarly` — ушёл раньше.
- `studentId: null` — ученик без кода вписал фамилию и имя сам (анкета ещё не заполнена): сопоставляйте по ФИО в группе.

## 3. Занятия группы — `GET /groups/{id}/sessions`

Будущие занятия группы на 14 дней по её расписанию (с отменами и переносами). Урок каждому занятию — следующий по программе группы.

```json
{
  "groupId": "8hqOKp1s",
  "sessions": [
    { "at": 1794762000000, "moved": false, "lessonId": "js/22", "title": "JavaScript #22. Асинхронность",
      "url": "https://metalabs-platform.vercel.app/js/22/?live=ab3k9xyz",
      "test": "https://metalabs-platform.vercel.app/quiz/?lesson=js/22&g=ab3k9xyz",
      "materials": "https://metalabs-platform.vercel.app/api/crm/v1/lessons/js/22" },
    { "at": 1794934800000, "moved": false, "lessonId": "js/23", "title": "JavaScript #23. fetch, API и JSON",
      "url": null, "test": null, "materials": "https://metalabs-platform.vercel.app/api/crm/v1/lessons/js/23" }
  ]
}
```

- `at` — начало пары; `moved: true` — пару перенесли.
- `url` — презентация урока для этой группы: по ней ученики заходят на урок (трансляция, отметка, задания).
- `test` — тест после урока; результат записывается за группой.
- `url` и `test` равны `null`, пока урок нельзя вести (он ещё не ближайший по программе). Платформа создаёт ссылку сама,
  когда урок подходит, — спрашивайте снова и обновляйте занятие.
- Урок у занятия может смениться, если группа прошла урок не по плану — поэтому опрашивайте регулярно и перезаписывайте.
- `materials` — адрес материалов урока (раздел 4, тот же ключ).

## 4. Уроки и материалы

`GET /lessons` — все уроки курса по порядку: `{ "lessons": [{ "id": "js/21", "title": "JavaScript #21. Модули: import и export" }, …] }`

`GET /lessons/js/21` — материалы урока, те же поля, что в форме урока CRM:

```json
{
  "id": "js/21",
  "title": "JavaScript #21. Модули: import и export",
  "description": "Большой script.js делим на файлы: каждый файл отвечает за своё. Так устроен любой проект на React и Node.",
  "goals": ["Отдать функцию или переменную из файла через export", "Взять её в другом файле через import — в фигурных скобках и без них"],
  "presentation": "https://metalabs-platform.vercel.app/js/21/",
  "homework": "Каталог по файлам: …",
  "materials": [{ "name": "joint.zip", "what": "практика вместе", "url": "https://metalabs-platform.vercel.app/js/21/materials/joint.zip" }],
  "links": [
    { "name": "Тест после урока", "url": "https://metalabs-platform.vercel.app/quiz/?lesson=js/21" },
    { "name": "ТЗ домашки онлайн", "url": "https://metalabs-platform.vercel.app/view/?l=js/21&p=homework" },
    { "name": "Шпаргалка", "url": "https://metalabs-platform.vercel.app/js/21/materials/SUMMARY.md" }
  ],
  "groupLinks": [{ "groupId": "8hqOKp1s", "url": "https://metalabs-platform.vercel.app/js/21/?live=gcgbwnze", "test": "https://metalabs-platform.vercel.app/quiz/?lesson=js/21&g=gcgbwnze" }]
}
```

- `description` — о чём урок; `goals` — «после урока вы сможете» (у части старых уроков пусто).
- `presentation` — презентация для преподавателя (открывается после входа преподавателя). Ученикам давайте ссылку группы (`groupLinks.url`).
- `homework` — описание ДЗ текстом (может быть пустым).
- `groupLinks` — для каждой группы: `url` — презентация для учеников (урок, трансляция, отметка, задания), `test` — тест после урока.
  У группы, для которой ссылку ещё не создали, её нет: она появится, когда урок подойдёт по программе.

## Вопросы

Кирилл — преподаватель и ответственный за платформу.
