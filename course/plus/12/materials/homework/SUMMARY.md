# WebSocket #1. Сервер пишет первым — шпаргалка

## Запрос и сокет (socket)
- Запрос: страница спросила, сервер ответил.
- Сокет: связь открыта, пишут обе стороны.
- Событие это имя и данные: `emit` и `on`.

## Шлюз (gateway)
- `@WebSocketGateway({ cors: { origin: [...] } })`.
- `@SubscribeMessage("order:add")` и `@MessageBody()`.
- Шлюз стоит в `providers`.

## Кому писать (emit)
- `this.server.emit`: всем.
- `client.emit`: одному.
- `client.broadcast.emit`: всем, кроме автора.

## Подключение (connection)
- `handleConnection(client)`: новому всё накопленное.
- `handleDisconnect()`: ушёл, связь пропала.
- Прошлые события новому не приходят.

## React (useEffect)
- `io(URL, { autoConnect: false })` в socket.ts.
- В эффекте `on`, потом `connect()`.
- В очистке `off` с той же функцией и `disconnect()`.

## Если тихо (debug)
- Сравните имена событий по буквам.
- Проверьте providers и cors шлюза.
- Посмотрите, кто пишет: `client` или `server`.

## Исключения и ловушки
1. Событие с неверным именем пропадает без ошибки.
2. Событие получают только те, кто сейчас на связи.
3. enableCors из main.ts на сокеты не действует: cors пишут в шлюзе.
4. Шлюз забыли в providers: сервер работает, сокетов нет.
5. handleConnection и handleDisconnect пишут точно так, иначе Nest их не вызовет.
6. socket.off снимает только ту функцию, которую передали в on.
7. StrictMode при разработке включает эффект дважды: без off всё придёт два раза.
8. Число из поля ввода это строка: Number(…) перед emit.

## Словарь разработчика
| Термин | English | Как говорят | Пример |
|---|---|---|---|
| Сокет | socket | «сокет» | `io("http://localhost:3000")` |
| Событие | event | «ивент» | `"order:new"` |
| Опрос | polling | «поллинг» | `setInterval + fetch` |
| Шлюз | gateway | «гейтвей» | `@WebSocketGateway()` |
| Подписка на сервере | subscribe | «сабскрайб» | `@SubscribeMessage("…")` |
| Отправить | emit | «эмит» | `server.emit("…", data)` |
| Всем, кроме автора | broadcast | «бродкаст» | `client.broadcast.emit` |
| Подключение | connection | «коннекшн» | `handleConnection` |
| Отключение | disconnect | «дисконнект» | `handleDisconnect` |
| Очистка эффекта | cleanup | «клинап» | `return () => socket.off(…)` |
