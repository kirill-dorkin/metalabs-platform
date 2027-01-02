# WebSocket #2. Чат: комнаты и кто в сети — шпаргалка

## Комнаты (room)
- `client.join(room)` и `client.leave(room)`.
- `this.server.to(room).emit`: комнате, и автору тоже.
- `client.to(room).emit`: комнате без автора.

## Кто пишет (handshake)
- Страница: `io(URL, { auth: { token } })`.
- Сервер: `client.handshake.auth.token`, человек в `client.data`.
- Чужой: `client.disconnect()` и `return`.

## Проверка (validate)
- `typeof` до `trim` и длины.
- `body?.text`: прислать могут и null.
- ValidationPipe из main.ts здесь не работает.

## Ответ (ack)
- `return { ok: true }` получает отправитель.
- Страница: `emit("ask", data, (answer) => …)`.

## Кто здесь (presence)
- `await this.server.in(room).fetchSockets()`.
- Список шлём при входе и в `handleDisconnect`.
- История: `slice(-20)` вошедшему.

## Обрыв связи (reconnect)
- Подключается снова сам.
- Комнату сервер забыл: входим в `connect`.
- Без связи кнопка `disabled`.

## Исключения и ловушки
1. server.emit без to пишет всем, даже если они в другой комнате.
2. join не выводит из прежней комнаты: сначала leave.
3. Имя, роль и номер из сообщения можно подделать: берите из client.data.
4. После client.disconnect() нужен return: ошибка в handleConnection останавливает весь сервер.
5. ValidationPipe из main.ts и JwtGuard с подключением сокета не помогут: проверка в шлюзе.
6. Ошибка в методе шлюза: ответа не будет, придёт событие "exception".
7. После обрыва связи комнат и client.data больше нет.
8. История в памяти пропадает после перезапуска сервера.

## Словарь разработчика
| Термин | English | Как говорят | Пример |
|---|---|---|---|
| Комната | room | «рум» | `this.server.to(room)` |
| Войти в комнату | join | «джойн» | `client.join(room)` |
| Выйти из комнаты | leave | «лив» | `client.leave(room)` |
| Рукопожатие, начало связи | handshake | «хэндшейк» | `client.handshake.auth.token` |
| Данные подключения | data | «дата» | `client.data.user` |
| Подтверждение | acknowledgement | «экнолиджмент» | `emit("ask", data, (answer) => …)` |
| Присутствие | presence | «презенс» | `fetchSockets()` |
| История | history | «хистори» | `slice(-20)` |
| Подключиться заново | reconnect | «риконнект» | `socket.on("connect", enter)` |
| В сети | online | «онлайн» | `setOnline(true)` |
