/* Тесты кода #3. Тесты сервера NestJS (урок по выбору).
   Код и ответы терминала на слайдах выполнены настоящим Vitest 5.1.2 с NestJS 10.4.22 и supertest 7 (Node 24). Плагин для декораторов
   не нужен: Vite 8 сам читает experimentalDecorators и emitDecoratorMetadata из tsconfig.json. */
(() => {
  window.LESSON = {
    track: 'plus', n: 6, no: 3, tech: 'Тесты кода', title: 'Тесты сервера NestJS', standard: 2,
    methods: ['createTestingModule', 'useValue', 'supertest', 'beforeEach', 'afterEach', 'overrideProvider', 'setupApp'],
    materials: {
      joint: { title: 'Практика: билеты в кинотеатр', files: ['src/TASK.ts', 'src/cinema.service.ts', 'src/cinema.test.ts', 'vitest.config.mts'] },
      solo: { title: 'Дополнительно: имя для кота', files: ['src/TASK.ts', 'src/votes.service.ts', 'src/votes.test.ts', 'package.json'] },
      homework: { title: 'Домашнее задание: доставка пиццы', files: ['src/TASK.ts', 'src/orders.service.ts', 'src/orders.test.ts', 'package.json'] },
    },
    platform: {
      homework: `«Доставка пиццы»

Сервер доставки готов: меню, заказ, статус заказа. Завтра его увидят клиенты. Проверьте его тестами, найдите ошибку и добавьте отмену заказа.

Как делать:
1. Скачайте homework.zip, распакуйте и откройте папку в VS Code.
2. В терминале один раз: npm install. Нужен Node.js 22.12 или 24 (node -v покажет версию).
3. Запустите npx vitest: он проверяет код после каждого сохранения. Выход: клавиша q.
4. Тесты пишите в src/orders.test.ts. Шаги стоят в src/TASK.ts. Сам сервер включать не нужно.
5. Проверка типов: npm run check, должно быть 0 ошибок.

Что нужно сделать (6 шагов):
• цена с доставкой: сервис с подставной картой;
• граница доставки: 10 и 11 км;
• меню по сети: новый сервер на каждый тест;
• заказ и отказы: 201, 404 и 400, здесь тест найдёт ошибку;
• ключ курьера: 401 без ключа;
• отмена заказа: сначала тесты, потом код.

В конце TASK.ts письменно ответьте на 3 вопроса.
Если что-то забыли: презентация урока или шпаргалка SUMMARY.md в архиве.`,
    },

    cover: {
      goals: [
        ['Подставить сервису другую зависимость', 'fake', '`useValue` даёт сервису подставной класс с нужным ответом'],
        ['Отправить запрос из теста', 'http', '`request(app.getHttpServer())` спрашивает сервер без порта'],
        ['Проверить отказы сервера', 'codes', '400 плохие данные, 401 нет ключа, 404 не нашли'],
        ['Начать каждый тест с чистых данных', 'clean', '`beforeEach` создаёт новый сервер, `afterEach` закрывает'],
        ['Включить в тесте настройки сервера', 'setup', 'Тест не запускает `main.ts`, поэтому сам зовёт `setupApp`'],
      ],
    },
    end: { next: 'тесты в вашем проекте. Начните с одной функции.' },

    // «Без кода»: кафе накануне открытия. Пробный заказ, учебный терминал (подмена), странный заказ (отказ), чистая доска (чистые данные)
    scene: { main: { steps: [
      { art: 'hatch', note: ['манты'], back: 'манты', label: 'Пробный заказ', say: 'Кафе откроется завтра. Сегодня управляющий сам подаёт в окошко заказы и смотрит, что отдаёт кухня.' },
      { art: 'till', ways: ['Карта', 'Наличные'], pick: 0, label: 'Учебная оплата', say: 'Терминал в учебном режиме: деньги не списывает, а отвечает то, что попросили. Сегодня «оплачено», завтра «отказ».' },
      { art: 'hatch', note: ['суши'], status: '404', bad: true, label: 'Странный заказ', say: 'Суши в меню нет, кухня должна отказать. Отказ тоже проверяют: гости закажут и не такое.' },
      { art: 'board', title: 'ЗАКАЗЫ', wiped: true, label: 'Чистая доска', say: 'После каждой пробы доску с заказами вытирают. Следующая проба начинается с нуля.' },
    ], sum: 'Тест сервера это пробные заказы, пока гостей ещё нет.', term: 'mock — подставная зависимость' } },

    slides: [
      { self: 'Тема урока: тесты сервера на NestJS. Тест сам создаст сервер, отправит ему запросы и проверит ответы, даже отказы.\n\nНа обложке пять умений: в конце урока проверьте по ним себя.',
        type: 'cover', section: 'Начало', minutes: 1, notes: 'Прочитайте вслух пять пунктов. Спросите: «как вы проверяли сервер до сих пор?» Файл requests.http и глаза. После каждой правки всё сначала. Сегодня запросы отправит тест.' },
      { self: 'Разминка по уроку NestJS #1: зависимости в конструктор передаёт Nest.\n\nРаз сервис не создаёт их сам, в тесте ему можно дать другие.',
        type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>конструктор</em>', lead: 'Урок NestJS #1.', minutes: 1.5,
        code: '@Injectable()\nexport class BoatsService {\n  constructor(private weather: WeatherService) {}\n\n  rent(id: number) {\n    if (this.weather.wind() > 10) { /* отказ */ }\n  }\n}',
        question: 'Кто создаёт WeatherService?', choices: ['Сам BoatsService', 'Контроллер', 'Nest, по списку providers', 'Браузер'], correct: 2,
        explain: 'Сервис просит зависимость в конструкторе, а создаёт и передаёт её Nest.', notes: 'Голосование. Это главная мысль темы 1: Nest передаст то, что стоит в providers, хоть подставное.' },
      { self: 'Разминка по урокам NestJS #1 и #5: ошибка в коде превращается в код ответа.\n\nСегодня эти коды будет проверять тест.',
        type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>коды</em>', lead: 'Уроки NestJS #1 и #5.', minutes: 1.5,
        code: 'if (request.headers["x-api-key"] !== "harbor") {\n  throw new UnauthorizedException();\n}', question: 'Какой код придёт без ключа?', choices: ['401', '400', '404', '500'], correct: 0,
        explain: '401 значит «кто вы?»: ключа нет или он чужой. 404 было бы «не нашли», 400 «данные неправильные».', notes: 'Голосование. Быстро повторите вслух: 400, 401, 404. В теме 3 их проверит тест.' },
      { self: 'Кафе откроется завтра, а сегодня проверяют кухню: подают пробные заказы, терминал в учебном режиме, после каждой пробы доску вытирают.\n\nЛистайте шаги кнопкой «Следующий шаг».',
        type: 'scene', demo: 'main', id: 'life', tag: 'без кода', section: 'Идея', title: 'Тест сервера: <em>пробный заказ</em>',
        lead: 'Кафе накануне открытия, гостей ещё нет.', minutes: 3,
        notes: 'Без кода, 3 минуты. Каждый шаг вернётся в уроке: учебный терминал это подставная зависимость (тема 1), пробный заказ это запрос (тема 2), суши это отказы (тема 3), чистая доска это новый сервер на каждый тест (тема 4). Спросите на шаге 2: «как проверить отказ банка настоящим терминалом?»' },

      // ── Тема 1. Подмена зависимости
      { self: 'Проверьте себя до объяснения: лодки не выдают при ветре сильнее 10 метров в секунду. Сегодня тихо. Как проверить отказ?', type: 'quiz', vote: true, tag: 'как думаете',
        section: 'Подмена зависимости', title: 'Где взять <em>шторм</em>?', lead: 'Прокат лодок спрашивает погоду. Сегодня тихо.', minutes: 2,
        code: 'rent(id: number) {\n  if (this.weather.wind() > 10) {\n    throw new ConflictException("Сильный ветер");\n  }\n  return this.find(id);\n}', question: 'Как проверить отказ сегодня?',
        choices: ['Дождаться ветреного дня', 'Дать сервису подставную погоду', 'Временно поменять 10 на 0', 'Такое не проверить'], correct: 1,
        explain: 'Погоду сервису передаёт Nest. Значит, в тесте можно передать свою, где всегда шторм.', notes: 'Голосование до объяснения. Третий вариант разберите: код поправят для теста и однажды забудут вернуть.' },
      { self: 'Test.createTestingModule собирает маленький модуль для теста. В providers кладут сервис, который проверяем, и подставную зависимость: provide называет настоящий класс, useValue даёт объект вместо него. Это тот же приём, что в уроке NestJS #3.\n\nУ подставного объекта нужны только те методы, которые сервис вызывает.\n\nmodule.get достаёт готовый сервис. Дальше обычный тест, как в первом уроке темы.\n\nС базой так же: вместо PrismaService дают объект с нужными методами.',
        id: 'fake', focus: [[1, 1], [3, 8], [10, 11]], type: 'theory', tag: 'тема 1 из 5', section: 'Подмена зависимости', title: 'Подставная <em>погода</em>',
        lead: 'Сервис настоящий, зависимость подставная.', minutes: 3.5, file: 'src/boats.test.ts',
        code: 'const storm = { wind: () => 15 };\n\nconst module = await Test.createTestingModule({\n  providers: [\n    BoatsService,\n    { provide: WeatherService, useValue: storm },\n  ],\n}).compile();\n\nconst boats = module.get(BoatsService);\nexpect(() => boats.rent(1)).toThrow("Сильный ветер");',
        items: [['storm', 'Объект с нужным методом.', 'mock — подставной объект'], ['provide, useValue', 'Вместо класса наш объект.', 'provider — поставщик'], ['get', 'Достаём сервис, проверяем.', 'testing module — модуль теста']],
        notes: 'Вживую: уберите строку с WeatherService. Nest ответит: «Nest can\'t resolve dependencies of the BoatsService (?)». Знак вопроса стоит на месте зависимости, которую не дали. Спросите: «что ещё в ваших проектах стоит подставить?» Почту, оплату, часы, базу.' },
      { self: 'Попробуйте сами: магазин открыт с 9 до 21 часа. Проверьте, что ночью он закрыт.', type: 'try', tag: 'пропуски', section: 'Подмена зависимости', title: 'Подставьте <em>часы</em>',
        lead: 'Скажите, что вписать вместо ___. Потом откроем решение.', minutes: 2,
        code: [['задача', '// ShopService спрашивает часы:\n// this.clock.hour()\n// в 23 часа isOpen() это false']], file: 'src/shop.test.ts', task: 'Что вписать вместо каждого ___?',
        how: 'const night = { hour: () => ___ };\nconst module = await Test.createTestingModule({\n  providers: [\n    ShopService,\n    { provide: ___, ___: night },\n  ],\n}).compile();\n\nexpect(module.get(ShopService).isOpen()).toBe(false);',
        answer: 'const night = { hour: () => 23 };\nconst module = await Test.createTestingModule({\n  providers: [\n    ShopService,\n    { provide: Clock, useValue: night },\n  ],\n}).compile();\n\nexpect(module.get(ShopService).isOpen()).toBe(false);',
        lines: [['23', 'час, который нужен тесту.'], ['Clock', 'класс, вместо которого подставляем.'], ['useValue', 'объект, который получит сервис.']],
        notes: 'Доп. вопрос: «какие ещё часы проверить?» Границы: 8 и 9, 20 и 21. С настоящими часами ждали бы сутки.' },

      // ── Тема 2. Запрос через supertest
      { self: 'Проверьте себя до объяснения: тест хочет отправить запрос на сервер. Нужно ли сначала включить сервер через npm start?', type: 'quiz', vote: true,
        tag: 'как думаете', section: 'supertest', title: 'Нужен ли <em>npm start</em>?', lead: 'Тест хочет спросить GET /boats.', minutes: 1.5,
        code: 'const module = await Test.createTestingModule({\n  imports: [AppModule],\n}).compile();\n\nconst app = module.createNestApplication();\nawait app.init();', question: 'Что ещё нужно для запроса?', choices: ['npm start в соседнем терминале', 'Свободный порт 3000', 'Открытый браузер', 'Ничего: сервер уже создан в тесте'], correct: 3,
        explain: 'Приложение создано прямо в тесте. Порт ему подберёт supertest, на 3000 никто не смотрит.', notes: 'Голосование до объяснения. Плюс для группы: тесты идут, даже если на 3000 уже работает другой проект.' },
      { self: 'imports: [AppModule] берёт всё приложение целиком: контроллеры, сервисы, guard. createNestApplication делает из него сервер, init включает.\n\nsupertest отправляет запрос. request(app.getHttpServer()) это «спроси этот сервер», дальше метод и адрес. У ответа есть status (код) и body (данные).\n\nТакой тест проверяет всю дорогу запроса: адрес, проверку данных, сервис, ответ.\n\nБез app.init() любой адрес ответит 404.',
        id: 'http', focus: [[1, 3], [4, 5], [7, 11]], type: 'theory', tag: 'тема 2 из 5', section: 'supertest', title: 'Запрос <em>из теста</em>',
        lead: 'Сервер целиком, но без порта и браузера.', minutes: 3, file: 'src/boats.test.ts',
        code: 'const module = await Test.createTestingModule({\n  imports: [AppModule],\n}).compile();\nconst app = module.createNestApplication();\nawait app.init();\n\nconst res = await request(app.getHttpServer())\n  .get("/boats");\n\nexpect(res.status).toBe(200);\nexpect(res.body).toHaveLength(2);',
        items: [['Модуль', 'Приложение целиком.', 'imports — что берём'], ['Сервер', '`init` включает его.', 'init — включить'], ['Запрос', '`status` код, `body` данные.', 'request — запрос']],
        notes: 'Импорт: import request from "supertest". Вживую: сломайте адрес в контроллере, покажите отчёт. Спросите: «чем этот тест отличается от прошлого?» Там один сервис, тут вся дорога. Сервисных тестов пишут много, таких по несколько на адрес.' },
      { self: 'Проверьте себя: ждём код 500, хотя сервер ответит 200. Но перед запросом нет await. Что покажет отчёт?', type: 'quiz', vote: true, tag: 'проверка', section: 'supertest', title: 'Забыли <em>await</em>', lead: 'Сервер отвечает 200, тест ждёт 500.', minutes: 1.5,
        code: 'test("лодки", async () => {\n  request(app.getHttpServer())\n    .get("/boats")\n    .expect(500);\n});', question: 'Что покажет отчёт?', choices: ['Крестик: пришло 200', 'Галочку: ответа не дождались', 'Ошибку: нет await', 'Ничего: тест пропущен'], correct: 1,
        explain: 'Тест закончился раньше, чем пришёл ответ. Проверять стало некому, и он зелёный. Опаснее любого крестика.', notes: 'Голосование. .expect(500) у запроса это короткая проверка кода, в следующей теме она пригодится. Правило: сначала сломайте тест и посмотрите, что он падает.' },

      // ── Тема 3. Отказы
      { self: 'Проверьте себя до объяснения: сервис бросает NotFoundException. Тест спрашивает сервер по сети. Что он увидит?', type: 'quiz', vote: true, tag: 'как думаете', section: 'Коды отказа', title: 'Лодки <em>99 нет</em>', lead: 'Сервис бросает NotFoundException.', minutes: 1.5,
        code: 'const res = await request(app.getHttpServer())\n  .get("/boats/99");', question: 'Что произойдёт в тесте?', choices: ['Запрос бросит ошибку, нужен toThrow', 'Придёт ответ, в status будет 404', 'Придёт 200 и пустой body', 'Тест будет ждать вечно'], correct: 1,
        explain: 'Nest поймал ошибку и превратил её в ответ. По сети приходят только ответы, поэтому проверяем код.', notes: 'Голосование до объяснения. Сравните: в тесте сервиса был toThrow, в тесте по сети код ответа.' },
      { self: 'Чаще всего сервер ломается не на правильных запросах, а на странных. Поэтому отказы проверяют отдельно.\n\n404: такого нет. 400: данные неправильные, например слово вместо номера. 401: нет ключа.\n\nУ запроса есть .expect(код): короткая запись для проверки status. send отправляет данные, set кладёт заголовок.\n\nhttp здесь маленький помощник, чтобы не писать длинное начало каждый раз.',
        id: 'codes', focus: [[1, 1], [3, 4], [6, 9]], type: 'theory', tag: 'тема 3 из 5', section: 'Коды отказа', title: 'Сервер <em>отказывает</em>',
        lead: 'Отказ это тоже ответ, и он должен быть верным.', minutes: 3, file: 'src/boats.test.ts',
        code: 'const http = () => request(app.getHttpServer());\n\nawait http().get("/boats/99").expect(404);\nawait http().get("/boats/парус").expect(400);\n\nconst boat = { name: "Бриз" };\nawait http().post("/boats").send(boat).expect(401);\nawait http().post("/boats").set("x-api-key", "harbor")\n  .send(boat).expect(201);',
        items: [['Помощник', 'Начало запроса.', 'helper — помощник'], ['404 и 400', 'Нет такой, не номер.', 'bad request — плохой запрос'], ['401 и 201', 'Без ключа и с ключом.', 'unauthorized — кто вы?']],
        notes: 'Спросите: «почему проверяем и 401, и 201?» Если guard не пускает никого, один тест на 401 будет зелёным. Вживую: уберите @UseGuards, тест сразу скажет expected 401 "Unauthorized", got 201 "Created".' },
      { self: 'Попробуйте сами: добавьте лодку с ключом и без названия.', type: 'try', tag: 'пропуски', section: 'Коды отказа', title: 'Лодка <em>без названия</em>',
        lead: 'Скажите, что вписать вместо ___. Потом откроем решение.', minutes: 2,
        code: [['задача', '// ключ верный: harbor\n// название пустое\n// сервер отвечает: данные неправильные']], file: 'src/boats.test.ts', task: 'Что вписать вместо каждого ___?',
        how: 'test("лодка без названия", async () => {\n  ___ http().post("/boats")\n    .___("x-api-key", "harbor")\n    .___({ name: "" })\n    .expect(___);\n});',
        answer: 'test("лодка без названия", async () => {\n  await http().post("/boats")\n    .set("x-api-key", "harbor")\n    .send({ name: "" })\n    .expect(400);\n});',
        lines: [['await', 'ждём ответ, иначе тест всегда зелёный.'], ['set', 'заголовок с ключом.'], ['send', 'данные запроса.'], ['400', 'данные неправильные.']],
        notes: 'Доп. вопрос: «а без ключа какой код придёт?» 401: guard стоит раньше проверки данных.' },

      // ── Тема 4. Чистые данные
      { self: 'Проверьте себя до объяснения: один сервер на все тесты. Первый тест добавил лодку. Что скажет второй?', type: 'quiz', vote: true, tag: 'как думаете', section: 'Чистые данные', title: 'Сколько <em>лодок</em>?', lead: 'Сервер один на оба теста, в начале лодок две.', minutes: 2,
        code: 'test("добавили лодку", async () => {\n  await http().post("/boats").set("x-api-key", "harbor")\n    .send({ name: "Бриз" }).expect(201);\n});\n\ntest("лодок две", async () => {\n  const res = await http().get("/boats");\n  expect(res.body).toHaveLength(2);\n});',
        question: 'Что со вторым тестом?', choices: ['Упадёт: лодок уже три', 'Пройдёт: тесты не связаны', 'Упадёт: список пустой', 'Пройдёт, если запустить дважды'], correct: 0,
        explain: 'Первый тест оставил после себя лодку. Поменяете тесты местами, и ответ изменится.', notes: 'Голосование до объяснения. Вспомните доску в кафе: её вытирали после каждой пробы.' },
      { self: 'beforeEach выполняется перед каждым тестом: создаёт новый сервер с новыми данными. afterEach выполняется после каждого: закрывает сервер.\n\nПеременную app объявляют снаружи, чтобы её видели все тесты.\n\nТак каждый тест начинает с одного и того же места, и порядок не важен.\n\nНаши данные лежат в памяти, поэтому новый сервер это новые данные. Если сервер хранит их в базе, нужна отдельная база для тестов, и перед каждым тестом её чистят. Рабочую базу в тестах не трогают никогда.',
        id: 'clean', focus: [[1, 1], [3, 9], [11, 11]], type: 'theory', tag: 'тема 4 из 5', section: 'Чистые данные', title: 'Каждому тесту <em>новый сервер</em>',
        lead: 'Тест не знает, что делали другие.', minutes: 3, file: 'src/boats.test.ts',
        code: 'let app: INestApplication;\n\nbeforeEach(async () => {\n  const module = await Test.createTestingModule({\n    imports: [AppModule],\n  }).compile();\n  app = module.createNestApplication();\n  await app.init();\n});\n\nafterEach(() => app.close());',
        items: [['app снаружи', 'Её видят все тесты.', 'INestApplication — тип сервера'], ['beforeEach', 'Перед каждым тестом.', 'before each — перед каждым'], ['afterEach', 'После каждого.', 'after each — после каждого']],
        notes: 'Вживую: замените beforeEach на beforeAll (один раз на все тесты), второй тест про две лодки упадёт. Если группа хранит данные в PostgreSQL: скажите главное правило, отдельная база для тестов и свой адрес в DATABASE_URL. В этом уроке базы нет.' },
      { self: 'Проверьте себя: в файле один beforeEach и три теста. Сколько раз создаётся сервер?', type: 'quiz', vote: true, tag: 'проверка', section: 'Чистые данные', title: 'Сколько <em>серверов</em>?', lead: 'Один beforeEach, три теста.', minutes: 1,
        code: 'beforeEach(async () => { /* новый сервер */ });\n\ntest("меню", async () => { /* … */ });\ntest("заказ", async () => { /* … */ });\ntest("отказ", async () => { /* … */ });', question: 'Сколько раз создадут сервер?', choices: ['Один', 'Два', 'Три', 'Ни разу'], correct: 2,
        explain: 'each значит «каждый»: по серверу на тест. Сервер в памяти создаётся быстро.', notes: 'Голосование. Кто выбрал «один», путает с beforeAll.' },

      // ── Тема 5. Настройки сервера
      { self: 'Проверьте себя до объяснения: сервер проверяет данные и на пустое имя отвечает 400. Тест получил 201. Почему?', type: 'quiz', vote: true, tag: 'как думаете', section: 'Настройки в тесте', title: 'Почему <em>пришло 201</em>?', lead: 'В браузере на пустое имя приходит 400, в тесте 201.', minutes: 1.5,
        code: '// src/main.ts\nconst app = await NestFactory.create(AppModule);\napp.useGlobalPipes(new ValidationPipe());\nawait app.listen(3000);', question: 'Что случилось в тесте?', choices: ['supertest не умеет отправлять пустое имя', 'ValidationPipe в тестах не работает', 'Тест создал сервер сам, без main.ts', 'Нужен порт 3000'], correct: 2,
        explain: 'Тест берёт AppModule и делает свой сервер. Строка с ValidationPipe осталась в main.ts, её никто не выполнил.', notes: 'Голосование до объяснения. Это самая частая загадка в тестах Nest: «у меня работает, а тест говорит нет».' },
      { self: 'Тест не запускает main.ts. Всё, что там включено (проверка данных, общий фильтр ошибок), в тесте выключено.\n\nРешение: вынести настройки в функцию setupApp и звать её в двух местах, в main.ts и в тесте. Такой файл setup.ts вы уже видели в уроке NestJS #6.\n\nВторой способ вы тоже знаете: APP_PIPE в providers модуля (NestJS #4). Он работает в тесте сам, потому что стоит в AppModule.',
        id: 'setup', focus: [[1, 4], [6, 7], [9, 12]], type: 'theory', tag: 'тема 5 из 5', section: 'Настройки в тесте', title: 'Одни настройки <em>на двоих</em>',
        lead: 'И серверу, и тесту.', minutes: 2.5, file: 'setup.ts, main.ts, тест',
        code: '// src/setup.ts\nexport function setupApp(app: INestApplication) {\n  app.useGlobalPipes(new ValidationPipe());\n}\n\n// src/main.ts, перед listen\nsetupApp(app);\n\n// src/boats.test.ts, в beforeEach\napp = module.createNestApplication();\nsetupApp(app);\nawait app.init();',
        items: [['setup.ts', 'Все настройки в одной функции.', 'setup — настройка'], ['main.ts', 'Зовёт её для людей.', 'bootstrap — запуск'], ['Тест', 'Зовёт её для себя.', 'global pipe — общая проверка']],
        notes: 'Вживую в папке практики: уберите setupApp(app) из beforeEach, тест на 400 получит другой код. Порядок: setupApp до init.' },
      { self: 'Проверьте себя: чего не хватает в этом beforeEach, если тест на плохие данные получает 201?', type: 'try', tag: 'пропуски', section: 'Настройки в тесте', title: 'Чего <em>не хватает</em>?',
        lead: 'Тест ждёт 400, а приходит 201.', minutes: 1.5,
        code: [['отчёт', '// Error: expected 400 "Bad Request",\n//   got 201 "Created"']], file: 'src/boats.test.ts', task: 'Какие две строки вписать вместо ___?',
        how: 'beforeEach(async () => {\n  const module = await Test.createTestingModule({\n    imports: [AppModule],\n  }).compile();\n  app = module.createNestApplication();\n  ___;\n  await ___;\n});',
        answer: 'beforeEach(async () => {\n  const module = await Test.createTestingModule({\n    imports: [AppModule],\n  }).compile();\n  app = module.createNestApplication();\n  setupApp(app);\n  await app.init();\n});',
        lines: [['setupApp(app)', 'включает проверку данных, как в main.ts.'], ['app.init()', 'включает сервер.']],
        notes: 'Доп. вопрос: «что будет без app.init()?» Любой адрес ответит 404.' },
      { self: 'Типичные ошибки. Прочитайте, что хотели и что получилось, и ответьте на вопрос до того, как откроете исправление.', type: 'bugs', tag: 'отладка',
        section: 'Ошибки', title: 'Почему <em>не так</em>?', lead: 'Сервер верный, ошибся тест.', minutes: 3, notes: 'Каждую можно показать вживую в папке практики.' },
      { type: 'type', project: 'Автомат с мороженым', tag: 'проект урока', section: 'Практика', title: 'Автомат <em>с мороженым</em>', lead: 'Устройте ему жару, подсуньте банан и заберите последнюю фисташку.', minutes: 18,
        self: 'Сам автомат уже готов, вы пишете к нему тесты.\n\nВ скачанном проекте автомат включает npm start, а тесты запускает npx vitest run.',
        notes: 'Каждый шаг начинайте со слов «что делает» и «зачем», потом «Старт»: печатают все вместе, на доске видно ход каждого. Ждать всех не нужно: кто не успел, у того шаг допишется сам.\n\nПосле шага 1 спросите: «где морозилка?» Её подменили. После шага 5: «почему во втором тесте фисташка снова есть?» Новый сервер, новые запасы.' },
      { self: 'В классе эту практику каждый делает сам, шаг за шагом, а преподаватель помогает. Сделайте так же.\n\nСкачайте ZIP и распакуйте. Нужен Node.js 22.12 или 24: node -v покажет версию. Один раз npm install, потом npx vitest: он останется включённым. Сервер отдельно включать не нужно.',
        type: 'practice', practice: 'joint', tag: 'каждый сам', section: 'Практика', title: 'Практика: <em>билеты в кинотеатр</em>',
        lead: 'Нужен Node.js 22.12 или 24: проверьте node -v. В классе шаги 1, 2 и 3, остальное доделайте дома.', minutes: 20,
        notes: 'Каждый делает сам по шагам ТЗ, вы ходите по классу. В шаге 2 тест найдёт настоящую ошибку сервиса: банк отказал, а место пропало. Правим сервис, а не тест. Сценарий: teacher/JOINT-GUIDE.md.' },
      { self: 'Проверьте себя по пунктам на слайде. Получится сделать каждый без подсказки? Если не уверены, нажмите «К слайду» и вернитесь к теме.\n\nДальше самостоятельная работа. Домашнее задание ждёт в кабинете.',
        type: 'end', section: 'Итог', minutes: 3, notes: 'Откройте пункты по одному: группа говорит своими словами, вы открываете главное.' },
      { self: 'Весь урок на одном экране. Если какая-то строка непонятна, вернитесь к слайду с этой темой (кнопка «Все слайды»).',
        type: 'summary', part: 'concepts', tag: 'шпаргалка', section: 'Итог', title: 'Весь урок <em>на одном экране</em>',
        lead: 'Весь урок одной страницей: откройте кнопкой ниже или сохраните в PDF.', minutes: 1, notes: 'Не читайте: покажите и скажите, что она есть в архиве (SUMMARY.md).' },
      { self: 'Дополнительное задание: офис выбирает имя коту, голосуют до 18 часов. В коде ошибка на границе. Найдите её, не дожидаясь вечера.',
        type: 'practice', practice: 'solo', tag: 'по желанию', section: 'Практика', title: 'Дополнительно: <em>имя для кота</em>',
        lead: 'Голосуют до 18 часов, а в коде ошибка. Подставьте часы и найдите её сейчас.', minutes: 10,
        notes: 'Для тех, кто сделал практику раньше. В шаге 3 новое: overrideProvider подставляет зависимость целому приложению. Без него тест вечером упал бы сам по себе.' },
    ],

    bugs: [
      { title: 'Зависимость не дали', problem: '«Nest can\'t resolve dependencies of the BoatsService (?)».', ask: 'Чего нет в providers?', bad: 'Test.createTestingModule({\n  providers: [BoatsService],\n})', good: 'Test.createTestingModule({\n  providers: [\n    BoatsService,\n    { provide: WeatherService, useValue: storm },\n  ],\n})', why: 'Сервис просит погоду в конструкторе. Знак вопроса стоит на её месте.' },
      { title: 'Запрос без await', problem: 'Сервер отвечает 404, тест ждёт 200, а в отчёте галочка.', ask: 'Дождался ли тест ответа?', bad: 'test("лодка 99", async () => {\n  http().get("/boats/99").expect(200);\n});', good: 'test("лодка 99", async () => {\n  await http().get("/boats/99").expect(200);\n});', why: 'Без await тест кончается раньше ответа. С await он честно упадёт.' },
      { title: 'Везде 404', problem: 'Адрес верный, а сервер на всё отвечает 404.', ask: 'Включили ли сервер?', bad: 'app = module.createNestApplication();\nsetupApp(app);', good: 'app = module.createNestApplication();\nsetupApp(app);\nawait app.init();', why: 'init подключает контроллеры. Без него у сервера нет ни одного адреса.' },
      { title: 'Плохие данные прошли', problem: 'expected 400 "Bad Request", got 201 "Created"', ask: 'Кто в тесте включает ValidationPipe?', bad: 'app = module.createNestApplication();\nawait app.init();', good: 'app = module.createNestApplication();\nsetupApp(app);\nawait app.init();', why: 'main.ts в тесте не работает. Общие настройки зовём сами.' },
      { title: 'Тесты мешают друг другу', problem: 'По одному тесты проходят, вместе падают.', ask: 'Сколько серверов создано?', bad: 'beforeAll(async () => {\n  // один сервер на все тесты\n});', good: 'beforeEach(async () => {\n  // новый сервер каждому тесту\n});', why: 'Данные одного теста достались другому. Новый сервер начинает с нуля.' },
      { title: 'Тесты из папки dist', problem: 'После npm start: «Vitest cannot be imported in a CommonJS module using require()».', ask: 'Какие файлы нашёл Vitest?', bad: '// vitest.config.mts\ntest: {},', good: '// vitest.config.mts\ntest: {\n  include: ["src/**/*.test.ts"],\n},', why: 'npm start кладёт в dist копии всех файлов, и тестов тоже. Берём только src.' },
    ],

    practice: {
      joint: {
        title: 'Билеты в кинотеатр', files: 'src/TASK.ts',
        flow: ['Скачайте задание и откройте папку в <b>VS Code</b>', 'В терминале один раз <b>npm install</b>, потом <b>npx vitest</b>: он останется включённым', 'Шаг ТЗ → тест → <b>Ctrl+S</b> → сверьте с «Проверкой»'],
        tasks: [
          ['Билет куплен', 'подставной банк', '1 passed'],
          ['Отказ банка', 'тест найдёт ошибку', '2 passed'],
          ['Места', 'beforeEach, GET', '3 passed'],
          ['Отказы', '404 и 400', '5 passed'],
          ['Один билет', '201, потом 409', '7 passed'],
        ],
      },
      solo: {
        title: 'Имя для кота', files: 'src/TASK.ts',
        flow: ['Скачайте задание и откройте папку в <b>VS Code</b>', 'В терминале один раз <b>npm install</b>, потом <b>npx vitest</b>', 'Тест → крестик → правите сервис → галочка'],
        tasks: [
          ['Полдень', 'useValue', '1 passed'],
          ['18 часов', 'ошибка на границе', '2 passed'],
          ['По сети', 'overrideProvider', '4 passed'],
          ['Кто впереди', 'сначала тест', '5 passed'],
        ],
      },
    },

    glossary: [
      ['Тест сервера', 'server test', '«сервер тест»', 'GET /boats отвечает 200'],
      ['Подставная зависимость', 'mock', '«мок»', '{ wind: () => 15 }'],
      ['Модуль для теста', 'testing module', '«тестинг модуль»', 'Test.createTestingModule({ … })'],
      ['Вместо класса этот объект', 'use value', '«юз вэлью»', '{ provide: Clock, useValue: night }'],
      ['Подставить целому приложению', 'override', '«оверрайд»', '.overrideProvider(Clock).useValue(night)'],
      ['Запросы из теста', 'supertest', '«супертест»', 'request(app.getHttpServer())'],
      ['Включить сервер', 'init', '«инит»', 'await app.init()'],
      ['Перед каждым тестом', 'before each', '«бифо ич»', 'beforeEach(async () => { … })'],
      ['После каждого теста', 'after each', '«афтер ич»', 'afterEach(() => app.close())'],
      ['Плохие данные', 'bad request', '«бэд реквест»', '400'],
      ['Нет ключа', 'unauthorized', '«анавторайзд»', '401'],
      ['Не нашли', 'not found', '«нот фаунд»', '404'],
    ],

    summary: [
      ['Сервис', 'createTestingModule', ['В `providers` сервис и подставная зависимость.', '`{ provide: Clock, useValue: night }`.', '`module.get(ShopService)` достаёт сервис.']],
      ['Сервер', 'createNestApplication', ['`imports: [AppModule]` берёт всё приложение.', '`setupApp(app)`, потом `await app.init()`.', 'Порт и `npm start` не нужны.']],
      ['Запрос', 'supertest', ['`await request(app.getHttpServer()).get("/boats")`.', 'Данные: `.send({ name: "Бриз" })`.', 'Ключ: `.set("x-api-key", "harbor")`.']],
      ['Ответ', 'status, body', ['`.expect(404)` проверяет код.', '`res.status`, `res.body`.', 'Отказы проверяем отдельно: 400, 401, 404.']],
      ['Чистые данные', 'beforeEach', ['`beforeEach`: новый сервер.', '`afterEach(() => app.close())`.', 'Порядок тестов не важен.']],
      ['Подмена в приложении', 'overrideProvider', ['`.overrideProvider(Clock)`', '`.useValue(night).compile()`', 'Остальное приложение настоящее.']],
    ],
    exceptions: [
      'Запрос без await: тест зелёный, что бы ни ответил сервер.',
      'Без app.init() любой адрес отвечает 404.',
      'main.ts в тесте не выполняется: общие проверки включает setupApp(app).',
      'APP_PIPE и APP_GUARD в AppModule работают и в тесте.',
      'В тесте сервиса отказ ловит toThrow, в тесте по сети смотрят код ответа.',
      'У подставного объекта нужны только те методы, которые сервис вызывает.',
      'Vitest должен смотреть только в src: в dist лежат копии после npm start.',
      'В старых статьях для Nest и Vitest просят плагин unplugin-swc. С Vitest 5 и Vite 8 он не нужен: настройки берутся из tsconfig.json.',
      'Если данные в базе: для тестов нужна отдельная база. Рабочую не трогать.',
    ],
  };
})();
