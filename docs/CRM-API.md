# Обмен данными: платформа MetaLabs → CRM

Платформа уроков MetaLabs (https://metalabs-platform.vercel.app) отдаёт CRM данные по запросу: группы с учениками,
посещаемость прошедших занятий и материалы уроков. Обмен только на чтение: CRM спрашивает, платформа отвечает.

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

## 3. Уроки и материалы

`GET /lessons` — все уроки курса по порядку: `{ "lessons": [{ "id": "js/21", "title": "JavaScript #21. Модули: import и export" }, …] }`

`GET /lessons/js/21` — материалы урока, те же поля, что в форме урока CRM:

```json
{
  "id": "js/21",
  "title": "JavaScript #21. Модули: import и export",
  "homework": "Каталог по файлам: …",
  "materials": [{ "name": "joint.zip", "what": "практика вместе", "url": "https://metalabs-platform.vercel.app/js/21/materials/joint.zip" }],
  "links": [
    { "name": "Тест после урока", "url": "https://metalabs-platform.vercel.app/quiz/?lesson=js/21" },
    { "name": "ТЗ домашки онлайн", "url": "https://metalabs-platform.vercel.app/view/?l=js/21&p=homework" },
    { "name": "Шпаргалка", "url": "https://metalabs-platform.vercel.app/js/21/materials/SUMMARY.md" }
  ],
  "groupLinks": [{ "groupId": "8hqOKp1s", "url": "https://metalabs-platform.vercel.app/js/21/?live=gcgbwnze" }]
}
```

- `homework` — описание ДЗ текстом (может быть пустым).
- `groupLinks` — ссылка урока для группы: по ней ученики заходят на урок (трансляция, отметка, задания). У группы, для которой
  ссылку ещё не создали, её нет: она появится, когда урок подготовят на платформе.

## Вопросы

Кирилл — преподаватель и ответственный за платформу.
