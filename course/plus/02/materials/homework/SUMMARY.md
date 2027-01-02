# Docker #2. Свой образ: Dockerfile — шпаргалка

## Dockerfile (FROM, RUN, CMD)
- `FROM` основа, `WORKDIR` папка, `COPY` файлы.
- `RUN` при сборке, `CMD` при запуске.
- `docker build -t имя .`: собрать.

## Порядок (cache)
- `COPY package*.json ./`, потом `RUN npm ci`.
- Код копируем после пакетов: `COPY . .`
- Изменилась строка: всё ниже заново.

## Лишнее (.dockerignore)
- `node_modules`, `dist`, `.git`, `.env`.
- Одно имя на строку, как в `.gitignore`.
- Лежит рядом с Dockerfile.

## Настройки (ENV, -e)
- `ENV PORT=3000`: значение в образе.
- `docker run -e PORT=4000`: своё при запуске.
- Пароли в `ENV` не пишем.

## Два этапа (AS, --from)
- `FROM node:24-alpine AS build`.
- `COPY --from=build /app/dist ./dist`.
- `npm ci --omit=dev`: пакеты для работы.

## Уборка (rmi)
- `docker images`: образы на диске.
- `docker rmi ml-app`: удалить образ.
- Сначала удаляют его контейнеры.

## Исключения и ловушки
1. requires 1 argument: забыли точку в конце docker build.
2. Поправили код: образ нужно собрать заново, сам он не обновится.
3. RUN выполняется при сборке, CMD при каждом запуске.
4. В CMD только двойные кавычки.
5. Комментарий в Dockerfile пишут на отдельной строке, не в конце команды.
6. npm ci требует package-lock.json. Нет файла: сначала npm install на компьютере.
7. Сервер в контейнере слушает все адреса: app.listen(3000), без 127.0.0.1.
8. .gitignore для Docker ничего не значит, нужен .dockerignore.
9. Dockerfile.txt Docker не найдёт: у имени нет расширения.

## Словарь разработчика
| Термин | English | Как говорят | Пример |
|---|---|---|---|
| Рецепт образа | Dockerfile | «докерфайл» | `FROM node:24-alpine` |
| Основа | FROM | «фром» | `FROM nginx:alpine` |
| Рабочая папка | WORKDIR | «воркдир» | `WORKDIR /app` |
| Скопировать | COPY | «копи» | `COPY . .` |
| Выполнить при сборке | RUN | «ран» | `RUN npm ci` |
| Команда запуска | CMD | «си-эм-ди» | `CMD ["node", "main.js"]` |
| Собрать | build | «билд» | `docker build -t ml-app .` |
| Слой | layer | «лэйер» | `одна строка Dockerfile` |
| Кэш | cache | «кэш» | `CACHED` |
| Переменная окружения | ENV | «энв» | `ENV PORT=3000` |
| Этап | stage | «стейдж» | `FROM node:24-alpine AS build` |
| Установка по списку | npm ci | «эн-пи-эм си-ай» | `RUN npm ci` |
