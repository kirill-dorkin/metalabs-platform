# Docker #3. Compose: сервер и база одной командой — шпаргалка

## Файл (compose.yaml)
- `services`: список контейнеров проекта.
- `image` готовый образ, `build: .` свой.
- Отступы пробелами, по два.

## Команды (docker compose)
- `docker compose up -d --build`: запустить.
- `docker compose ps`, `docker compose logs api`.
- `docker compose down`: убрать контейнеры.

## Сеть (network)
- Адрес базы: `db:5432`, имя сервиса.
- `localhost` в контейнере это он сам.
- `ports` нужен только для входа снаружи.

## Ожидание (healthcheck)
- `test: pg_isready -h localhost -U postgres`.
- `depends_on` и `condition: service_healthy`.
- Up это ещё не healthy.

## Данные (volumes)
- `data:/var/lib/postgresql/data`.
- Имя тома ещё раз внизу файла.
- `down -v` удаляет данные.

## Пароль (.env)
- `DB_PASSWORD=…` в `.env`.
- `${DB_PASSWORD}` в `compose.yaml`.
- `.env.example` для других.

## Исключения и ловушки
1. ECONNREFUSED: база ещё не готова или в адресе стоит localhost.
2. ENOTFOUND: сервиса с таким именем нет в compose.yaml.
3. 28P01: пароль не подошёл. База помнит тот, что был при первом запуске.
4. found character that cannot start any token: в файле табуляция, нужны пробелы.
5. variable is not set: нет файла .env рядом с compose.yaml.
6. Поправили код: нужен ключ --build, иначе запустится старый образ.
7. docker compose down -v удаляет данные навсегда.
8. Порт базы наружу не открывайте, серверу он и так доступен.
9. Команда пишется docker compose, через пробел.

## Словарь разработчика
| Термин | English | Как говорят | Пример |
|---|---|---|---|
| Компоуз | Compose | «компоуз» | `docker compose up -d` |
| Сервис | service | «сёрвис» | `services: db:` |
| Формат файла | YAML | «ямл» | `compose.yaml` |
| Поднять всё | up | «ап» | `docker compose up -d` |
| Убрать всё | down | «даун» | `docker compose down` |
| Сеть | network | «нетворк» | `db:5432` |
| Том | volume | «волюм» | `data:/var/lib/postgresql/data` |
| Проверка готовности | healthcheck | «хэлсчек» | `pg_isready -U postgres` |
| Зависит от | depends_on | «депендс он» | `condition: service_healthy` |
| Здоровый | healthy | «хэлси» | `Up 5 seconds (healthy)` |
| Строка подключения | connection string | «коннекшн стринг» | `postgres://postgres:secret@db:5432/postgres` |
| Переменные проекта | .env | «дот энв» | `DB_PASSWORD=your-password` |
