/* NestJS #4. DTO, валидация и Swagger
   Переделан 27.11 ночью по образцу TypeScript #1 и порядку слайдов docs/STANDARD.md §2.6.0: цели и главное для итога, две разминки
   голосованием, «без кода» шаблоном движка (бланк с правилами), у каждой темы вопрос до объяснения и действие после.
   Свой вид «ворота ValidationPipe» оставлен; правила вошли в тему DTO, строка запроса в тему ValidationPipe, вложенные списки
   в тему «DTO из DTO». Задания практики и домашнее задание прежние. */
(() => {
  const CODE = 'export class CreateProductDto {\n  @IsString() @Length(2, 40)\n  title: string;\n\n  @IsInt() @Min(1)\n  price: number;\n\n  @IsEnum(Category)\n  category: Category;\n\n  @IsOptional() @IsInt() @Min(0)\n  stock?: number;\n}\n// AppModule → APP_PIPE:\nnew ValidationPipe({ whitelist: true,\n  forbidNonWhitelisted: true, transform: true })';
  // stages: [превращение, лишние поля, проверки] — 1 ✓, 0 ✗, null — не дошли
  const V = [
    { body: '{ "title": "Вафли", "price": 95, "category": "snacks" }', line: [1, 2, 5, 8], stages: [1, 1, 1], res: '201 · контроллер получил CreateProductDto', say: 'Тело запроса прошло все ворота. В контроллер пришёл объект класса CreateProductDto — проверенный.', term: 'DTO — data transfer object' },
    { body: '{ "title": "В", "price": 95, "category": "snacks" }', line: [2], stages: [1, 1, 0], err: true, res: '400 · title: от 2 до 40 символов', say: '@Length не пропустил одну букву. Метод контроллера даже не вызывался.', term: 'validation error' },
    { body: '{ "title": "Сок", "price": "90", "category": "drinks" }', line: [5], stages: [1, 1, 0], err: true, res: '400 · price: целое число', say: '"90" в кавычках — строка. @IsInt проверяет тип: число в кавычках не число.', term: 'type check' },
    { body: '{ "title": "Сок", "price": -5, "category": "drinks" }', line: [5], stages: [1, 1, 0], err: true, res: '400 · price: больше 0', say: 'Число есть, но правило @Min(1) не выполнено.', term: 'constraint' },
    { body: '{ "title": "Мяч", "price": 300, "category": "toys" }', line: [8], stages: [1, 1, 0], err: true, res: '400 · category: drinks, snacks или desserts', say: '@IsEnum пускает только значения из списка.', term: 'enum' },
    { body: '{ "title": "Сок", "price": 90, "category": "drinks" }', line: [11], stages: [1, 1, 1], res: '201 · stock не прислали — и это нормально', say: '@IsOptional: поля нет — остальные проверки этого поля пропускаются.', term: 'optional' },
    { body: '{ "title": "Сок", "price": 90, "category": "drinks", "admin": true }', line: [15, 16], stages: [1, 0, null], err: true, res: '400 · property admin should not exist', say: 'Поля admin нет в DTO. forbidNonWhitelisted — ответить 400, чтобы клиент узнал об ошибке.', term: 'forbidNonWhitelisted' },
    { body: '{ "title": "Сок", "price": 90, "category": "drinks", "admin": true }', line: [15], stages: [1, 1, 1], res: '201 · admin тихо отрезан', say: 'Только whitelist: лишнее поле молча выбрасывается. В объект оно не попадёт — сервис его не увидит.', term: 'whitelist' },
  ];
  const STAGES = ['JSON → объект DTO', 'лишние поля', 'проверки полей'];

  window.LESSON = {
    track: 'nest', n: 4, title: 'DTO, валидация и Swagger', standard: 2,
    methods: ['ValidationPipe', 'APP_PIPE', 'IsString', 'IsInt', 'IsEnum', 'IsEmail', 'IsOptional', 'Length', 'Min', 'Max', 'Matches', 'ValidateNested', 'ValidateIf', 'Type', 'PartialType', 'OmitType', 'ApiProperty', 'ApiTags', 'DocumentBuilder', 'SwaggerModule'],
    materials: {
      joint: { title: 'Практика: склад с DTO', files: ['src/TASK.ts', 'src/products/products.module.ts', 'src/products/products.service.ts', 'src/swagger.ts', 'src/check.ts', 'package.json'] },
      solo: { title: 'Дополнительно: регистрация', files: ['src/TASK.ts', 'src/users/users.module.ts', 'src/swagger.ts', 'src/check.ts', 'package.json'] },
      homework: { title: 'Домашнее задание: DTO заказа', files: ['src/TASK.ts', 'src/orders/orders.module.ts', 'src/swagger.ts', 'src/check.ts', 'package.json'] },
    },
    platform: {
      homework: `«DTO заказа»

Проверка заказа через DTO: покупатель, телефон в формате +996, способ доставки, адрес только для курьера (ValidateIf), список позиций с проверкой каждой (ValidateNested + Type), запрет лишних полей, DTO статуса и фильтра, документация Swagger. Логика заказов уже готова — пишем только DTO и подключение проверки.

Как делать:
1. Скачайте homework.zip и распакуйте. Откройте папку в VS Code.
2. В терминале один раз: npm install
3. Запуск: npm start — http://localhost:3000, документация — http://localhost:3000/docs
4. Проверка: npm run check:api — сравните строки с «Проверка:» в src/TASK.ts.
5. Проверка типов: npm run check — 0 ошибок.

Что нужно сделать (6 шагов):
• CreateOrderDto и ValidationPipe через APP_PIPE;
• address через ValidateIf;
• OrderItemDto: ValidateNested + Type;
• UpdateStatusDto и OrdersQueryDto;
• Swagger: заголовок, @ApiTags, @ApiProperty.

В конце TASK.ts письменно ответьте на 3 вопроса.
Если что-то забыли — презентация урока или шпаргалка SUMMARY.md в архиве.`,
    },

    cover: {
      goals: [
        // третье значение — главное по теме одной строкой: его учитель открывает в итоге урока (docs/STANDARD.md §2.6.3)
        ['Описать форму данных классом DTO', 'dto', 'Класс с декораторами class-validator: правило на каждое поле'],
        ['Включить проверку для всех запросов', 'pipe', '`ValidationPipe`: whitelist отрезает лишнее, transform превращает'],
        ['Собрать DTO из другого DTO', 'mapped', '`PartialType` для PATCH, `PickType`, `ValidateNested` для списков'],
        ['Получить документацию API через Swagger', 'swagger', 'Страница /docs с формами «Try it out», поля по @ApiProperty'],
      ],
    },
    end: {
      next: 'NestJS #5: жизненный цикл запроса: guards, interceptors, filters.',
    },

    // «Без кода» (шаблон движка scene): бланк без правил принимает что угодно, с правилами только нужное; DTO так же
    scene: { main: { steps: [{ art: 'form', title: 'БЛАНК ТОВАРА', rows: [['Название', 'Сок'], ['Цена', 'дорого'], ['Админ', 'да']], edit: 2, label: 'Без правил', say: 'Бланк без правил принимает что угодно: цену словом и даже лишнее поле «админ».' }, { art: 'form', title: 'БЛАНК ТОВАРА', rows: [['Название', 'Сок'], ['Цена', '120']], label: 'С правилами', say: 'У бланка с правилами у каждого поля своё требование. Лишних полей в нём просто нет.' }, { art: 'editor', label: 'NestJS', ok: true, lines: ['@IsInt() @Min(1)', 'price: number;'], bad: [2, 0, 5], tip: 'правило поля', say: 'DTO это такой бланк: класс с правилом на каждое поле. ValidationPipe проверяет его на входе.' }], sum: 'DTO описывает поля и правила, а лишнее отрезается на входе.', term: 'DTO — объект передачи данных' } },

    views: {
      // Ворота ValidationPipe: что пришло и где остановилось
      pipe(s, st, h) {
        const i = Math.max(0, Math.min(st.step || 0, V.length - 1)), t = V[i];
        const stages = STAGES.map((name, k) => {
          const v = t.stages[k];
          return '<span class="' + (v === 0 ? 'bad' : v === null ? 'skip' : 'ok') + '">' + (v === 1 ? '✓ ' : v === 0 ? '✗ ' : '— ') + h.esc(name) + '</span>';
        }).join('<i>→</i>');
        return '<div class="pair ns-pair"><div class="pane left"><div class="pane-heading"><span>create-product.dto.ts</span><span>ШАГ ' + (i + 1) + ' / ' + V.length + '</span></div>' + h.codeWindow(CODE, { active: t.line, caption: 'create-product.dto.ts' }) + h.stepButtons(i, V.length) + '</div>'
          + '<div class="pane right"><div class="cr-req"><span class="caps">тело</span><b>' + h.esc(t.body) + '</b></div>'
          + '<div class="mem-step">' + h.rich(t.say) + h.term(t.term) + '</div>'
          + '<div class="vp-gate"><span class="caps">ValidationPipe</span><div class="ns-flow vp-flow">' + stages + '</div></div>'
          + '<div class="ns-res' + (t.err ? ' err' : '') + '"><span class="caps">ответ</span><b>' + h.esc(t.res) + '</b></div></div></div>';
      },
    },

    slides: [
      { self: 'Тема урока: проверка данных в Nest. Форма данных классом DTO, проверка для всех запросов, DTO из другого DTO и документация API.\n\nНа обложке четыре умения: в конце урока проверьте по ним себя.',
        type: 'cover', section: 'Начало', minutes: 1, notes: 'Прочитайте вслух четыре пункта. В Node #5 проверяли схемой zod. В Nest то же делают классы DTO.' },
      { self: 'Разминка по урокам Node #5 и NestJS #2: ручная проверка ловит только пустые поля. Цена словом и лишнее поле admin прошли.\n\nСегодня проверку берёт на себя DTO.',
        type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Ручная <em>проверка</em>', lead: 'Проверка только на пустоту.', minutes: 2,
        code: 'create(body) {\n  if (!body.title || !body.price)\n    throw new BadRequestException("Нужны поля");\n  this.products.push({ id, ...body });\n}\n// POST { "title": "Сок", "price": "дорого", "admin": true }',
        question: 'Что произойдёт?', choices: ['400: цена не число', 'Сохранится вместе с «дорого» и admin', '500', '404'], correct: 1,
        explain: '"дорого" непустое, проверка пройдена. А ...body сохранит и лишнее поле admin. Нужны правила типов и отрезание лишнего.', notes: 'Голосование.' },
      { self: 'Разминка по уроку Node #5: safeParse не бросает, а возвращает success и ошибку со списком полей.\n\nСегодня то же делает ValidationPipe, только по классу DTO.',
        type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>zod</em>', lead: 'Урок Node #5: проверка схемой.', minutes: 2,
        code: 'DrinkSchema.safeParse({ title: 42 });', question: 'Что вернёт safeParse?',
        choices: ['{ success: false, error }', 'Бросит исключение', 'null', 'Исправленные данные'], correct: 0,
        explain: 'Плохие данные дают success: false и список ошибок по полям. В Nest ошибки DTO тоже приходят списком по полям.', notes: 'Голосование.' },
      { self: 'DTO похож на бланк с правилами: у каждого поля своё требование, а лишних полей нет.\n\nВ Nest DTO это класс с правилом на каждое поле, а ValidationPipe проверяет его на входе.\n\nЛистайте шаги кнопкой «Следующий шаг».',
        type: 'scene', demo: 'main', id: 'life', tag: 'без кода', section: 'Идея', title: 'DTO: <em>бланк с правилами</em>', lead: 'Поля и требования к ним.',
        minutes: 2, notes: 'Без кода. Спросите: «почему в анкете поле «телефон» с маской?» Чтобы не написали что попало.' },
      { self: 'DTO это класс, который описывает форму входящих данных. На каждое поле декоратор-правило: @IsString, @IsInt, @Min, @Length, @IsEmail.\n\nДекораторам нужен класс: type исчезает при сборке. В тексте ошибки $property заменится на имя поля.\n\n@IsOptional: поля может не быть, и тогда его не проверяют.',
        id: 'dto', focus: [[1, 4], [6, 8], [10, 11]], type: 'theory', tag: 'тема 1 из 4', section: 'DTO', title: 'DTO: <em>форма данных</em>',
        lead: 'Класс с правилом на каждое поле.', minutes: 3, file: 'create-product.dto.ts',
        code: 'export class CreateProductDto {\n  @IsString({ message: "$property: строка" })\n  @Length(2, 40, { message: "$property: от 2 до 40" })\n  title: string;\n\n  @IsInt({ message: "$property: целое число" })\n  @Min(1, { message: "$property: больше 0" })\n  price: number;\n\n  @IsOptional() @IsEmail()\n  email?: string;\n}\n// контроллер\n@Post() create(@Body() dto: CreateProductDto) {}',
        items: [['Класс, а не type', 'Декораторам нужен класс: type исчезает при сборке.', 'class — класс'], ['Правило поля', '@IsInt, @Min, @Length: что проверить.', 'class-validator — правила'], ['Необязательное', '@IsOptional: нет поля, нет проверки.', 'optional — необязательное']],
        notes: 'Декораторы импортируют из class-validator. Ещё частые: @IsEnum, @Matches, @IsArray.' },
      { self: 'Проверьте себя: почему DTO пишут классом, а не через type?', type: 'quiz', vote: true, tag: 'проверка', section: 'DTO',
        title: 'Класс <em>или type</em>?', lead: 'Форма DTO.', minutes: 2, question: 'Почему DTO это класс?',
        choices: ['Декораторам нужен класс: type исчезает при сборке', 'Так короче', 'Nest не знает type', 'Без разницы'], correct: 0,
        explain: 'type существует только для TypeScript и после сборки пропадает. Класс остаётся в JavaScript, и правила на нём работают при запуске.',
        notes: 'Голосование.' },
      { self: 'Проверьте себя до объяснения: DTO описан, а ValidationPipe не включён. Что будет с неверными данными?', type: 'quiz', vote: true,
        tag: 'как думаете', section: 'ValidationPipe', title: 'DTO <em>без pipe</em>', lead: 'Правила есть, проверки нет.', minutes: 2,
        question: 'Что будет с неверными данными?', choices: ['Пройдут: проверку никто не запустил', 'Ответ 400', 'Ответ 500', 'Nest включит проверку сам'],
        correct: 0, explain: 'Декораторы только описывают правила. Проверяет их ValidationPipe: без него данные пройдут как есть.',
        notes: 'Голосование до объяснения.' },
      { self: 'ValidationPipe включают для всех запросов через токен APP_PIPE из NestJS #3.\n\nwhitelist отрезает поля без декораторов, forbidNonWhitelisted вместо этого отвечает 400.\n\ntransform превращает JSON в объект класса, а строки из адреса в числа по @Type: так работает и DTO для строки запроса.',
        id: 'pipe', focus: [[4, 5], [7, 8], [9, 9]], type: 'theory', tag: 'тема 2 из 4', section: 'ValidationPipe', title: 'Включить <em>для всех</em>',
        lead: 'Одна настройка на всё приложение.', minutes: 3, file: 'app.module.ts',
        code: 'import { APP_PIPE } from "@nestjs/core";\n\n@Module({\n  providers: [{\n    provide: APP_PIPE,\n    useValue: new ValidationPipe({\n      whitelist: true,              // отрезать лишние поля\n      forbidNonWhitelisted: true,   // …или ответить 400\n      transform: true,              // JSON → объект класса\n    }),\n  }],\n})\nexport class AppModule {}\n// или: app.useGlobalPipes(new ValidationPipe(…))',
        items: [['APP_PIPE', 'Токен из NestJS #3: pipe для всех запросов.', 'global pipe — общий pipe'], ['whitelist', 'Поля без декораторов выбрасываются.', 'whitelist — белый список'], ['transform', 'Строки из адреса в числа по @Type.', 'transform — превращение']],
        notes: 'DTO строки запроса: @Query() query: ListQueryDto, поля с @Type(() => Number) и значением по умолчанию.' },
      { self: 'Пройдите по шагам ворота ValidationPipe: JSON становится объектом DTO, лишние поля отрезаются, правила проверяются. Смотрите, где запрос остановится с ошибкой 400.', type: 'pipe', tag: 'ворота', section: 'ValidationPipe', title: 'Ворота <em>ValidationPipe</em>', lead: 'Нажимайте «Следующий шаг»: что пришло и где остановилось.', minutes: 3, steps: V.length, notes: 'Главное: до контроллера доходят только проверенные данные. Ошибка — 400 со списком.' },
      { self: 'Проверьте себя: в DTO только name, whitelist включён. Пришло ещё и role: admin. Что сохранится?', type: 'quiz', vote: true, tag: 'проверка',
        section: 'ValidationPipe', title: 'Что <em>пройдёт</em>?', lead: 'Лишнее поле role.', minutes: 2,
        code: 'class CreateUserDto {\n  @IsString() name: string;\n}\n\n// POST /users { "name": "Айпери", "role": "admin" }\n// сервис: this.users.push(dto)',
        question: 'Что сохранится?', choices: ['{ name: "Айпери" }', '{ name: "Айпери", role: "admin" }', 'Ничего, 400', 'Ошибка 500'], correct: 0,
        explain: 'whitelist отрезал role: у него нет декоратора. С forbidNonWhitelisted был бы ответ 400.', notes: 'Голосование.' },
      { self: 'Проверьте себя до объяснения: для PATCH нужен тот же DTO, только все поля необязательные. Копировать класс?', type: 'quiz', vote: true,
        tag: 'как думаете', section: 'DTO из DTO', title: 'DTO <em>для PATCH</em>', lead: 'Те же поля, но необязательные.', minutes: 2,
        question: 'Как сделать DTO для PATCH?', choices: ['PartialType(CreateProductDto)', 'Скопировать класс и добавить ?', 'Сделать type', 'Обойтись без DTO'],
        correct: 0, explain: 'Копия разойдётся с оригиналом при первой правке. PartialType берёт те же поля и правила и делает их необязательными.',
        notes: 'Голосование до объяснения.' },
      { self: 'DTO собирают из других DTO. PartialType делает все поля необязательными, правила те же: это DTO для PATCH. PickType берёт только нужные поля, OmitType убирает лишние.\n\nСписок внутри DTO проверяют поэлементно: ValidateNested с each, а @Type говорит, какой класс внутри. Без @Type элементы не проверятся.',
        id: 'mapped', focus: [[1, 3], [4, 6], [8, 14]], type: 'theory', tag: 'тема 3 из 4', section: 'DTO из DTO', title: 'DTO <em>из DTO</em>',
        lead: 'Не копировать, а собирать.', minutes: 3, file: 'order.dto.ts',
        code: '// PATCH: все поля необязательные, правила те же\nclass UpdateProductDto\n  extends PartialType(CreateProductDto) {}\n// вход: только email и password\nclass LoginDto\n  extends PickType(RegisterDto, ["email", "password"]) {}\n\n// список внутри: проверить каждый элемент\nclass CreateOrderDto {\n  @IsArray() @ArrayMinSize(1)\n  @ValidateNested({ each: true })\n  @Type(() => OrderItemDto)   // какой класс внутри\n  items: OrderItemDto[];\n}',
        items: [['PartialType', 'Все поля необязательные, правила те же.', 'PartialType — частичный'], ['PickType · OmitType', 'Взять нужные поля или убрать лишние.', 'mapped types — производные типы'], ['ValidateNested', 'Проверить каждый элемент, @Type говорит класс.', 'nested validation — вложенная проверка']],
        notes: 'ValidateIf проверяет поле только при условии: адрес нужен лишь при доставке курьером.' },
      { self: 'Попробуйте сами: DTO для PATCH и проверка списка позиций заказа.', type: 'try', tag: 'пропуски', section: 'DTO из DTO',
        title: 'Соберите <em>DTO</em>', lead: 'Скажите, что вписать вместо ___. Потом откроем решение.', minutes: 2,
        code: [['задача', '// UpdateTaskDto: поля CreateTaskDto,\n//   но все необязательные\n// в заказе список OrderItemDto:\n//   проверить каждый элемент']],
        file: 'dto.ts', task: 'Что вписать вместо каждого ___?',
        how: 'class UpdateTaskDto extends ___(CreateTaskDto) {}\n\n@ValidateNested({ each: true })\n@Type(() => ___)\nitems: OrderItemDto[];',
        answer: 'class UpdateTaskDto extends PartialType(CreateTaskDto) {}\n\n@ValidateNested({ each: true })\n@Type(() => OrderItemDto)\nitems: OrderItemDto[];',
        lines: [['PartialType', 'все поля необязательные.'], ['@Type(() => OrderItemDto)', 'какой класс внутри списка.']],
        notes: 'Доп. вопрос: «а без @Type?» Элементы останутся простыми объектами, и правила не сработают.' },
      { self: 'Проверьте себя до объяснения: фронтенду нужен список всех маршрутов и полей. Писать документ руками?', type: 'quiz', vote: true,
        tag: 'как думаете', section: 'Swagger', title: 'Документ <em>для фронтенда</em>', lead: 'Все маршруты и поля.', minutes: 2,
        question: 'Как сделать документацию API?', choices: ['Swagger соберёт её из кода', 'Написать в Word', 'Скопировать код в чат', 'Не нужна'], correct: 0,
        explain: 'Маршруты и DTO уже описаны в коде. Swagger читает их и строит страницу, которая не отстаёт от кода.', notes: 'Голосование до объяснения.' },
      { self: 'Swagger строит документацию из кода. В main.ts её подключают один раз, и на странице /docs видны все маршруты с формами «Try it out».\n\n@ApiTags группирует маршруты, @ApiProperty добавляет к полю DTO пример и тип.\n\nТо же в формате OpenAPI лежит на /docs-json: фронтенд может по нему собрать клиент.',
        id: 'swagger', focus: [[2, 5], [8, 9], [11, 12]], type: 'theory', tag: 'тема 4 из 4', section: 'Swagger', title: 'Документация <em>сама</em>',
        lead: 'Страница /docs из кода.', minutes: 2, file: 'main.ts',
        code: '// swagger.ts: вызываем в main.ts\nconst config = new DocumentBuilder()\n  .setTitle("Склад API").setVersion("1.0").build();\nconst document = SwaggerModule.createDocument(app, config);\nSwaggerModule.setup("docs", app, document);\n\n// контроллер и DTO\n@ApiTags("products")\n@Controller("products") …\n\n@ApiProperty({ example: "Вафли" }) title: string;\n@ApiPropertyOptional() stock?: number;',
        items: [['/docs', 'Страница с формами «Try it out».', 'Swagger UI — страница документации'], ['@ApiTags', 'Группы маршрутов на странице.', 'tags — группы'], ['@ApiProperty', 'Пример и тип поля в документации.', 'OpenAPI — описание API']],
        notes: 'Покажите /docs вживую: Try it out, отправьте POST с ошибкой и посмотрите 400.' },
      { self: 'Проверьте себя: Swagger подключён через setup("docs", …). Где открыть документацию?', type: 'quiz', vote: true, tag: 'проверка',
        section: 'Swagger', title: 'Где <em>документация</em>?', lead: 'setup("docs", app, document)', minutes: 2, question: 'Где открыть документацию?',
        choices: ['http://localhost:3000/docs', 'В README', 'В swagger.ts', 'Только в Postman'], correct: 0,
        explain: 'Первый аргумент setup это путь страницы. На /docs-json то же в формате OpenAPI.', notes: 'Голосование.' },
      { self: 'Типичные ошибки. Прочитайте, что хотели и что получилось, и ответьте на вопрос до того, как откроете исправление.', type: 'bugs', tag: 'отладка',
        section: 'Ошибки', title: 'Почему <em>не так</em>?', lead: 'Сначала читаем ошибку 400 по полям.', minutes: 3,
        notes: 'Каждый раз спрашивайте: «ValidationPipe включён? у поля есть декоратор?»' },
      { type: 'type', tag: 'на время', section: 'Практика', title: 'Печатаем <em>код</em>', lead: 'Код из тем урока: наберите его сами и сравните с прошлым разом.', minutes: 5, self: "Нажмите на код и печатайте прямо по нему, пока идёт время. Ещё не набранное — бледное, набранное верно — ярким цветом, ошибка — красным. Раскладка — английская. Отступы в начале строк можно не ставить. Результат — знаков в минуту: в следующий раз сравните с собой.", notes: 'Выберите время на код (− и +) и нажмите «Старт» — у всех пойдёт время; самим печатать не нужно. Под кодом видно, кто сколько набрал. «Закончить» — остановить раньше, «Следующий код» — дальше. Цель — привычка печатать код быстро, а не соревнование: результат каждый видит только свой.' },
      { self: 'В классе эту практику каждый делает сам, шаг за шагом, а преподаватель помогает. Сделайте так же.\n\nСкачайте ZIP, распакуйте и откройте папку в VS Code. В терминале: npm install (один раз), потом npm run start:dev. Во втором терминале npm run check:api.',
        type: 'practice', practice: 'joint', tag: 'каждый сам', section: 'Практика', title: 'Практика: <em>склад с DTO</em>',
        lead: 'CreateDto, ValidationPipe, whitelist, PartialType, DTO строки запроса, Swagger.', minutes: 35, notes: 'Каждый делает сам по шагам ТЗ, вы ходите по классу и помогаете; где многие застряли, покажите шаг на экране. Сценарий: teacher/JOINT-GUIDE.md.' },
      { self: 'Проверьте себя: это те же пункты, что были на обложке. Получится сделать каждый без подсказки? Если не уверены, нажмите «К слайду» и вернитесь к теме.\n\nПотом пройдите тест урока. Дальше самостоятельная работа и домашнее задание.',
        type: 'end', section: 'Итог', minutes: 3, notes: 'Откройте пункты по одному: группа говорит своими словами, вы открываете главное. Потом тест урока.' },
      { self: 'Весь урок на одном экране. Если какая-то строка непонятна, вернитесь к слайду с этой темой (кнопка «Слайды» внизу справа или клавиша G).',
        type: 'summary', part: 'concepts', tag: 'шпаргалка', section: 'Итог', title: 'Весь урок <em>на одном экране</em>',
        lead: 'Сфотографируйте или скачайте: она есть в архиве.', minutes: 1, notes: 'Не читайте: покажите и скажите, что она есть в архиве (SUMMARY.md).' },
      { self: 'Дополнительное задание: регистрация. Email, пароль с цифрой, ответ 409 на занятый email, профиль через OmitType и пароль в ответе не отдаём.\n\nПосле каждого шага проверяйте в /docs. В конце npm run check:api.',
        type: 'practice', practice: 'solo', tag: 'по желанию', section: 'Практика', title: 'Дополнительно: <em>регистрация</em>',
        lead: 'Email, пароль с цифрой, 409, профиль через OmitType, пароль не отдаём.', minutes: 15, notes: 'Для тех, кто сделал практику урока раньше. Не успели: по желанию дома.' },
    ],

    bugs: [
      { title: 'Проверка не работает', problem: 'Описали DTO с правилами, а POST с ценой «дорого» принимается.', ask: 'Кто на самом деле проверяет DTO?', bad: '@Post() create(@Body() dto: CreateProductDto) {}\n// POST { "price": "дорого" } → 201', good: '{ provide: APP_PIPE,\n  useValue: new ValidationPipe({ … }) }', why: 'Декораторы только описывают правила. Проверяет ValidationPipe — его надо включить.' },
      { title: 'type вместо class', problem: 'Описали DTO через type — и проверка молчит.', ask: 'Что остаётся от type после сборки?', bad: 'type CreateProductDto = {\n  title: string;\n};\n// проверка молчит', good: 'export class CreateProductDto {\n  @IsString() title: string;\n}', why: 'type исчезает при сборке — декораторам не за что зацепиться.' },
      { title: 'Массив не проверяется', problem: 'Позиции заказа с qty 999 проходят проверку.', ask: 'Чего не хватает массиву вложенных DTO?', bad: '@ValidateNested({ each: true })\nitems: OrderItemDto[];\n// { qty: 999 } проходит', good: '@ValidateNested({ each: true })\n@Type(() => OrderItemDto)\nitems: OrderItemDto[];', why: 'Без @Type внутри массива простые объекты, а не OrderItemDto — правил у них нет.' },
      { title: 'Номер страницы — строка', problem: 'Запрос ?page=2 отвечает 400 «должно быть целое число».', ask: 'Каким приходит page из адреса?', bad: '@IsInt() page: number;\n// ?page=2 → 400 «целое число»', good: '@Type(() => Number) @IsInt()\npage: number;\n// + transform: true', why: 'Из адреса всё приходит строкой. Сначала превратить, потом проверить.' },
      { title: 'Лишнее поле сохранилось', problem: 'Клиент прислал лишнее поле role: admin — и оно сохранилось.', ask: 'Как отбрасывать поля без правил?', bad: 'new ValidationPipe()\n// POST { …, "role": "admin" }\n// → role в базе', good: 'new ValidationPipe({\n  whitelist: true,\n  forbidNonWhitelisted: true,\n})', why: 'По умолчанию поля без декораторов не трогаются.' },
      { title: 'Пароль в ответе', problem: 'Регистрация возвращает пользователя вместе с паролем.', ask: 'Что решает, какие поля отдавать?', bad: 'register(dto) {\n  this.users.push(user);\n  return user;  // с password\n}', good: 'const { password, ...rest } = user;\nreturn rest;', why: 'DTO проверяет вход, а не выход. Что отдавать — решает сервис.' },
    ],

    practice: {
      joint: {
        title: 'Склад с DTO', files: 'src/TASK.ts',
        tasks: [
          ['DTO', 'CreateProductDto', 'НОВОЕ'],
          ['Pipe', 'APP_PIPE', 'ValidationPipe'],
          ['Тип', '"90"', '400'],
          ['Лишнее', 'whitelist', 'forbid'],
          ['PATCH', 'PartialType', 'НОВОЕ'],
          ['Строка запроса', 'ListQueryDto', '@Type'],
          ['Swagger', '/docs', 'НОВОЕ'],
          ['Проверка', 'Try it out', 'вживую'],
        ],
      },
      solo: {
        title: 'Регистрация', files: 'src/TASK.ts',
        tasks: [
          ['DTO', 'email · пароль', 'Matches'],
          ['Без пароля', 'ответ', 'rest'],
          ['Email', 'занят', '409'],
          ['Лишнее', 'role', '400'],
          ['Профиль', 'OmitType', 'PartialType'],
          ['Фильтр', 'minAge', '@Type'],
          ['Swagger', 'users', '/docs'],
          ['Итог', 'check:api', '10 строк'],
        ],
      },
    },

    glossary: [
      ['Объект передачи данных', 'DTO', '«ди-ти-о»', 'CreateProductDto'],
      ['Валидация', 'validation', '«валидация»', 'class-validator'],
      ['Канал проверки', 'ValidationPipe', '«валидейшн пайп»', 'APP_PIPE'],
      ['Белый список', 'whitelist', '«вайтлист»', 'лишнее ✂'],
      ['Превращение', 'transform', '«трансформ»', '"2" → 2'],
      ['Ограничение', 'constraint', '«констрейнт»', '@Min(1)'],
      ['Необязательное поле', 'optional', '«опшнл»', '@IsOptional()'],
      ['Вложенная проверка', 'nested validation', '«нестед»', '@ValidateNested'],
      ['Условная проверка', 'conditional validation', '«валидейт иф»', '@ValidateIf'],
      ['Регулярное выражение', 'regular expression', '«регэксп»', '@Matches(/…/)'],
      ['Тип-наследник', 'mapped type', '«маппед тайп»', 'PartialType'],
      ['Документация API', 'Swagger / OpenAPI', '«сваггер»', '/docs'],
      ['Схема', 'schema', '«схема»', '/docs-json'],
      ['Пример значения', 'example', '«экзампл»', '@ApiProperty({ example })'],
    ],

    summary: [
      ['DTO', 'dto', ['Класс с декораторами class-validator.', '`@Body() dto: CreateProductDto`.', '`$property` — имя поля в сообщении.']],
      ['ValidationPipe', 'pipe', ['`APP_PIPE` — для всего приложения.', '`whitelist` + `forbidNonWhitelisted`.', '`transform` — объект класса и числа.']],
      ['Правила', 'validators', ['`@IsString` `@IsInt` `@IsEnum` `@IsEmail`.', '`@Length` `@Min` `@Max` `@Matches`.', '`@IsOptional` — можно не присылать.']],
      ['Из готовых', 'mapped types', ['`PartialType(Create)` — для PATCH.', '`OmitType(…, ["password"])`.', '`PickType(…, ["email"])`.']],
      ['Сложные формы', 'nested', ['`@ValidateNested({ each: true })` + `@Type`.', '`@ValidateIf((o) => …)`.', 'Query DTO: `@Type(() => Number)`.']],
      ['Swagger', 'docs', ['`DocumentBuilder` → `SwaggerModule.setup("docs")`.', '`@ApiTags`, `@ApiProperty({ example })`.', '`/docs` — формы, `/docs-json` — схема.']],
    ],
    exceptions: [
      'Без ValidationPipe декораторы ничего не проверяют.',
      'DTO — только class: type и interface исчезают при сборке.',
      '"90" в кавычках не проходит @IsInt — это строка.',
      'Из адреса всё строки: @Type(() => Number) + transform: true.',
      'Массив объектов проверяется только с @ValidateNested И @Type.',
      'whitelist молча отрезает лишнее, forbidNonWhitelisted — отвечает 400.',
      'PartialType берите из @nestjs/swagger — иначе документация не увидит поля.',
      'Правила, которым нужны данные (email занят, товара нет), — в сервисе.',
      'DTO проверяет вход. Пароль из ответа убирает сервис.',
      'Сообщения одного поля идут снизу вверх по декораторам.',
    ],
  };
})();
