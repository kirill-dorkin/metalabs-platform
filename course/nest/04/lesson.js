/* NestJS #4. DTO, валидация и Swagger
   27.11: переделан по образцу TypeScript #1 и порядку слайдов docs/STANDARD.md §2.6.0.
   23.12 (Кирилл: «минимум 5 нужных кусков кода на 3 минуты… чтобы темы понятно разбирались даже для новичка»): пять тем
   с кодом вместо четырёх. Строка запроса стала своей темой (её ждут практика и домашнее задание), у каждой темы «Как думаете»
   до и действие после; «без кода» рассказывает про бланк с правилами и окно, где его проверяют. Код тем проверен компиляцией
   и прогоном ValidationPipe в памяти (без сервера). Задания практики прежние.
   01.01: вместо набора кода проект «Таблица рекордов» (project/), домашнее по программе docs/PRACTICE.md. */
(() => {
  const CODE = 'export class CreateProductDto {\n  @IsString() @Length(2, 40)\n  title: string;\n\n  @IsInt() @Min(1)\n  price: number;\n\n  @IsEnum(Category)\n  category: Category;\n\n  @IsOptional() @IsInt() @Min(0)\n  stock?: number;\n}\n// AppModule → APP_PIPE:\nnew ValidationPipe({ whitelist: true,\n  forbidNonWhitelisted: true, transform: true })';
  // stages: [превращение, лишние поля, проверки]: 1 ✓, 0 ✗, null не дошли. Тексты ответов как в практике урока ($property: …)
  const V = [
    { body: '{ "title": "Вафли", "price": 95, "category": "snacks" }', line: [1, 2, 5, 8], stages: [1, 1, 1], res: '201 · контроллер получил CreateProductDto', say: 'Тело запроса прошло все проверки. В метод контроллера пришёл объект класса CreateProductDto.', term: 'DTO — объект передачи данных' },
    { body: '{ "title": "В", "price": 95, "category": "snacks" }', line: [2], stages: [1, 1, 0], err: true, res: '400 · title: от 2 до 40 символов', say: '`@Length(2, 40)` не пропустил одну букву. Метод контроллера даже не вызывался.', term: 'validation error — ошибка проверки' },
    { body: '{ "title": "Сок", "price": "90", "category": "drinks" }', line: [5], stages: [1, 1, 0], err: true, res: '400 · price: больше 0; price: целое число', say: '"90" в кавычках это строка. `@IsInt()` и `@Min(1)` ждут число, и оба пишут ошибку.', term: 'type check — проверка типа' },
    { body: '{ "title": "Сок", "price": -5, "category": "drinks" }', line: [5], stages: [1, 1, 0], err: true, res: '400 · price: больше 0', say: 'Число пришло, но правило `@Min(1)` не выполнено: −5 меньше 1.', term: 'constraint — ограничение' },
    { body: '{ "title": "Мяч", "price": 300, "category": "toys" }', line: [8], stages: [1, 1, 0], err: true, res: '400 · category: drinks, snacks или desserts', say: '`@IsEnum(Category)` пускает только значения из списка Category. Игрушек в нём нет.', term: 'enum — список допустимых значений' },
    { body: '{ "title": "Сок", "price": 90, "category": "drinks" }', line: [11], stages: [1, 1, 1], res: '201 · stock не прислали, ошибки нет', say: '`@IsOptional()`: поля stock нет, поэтому `@IsInt()` и `@Min(0)` его не проверяют.', term: 'optional — необязательное' },
    { body: '{ "title": "Сок", "price": 90, "category": "drinks", "admin": true }', line: [15, 16], stages: [1, 0, null], err: true, res: '400 · property admin should not exist', say: 'Поля admin в DTO нет. С `forbidNonWhitelisted` ответ 400: клиент узнаёт, что прислал лишнее.', term: 'forbidNonWhitelisted — запретить лишнее' },
    { body: '{ "title": "Сок", "price": 90, "category": "drinks", "admin": true }', line: [15], stages: [1, 1, 1], res: '201 · admin выброшен', say: 'Только `whitelist`, без `forbidNonWhitelisted`: лишнее поле молча выбрасывается. Сервис его не увидит.', term: 'whitelist — белый список' },
  ];
  const STAGES = ['JSON → объект DTO', 'лишние поля', 'проверки полей'];

  window.LESSON = {
    track: 'nest', n: 4, title: 'DTO, валидация и Swagger', standard: 2,
    methods: ['ValidationPipe', 'APP_PIPE', 'IsString', 'IsInt', 'IsEnum', 'IsEmail', 'IsOptional', 'IsArray', 'ArrayMinSize', 'Length', 'Min', 'Max', 'Matches', 'ValidateNested', 'ValidateIf', 'Type', 'PartialType', 'OmitType', 'PickType', 'ApiProperty', 'ApiPropertyOptional', 'ApiTags', 'DocumentBuilder', 'SwaggerModule'],
    materials: {
      joint: { title: 'Практика: склад с DTO', files: ['src/TASK.ts', 'src/products/products.module.ts', 'src/products/products.service.ts', 'src/swagger.ts', 'src/check.ts', 'package.json'] },
      solo: { title: 'Дополнительно: регистрация', files: ['src/TASK.ts', 'src/users/users.module.ts', 'src/swagger.ts', 'src/check.ts', 'package.json'] },
      homework: { title: 'Домашнее задание: DTO заказа', files: ['src/TASK.ts', 'src/orders/orders.module.ts', 'src/orders/dto/update-status.dto.ts', 'src/app.module.ts', 'src/swagger.ts', 'src/check.ts', 'package.json'] },
    },
    platform: {
      homework: `«DTO заказа»

Магазин принимает заказы без проверки: можно прислать любой телефон, любую доставку и пустой список товаров. Логика заказов уже готова, вы пишете правила: DTO заказа, адрес только для курьера, проверка каждой позиции, фильтр списка и правка заказа.

Как делать:
1. Скачайте homework.zip и распакуйте. Откройте папку в VS Code.
2. В терминале один раз: npm install
3. Запуск: npm start, адрес http://localhost:3000 (после изменений Ctrl+C и снова npm start).
4. Проверка: npm run check:api. Сравните строки с «Проверка:» в src/TASK.ts.
5. Проверка типов: npm run check, должно быть 0 ошибок.

Что нужно сделать (6 шагов):
• включить ValidationPipe для всего приложения через APP_PIPE;
• CreateOrderDto: покупатель, телефон, доставка, список товаров;
• адрес обязателен только для курьера (ValidateIf);
• OrderItemDto: проверка каждой позиции (ValidateNested и Type);
• OrdersQueryDto: фильтр заказов по сумме и статусу;
• правка заказа: PickType, PartialType и ответ 409 для отправленного.

В шагах написано, какой нужен результат, а код вы пишете сами. В конце есть бонус по желанию: документация Swagger.

В конце TASK.ts письменно ответьте на 3 вопроса.
Если что-то забыли: презентация урока или шпаргалка SUMMARY.md в архиве.`,
    },

    cover: {
      goals: [
        // третье значение — главное по теме одной строкой: его учитель открывает в итоге урока (docs/STANDARD.md §2.6.3)
        ['Описать входные данные классом DTO', 'dto', 'DTO это класс, над каждым полем правило из class-validator'],
        ['Включить проверку для всех запросов', 'pipe', '`ValidationPipe` проверяет запрос до метода и выбрасывает лишнее'],
        ['Принять параметры строки запроса через DTO', 'query', 'Из адреса приходят строки: `@Type(() => Number)` делает число'],
        ['Собрать DTO из других DTO', 'mapped', '`PartialType` для PATCH, `@ValidateNested` и `@Type` для списка'],
        ['Получить документацию API через Swagger', 'swagger', 'Страница /docs строится из кода, `@ApiProperty` даёт пример поля'],
      ],
    },
    end: {
      next: 'NestJS #5: путь запроса через guard, interceptor, pipe и filter.',
    },

    // «Без кода» (шаблон движка scene, docs/STANDARD.md §2.6.2): бланк без правил принимает что угодно; у нового бланка
    // правило под каждым полем; в окне приёма бланк сверяют и возвращают с пометкой; в Nest так же: DTO и ValidationPipe
    scene: { main: { steps: [
      { art: 'form', title: 'ЗАЯВКА', rows: [['Название', 'Сок'], ['Цена', 'дорого'], ['Админ', 'да']], label: 'Без правил', say: 'Раньше сервер проверял только, что поля не пустые. Цену словом «дорого» и лишнюю строку «Админ» он сохранил.' },
      { art: 'form', title: 'ПРАВИЛА', rows: [['Название', '2–40 букв'], ['Цена', 'целое, от 1'], ['Склад', 'можно пусто']], label: 'Правило у поля', say: 'В новом бланке у каждого поля своё правило: название от 2 до 40 букв, цена целым числом. Строки «Админ» нет.' },
      { art: 'form', title: 'ЗАЯВКА', rows: [['Название', 'Сок'], ['Цена', 'дорого'], ['Админ', 'да']], bad: 2, note: 'нужно число', strike: 3, stamp: 'ВЕРНУТЬ', label: 'Проверка в окне', say: 'В окне приёма бланк сверяют с правилами. Цена словом не подходит, лишнюю строку «Админ» вычёркивают. Бланк возвращают с пометкой, какое поле исправить.' },
      { art: 'editor', label: 'В NestJS', ok: true, lines: ['class CreateProductDto {', '  @IsInt() @Min(1)', '  price: number;', '}'], bad: [2, 2, 18], tip: 'правило поля', say: 'В Nest бланк это класс DTO, правила это декораторы над полями. Сверяет ValidationPipe, ошибка уходит ответом 400.' },
    ], sum: 'DTO задаёт правило каждому полю, ValidationPipe проверяет запрос до метода.', term: 'DTO — объект передачи данных (data transfer object)' } },

    // «Как думаете» до объяснения: у каждой карточки свой вопрос, код не длиннее 4 строк
    guess: {
      rules: {
        prompt: 'пройдёт?', cols: 2, file: 'create-product.dto.ts',
        items: [
          ['@IsInt()\nprice: number;\n\n// пришло: "price": 95', 'пройдёт', 'boolean', 'Пройдёт проверку?', '95 это целое число: правило `@IsInt()` выполнено.'],
          ['@IsInt()\nprice: number;\n\n// пришло: "price": "95"', '400', 'error', 'Пройдёт проверку?', '"95" в кавычках это строка. `@IsInt()` ждёт число, поэтому ответ 400.'],
          ['@Length(2, 40)\ntitle: string;\n\n// пришло: "title": "В"', '400', 'error', 'Пройдёт проверку?', 'Одна буква, а правило просит от 2 до 40 знаков.'],
          ['@IsOptional()\n@IsInt()\nstock?: number;\n// stock не прислали', 'пройдёт', 'boolean', 'Пройдёт проверку?', '`@IsOptional()`: поля нет, и остальные его правила не проверяются.'],
        ],
      },
      query: {
        prompt: 'что придёт?', cols: 1, file: 'products.controller.ts',
        items: [
          ['// NestJS #2: pipe у одного параметра\n@Get()\nfindAll(@Query("page", ParseIntPipe) page: number) {}\n// GET /products?page=2', '2 (число)', 'number', 'Что придёт в page?', '`ParseIntPipe` превратил строку "2" в число 2 ещё до вызова метода.'],
          ['// в ListQueryDto:  @IsInt() page: number;\n@Get()\nfindAll(@Query() query: ListQueryDto) {}\n// GET /products?page=2', '400', 'error', 'Что ответит сервер?', 'Всё из адреса приходит строкой: page равен "2". `@IsInt()` строку не пропускает.'],
        ],
      },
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

    slides: [
      { self: 'Тема урока: проверка входных данных в Nest. Описываем данные классом DTO, включаем проверку для всех запросов, принимаем строку запроса, собираем DTO из других DTO и получаем документацию API.\n\nНа обложке пять умений: в конце урока проверьте по ним себя.',
        type: 'cover', section: 'Начало', minutes: 1, notes: 'Прочитайте вслух пять пунктов. В Node #5 данные проверяли схемой zod. В Nest то же делают классы DTO.' },
      { self: 'Разминка по уроку NestJS #2: ручная проверка смотрит только, что поля не пустые. Цена словом «дорого» непустая, поэтому прошла. А `...body` сохранил и лишнее поле admin.\n\nСегодня проверку берёт на себя DTO.',
        type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Ручная <em>проверка</em>', lead: 'Так проверяли в NestJS #2.', minutes: 2, file: 'products.controller.ts',
        code: 'create(body) {\n  if (!body.title || !body.price)\n    throw new BadRequestException("Нужны поля");\n  this.products.push({ id, ...body });\n}\n// POST { "title": "Сок", "price": "дорого", "admin": true }',
        question: 'Что произойдёт?', choices: ['Ответ 400: цена не число', 'Товар сохранится с ценой «дорого» и полем admin', 'Сохранится, но без поля admin', 'Ответ 500: ошибка в цене'], correct: 1,
        explain: '"дорого" непустая строка, проверка пройдена. `...body` копирует все поля, и admin тоже. Нужны правила типа у каждого поля и запрет лишних полей.', notes: 'Голосование. Спросите: «сколько if нужно, чтобы проверить ещё и тип, и длину, и лишние поля?»' },
      { self: 'Разминка по уроку Node #5: схема zod задаёт тип каждого поля. `safeParse` не бросает ошибку, а возвращает `success: false` и список полей с ошибками.\n\nСегодня те же правила пишем над полями класса.',
        type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>zod</em>', lead: 'Урок Node #5: проверка схемой.', minutes: 2, file: 'drink.schema.js',
        code: 'const DrinkSchema = z.object({\n  title: z.string().min(2),\n  price: z.number().int().min(1),\n});\n\nDrinkSchema.safeParse({ title: "Сок", price: "90" });', question: 'Что вернёт safeParse?',
        choices: ['{ success: false, error }', '{ success: true, data }', 'Бросит исключение', 'null'], correct: 0,
        explain: '"90" в кавычках строка, а схема ждёт число. Будет `success: false`, в error указано поле price. В Nest ошибки DTO тоже приходят списком по полям.', notes: 'Голосование. Мостик: «правило у каждого поля» сегодня пишем декоратором над полем класса.' },
      { self: 'Без кода: бланк без правил принимает что угодно. У нового бланка под каждым полем напечатано правило, а в окне приёма бланк сверяют и возвращают с пометкой.\n\nВ Nest бланк это класс DTO, а сверяет его ValidationPipe до вызова метода.\n\nЛистайте шаги кнопкой «Следующий шаг».',
        type: 'scene', demo: 'main', id: 'life', tag: 'без кода', section: 'Идея', title: 'DTO: <em>правило у поля</em>', lead: 'Бланк с правилами и окно, где его проверяют.',
        minutes: 2, notes: 'Без кода. Спросите: «почему в анкете у поля телефона есть маска +996?» Чтобы не написали что попало. Окно приёма это ValidationPipe: неверный бланк дальше не идёт.' },

      // ── тема 1: DTO
      { self: 'Новая запись: правило пишут над полем, например `@IsInt()` (целое число). Подумайте, пройдёт ли каждое значение, и только потом откройте карточку.',
        type: 'guess', demo: 'rules', tag: 'как думаете', section: 'DTO', title: 'Пройдёт <em>проверку</em>?', lead: 'Над полем стоит правило. Что пройдёт, а что получит 400?', minutes: 2,
        notes: 'Пусть 2–3 человека скажут версии до открытия. Главная ловушка: "95" в кавычках это строка.' },
      { self: 'DTO (объект передачи данных) это класс, который описывает, что клиент может прислать. Над каждым полем стоит декоратор-правило из библиотеки class-validator: `@IsString()`, `@IsInt()`, `@Length(2, 40)`, `@Min(1)`.\n\nПочему класс, а не type: type исчезает после сборки (TypeScript #1), правилам не к чему крепиться. Класс остаётся в JavaScript.\n\n`message` задаёт текст ошибки по-русски, `$property` заменится на имя поля. `@IsOptional()` значит «поле можно не присылать».\n\nЕщё частые правила: `@IsEmail()` почта, `@IsEnum(Category)` значение из списка, `@Matches(/^\\+996/)` строка по образцу (например, телефон).\n\nВ контроллере вместо `body: Partial<Product>` из NestJS #2 пишем `@Body() dto: CreateProductDto`.',
        id: 'dto', focus: [[2, 4], [6, 11], [14, 14]], type: 'theory', tag: 'тема 1 из 5', section: 'DTO', title: 'DTO: <em>класс с правилами</em>',
        lead: 'Тело POST /products.', minutes: 3, file: 'create-product.dto.ts',
        code: 'export class CreateProductDto {\n  @IsString()\n  @Length(2, 40, { message: "$property: от 2 до 40 символов" })\n  title: string;\n\n  @IsInt()\n  @Min(1)\n  price: number;\n\n  @IsOptional() @IsInt()\n  stock?: number;\n}\n\n@Post() create(@Body() dto: CreateProductDto) {}',
        items: [['Текст ошибки', '`$property` станет именем поля.', 'decorator — декоратор'], ['Тип и значение', '`@IsInt()` тип, `@Min(1)` значение, `@IsOptional()` можно пропустить.', 'class-validator — библиотека правил'], ['В контроллере', 'Тело проверяют по `CreateProductDto`.', 'DTO — объект передачи данных']],
        notes: 'Декораторы импортируют из class-validator. Ещё частые: @IsEmail, @IsEnum (значение из списка), @Matches (по образцу, например телефон +996). Спросите: «почему не type?» Его нет после сборки.' },
      { self: 'Попробуйте сами: опишите DTO ученика по трём требованиям слева. Скажите, что вписать вместо каждого ___, потом откройте решение.',
        type: 'try', tag: 'пропуски', section: 'DTO', title: 'Опишите <em>DTO ученика</em>', lead: 'Скажите, что вписать вместо ___. Потом откроем решение.', minutes: 2,
        code: [['задача', '// name: строка от 2 до 30 букв\n// age: целое число, от 7 лет\n// email: почта, можно не присылать']],
        file: 'create-student.dto.ts', task: 'Что вписать вместо каждого ___?',
        how: 'export class CreateStudentDto {\n  @___()\n  @Length(2, 30)\n  name: string;\n\n  @IsInt()\n  @___(7)\n  age: number;\n\n  @___()\n  @IsEmail()\n  email?: string;\n}',
        answer: 'export class CreateStudentDto {\n  @IsString()\n  @Length(2, 30)\n  name: string;\n\n  @IsInt()\n  @Min(7)\n  age: number;\n\n  @IsOptional()\n  @IsEmail()\n  email?: string;\n}',
        lines: [['@IsString()', 'name должен быть строкой.'], ['@Min(7)', 'возраст не меньше 7.'], ['@IsOptional()', 'email можно не присылать, а если прислали, `@IsEmail()` проверит.']],
        notes: 'Доп. вопрос: «а если email прислали пустой строкой ""?» @IsOptional пропускает только null и undefined, пустую строку проверит @IsEmail и ответит 400.' },

      // ── тема 2: ValidationPipe
      { self: 'Проверьте себя до объяснения: DTO с правилами написан, а ValidationPipe не включён. Что будет с неверными данными?', type: 'quiz', vote: true,
        tag: 'как думаете', section: 'ValidationPipe', title: 'DTO <em>без pipe</em>', lead: 'Правила написаны, проверку никто не включил.', minutes: 2, file: 'products.controller.ts',
        code: '@Post()\ncreate(@Body() dto: CreateProductDto) {\n  return this.products.create(dto);\n}\n// POST { "title": "Сок", "price": "дорого" }',
        question: 'Что ответит сервер?', choices: ['201: товар сохранится с ценой «дорого»', 'Ответ 400: price не целое число', 'Ответ 500: тип не совпал', 'Nest не запустится'],
        correct: 0, explain: 'Декораторы только описывают правила. Сверяет их ValidationPipe: без него тело дойдёт до метода как есть.',
        notes: 'Голосование до объяснения. Напомните: в NestJS #2 ParseIntPipe тоже работал, только когда его поставили у параметра.' },
      { self: 'В NestJS #2 pipe (обработчик параметра) ParseIntPipe стоял у одного параметра. ValidationPipe проверяет каждый `@Body()` и `@Query()` по его DTO. Включают его один раз для всего приложения.\n\nAPP_PIPE это токен, как свои токены из NestJS #3, только его дал Nest (импорт из `@nestjs/core`, а ValidationPipe из `@nestjs/common`): pipe под ним работает для всех запросов. Второй способ: `app.useGlobalPipes(…)` в main.ts.\n\n`whitelist` выбрасывает поля без правил, `forbidNonWhitelisted` вместо этого отвечает 400. `transform` отдаёт в метод объект класса DTO. Он же нужен, чтобы строки из адреса стали числами: это следующая тема.',
        id: 'pipe', focus: [[5, 6], [7, 8], [9, 9]], type: 'theory', tag: 'тема 2 из 5', section: 'ValidationPipe', title: 'ValidationPipe <em>для всех запросов</em>',
        lead: 'Одна настройка в AppModule.', minutes: 3, file: 'app.module.ts',
        code: 'import { APP_PIPE } from "@nestjs/core";\n@Module({\n  imports: [ProductsModule],\n  providers: [{\n    provide: APP_PIPE,                // pipe для всех запросов\n    useValue: new ValidationPipe({\n      whitelist: true,                // поля без правил выбросить\n      forbidNonWhitelisted: true,     // за лишнее поле ответ 400\n      transform: true,                // в метод придёт объект класса\n    }),\n  }],\n})\nexport class AppModule {}\n// или в main.ts: app.useGlobalPipes(new ValidationPipe({ … }))',
        items: [['APP_PIPE', 'Pipe под этим токеном проверяет каждый запрос.', 'global pipe — общий pipe'], ['whitelist', 'Лишнее поле выбросить или 400.', 'whitelist — белый список'], ['transform', 'В метод приходит объект класса DTO.', 'transform — превращение']],
        notes: 'Ошибка проверки это ответ 400 со списком полей: { message: ["price: целое число"] }. Метод контроллера при ошибке не вызывается.' },
      { optional: true, self: 'Пройдите по шагам ворота ValidationPipe: JSON становится объектом DTO, лишние поля отсеиваются, правила проверяются. Смотрите, где запрос остановится с ответом 400.', type: 'pipe', tag: 'ворота', section: 'ValidationPipe', title: 'Ворота <em>ValidationPipe</em>', lead: 'Нажимайте «Следующий шаг»: что пришло и где остановилось.', minutes: 3, steps: V.length, notes: 'Главное: до контроллера доходят только проверенные данные. На каждом шаге спрашивайте: «пройдёт?» Ошибка это 400 со списком полей.' },
      { self: 'Проверьте себя: в DTO только name, включён один `whitelist`. Пришло ещё и role: admin. Что сохранится?', type: 'quiz', vote: true, tag: 'проверка',
        section: 'ValidationPipe', title: 'Что <em>сохранится</em>?', lead: 'Лишнее поле role.', minutes: 2, file: 'create-user.dto.ts',
        code: 'class CreateUserDto {\n  @IsString() name: string;\n}\n// new ValidationPipe({ whitelist: true })\n\n// POST /users { "name": "Айпери", "role": "admin" }\n// сервис: this.users.push(dto)',
        question: 'Что сохранится?', choices: ['{ name: "Айпери" }', '{ name: "Айпери", role: "admin" }', 'Ничего: ответ 400', '{ name: "Айпери", role: undefined }'], correct: 0,
        explain: '`whitelist` выбросил role: у этого поля нет правила в DTO. С `forbidNonWhitelisted: true` был бы ответ 400.', notes: 'Голосование. Спросите: «чем опасно, если role дойдёт до базы?» Любой назначит себя админом.' },

      // ── тема 3: строка запроса
      { self: 'Новое: весь адрес можно принять одним классом DTO. Подумайте, что придёт в метод в каждом случае, и только потом откройте карточку.',
        type: 'guess', demo: 'query', tag: 'как думаете', section: 'Строка запроса', title: 'Что придёт <em>из адреса</em>?', lead: 'Тот же ?page=2: через ParseIntPipe и через DTO.', minutes: 2,
        notes: 'Первая карточка из NestJS #2, её помнят. Вторая удивляет: правило есть, а ответ 400. Спросите: «каким приходит всё из адреса?»' },
      { self: 'В NestJS #2 у каждого параметра адреса стоял свой pipe: `DefaultValuePipe`, `ParseIntPipe`. Теперь все параметры описывает один класс, а в контроллере `@Query() query: ListQueryDto`.\n\nИз адреса всё приходит строкой: `?page=2` даёт "2". `@Type(() => Number)` из библиотеки class-transformer сначала делает число, потом `@IsInt()` его проверяет.\n\n`page: number = 1` это значение по умолчанию: page не прислали, будет 1. Чтобы метод получил готовый ListQueryDto с числами и значениями по умолчанию, нужен `transform: true` из прошлой темы.',
        id: 'query', focus: [[13, 14], [3, 4], [5, 5]], type: 'theory', tag: 'тема 3 из 5', section: 'Строка запроса', title: 'DTO <em>строки запроса</em>',
        lead: 'GET /products?page=2&limit=10 одним классом.', minutes: 3, file: 'list-query.dto.ts',
        code: 'export class ListQueryDto {\n  @IsOptional()\n  @Type(() => Number)\n  @IsInt() @Min(1)\n  page: number = 1;\n\n  @IsOptional()\n  @Type(() => Number)\n  @IsInt() @Min(1) @Max(50)\n  limit: number = 10;\n}\n\n@Get()                      // GET /products?page=2&limit=10\nfindAll(@Query() query: ListQueryDto) {}',
        items: [['Весь адрес классом', 'Параметры адреса проверяет `ListQueryDto`.', 'query string — строка запроса'], ['Сначала число', '`@Type` делает из "2" число 2.', 'class-transformer — превращения'], ['По умолчанию', 'Не прислали page, будет 1.', 'default — по умолчанию']],
        notes: 'Частая ошибка: забыли @Type и получили 400 «целое число» на ?page=2. Вторая: забыли transform: true в ValidationPipe. Проверка пройдёт, но в метод придёт простой объект, а не ListQueryDto.' },
      { self: 'Попробуйте сами: фильтр товаров по цене. Скажите, что вписать вместо каждого ___, потом откройте решение.',
        type: 'try', tag: 'пропуски', section: 'Строка запроса', title: 'Фильтр <em>по цене</em>', lead: 'Скажите, что вписать вместо ___. Потом откроем решение.', minutes: 2,
        code: [['задача', '// GET /products?maxPrice=500\n// maxPrice: целое число от 1,\n//   можно не присылать']],
        file: 'price-query.dto.ts · products.controller.ts', task: 'Что вписать вместо каждого ___?',
        how: 'export class PriceQueryDto {\n  @___()\n  @___(() => Number)\n  @IsInt() @Min(1)\n  maxPrice?: number;\n}\n\n@Get()\nfindAll(@___() query: PriceQueryDto) {}',
        answer: 'export class PriceQueryDto {\n  @IsOptional()\n  @Type(() => Number)\n  @IsInt() @Min(1)\n  maxPrice?: number;\n}\n\n@Get()\nfindAll(@Query() query: PriceQueryDto) {}',
        lines: [['@IsOptional()', 'без maxPrice запрос тоже проходит.'], ['@Type(() => Number)', '"500" из адреса станет числом 500.'], ['@Query() query', 'весь адрес проверяет класс PriceQueryDto.']],
        notes: 'Спросите: «что ответит ?maxPrice=дешево?» 400: после @Type это NaN, а @IsInt не пропускает NaN.' },

      // ── тема 4: DTO из DTO
      { self: 'Проверьте себя до объяснения: для PATCH нужен тот же DTO товара, только все поля необязательные. Как его получить?', type: 'quiz', vote: true,
        tag: 'как думаете', section: 'DTO из DTO', title: 'DTO <em>для PATCH</em>', lead: 'Те же поля и правила, но всё необязательное.', minutes: 2,
        question: 'Как сделать DTO для PATCH?', choices: ['PartialType(CreateProductDto)', 'Скопировать класс и поставить ? у полей', 'Написать Partial<CreateProductDto>', 'Обойтись без DTO: PATCH присылает мало полей'],
        correct: 0, explain: 'Копия разойдётся с оригиналом при первой правке. `Partial<…>` из TypeScript #4 это тип: после сборки его нет, правил тоже. `PartialType` создаёт настоящий класс с теми же правилами.',
        notes: 'Голосование до объяснения. Самый частый ответ «Partial<…>»: похоже на TypeScript #4, но это тип, а не класс.' },
      { self: 'DTO собирают из других DTO двумя способами.\n\nНаследовать: `PartialType(CreateProductDto)` даёт те же поля и правила, но все необязательные. Так пишут DTO для PATCH. Похожие помощники: `OmitType` убирает поля, `PickType` оставляет только нужные. Имена полей дают массивом, а один помощник можно вложить в другой: `PartialType(PickType(CreateProductDto, ["title", "price"]))` это только название и цена, и обе можно не присылать.\n\nВложить: в заказе список позиций, и у каждой позиции свой DTO. `@ValidateNested({ each: true })` проверяет каждый элемент, а `@Type(() => OrderItemDto)` говорит, какого он класса. Без `@Type` элементы останутся простыми объектами, и их правила не сработают.\n\nДля домашнего задания: `@ValidateIf((o) => o.delivery === "courier")` проверяет поле только при условии. Здесь адрес нужен только при доставке курьером.',
        id: 'mapped', focus: [[2, 3], [5, 8], [11, 12]], type: 'theory', tag: 'тема 4 из 5', section: 'DTO из DTO', title: 'DTO <em>из других DTO</em>',
        lead: 'PATCH и список позиций.', minutes: 3, file: 'update-product.dto.ts · create-order.dto.ts',
        code: '// PATCH: те же правила, всё необязательно\nexport class UpdateProductDto\n  extends PartialType(CreateProductDto) {}\n\nexport class OrderItemDto {\n  @IsInt() productId: number;\n  @IsInt() @Min(1) @Max(10) qty: number;\n}\nexport class CreateOrderDto {\n  @IsArray() @ArrayMinSize(1)\n  @ValidateNested({ each: true })\n  @Type(() => OrderItemDto)\n  items: OrderItemDto[];\n}',
        items: [['PartialType', 'Те же правила, всё необязательное.', 'mapped type — производный DTO'], ['Вложенный DTO', 'Свои правила у каждой позиции.', 'nested — вложенный'], ['ValidateNested', '`each`: каждый элемент, `@Type`: его класс.', 'nested validation — вложенная проверка']],
        notes: 'PartialType импортируйте из @nestjs/swagger: тогда и документация увидит поля. Для домашнего задания: PartialType(PickType(CreateProductDto, ["title", "price"])) берёт только два поля и делает их необязательными, @ValidateIf((o) => o.delivery === "courier") проверяет адрес только при доставке курьером.' },
      { self: 'Попробуйте сами: DTO для изменения задачи и проверка списка позиций заказа. Скажите, что вписать вместо каждого ___, потом откройте решение.', type: 'try', tag: 'пропуски', section: 'DTO из DTO',
        title: 'Соберите <em>DTO</em>', lead: 'Скажите, что вписать вместо ___. Потом откроем решение.', minutes: 2,
        code: [['задача', '// UpdateTaskDto: поля CreateTaskDto,\n//   но все необязательные\n// в заказе список OrderItemDto:\n//   проверить каждый элемент']],
        file: 'dto.ts', task: 'Что вписать вместо каждого ___?',
        how: 'export class UpdateTaskDto\n  extends ___(CreateTaskDto) {}\n\n@ValidateNested({ ___: true })\n@Type(() => ___)\nitems: OrderItemDto[];',
        answer: 'export class UpdateTaskDto\n  extends PartialType(CreateTaskDto) {}\n\n@ValidateNested({ each: true })\n@Type(() => OrderItemDto)\nitems: OrderItemDto[];',
        lines: [['PartialType', 'все поля необязательные, правила те же.'], ['each: true', 'проверить каждый элемент списка.'], ['@Type(() => OrderItemDto)', 'какой класс внутри списка.']],
        notes: 'Доп. вопрос: «а без @Type?» Элементы останутся простыми объектами без правил. С нашей настройкой pipe придёт 400 «items.0.property qty should not exist», без whitelist пройдёт даже qty 999.' },

      // ── тема 5: Swagger
      { self: 'Проверьте себя до объяснения: фронтенду нужен список всех маршрутов и полей. Откуда его взять?', type: 'quiz', vote: true,
        tag: 'как думаете', section: 'Swagger', title: 'Список <em>для фронтенда</em>', lead: 'Все маршруты и поля, всегда как в коде.', minutes: 2,
        question: 'Как сделать документацию API?', choices: ['Swagger соберёт её из кода', 'Описать маршруты в README руками', 'Отправить фронтенду файлы DTO', 'Пусть фронтенд сам пробует в Postman'], correct: 0,
        explain: 'Маршруты и DTO уже описаны в коде. Swagger читает их и строит страницу. Изменили DTO, страница изменилась тоже, а README пришлось бы править руками.', notes: 'Голосование до объяснения. Спросите: «что будет с README через месяц?» Он отстанет от кода.' },
      { self: 'Swagger строит страницу документации из кода. В main.ts её подключают один раз: на странице /docs видны все маршруты, у каждого кнопка «Try it out», чтобы отправить запрос прямо из браузера.\n\n`@ApiTags` собирает маршруты контроллера в группу, `@ApiProperty` добавляет к полю DTO пример и тип. Для необязательного поля то же делает `@ApiPropertyOptional()`.\n\nТо же описание в формате OpenAPI лежит на /docs-json: по нему фронтенд может собрать код для запросов.',
        id: 'swagger', focus: [[2, 5], [7, 9], [11, 13]], type: 'theory', tag: 'тема 5 из 5', section: 'Swagger', title: 'Документация <em>Swagger</em>',
        lead: 'Страница /docs строится из кода.', minutes: 3, file: 'main.ts · products.controller.ts · dto',
        code: '// main.ts, до app.listen(3000)\nconst config = new DocumentBuilder()\n  .setTitle("Склад API").setVersion("1.0").build();\nconst document = SwaggerModule.createDocument(app, config);\nSwaggerModule.setup("docs", app, document);\n\n@ApiTags("products")               // группа на странице\n@Controller("products")\nexport class ProductsController {}\n\nexport class CreateProductDto {\n  @ApiProperty({ example: "Вафли" })\n  title: string;\n}',
        items: [['/docs', 'Все маршруты и кнопка «Try it out».', 'Swagger UI — страница документации'], ['@ApiTags', 'Маршруты контроллера одной группой.', 'tags — группы'], ['@ApiProperty', 'Пример и тип поля. Необязательное: `@ApiPropertyOptional`.', 'OpenAPI — формат описания API']],
        notes: 'Покажите /docs вживую: Try it out, отправьте POST с ценой «дорого» и посмотрите ответ 400 со списком полей.' },
      { optional: true, self: 'Проверьте себя: Swagger подключён через setup("docs", …). Где открыть документацию?', type: 'quiz', vote: true, tag: 'проверка',
        section: 'Swagger', title: 'Где <em>документация</em>?', lead: 'SwaggerModule.setup("docs", app, document)', minutes: 2, question: 'Где открыть документацию?',
        choices: ['http://localhost:3000/docs', 'В файле README.md', 'В файле swagger.ts', 'http://localhost:3000/swagger'], correct: 0,
        explain: 'Первый аргумент setup это путь страницы. На /docs-json то же описание в формате OpenAPI.', notes: 'Голосование.' },
      { self: 'Типичные ошибки. Прочитайте, что хотели и что получилось, и ответьте на вопрос до того, как откроете исправление.', type: 'bugs', tag: 'отладка',
        section: 'Ошибки', title: 'Почему <em>не так</em>?', lead: 'Сначала читаем ответ 400 по полям.', minutes: 3,
        notes: 'Каждый раз спрашивайте: «ValidationPipe включён? у поля есть декоратор? из адреса пришла строка?»' },
      { type: 'type', project: 'Таблица рекордов', tag: 'проект урока', section: 'Практика', title: 'Проект <em>«Таблица рекордов»</em>', lead: 'Печатаете правила, и хакер с миллионом очков получает 400.', minutes: 13, self: 'Нажмите «Собрать проект»: код печатают поверх бледного образца, а ответы сервера видны рядом после каждого шага. Ответы записаны с настоящего запуска. В конце проект можно скачать, вписать рекорды своих друзей и отправить рекорд со страницы /docs.', notes: 'Каждый печатает в своём темпе. На слайде видно, сколько собрал каждый. Ждать всех не нужно: не успели, продолжат дома с того же места. После второго шага спросите: «почему не проходит даже честный рекорд Айбека?» Проверка включена, а в бланке ещё нет ни одного поля. После последнего: «откуда у правки правило про 500 очков?» Его взял PartialType из CreateRecordDto.' },
      { self: 'В классе эту практику каждый делает сам, шаг за шагом, а преподаватель помогает. Сделайте так же.\n\nСкачайте ZIP, распакуйте и откройте папку в VS Code. В терминале: npm install (один раз), потом npm start. Во втором терминале npm run check:api.',
        type: 'practice', practice: 'joint', tag: 'каждый сам', section: 'Практика', title: 'Практика: <em>склад с DTO</em>',
        lead: 'CreateDto, ValidationPipe, whitelist, PartialType, DTO строки запроса, Swagger.', minutes: 27, notes: 'Каждый делает сам по шагам ТЗ, вы ходите по классу и помогаете; где многие застряли, покажите шаг на экране. Сценарий: teacher/JOINT-GUIDE.md.' },
      { self: 'Проверьте себя: это те же пункты, что были на обложке. Получится сделать каждый без подсказки? Если не уверены, нажмите «К слайду» и вернитесь к теме.\n\nДальше самостоятельная работа. Домашнее задание ждёт в кабинете.',
        type: 'end', section: 'Итог', minutes: 3, notes: 'Откройте пункты по одному: группа говорит своими словами, вы открываете главное.' },
      { self: 'Весь урок на одном экране. Если какая-то строка непонятна, вернитесь к слайду с этой темой (кнопка «Слайды» внизу справа или клавиша G).',
        type: 'summary', part: 'concepts', tag: 'шпаргалка', section: 'Итог', title: 'Весь урок <em>на одном экране</em>',
        lead: 'Сфотографируйте или скачайте: она есть в архиве.', minutes: 1, notes: 'Не читайте: покажите и скажите, что она есть в архиве (SUMMARY.md).' },
      { self: 'Дополнительное задание: регистрация. Email, пароль с цифрой, ответ 409 на занятый email, профиль через OmitType и пароль в ответе не отдаём.\n\nПосле каждого шага проверяйте в /docs. В конце npm run check:api.',
        type: 'practice', practice: 'solo', tag: 'по желанию', section: 'Практика', title: 'Дополнительно: <em>регистрация</em>',
        lead: 'Email, пароль с цифрой, 409, профиль через OmitType, пароль не отдаём.', minutes: 15, notes: 'Для тех, кто сделал практику урока раньше. Не успели: по желанию дома.' },
    ],

    bugs: [
      { title: 'Проверка не работает', file: 'products.controller.ts · app.module.ts', problem: 'Описали DTO с правилами, а POST с ценой «дорого» принимается.', ask: 'Кто на самом деле сверяет DTO с запросом?', bad: '@Post() create(@Body() dto: CreateProductDto) {}\n// POST { "price": "дорого" } → 201', good: '{ provide: APP_PIPE,\n  useValue: new ValidationPipe({ … }) }', why: 'Декораторы только описывают правила. Сверяет ValidationPipe, и его надо включить.' },
      { title: 'type вместо class', file: 'create-product.dto.ts', problem: 'Описали DTO через type, и проверка молчит.', ask: 'Что остаётся от type после сборки?', bad: 'type CreateProductDto = {\n  title: string;\n};\n// проверка молчит', good: 'export class CreateProductDto {\n  @IsString() title: string;\n}', why: 'type исчезает при сборке: декораторам не к чему крепиться.' },
      { title: 'Поля позиции «лишние»', file: 'create-order.dto.ts', problem: 'Верная позиция заказа получает 400 «items.0.property productId should not exist», хотя поле в OrderItemDto есть.', ask: 'Знает ли проверка, какого класса элементы списка?', bad: '@ValidateNested({ each: true })\nitems: OrderItemDto[];\n// { productId: 1, qty: 2 } → 400', good: '@ValidateNested({ each: true })\n@Type(() => OrderItemDto)\nitems: OrderItemDto[];', why: 'Без @Type элементы списка простые объекты без правил. Для whitelist все их поля лишние.' },
      { title: 'Номер страницы строкой', file: 'list-query.dto.ts', problem: 'Запрос ?page=2 получает 400 «page must be an integer number».', ask: 'Каким приходит page из адреса?', bad: '@IsInt() page: number;\n// ?page=2 → 400', good: '@Type(() => Number) @IsInt()\npage: number;\n// + transform: true', why: 'Из адреса всё приходит строкой. Сначала превратить, потом проверить.' },
      { title: 'Лишнее поле сохранилось', problem: 'Клиент прислал лишнее поле role: admin, и оно сохранилось.', ask: 'Как выбрасывать поля без правил?', bad: 'new ValidationPipe()\n// POST { …, "role": "admin" }\n// → role в базе', good: 'new ValidationPipe({\n  whitelist: true,\n  forbidNonWhitelisted: true,\n})', why: 'По умолчанию поля без декораторов проходят как есть.' },
      { title: 'Пароль в ответе', file: 'users.service.ts', problem: 'Регистрация возвращает пользователя вместе с паролем.', ask: 'Что решает, какие поля отдавать?', bad: 'register(dto) {\n  this.users.push(user);\n  return user;  // с password\n}', good: 'const { password, ...rest } = user;\nreturn rest;', why: 'DTO проверяет то, что пришло. Что отдать в ответ, решает сервис.' },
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
      ['Проверка запроса', 'ValidationPipe', '«валидейшн пайп»', 'APP_PIPE'],
      ['Белый список', 'whitelist', '«вайтлист»', 'лишнее ✂'],
      ['Превращение', 'transform', '«трансформ»', '"2" → 2'],
      ['Ограничение', 'constraint', '«констрейнт»', '@Min(1)'],
      ['Необязательное поле', 'optional', '«опшнл»', '@IsOptional()'],
      ['Строка запроса', 'query string', '«квери стринг»', '?page=2&limit=10'],
      ['Вложенная проверка', 'nested validation', '«нестед»', '@ValidateNested'],
      ['Условная проверка', 'conditional validation', '«валидейт иф»', '@ValidateIf'],
      ['Регулярное выражение', 'regular expression', '«регэксп»', '@Matches(/…/)'],
      ['Производный DTO', 'mapped type', '«маппед тайп»', 'PartialType'],
      ['Документация API', 'Swagger / OpenAPI', '«сваггер»', '/docs'],
      ['Схема', 'schema', '«схема»', '/docs-json'],
      ['Пример значения', 'example', '«экзампл»', '@ApiProperty({ example })'],
    ],

    summary: [
      ['DTO', 'dto', ['Класс с декораторами class-validator.', '`@Body() dto: CreateProductDto`.', '`$property` в тексте ошибки станет именем поля.']],
      ['Правила', 'validators', ['`@IsString` `@IsInt` `@IsEnum` `@IsEmail`.', '`@Length` `@Min` `@Max` `@Matches`.', '`@IsOptional`: поле можно не присылать.']],
      ['ValidationPipe', 'pipe', ['`APP_PIPE` или `app.useGlobalPipes`: для всех запросов.', '`whitelist` выбросит лишнее, `forbidNonWhitelisted` ответит 400.', '`transform`: объект класса и числа из адреса.']],
      ['Строка запроса', 'query', ['`@Query() query: ListQueryDto`.', '`@Type(() => Number)` перед `@IsInt()`.', '`page: number = 1`: значение по умолчанию.']],
      ['DTO из DTO', 'mapped · nested', ['`PartialType(Create)` для PATCH, `OmitType` убирает поля.', '`PartialType(PickType(Create, ["title"]))`: только эти поля.', '`@ValidateNested({ each: true })` + `@Type`.', '`@ValidateIf((o) => …)`: проверка при условии.']],
      ['Swagger', 'docs', ['`DocumentBuilder` → `SwaggerModule.setup("docs")`.', '`@ApiTags`, `@ApiProperty({ example })`, `@ApiPropertyOptional()`.', '`/docs` с формами, `/docs-json` описание OpenAPI.']],
    ],
    exceptions: [
      'Без ValidationPipe декораторы ничего не проверяют.',
      'DTO только класс: type и interface исчезают при сборке.',
      '"90" в кавычках не проходит @IsInt: это строка.',
      'Из адреса всё строки: @Type(() => Number) и transform: true.',
      'Список объектов проверяется только с @ValidateNested и @Type вместе.',
      'whitelist молча выбрасывает лишнее, forbidNonWhitelisted отвечает 400.',
      'PartialType берите из @nestjs/swagger, иначе документация не увидит поля.',
      'Правила, которым нужны данные (email занят, товара нет), пишут в сервисе.',
      'DTO проверяет то, что пришло. Пароль из ответа убирает сервис.',
      '@IsOptional пропускает только null и undefined, пустую строку "" проверит.',
    ],
  };
})();
