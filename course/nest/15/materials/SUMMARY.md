# NestJS #15. Сессия на клиенте — шпаргалка

## Токен (storage)
- localStorage — переживает F5.
- `useState(getToken)` при старте.
- В запросе — `Authorization: Bearer …`.

## Контекст (AuthProvider)
- `login(token)`, `logout()`, `useAuth()`.
- Выход чистит кэш: `removeQueries()`.
- `useMe()` с `staleTime: Infinity`.

## Охрана (RequireAuth)
- Нет токена → `<Navigate to="/login" />`.
- `state.from` — вернуть после входа.
- Сначала `/me` — жив ли токен.

## 401 (expired)
- 401 с токеном — не 401 при входе.
- Чистим токены, событие `auth:expired`.
- На входе — «Сессия истекла».

## Refresh (silent refresh)
- 401 → refresh → повтор один раз.
- Общий Promise на все запросы.
- Не вышло — конец сессии.

## Роль (client role)
- `RequireRole` — удобство, не защита.
- Защита — `@Roles` на сервере.
- Выход — сначала `POST /auth/logout`.

## Исключения и ловушки
1. Токен в useState пропадает после F5 — храним в localStorage.
2. Заголовок — "Bearer " + токен, с пробелом.
3. 401 при входе (неверный пароль) — не «сессия истекла».
4. При выходе чистим кэш React Query — иначе данные прошлого пользователя.
5. useMe без staleTime — лишний запрос /me на каждой странице.
6. Повтор после refresh — ровно один, иначе бесконечный круг.
7. Два 401 одновременно — один refresh (общий Promise).
8. Navigate с replace — «Назад» не вернёт на закрытую страницу.
9. RequireRole скрывает страницу, но данные защищает только сервер.
10. localStorage читает любой JS страницы — берегитесь XSS.

## Словарь разработчика
| Термин | English | Как говорят | Пример |
|---|---|---|---|
| Сессия | session | «сешн» | `вошёл и остался` |
| Хранилище браузера | localStorage | «локал сторидж» | `переживает F5` |
| Контекст | context | «контекст» | `AuthProvider` |
| Защищённый маршрут | protected route | «протектед раут» | `RequireAuth` |
| Перенаправление | redirect | «редирект» | `<Navigate to="/login" />` |
| Адрес возврата | return URL | «ретёрн ю-ар-эл» | `state.from` |
| Тихое обновление | silent refresh | «сайлент рефреш» | `401 → refresh → повтор` |
| Повтор запроса | retry | «ретрай» | `ровно один` |
| Гонка | race condition | «рейс кондишн» | `два refresh сразу` |
| Межсайтовый скрипт | XSS | «икс-эс-эс» | `чужой JS читает localStorage` |
| Куки только для HTTP | httpOnly cookie | «эйч-ти-ти-пи онли» | `JS не видит` |
| Выход | logout | «логаут» | `POST /auth/logout` |
| Вложенный маршрут | nested route | «нестед раут» | `<Outlet />` |
| Не доверяй клиенту | never trust the client | «невер траст» | `защита — на сервере` |
