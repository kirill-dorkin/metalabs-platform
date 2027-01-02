# Next.js #3. Формы и свой API — шпаргалка

## Свой API (route.ts)
- `app/api/reviews/route.ts` это адрес `/api/reviews`.
- Функции `GET`, `POST`, `DELETE`, без `default`.
- `await request.json()` и `Response.json(data, { status: 201 })`.

## Проверка данных (validation)
- Сервер проверяет всё: форму можно обойти.
- Сначала `typeof`, потом длина и смысл.
- Не годится: код 400 и причина словами.

## Форма без fetch (server action)
- Файл начинается с `"use server"`.
- `<form action={send}>`, поле через `form.get("text")`.
- После записи `revalidatePath("/")`.

## Ошибка в форме (useActionState)
- `const [error, action, busy] = useActionState(send, "")`.
- Действие получает `(old, form)` и возвращает ответ.
- Файл формы с `"use client"`.

## Секреты сервера (.env.local)
- `process.env.ADMIN_CODE` знает только сервер.
- `NEXT_PUBLIC_` видно всем в браузере.
- Файл .env.local в Git не кладут.

## Исключения и ловушки
1. page.tsx и route.ts в одной папке не живут: у адреса один хозяин.
2. Метода нет в route.ts: сервер ответит кодом 405.
3. Если прислать не JSON, request.json() упадёт и ответом будет код 500.
4. Серверное действие можно вызвать мимо формы: проверка внутри обязательна.
5. С useActionState форма приходит вторым аргументом, первым идёт прошлое состояние.
6. После отправки React очищает поля. Текст возвращают из действия и ставят в defaultValue.
7. Скрытое поле формы видно в DevTools и легко меняется: ему тоже не верим.
8. NEXT_PUBLIC_ вшивают при сборке: поменяли на готовом сайте, соберите заново.
9. Данные в файле JSON годятся для учёбы. В настоящем проекте берут базу, например через Prisma.

## Словарь разработчика
| Термин | English | Как говорят | Пример |
|---|---|---|---|
| Форма | form | «форм» | `<form action={send}>` |
| Обработчик адреса | route handler | «роут хэндлер» | `route.ts` |
| Запрос | request | «реквест» | `await request.json()` |
| Ответ | response | «респонс» | `Response.json(data)` |
| Серверное действие | server action | «сервер экшен» | `"use server"` |
| Данные формы | form data | «форм дата» | `form.get("text")` |
| Проверка данных | validation | «валидейшн» | `check(text)` |
| Собрать страницу заново | revalidate path | «ревалидейт паф» | `revalidatePath("/")` |
| Состояние действия | action state | «экшен стейт» | `useActionState(send, "")` |
| Переменные окружения | environment variables | «энвайронмент» | `process.env.ADMIN_CODE` |
