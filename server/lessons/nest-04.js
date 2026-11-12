/* NestJS #4. DTO, валидация и Swagger */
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
    track: 'nest', n: 4, title: 'DTO, валидация и Swagger',
    methods: ['ValidationPipe', 'APP_PIPE', 'IsString', 'IsInt', 'IsEnum', 'IsEmail', 'IsOptional', 'Length', 'Min', 'Max', 'Matches', 'ValidateNested', 'ValidateIf', 'Type', 'PartialType', 'OmitType', 'ApiProperty', 'ApiTags', 'DocumentBuilder', 'SwaggerModule'],
    materials: {
      joint: { title: 'Вместе: склад с DTO', files: ['src/TASK.ts', 'src/products/products.module.ts', 'src/products/products.service.ts', 'src/swagger.ts', 'src/check.ts', 'package.json'] },
      solo: { title: 'Самостоятельно: регистрация', files: ['src/TASK.ts', 'src/users/users.module.ts', 'src/swagger.ts', 'src/check.ts', 'package.json'] },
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
      h1: 'DTO —<br><span>ворота API</span>',
      sub: 'Описываем форму данных классом с декораторами — и Nest сам проверяет каждый запрос, отрезает лишнее и пишет документацию.',
      pills: ['class-validator', 'ValidationPipe', 'whitelist', 'PartialType', 'ValidateNested', 'Swagger'],
      console: [['@IsInt()', '"90" → 400', 'error'], ['whitelist', 'admin ✂', 'string'], ['transform', '"2" → 2', 'number'], ['/docs', 'Swagger UI', 'element']],
      input: '@Body() dto: CreateDto',
      caption: 'nestjs',
    },
    end: {
      h1: 'Описали форму —<br><em>проверка готова.</em>',
      p: 'DTO — класс с правилами. ValidationPipe проверяет запрос до контроллера и отрезает лишнее. PartialType собирает новые DTO из готовых, Swagger пишет документацию.',
      tags: ['@IsInt() @Min(1)', 'whitelist: true', 'PartialType', '@Type(() => Item)', '/docs'],
      next: 'жизненный цикл запроса: guards, interceptors, filters.',
    },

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

    guess: {
      main: {
        prompt: 'что ответит API?', cols: 4,
        items: [['"price": "90" при @IsInt', '400', 'error'], ['нет stock при @IsOptional', 'пропускаем', 'boolean'], ['лишнее поле + forbidNon…', '400', 'error'], ['лишнее поле + только whitelist', 'отрезано', 'string'],
          ['?page=2 без @Type', '"2" — строка', 'string'], ['массив без @Type', 'не проверен', 'error'], ['PATCH { price: 0 }', '400', 'error'], ['адрес при pickup', 'не нужен', 'boolean']],
      },
    },

    slides: [
      { type: 'cover', section: 'Начало', minutes: 1, notes: 'NestJS #4. До сих пор проверяли данные руками через if — и пропускали ошибки. Сегодня — DTO и автоматическая проверка. План: 5 — разминка, 30 — теория и схема, 35 — вместе, 15 — сами, 5 — итог.' },
      { type: 'quiz', tag: 'разминка', section: 'Разминка', title: 'Ручная <em>проверка</em>', lead: 'Так проверяли на уроке 2.', minutes: 2,
        code: 'create(body) {\n  if (!body.title || !body.price)\n    throw new BadRequestException("Нужны title и price");\n  this.products.push({ id, ...body });\n}\n\n// POST { "title": "Сок", "price": "дорого", "admin": true }', question: 'Что произойдёт?', choices: ['400 — цена не число', 'Сохранится, вместе с "дорого" и admin', '500', '404'], correct: 1,
        explain: 'Проверка «поле есть» не смотрит на тип, а ...body копирует всё подряд. Сегодня это закроем.', notes: 'Спросите: сколько if нужно, чтобы проверить всё? DTO сделает это одной строкой на поле.' },
      { type: 'theory', tag: 'DTO', section: 'DTO', title: 'DTO — <em>форма данных</em>', lead: 'Класс описывает, что клиент может прислать, и как это проверить.', minutes: 5,
        code: 'import { IsInt, IsString, Length, Min } from "class-validator";\n\nexport class CreateProductDto {\n  @IsString({ message: "$property: строка" })\n  @Length(2, 40, { message: "$property: от 2 до 40 символов" })\n  title: string;\n\n  @IsInt({ message: "$property: целое число" })\n  @Min(1, { message: "$property: больше 0" })\n  price: number;\n}\n\n// контроллер\n@Post() create(@Body() dto: CreateProductDto) {}',
        items: [['Класс, а не type', 'Декораторам нужен класс: type исчезает при сборке.', 'class'], ['Декоратор — правило', '@IsInt, @Min, @Length… — что проверить.', 'class-validator'], ['$property', 'В тексте ошибки заменится на имя поля.', 'message']],
        notes: 'DTO — data transfer object: объект, который «переносит» данные из запроса в сервис.' },
      { type: 'pipe', tag: 'ворота', section: 'DTO', title: 'Ворота <em>ValidationPipe</em>', lead: 'Нажимайте «Следующий шаг»: что пришло и где остановилось.', minutes: 7, steps: V.length, notes: 'Главное: до контроллера доходят только проверенные данные. Ошибка — 400 со списком.' },
      { type: 'theory', tag: 'декораторы', section: 'DTO', title: 'Частые <em>правила</em>', lead: 'Десяток декораторов закрывает почти всё.', minutes: 4,
        code: '@IsString()  @IsInt()  @IsNumber()  @IsBoolean()\n@IsEmail()               // aiperi@mail.kg\n@IsEnum(Category)        // только из enum\n@Length(2, 40)           // длина строки\n@MinLength(8) @MaxLength(100)\n@Min(1) @Max(10)         // число в границах\n@Matches(/^\\+996\\d{9}$/) // по регулярному выражению\n@IsOptional()            // можно не присылать\n@IsArray() @ArrayMinSize(1)\n\n// все ошибки поля — в одном ответе:\n// "price: больше 0; price: целое число"',
        items: [['Тип', '@IsString, @IsInt, @IsEnum…', 'type validators'], ['Границы', '@Length, @Min, @Max, @Matches.', 'constraints'], ['Необязательное', '@IsOptional — нет поля, нет проверки.', 'optional']],
        notes: 'Порядок сообщений — снизу вверх по декораторам. Это нормально.' },
      { type: 'theory', tag: 'ValidationPipe', section: 'Подключение', title: 'Включить <em>для всех</em>', lead: 'Один pipe на всё приложение.', minutes: 4,
        code: 'import { APP_PIPE } from "@nestjs/core";\n\n@Module({\n  providers: [{\n    provide: APP_PIPE,\n    useValue: new ValidationPipe({\n      whitelist: true,              // отрезать лишние поля\n      forbidNonWhitelisted: true,   // …или ответить 400\n      transform: true,              // JSON → объект класса\n    }),\n  }],\n})\nexport class AppModule {}\n// или в main.ts: app.useGlobalPipes(new ValidationPipe(…))',
        items: [['APP_PIPE', 'Токен из урока 3: Nest применит pipe ко всем запросам.', 'global pipe'], ['whitelist', 'Поля без декораторов выбрасываются.', 'whitelist'], ['transform', 'Строки из адреса превращаются в числа по @Type.', 'transform']],
        notes: 'Без whitelist клиент может прислать { "role": "admin" } — и оно попадёт в объект.' },
      { type: 'theory', tag: 'PartialType', section: 'Подключение', title: 'DTO <em>из DTO</em>', lead: 'Не копируем поля — собираем новые классы из готовых.', minutes: 3,
        code: 'import { OmitType, PartialType, PickType }\n  from "@nestjs/swagger";\n\n// все поля необязательные — для PATCH\nclass UpdateProductDto\n  extends PartialType(CreateProductDto) {}\n\n// без email и password\nclass UpdateProfileDto extends PartialType(\n  OmitType(RegisterDto, ["email", "password"]),\n) {}\n\n// только два поля\nclass LoginDto\n  extends PickType(RegisterDto, ["email", "password"]) {}',
        items: [['PartialType', 'Все поля с ? — правила те же.', 'PartialType'], ['OmitType', 'Убрать поля.', 'OmitType'], ['PickType', 'Взять только нужные.', 'PickType']],
        notes: 'Как Partial/Omit/Pick из TS #4 — только с декораторами. Берём из @nestjs/swagger, чтобы документация тоже знала поля.' },
      { type: 'quiz', tag: 'проверка', section: 'Подключение', title: 'Что <em>пройдёт</em>?', lead: 'whitelist: true, forbidNonWhitelisted не включён.', minutes: 2,
        code: 'class CreateUserDto {\n  @IsString() name: string;\n}\n\n// POST /users { "name": "Айпери", "role": "admin" }\n// сервис: this.users.push(dto)', question: 'Что сохранится?', choices: ['{ name: "Айпери" }', '{ name: "Айпери", role: "admin" }', 'Ничего — 400', 'Ошибка 500'], correct: 0,
        explain: 'whitelist отрезал role. Чтобы клиент узнал об ошибке, добавьте forbidNonWhitelisted — будет 400.', notes: '' },
      { type: 'theory', tag: 'вложенные', section: 'Сложные формы', title: 'Списки и <em>условия</em>', lead: 'Заказ — это объект со списком позиций.', minutes: 4,
        code: 'class OrderItemDto {\n  @IsInt() @Min(1) productId: number;\n  @IsInt() @Min(1) @Max(10) qty: number;\n}\n\nclass CreateOrderDto {\n  @IsEnum(Delivery) delivery: Delivery;\n\n  @ValidateIf((o) => o.delivery === "courier")\n  @Length(5, 200) address?: string;     // только курьеру\n\n  @IsArray() @ArrayMinSize(1)\n  @ValidateNested({ each: true })\n  @Type(() => OrderItemDto)             // что внутри массива\n  items: OrderItemDto[];\n}',
        items: [['ValidateNested', 'Проверить каждый элемент.', 'nested validation'], ['@Type', 'Сказать, какой класс внутри — иначе не проверит.', 'class-transformer'], ['ValidateIf', 'Проверять поле только при условии.', 'conditional']],
        notes: 'Ошибка вложенного поля приходит с путём: items.0.qty: от 1 до 10.' },
      { type: 'theory', tag: 'query', section: 'Сложные формы', title: 'DTO для <em>строки запроса</em>', lead: 'Вместо пяти @Query — один класс.', minutes: 3,
        code: 'export class ListQueryDto {\n  @IsOptional()\n  @Type(() => Number)          // "2" → 2\n  @IsInt() @Min(1)\n  page: number = 1;             // по умолчанию\n\n  @IsOptional() @IsEnum(Category)\n  category?: Category;\n}\n\n@Get()\nfindAll(@Query() query: ListQueryDto) {}\n// GET /products?page=0 → 400 · page: от 1',
        items: [['@Query()', 'Без имени — вся строка запроса в DTO.', 'query DTO'], ['@Type(() => Number)', 'Из адреса всё строки — превращаем.', 'type conversion'], ['= 1', 'Значение по умолчанию прямо в классе.', 'default']],
        notes: 'Это замена DefaultValuePipe + ParseIntPipe из урока 2 — короче и в одном месте.' },
      { type: 'theory', tag: 'Swagger', section: 'Документация', title: 'Документация — <em>сама</em>', lead: 'Swagger читает контроллеры и DTO и строит страницу /docs.', minutes: 4,
        code: '// swagger.ts — вызываем в main.ts\nconst config = new DocumentBuilder()\n  .setTitle("Склад API").setVersion("1.0").build();\nconst document = SwaggerModule.createDocument(app, config);\nSwaggerModule.setup("docs", app, document);\n\n// контроллер и DTO\n@ApiTags("products")\n@Controller("products") …\n\n@ApiProperty({ example: "Вафли" }) title: string;\n@ApiPropertyOptional() stock?: number;',
        items: [['/docs', 'Страница с формами: «Try it out».', 'Swagger UI'], ['/docs-json', 'То же в формате OpenAPI для фронтенда.', 'OpenAPI'], ['@ApiProperty', 'Пример и тип поля в документации.', 'decorators']],
        notes: 'Покажите /docs вживую: отправьте неверный товар кнопкой и посмотрите 400. Фронтендеры (React #15) работают именно по такой странице.' },
      { type: 'guess', tag: 'игра', section: 'Закрепление', title: 'Что <em>ответит</em> API?', lead: 'Ученик отвечает — кликните по карточке.', minutes: 4, notes: 'Главные: строка вместо числа, лишнее поле, массив без @Type.' },
      { type: 'bugs', tag: 'отладка', section: 'Ошибки', title: 'Почему <em>не так</em>?', lead: 'Ошибки DTO и валидации.', minutes: 4, notes: 'Каждый баг — «проверка молча не работает». Самые коварные.' },
      { type: 'practice', practice: 'joint', tag: 'вместе', section: 'Практика', title: 'Вместе: <em>склад с DTO</em>', lead: 'CreateDto, ValidationPipe, whitelist, PartialType, DTO строки запроса, Swagger.', minutes: 35, notes: 'Сценарий — teacher/JOINT-GUIDE.md.' },
      { type: 'practice', practice: 'solo', tag: 'сами', section: 'Практика', title: 'Самостоятельно: <em>регистрация</em>', lead: 'Email, пароль с цифрой, 409, профиль через OmitType, пароль не отдаём.', minutes: 15, notes: 'Спрашивайте: «это DTO или сервис?»' },
      { type: 'glossary', tag: 'словарь', section: 'Итог', title: 'Словарь <em>разработчика</em>', lead: 'Как это называют в документации, на собеседованиях и в команде.', minutes: 3, notes: 'Вы говорите русский термин — группа хором английский.' },
      { type: 'summary', part: 'concepts', tag: 'шпаргалка 1/2', section: 'Итог', title: 'Шпаргалка: <em>главное</em>', lead: 'Весь урок на одном экране.', minutes: 3, notes: 'Пусть сфотографируют или скачают.' },
      { type: 'summary', part: 'exceptions', tag: 'шпаргалка 2/2', section: 'Итог', title: 'Шпаргалка: <em>ловушки</em>', lead: 'Именно эти случаи дают ошибки в домашке.', minutes: 2, notes: 'Спросите 2–3 пункта: «почему так?»' },
      { type: 'end', section: 'Итог', minutes: 1, notes: 'Домашнее задание: DTO заказа.' },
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
