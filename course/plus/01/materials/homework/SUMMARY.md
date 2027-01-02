# Docker #1. Первый контейнер — шпаргалка

## Образ и контейнер (image, container)
- Образ это файлы на диске: код, Node, пакеты.
- Контейнер это запущенный образ, их может быть много.
- `docker images`: образы на диске.

## Запуск (run)
- `docker run -d --name имя -p 8080:80 образ`.
- `-d` в фоне, `--name` имя, `-p` компьютер:контейнер.
- `docker run --rm образ команда`: выполнить и удалить.

## Список и журнал (ps, logs)
- `docker ps`: работающие. `docker ps -a`: все.
- `docker logs ml-site`: что пишет программа.
- `docker exec ml-site ls`: команда внутри.

## Удаление (stop, rm)
- `docker stop ml-site`: остановить.
- `docker start ml-site`: запустить снова.
- `docker rm ml-site`: удалить. `-f`: сразу и то и другое.

## Папка (volume)
- `-v ./site:/usr/share/nginx/html`.
- Слева папка компьютера, начинается с `./`.
- Правка видна сразу, без перезапуска.

## Установка (Docker Desktop)
- docs.docker.com/desktop.
- Windows: галочка WSL 2 и перезагрузка.
- Ждём Engine running, потом набираем команды.

## Исключения и ловушки
1. Cannot connect to the Docker daemon: Docker Desktop не запущен.
2. Conflict, name is already in use: старый контейнер не удалён, docker rm.
3. port is already allocated: возьмите другой порт слева от двоеточия.
4. У -p и -v слева всегда компьютер, справа контейнер.
5. Ключи пишут до имени образа. Всё после образа это команда для контейнера.
6. docker ps не показывает остановленные контейнеры, нужен docker ps -a.
7. Папка без ./ превращается в том, и своих страниц не видно.
8. docker rm удаляет контейнер, образ остаётся на диске.
9. На Windows пишите команды с -v в PowerShell: Git Bash портит пути.

## Словарь разработчика
| Термин | English | Как говорят | Пример |
|---|---|---|---|
| Докер | Docker | «докер» | `docker --version` |
| Образ | image | «имидж» | `nginx:alpine` |
| Контейнер | container | «контейнер» | `docker run nginx:alpine` |
| Версия образа | tag | «тэг» | `node:24-alpine` |
| Хранилище образов | registry | «реджистри» | `hub.docker.com` |
| Скачать образ | pull | «пул» | `docker pull nginx:alpine` |
| В фоне | detached | «дитэчт» | `docker run -d` |
| Открыть порт | publish | «паблиш» | `-p 8080:80` |
| Журнал | logs | «логс» | `docker logs ml-site` |
| Подключённая папка | bind mount | «байнд маунт» | `-v ./site:/app` |
| Служба Docker | daemon | «димон» | `Cannot connect to the Docker daemon` |
| Веб-сервер | nginx | «энджин-икс» | `nginx:alpine` |
