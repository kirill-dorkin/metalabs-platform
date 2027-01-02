/* Docker #3. Compose: сервер и база одной командой (урок по выбору группы, 02.01.2027).
   Порядок слайдов docs/STANDARD.md §2.6.0. Все файлы и ответы на слайдах проверены в Docker 28.4, Compose 2.39
   (node:24-alpine, postgres:17-alpine, nginx:alpine). Проект project/: настоящий вывод записан. */
(() => {
  window.LESSON = {
    track: 'plus', n: 3, no: 3, tech: 'Docker', title: 'Compose: сервер и база одной командой', standard: 2,
    methods: ['docker compose up', 'docker compose down', 'docker compose ps', 'docker compose logs', 'healthcheck', 'depends_on', 'volumes'],
    materials: {
      joint: { title: 'Практика: список покупок с базой', files: ['TASK.ts', 'src/main.ts', 'Dockerfile', 'package.json', 'tsconfig.json'] },
      solo: { title: 'Дополнительно: банка обещаний, три сервиса', files: ['TASK.ts', 'nginx.conf', 'public/index.html', 'src/main.ts', 'Dockerfile'] },
      homework: { title: 'Домашнее задание: голосование за поездку', files: ['TASK.ts', 'src/main.ts', 'package.json', 'tsconfig.json'] },
    },
    platform: {
      homework: `«Голосование за поездку»

Группа едет на выходные и спорит куда. Сервер голосования готов: три кнопки, голоса хранятся в PostgreSQL. Вы пишете всё, что нужно для запуска одной командой.

Нужен Docker Desktop (docs.docker.com/desktop). Не ставится: напишите файлы и проверьте их у друга или в классе.

Как делать:
1. Скачайте homework.zip и распакуйте. Откройте папку в VS Code.
2. Запустите Docker Desktop и подождите, пока появится Engine running.
3. Рядом с package.json создайте compose.yaml, Dockerfile и .dockerignore.
4. После каждого шага запускайте и сверяйтесь со строкой «Проверка:» в TASK.ts.

Что нужно сделать (6 шагов):
• база PostgreSQL в compose.yaml;
• образ сервера в два этапа;
• сервер рядом с базой;
• запуск с нуля без падений;
• голоса не пропадают;
• пароль и вопрос в .env.

Бонус: сервер сам поднимается после падения.

В конце TASK.ts письменно ответьте на 3 вопроса.
Если что-то забыли: презентация урока или шпаргалка SUMMARY.md в архиве.`,
    },

    cover: {
      goals: [
        ['Описать сервер и базу в одном файле', 'compose', '`compose.yaml` перечисляет сервисы, `docker compose up -d` запускает все'],
        ['Соединить сервер с базой по имени', 'net', 'Внутри Compose адрес базы это имя её сервиса: `db:5432`'],
        ['Запустить сервер после готовности базы', 'health', '`healthcheck` проверяет базу, `depends_on` заставляет сервер ждать'],
        ['Сохранить данные базы в томе', 'data', 'Том живёт отдельно от контейнера и переживает `down`'],
        ['Вынести пароль в отдельный файл', 'vars', 'Пароль лежит в `.env`, в `compose.yaml` только `${DB_PASSWORD}`'],
      ],
    },
    end: { next: 'Дальше: свой проект в Docker. Возьмите сервер из уроков Nest и добавьте ему compose.yaml.' },

    scene: { main: { steps: [
      { art: 'checklist', label: 'Всё руками', rows: [['Запустить базу', true], ['Запустить сервер', true], ['Соединить их', false]], say: 'Серверу нужна база. Это два запуска, порты, пароль и порядок. Один шаг забыли, и ничего не работает.' },
      { art: 'notebook', label: 'Один файл', title: 'compose.yaml', rows: [['База', 'PostgreSQL'], ['Сервер', 'наш код'], ['Данные', 'хранить']], say: 'Compose это часть Docker. Всё, что нужно проекту, записывают один раз в файл compose.yaml.' },
      { art: 'houses', label: 'Общая улица', names: ['api', 'db', 'web'], say: 'Compose селит контейнеры рядом и даёт им имена. По имени сервер находит базу.' },
      { art: 'lights', label: 'Одна команда', on: 'green', tag: 'РАБОТАЕТ', say: 'Одна команда запускает всё сразу, другая всё убирает. У друга и на сервере так же.' },
    ], sum: 'Compose запускает все контейнеры проекта по одному файлу.', term: 'compose — составить вместе' } },

    slides: [
      { self: 'Сегодня пять тем: compose.yaml, адрес по имени, ожидание базы, хранение данных и пароль в .env. В конце сервер и PostgreSQL запустятся одной командой.\n\nНужен Docker Desktop, команда docker compose уже внутри него. Не ставится или компьютер слабый: смотрите и работайте в паре.',
        type: 'cover', section: 'Начало', minutes: 1, notes: 'Проверьте, у кого Docker Desktop показывает Engine running. Образ базы около 440 МБ на диске: просите скачать его дома командой docker pull postgres:17-alpine. Прочитайте вслух пять пунктов.' },
      { self: 'Разминка по уроку Docker #2: переменную можно передать контейнеру при запуске. Сегодня такие переменные мы запишем в файл.',
        type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>-e</em>', lead: 'Урок Docker #2: настройки контейнера.', minutes: 1.5, lang: 'sh',
        code: '$ docker run -d -p 3000:3000 \\\n    -e CANTEEN="Ромашка" ml-app', question: 'Что делает ключ -e?', choices: ['Открывает порт', 'Передаёт переменную серверу', 'Даёт имя контейнеру', 'Собирает образ'], correct: 1,
        explain: 'Сервер прочитает её через process.env.CANTEEN.', notes: 'Голосование. Спросите: «сколько ключей вы помните?» -d, -p, -e, -v, --name. Сегодня почти все они превратятся в строки файла.' },
      { self: 'Разминка по уроку Nest #8: сервер находит базу по строке DATABASE_URL. В ней записаны пользователь, пароль, адрес, порт и имя базы.',
        type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Адрес <em>базы</em>', lead: 'Урок Nest #8: строка подключения к PostgreSQL.', minutes: 1.5, lang: 'conf', file: '.env',
        code: 'DATABASE_URL=postgres://postgres:secret@localhost:5432/shop', question: 'Где в этой строке адрес компьютера с базой?', choices: ['postgres', 'secret', 'localhost', 'shop'], correct: 2,
        explain: 'Адрес стоит после знака @. Перед ним пользователь и пароль, после порта имя базы.', notes: 'Голосование. Запомните вместе место после @: сегодня именно там будет самая частая ошибка.' },
      { self: 'Запускать сервер и базу по отдельности долго, и легко ошибиться. Compose запускает их вместе по одному файлу.\n\nЛистайте шаги кнопкой «Следующий шаг».',
        type: 'scene', demo: 'main', id: 'life', tag: 'без кода', section: 'Идея', title: 'Compose: <em>всё одной командой</em>', lead: 'Серверу нужна база, а значит, два контейнера.', minutes: 2.5,
        notes: 'До шагов спросите: «что надо сделать другу, чтобы запустить ваш проект с базой?» Установить PostgreSQL, создать базу, вписать пароль, запустить сервер. Потом покажите, что всё это помещается в один файл.' },

      // ── Тема 1. compose.yaml
      { self: 'Проверьте себя до объяснения: чтобы запустить базу и сервер, набрали две длинные команды. Друг хочет то же самое. Что ему передать?', type: 'quiz', vote: true, tag: 'как думаете', section: 'Файл', title: 'Как <em>повторить запуск</em>?', lead: 'Базу и сервер запустили двумя командами.', minutes: 1.5, lang: 'sh',
        code: '$ docker run -d --name db -e POSTGRES_PASSWORD=secret \\\n    postgres:17-alpine\n$ docker run -d --name api -p 3000:3000 ml-api', question: 'Как надёжнее передать запуск другу?', choices: ['Продиктовать команды по телефону', 'Прислать снимок экрана', 'Положить контейнеры в архив', 'Записать запуск в файл проекта'], correct: 3,
        explain: 'Файл лежит в Git рядом с кодом. Кто скачал проект, тот получил и запуск.', notes: 'Голосование до объяснения. Эти две команды, кстати, ещё и не найдут друг друга: у них нет общей сети.' },
      { self: 'compose.yaml это обычный текстовый файл. Вложенность показывают отступы, только пробелы, по два на уровень.\n\nВ services перечислены сервисы. Сервис это один контейнер проекта, имя ему даёте вы: db и api.\n\nimage: взять готовый образ. build: . значит собрать свой по Dockerfile из этой папки.\nports и environment это знакомые ключи -p и -e.\n\nЗапуск: docker compose up -d --build. Ключ --build собирает образ заново, если код изменился.\nСписок: docker compose ps, журнал: docker compose logs api. Всё убрать: docker compose down.',
        id: 'compose', focus: [[1, 5], [6, 9], [11, 13]], type: 'theory', tag: 'тема 1 из 5', section: 'Файл', title: 'Файл <em>compose.yaml</em>', lead: 'Лежит в корне проекта, рядом с Dockerfile.', minutes: 3.5, lang: 'conf', file: 'compose.yaml',
        code: 'services:\n  db:\n    image: postgres:17-alpine\n    environment:\n      POSTGRES_PASSWORD: secret\n  api:\n    build: .\n    ports:\n      - "3000:3000"\n\n# docker compose up -d --build\n# docker compose ps\n# docker compose down',
        items: [['db', 'Готовый образ и пароль базы.', 'service — сервис'], ['api', 'Свой образ по Dockerfile.', 'build — собрать'], ['up и down', 'Запустить всё, убрать всё.', 'up, down — поднять, убрать']],
        notes: 'Пишите файл вживую и спрашивайте, какой ключ docker run стоит за каждой строкой. Покажите, что бывает с лишним отступом: Docker сразу называет строку. Команда пишется docker compose, через пробел.' },
      { self: 'Проверьте себя: третий сервис, сайт на nginx. Какие строки говорят, откуда образ и какой порт открыт?', type: 'try', tag: 'пропуски', section: 'Файл', title: 'Добавьте <em>сайт</em>', lead: 'Третий сервис рядом с db и api.', minutes: 1.5, lang: 'conf', file: 'compose.yaml',
        code: [['задача', '# сервис web\n# готовый образ nginx:alpine\n# открывать на localhost:8080']], task: 'Что вписать вместо каждого ___?',
        how: '  web:\n    ___: nginx:alpine\n    ___:\n      - "8080:80"', answer: '  web:\n    image: nginx:alpine\n    ports:\n      - "8080:80"',
        lines: [['image', 'образ готовый, собирать не нужно.'], ['ports', 'слева порт компьютера, справа контейнера.']],
        notes: 'Доп. вопрос: «когда build, а когда image?» Есть свой Dockerfile, значит build.' },

      // ── Тема 2. Имя вместо адреса
      { self: 'Проверьте себя до объяснения: сервер работает в своём контейнере, база в своём. Что для сервера localhost?', type: 'quiz', vote: true, tag: 'как думаете', section: 'Сеть', title: 'Что такое <em>localhost</em>?', lead: 'Сервер и база в разных контейнерах.', minutes: 1.5, lang: 'sh',
        code: '$ docker compose logs api\nБаза не ответила: ECONNREFUSED\n\n# адрес базы: localhost:5432', question: 'Почему сервер не нашёл базу?', choices: ['localhost это сам контейнер сервера', 'База работает только по утрам', 'Порт 5432 занят другим сайтом', 'Сервер ещё не собран'], correct: 0,
        explain: 'У каждого контейнера свой localhost. Внутри контейнера сервера базы нет.', notes: 'Голосование до объяснения. Сравните: «я дома» у каждого значит свой дом.' },
      { self: 'Compose создаёт для проекта общую сеть и кладёт в неё все сервисы. Внутри сети сервис доступен по своему имени.\n\nБаза называется db, значит её адрес db:5432. Поменяете имя сервиса, изменится и адрес.\n\nПорт 5432 открывать через ports не нужно: сервер и база видят друг друга внутри сети. ports нужен только тому, кого открывают с компьютера.\n\nИмя пользователя postgres и база postgres появляются сами при первом запуске.\n\nНа слайде длинный адрес перенесён на новую строку с отступом. Так писать можно, в одну строку тоже.',
        id: 'net', focus: [[1, 3], [5, 6], [7, 9]], type: 'theory', tag: 'тема 2 из 5', section: 'Сеть', title: 'Адрес базы это <em>имя сервиса</em>', lead: 'Контейнеры одного проекта видят друг друга.', minutes: 2.5, lang: 'conf', file: 'compose.yaml, сервис api',
        code: 'environment:\n  DATABASE_URL:\n    postgres://postgres:secret@db:5432/postgres\n\n# postgres:secret  пользователь и пароль\n# db               имя сервиса с базой\n# 5432             порт внутри сети\n# postgres         имя базы в конце\n# ports для базы не нужен',
        items: [['Переменная', 'Сервер читает её через process.env.', 'connection string — строка подключения'], ['db', 'Имя сервиса работает как адрес.', 'host — адрес'], ['Внутри сети', 'Снаружи база закрыта.', 'network — сеть']],
        notes: 'Поменяйте вживую db на localhost: в журнале ECONNREFUSED. Поменяйте на dbb: ENOTFOUND, такого имени нет. Два разных слова, две разные причины.' },
      { self: 'Проверьте себя: сервис с базой назвали иначе. Какой станет адрес?', type: 'quiz', vote: true, tag: 'проверка', section: 'Сеть', title: 'Базу <em>переименовали</em>', lead: 'Сервис теперь называется storage.', minutes: 1.5, lang: 'conf', file: 'compose.yaml',
        code: 'services:\n  storage:\n    image: postgres:17-alpine', question: 'Что написать в DATABASE_URL после знака @?', choices: ['localhost:5432', 'db:5432', 'postgres:5432', 'storage:5432'], correct: 3,
        explain: 'Адрес это имя сервиса из compose.yaml. Имя образа на адрес не влияет.', notes: 'Голосование. Ответ postgres выбирают часто: путают имя образа с именем сервиса.' },

      // ── Тема 3. Дождаться базы
      { self: 'Проверьте себя до объяснения: контейнер базы уже работает, а сервер упал на первом же запросе. Почему?', type: 'quiz', vote: true, tag: 'как думаете', section: 'Ожидание', title: 'База <em>запущена</em>, но…', lead: 'Оба контейнера стартовали вместе.', minutes: 1.5, lang: 'sh',
        code: '$ docker compose ps -a\nSERVICE   STATUS\napi       Exited (1) 6 seconds ago\ndb        Up 8 seconds', question: 'Почему api остановился?', choices: ['Образ сервера повреждён', 'В compose.yaml мало сервисов', 'База ещё готовилась и не отвечала', 'Сервер закончил свою работу'], correct: 2,
        explain: 'Контейнер запускается быстро, а базе нужно несколько секунд, чтобы начать отвечать. Сервер пришёл раньше.', notes: 'Голосование до объяснения. Похоже на магазин: свет в окнах горит, а касса ещё закрыта. Столбцы на слайде выбраны, в настоящем ответе их больше.' },
      { self: 'healthcheck это проверка здоровья. Docker сам выполняет команду внутри контейнера каждые две секунды. Ответила без ошибки: состояние healthy.\n\npg_isready входит в образ postgres и спрашивает базу, готова ли она. -h localhost значит: спроси по сети. Во время первой настройки база по сети ещё не отвечает, и проверка честно ждёт.\n\ndepends_on говорит, кого ждать. condition: service_healthy: ждать не запуска контейнера, а состояния healthy. Без condition Docker дождётся только запуска, и сервер снова упадёт.',
        id: 'health', focus: [[1, 2], [3, 5], [6, 10]], type: 'theory', tag: 'тема 3 из 5', section: 'Ожидание', title: 'Сначала база, <em>потом сервер</em>', lead: 'Контейнер работает, но это ещё не готовность.', minutes: 3.5, lang: 'conf', file: 'compose.yaml',
        code: '  db:\n    image: postgres:17-alpine\n    healthcheck:\n      test: pg_isready -h localhost -U postgres\n      interval: 2s\n  api:\n    build: .\n    depends_on:\n      db:\n        condition: service_healthy',
        items: [['Up', 'Контейнер запущен, и только.', 'up — работает'], ['healthy', 'База отвечает на проверку.', 'healthy — здоровый'], ['depends_on', 'Сервер ждёт healthy.', 'depends on — зависит от']],
        notes: 'Пароль и порты на слайде убраны, в файле они остаются. Покажите вживую down и up -d: терминал сам пишет Waiting, потом Healthy. Сравните docker compose ps до и после.' },
      { self: 'Проверьте себя: сервер должен ждать не запуска базы, а её готовности.', type: 'try', tag: 'пропуски', section: 'Ожидание', title: 'Кого <em>ждёт</em> сервер?', lead: 'У db уже есть healthcheck.', minutes: 1.5, lang: 'conf', file: 'compose.yaml',
        code: [['задача', '# api запускается после db\n# и только когда db готова']], task: 'Что вписать вместо каждого ___?',
        how: '  api:\n    build: .\n    ___:\n      db:\n        condition: ___', answer: '  api:\n    build: .\n    depends_on:\n      db:\n        condition: service_healthy',
        lines: [['depends_on', 'от кого зависит сервис.'], ['service_healthy', 'ждать, пока проверка не пройдёт.']],
        notes: 'Доп. вопрос: «что, если у db нет healthcheck?» Docker откажется запускать api: проверять нечего.' },

      // ── Тема 4. Том для данных
      { self: 'Проверьте себя до объяснения: в список добавили чай, потом убрали контейнеры и запустили снова. Где чай?', type: 'quiz', vote: true, tag: 'как думаете', section: 'Данные', title: 'Куда делся <em>чай</em>?', lead: 'В списке покупок был чай.', minutes: 1.5, lang: 'sh',
        code: '$ docker compose down\n$ docker compose up -d\n\n# на странице: Пока пусто', question: 'Почему список пустой?', choices: ['Сервер не успел записать чай', 'База жила внутри контейнера, его удалили', 'Браузер показывает старую страницу', 'Имя сервиса изменилось'], correct: 1,
        explain: 'down удаляет контейнеры. Новый контейнер базы начинает с чистого листа.', notes: 'Голосование до объяснения. Спросите: «хорошо это или плохо?» Для проверки удобно, для настоящего сайта беда.' },
      { self: 'Том это хранилище, за которым следит сам Docker. Он лежит отдельно от контейнера.\n\nСлева от двоеточия имя тома, справа папка в контейнере. /var/lib/postgresql/data: здесь PostgreSQL 17 хранит данные.\n\nИмя тома объявляют ещё раз внизу, в разделе volumes без отступа. После двоеточия ничего нет, так и задумано.\n\ndocker compose down удаляет контейнеры, том остаётся. Новый контейнер подключит его и увидит старые данные.\ndocker compose down -v удаляет и тома. Вернуть данные после этого нельзя.',
        id: 'data', focus: [[1, 4], [6, 7], [9, 11]], type: 'theory', tag: 'тема 4 из 5', section: 'Данные', title: 'Данные живут <em>в томе</em>', lead: 'Контейнер удалили, записи остались.', minutes: 3, lang: 'conf', file: 'compose.yaml',
        code: '  db:\n    image: postgres:17-alpine\n    volumes:\n      - data:/var/lib/postgresql/data\n\nvolumes:\n  data:\n\n# docker compose down     том остался\n# docker compose down -v  том удалён\n#                         вместе с данными',
        items: [['Подключить', 'Имя тома : папка базы.', 'volume — том'], ['Объявить', 'То же имя внизу файла.', 'declare — объявить'], ['down -v', 'Чистый лист, назад не вернуть.', 'volumes — тома']],
        notes: 'Сравните с Docker #1: ./site это папка с компьютера, data без точки это том. Там том был ошибкой, здесь он и нужен. Покажите down, up, страницу. Ключ -v при down показывайте осторожно.' },
      { self: 'Проверьте себя: какая команда сотрёт записи в базе?', type: 'quiz', vote: true, tag: 'проверка', section: 'Данные', title: 'Что <em>сотрёт</em> данные?', lead: 'У базы есть том data.', minutes: 1.5, lang: 'conf', file: 'compose.yaml',
        code: 'volumes:\n  data:', question: 'После какой команды записи пропадут?', choices: ['docker compose down -v', 'docker compose down', 'docker compose stop', 'docker compose up -d --build'], correct: 0,
        explain: 'Тома удаляет только ключ -v. Остальные команды данные не трогают.', notes: 'Голосование. Попросите назвать, когда -v полезен: поменяли пароль базы или нужен чистый лист.' },

      // ── Тема 5. Пароль в .env
      { self: 'Проверьте себя до объяснения: compose.yaml лежит в Git, и в нём написан пароль. Кто его увидит?', type: 'quiz', vote: true, tag: 'как думаете', section: 'Пароль', title: 'Кто видит <em>пароль</em>?', lead: 'Проект открыт для всех на GitHub.', minutes: 1.5, lang: 'conf', file: 'compose.yaml',
        code: '    environment:\n      POSTGRES_PASSWORD: secret', question: 'Кто прочитает этот пароль?', choices: ['Только автор проекта', 'Только тот, кто знает PostgreSQL', 'Никто, Git прячет пароли', 'Любой, кто открыл проект'], correct: 3,
        explain: 'compose.yaml нужен всем, поэтому он в Git. Пароль из него надо убрать.', notes: 'Голосование до объяснения. Вспомните урок Node.js #5: секреты держим в .env, а .env записан в .gitignore.' },
      { self: 'Compose сам читает файл .env, который лежит рядом с compose.yaml. Запись ${DB_PASSWORD} он заменит значением из этого файла.\n\n.env в Git не попадает. Рядом кладут .env.example: те же имена, но без настоящих паролей. Скачали проект, скопировали .env.example в .env и вписали свои значения.\n\nПроверить, что подставилось: docker compose config печатает готовый файл. Пароль там виден, на общий экран его не выводите.\n\nЗапасное значение пишут так: ${WEB_PORT:-8080}.',
        id: 'vars', focus: [[1, 2], [4, 6], [8, 9]], type: 'theory', tag: 'тема 5 из 5', section: 'Пароль', title: 'Пароль живёт <em>в .env</em>', lead: 'В compose.yaml остаётся только имя переменной.', minutes: 2.5, lang: 'conf', file: 'три файла проекта',
        code: '# .env, в Git не попадает\nDB_PASSWORD=samsa-with-tea\n\n# compose.yaml\nenvironment:\n  POSTGRES_PASSWORD: ${DB_PASSWORD}\n\n# .env.example, лежит в Git\nDB_PASSWORD=your-password',
        items: [['.env', 'Настоящие значения, только у вас.', 'environment — окружение'], ['${…}', 'Сюда Compose подставит значение.', 'substitute — подставить'], ['.env.example', 'Образец для других.', 'example — пример']],
        notes: 'Покажите docker compose config до и после. Частая ловушка: поменяли пароль в .env, а база помнит старый, он записан в томе при первом запуске. Для учёбы помогает down -v.' },
      { self: 'Проверьте себя: пароль нужен и в адресе базы тоже.', type: 'try', tag: 'пропуски', section: 'Пароль', title: 'Пароль <em>в адресе</em>', lead: 'В .env записано DB_PASSWORD.', minutes: 1.5, lang: 'conf', file: 'compose.yaml',
        code: [['задача', '# взять пароль из .env\n# база в сервисе db']], task: 'Что вписать вместо каждого ___?',
        how: 'DATABASE_URL:\n  postgres://postgres:___@___:5432/postgres', answer: 'DATABASE_URL:\n  postgres://postgres:${DB_PASSWORD}@db:5432/postgres',
        lines: [['${DB_PASSWORD}', 'значение подставит Compose.'], ['db', 'имя сервиса с базой.']],
        notes: 'Знаки @ : / в пароле сломают строку адреса. Для учёбы берите буквы, цифры и дефис.' },

      { self: 'Типичные ошибки первого compose.yaml. Прочитайте, что хотели и что получилось, и ответьте на вопрос до того, как откроете исправление.', type: 'bugs', tag: 'отладка', section: 'Ошибки', title: 'Почему <em>не так</em>?', lead: 'Сначала docker compose ps, потом logs.', minutes: 3, notes: 'Каждую ошибку ищем одинаково: кто не работает, что в его журнале. Сначала пусть группа назовёт причину.' },
      { type: 'type', project: 'Гостевая книга с базой', tag: 'проект урока', section: 'Практика', title: 'Гостевая книга <em>с базой</em>', lead: 'Запись Айбека переживёт перезапуск.', minutes: 13,
        self: 'Здесь Docker на вашем компьютере не нужен: ответы записаны.\n\nЧтобы запустить скачанный проект у себя, нужен Docker Desktop: docs.docker.com/desktop. Не ставится или компьютер слабый: смотрите в паре.',
        notes: 'Этот проект собирают все, даже у кого Docker не установлен: ответы записаны с настоящего запуска. Каждый шаг начинайте со слов «что делает» и «зачем», потом «Старт»: печатают все вместе, на доске видно ход каждого. Ждать всех не нужно: кто не успел, у того шаг допишется сам.\n\nПосле шага 3 спросите: «адрес верный, почему сервер упал?» База ещё готовится. После шага 5: «почему книга снова пустая?» Нет тома.' },
      { self: 'Скачайте ZIP, распакуйте и откройте папку в VS Code. Нужен запущенный Docker Desktop: в его окне написано Engine running. Не поставили: docs.docker.com/desktop. Не ставится или компьютер слабый: работайте в паре, а файл пишите у себя.\n\nСоздайте compose.yaml рядом с Dockerfile. Отступы только пробелами.\n\nЕсли что-то не работает: docker compose ps, потом docker compose logs и имя сервиса.',
        type: 'practice', practice: 'joint', tag: 'каждый сам', section: 'Практика', title: 'Практика: <em>список покупок</em>', lead: 'Нужен Docker Desktop. Не установлен: работайте в паре.', minutes: 22,
        notes: 'В классе шаги 1–3, кто успел, берёт 4. Шаги 5 и 6 дома. Первым делом проверьте, у всех ли скачан образ postgres:17-alpine. Сценарий: teacher/JOINT-GUIDE.md.' },
      { self: 'Проверьте себя по пунктам на слайде. Получится сделать каждый без подсказки? Если не уверены, нажмите «К слайду» и вернитесь к теме.\n\nДальше самостоятельная работа. Домашнее задание ждёт в кабинете.', type: 'end', section: 'Итог', minutes: 3, notes: 'Откройте пункты по одному: группа говорит своими словами, вы открываете главное. Напомните остановить проект: docker compose down.' },
      { self: 'Весь урок на одном экране. Если какая-то строка непонятна, вернитесь к слайду с этой темой (кнопка «Все слайды»).', type: 'summary', part: 'concepts', tag: 'шпаргалка', section: 'Итог', title: 'Весь урок <em>на одном экране</em>', lead: 'Откройте кнопкой ниже или сохраните в PDF.', minutes: 1, notes: 'Не читайте: покажите и скажите, что она есть в архиве (SUMMARY.md).' },
      { self: 'Дополнительное задание: три сервиса. nginx отдаёт страницу и передаёт запросы серверу, сервер ходит в базу. Снаружи открыт один порт.', type: 'practice', practice: 'solo', tag: 'по желанию', section: 'Практика', title: 'Дополнительно: <em>три сервиса</em>', lead: 'nginx впереди, сервер и база закрыты.', minutes: 10,
        notes: 'Для тех, кто сделал практику урока раньше. Файл nginx.conf готов, в нём важно имя api.' },
    ],

    bugs: [
      { lang: 'conf', file: 'compose.yaml', title: 'localhost в адресе', problem: 'Сервер пишет ECONNREFUSED и останавливается.', ask: 'Где для сервера находится localhost?', bad: 'DATABASE_URL:\n  postgres://postgres:secret@localhost:5432/postgres', good: 'DATABASE_URL:\n  postgres://postgres:secret@db:5432/postgres', why: 'localhost это сам контейнер сервера. База живёт по имени своего сервиса.' },
      { lang: 'conf', file: 'compose.yaml', title: 'Отступ потерялся', problem: 'Compose пишет: additional properties not allowed.', ask: 'Кому принадлежит environment?', bad: 'services:\n  db:\n    image: postgres:17-alpine\n  environment:\n    POSTGRES_PASSWORD: secret', good: 'services:\n  db:\n    image: postgres:17-alpine\n    environment:\n      POSTGRES_PASSWORD: secret', why: 'На одном отступе с db стоят имена сервисов. Настройки db должны быть глубже.' },
      { lang: 'conf', file: 'compose.yaml', title: 'Ждём не то', problem: 'depends_on есть, а сервер всё равно падает.', ask: 'Чего дождался api?', bad: 'depends_on:\n  - db', good: 'depends_on:\n  db:\n    condition: service_healthy', why: 'Короткая запись ждёт запуска контейнера. Готовность базы проверяет только service_healthy.' },
      { lang: 'conf', file: 'compose.yaml', title: 'Том не объявлен', problem: 'Compose пишет: refers to undefined volume data.', ask: 'Какого раздела нет внизу?', bad: 'services:\n  db:\n    image: postgres:17-alpine\n    volumes:\n      - data:/var/lib/postgresql/data', good: 'services:\n  db:\n    image: postgres:17-alpine\n    volumes:\n      - data:/var/lib/postgresql/data\nvolumes:\n  data:', why: 'Имя тома пишут дважды: у сервиса и в общем разделе volumes.' },
      { lang: 'sh', file: 'Terminal', title: 'Новый пароль не подходит', problem: 'Поменяли пароль в .env, в журнале сервера 28P01.', ask: 'Когда база запомнила пароль?', bad: '# новый DB_PASSWORD в .env\n$ docker compose up -d', good: '# новый DB_PASSWORD в .env\n# данные удалятся!\n$ docker compose down -v\n$ docker compose up -d', why: 'Пароль записан в том при первом запуске. Для учебной базы проще начать с чистого тома.' },
    ],

    practice: {
      joint: {
        title: 'Список покупок с базой', files: 'TASK.ts',
        flow: ['Откройте <b>Docker Desktop</b>, дождитесь <b>Engine running</b>', 'Скачайте задание, откройте папку в <b>VS Code</b> и создайте <b>compose.yaml</b>', 'Строки в файле → <b>docker compose up -d</b> → сверьте с «Проверкой»'],
        tasks: [
          ['База', 'services, image', 'db Up'],
          ['Сервер', 'build, ports, db:5432', 'Пока пусто'],
          ['Дождаться базы', 'healthcheck, depends_on', 'healthy'],
          ['Не терять данные', 'volumes', 'чай на месте'],
          ['Пароль', '.env, ${DB_PASSWORD}', 'сайт работает'],
          ['Заглянуть в базу', 'exec, psql', 'таблица items'],
        ],
      },
      solo: {
        title: 'Банка обещаний, три сервиса', files: 'TASK.ts',
        flow: ['Откройте <b>Docker Desktop</b>, дождитесь <b>Engine running</b>', 'Скачайте задание, откройте папку в <b>VS Code</b> и создайте <b>compose.yaml</b>', 'Строки в файле → <b>docker compose up -d</b> → сверьте с «Проверкой»'],
        tasks: [
          ['Сервер и база', 'healthcheck, volumes', 'db healthy'],
          ['nginx впереди', 'ports, volumes', 'Банка обещаний'],
          ['Порядок запуска', 'depends_on', 'работают все три'],
          ['Свой порт', '${WEB_PORT:-8080}', 'localhost:8081'],
        ],
      },
    },

    glossary: [
      ['Компоуз', 'Compose', '«компоуз»', 'docker compose up -d'],
      ['Сервис', 'service', '«сёрвис»', 'services: db:'],
      ['Формат файла', 'YAML', '«ямл»', 'compose.yaml'],
      ['Поднять всё', 'up', '«ап»', 'docker compose up -d'],
      ['Убрать всё', 'down', '«даун»', 'docker compose down'],
      ['Сеть', 'network', '«нетворк»', 'db:5432'],
      ['Том', 'volume', '«волюм»', 'data:/var/lib/postgresql/data'],
      ['Проверка готовности', 'healthcheck', '«хэлсчек»', 'pg_isready -U postgres'],
      ['Зависит от', 'depends_on', '«депендс он»', 'condition: service_healthy'],
      ['Здоровый', 'healthy', '«хэлси»', 'Up 5 seconds (healthy)'],
      ['Строка подключения', 'connection string', '«коннекшн стринг»', 'postgres://postgres:secret@db:5432/postgres'],
      ['Переменные проекта', '.env', '«дот энв»', 'DB_PASSWORD=your-password'],
    ],

    summary: [
      ['Файл', 'compose.yaml', ['`services`: список контейнеров проекта.', '`image` готовый образ, `build: .` свой.', 'Отступы пробелами, по два.']],
      ['Команды', 'docker compose', ['`docker compose up -d --build`: запустить.', '`docker compose ps`, `docker compose logs api`.', '`docker compose down`: убрать контейнеры.']],
      ['Сеть', 'network', ['Адрес базы: `db:5432`, имя сервиса.', '`localhost` в контейнере это он сам.', '`ports` нужен только для входа снаружи.']],
      ['Ожидание', 'healthcheck', ['`test: pg_isready -h localhost -U postgres`.', '`depends_on` и `condition: service_healthy`.', 'Up это ещё не healthy.']],
      ['Данные', 'volumes', ['`data:/var/lib/postgresql/data`.', 'Имя тома ещё раз внизу файла.', '`down -v` удаляет данные.']],
      ['Пароль', '.env', ['`DB_PASSWORD=…` в `.env`.', '`${DB_PASSWORD}` в `compose.yaml`.', '`.env.example` для других.']],
    ],
    exceptions: [
      'ECONNREFUSED: база ещё не готова или в адресе стоит localhost.',
      'ENOTFOUND: сервиса с таким именем нет в compose.yaml.',
      '28P01: пароль не подошёл. База помнит тот, что был при первом запуске.',
      'found character that cannot start any token: в файле табуляция, нужны пробелы.',
      'variable is not set: нет файла .env рядом с compose.yaml.',
      'Поправили код: нужен ключ --build, иначе запустится старый образ.',
      'docker compose down -v удаляет данные навсегда.',
      'Порт базы наружу не открывайте, серверу он и так доступен.',
      'Команда пишется docker compose, через пробел.',
    ],
  };
})();
