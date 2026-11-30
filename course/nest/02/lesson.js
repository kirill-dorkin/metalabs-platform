/* NestJS #2. Контроллеры и маршруты: полный CRUD
   Переделан 27.11 ночью по образцу TypeScript #1 и порядку слайдов docs/STANDARD.md §2.6.0: цели и главное для итога, две разминки
   голосованием, «без кода» шаблоном движка (склад и накладные), у каждой темы вопрос до объяснения и действие после.
   Свой вид «запрос, данные, ответ» оставлен в теме REST; коды ответа вошли в неё же. Задания практики и домашнее задание прежние. */
(() => {
  const CODE = '@Controller("products")\nexport class ProductsController {\n  @Get() findAll(@Query("page", …) page: number) {}\n  @Get(":id") findOne(@Param("id", ParseIntPipe) id) {}\n  @Post() create(@Body() body) {}\n  @Put(":id") replace(@Param(…) id, @Body() body) {}\n  @Patch(":id") update(@Param(…) id, @Body() body) {}\n  @Delete(":id") @HttpCode(204) remove(@Param(…) id) {}\n}';
  const R = (id, title, price, stock) => ({ id, title, price, stock });
  const BASE = [R(1, 'Чай', 60, 40), R(2, 'Кофе', 120, 0), R(3, 'Сок', 90, 12)];
  // req — запрос; line — строка кода; rows — таблица после запроса; mark — какая строка изменилась
  const C = [
    { req: 'GET /products?page=1&limit=2', line: [3], rows: BASE, show: [1, 2], res: '200 · { items: [Чай, Кофе], total: 3, page: 1, pages: 2 }',
      say: 'Список отдаём страницами: page и limit из строки запроса. В ответе — не только товары, но и сколько их всего.', term: 'pagination' },
    { req: 'GET /products/2', line: [4], rows: BASE, mark: 2, res: '200 · { id: 2, title: "Кофе", … }',
      say: 'Один товар — по id из адреса. ParseIntPipe превращает "2" в число.', term: 'GET by id' },
    { req: 'POST /products  { title: "Вафли", price: 95 }', line: [5], rows: [...BASE, R(4, 'Вафли', 95, 0)], mark: 4, res: '201 · { id: 4, title: "Вафли", … }',
      say: 'POST создаёт. id выдаёт сервер, Nest сам отвечает 201 Created.', term: '201 Created' },
    { req: 'PUT /products/4  { title: "Вафли шок.", price: 110, stock: 15 }', line: [6], rows: [...BASE, R(4, 'Вафли шок.', 110, 15)], mark: 4, res: '200 · товар заменён целиком',
      say: 'PUT заменяет целиком: пришли все поля — записали все поля.', term: 'PUT — replace' },
    { req: 'PUT /products/4  { price: 120 }', line: [6], rows: [...BASE, R(4, 'Вафли шок.', 110, 15)], mark: 4, err: true, res: '400 · PUT заменяет целиком: нужны все поля',
      say: 'В PUT прислали одно поле — это ошибка клиента. Иначе остальные поля стёрлись бы.', term: '400 Bad Request' },
    { req: 'PATCH /products/4  { stock: 0 }', line: [7], rows: [...BASE, R(4, 'Вафли шок.', 110, 0)], mark: 4, res: '200 · изменён только stock',
      say: 'PATCH меняет только присланное. Остальные поля не трогаем.', term: 'PATCH — partial update' },
    { req: 'DELETE /products/4', line: [8], rows: BASE, res: '204 · без тела',
      say: 'Удалили — ответ 204 No Content: всё хорошо, а показывать нечего.', term: '204 No Content' },
    { req: 'GET /products/4', line: [4], rows: BASE, err: true, res: '404 · Нет товара 4',
      say: 'Товара больше нет — сервис бросает NotFoundException, Nest отвечает 404.', term: '404 Not Found' },
  ];

  window.LESSON = {
    track: 'nest', n: 2, title: 'Контроллеры и маршруты: полный CRUD', standard: 2,
    methods: ['Get', 'Post', 'Put', 'Patch', 'Delete', 'HttpCode', 'Param', 'Query', 'Body', 'ParseIntPipe', 'DefaultValuePipe', 'ParseBoolPipe', 'ParseEnumPipe', 'NotFoundException', 'BadRequestException', 'ConflictException'],
    materials: {
      joint: { title: 'Практика: склад магазина', files: ['src/TASK.ts', 'src/products/products.controller.ts', 'src/products/products.service.ts', 'src/check.ts', 'package.json'] },
      solo: { title: 'Дополнительно: библиотека', files: ['src/TASK.ts', 'src/books/books.controller.ts', 'src/books/books.service.ts', 'src/check.ts', 'package.json'] },
      homework: { title: 'Домашнее задание: CRUD категорий', files: ['src/TASK.ts', 'src/catalog/catalog.service.ts', 'src/catalog/categories.controller.ts', 'src/catalog/products.controller.ts', 'src/check.ts', 'package.json'] },
    },
    platform: {
      homework: `«CRUD категорий»

Полный CRUD каталога: категории и товары в них. Список с сортировкой, получение по id, создание с уникальным slug (409), PUT и PATCH, статистика выше :id, вложенный маршрут /categories/:id/products со страницами, добавление товара в категорию, запрет удалить категорию с товарами (409) и удаление товара с кодом 204. Два контроллера — один сервис.

Как делать:
1. Скачайте homework.zip и распакуйте. Откройте папку в VS Code.
2. В терминале один раз: npm install
3. Запуск: npm start — http://localhost:3000 (после изменений — Ctrl+C и снова npm start).
4. Проверка: npm run check:api — сравните строки с «Проверка:» в src/TASK.ts.
5. Проверка типов: npm run check — 0 ошибок.

Что нужно сделать (10 шагов):
• список, ?sort через ParseEnumPipe, одна категория и 404;
• POST с проверкой и 409 на занятый slug;
• PUT (всё целиком) и PATCH (часть);
• GET /categories/stats выше :id;
• GET и POST /categories/:id/products со страницами;
• DELETE категории (409, если есть товары) и DELETE /products/:id — 204.

В конце TASK.ts письменно ответьте на 3 вопроса.
Если что-то забыли — презентация урока или шпаргалка SUMMARY.md в архиве.`,
    },

    cover: {
      goals: [
        // третье значение — главное по теме одной строкой: его учитель открывает в итоге урока (docs/STANDARD.md §2.6.3)
        ['Описать ресурс шестью маршрутами REST', 'rest', 'Существительное в пути, действие методом, результат кодом'],
        ['Отличить замену PUT от изменения PATCH', 'putpatch', 'PUT присылает объект целиком, PATCH только то, что меняют'],
        ['Разобрать параметры запроса через pipes', 'pipes', '`DefaultValuePipe`, `ParseIntPipe`, `ParseEnumPipe` по очереди'],
        ['Отдать список страницами', 'paging', 'Фильтр, сортировка копии, срез; в ответе items и total'],
        ['Сделать вложенный маршрут', 'nested', '`/categories/1/products`: categoryId из адреса, слово выше :id'],
      ],
    },
    end: {
      next: 'NestJS #3: внедрение зависимостей и модули.',
    },

    // «Без кода» (шаблон движка scene): склад, накладная и ответ кладовщика; CRUD так же
    scene: { main: { steps: [{ art: 'cells', title: 'СКЛАД', items: ['чай', 'кофе', 'какао'], mark: 1, label: 'Склад', say: 'Склад это ресурс: товары на полках. С ним делают шесть действий: посмотреть все, один, добавить, заменить, поправить, убрать.' }, { art: 'form', title: 'НАКЛАДНАЯ', rows: [['Действие', 'изменить'], ['Товар', 'кофе'], ['Остаток', '12']], edit: 1, label: 'Накладная', say: 'Каждое действие оформляют накладной: что сделать и с каким товаром. Кладовщик отвечает: готово или такого нет.' }, { art: 'editor', label: 'NestJS', ok: true, lines: ['PATCH /products/2', '{ "stock": 12 }'], bad: [2, 2, 9], tip: 'только поле', say: 'В REST то же: путь называет товар, метод говорит действие, а код ответа сообщает результат.' }], sum: 'Ресурс, шесть действий методами HTTP и код ответа на каждое.', term: 'CRUD — создать, прочитать, изменить, удалить' } },

    views: {
      // Запрос → таблица данных → ответ
      crud(s, st, h) {
        const i = Math.max(0, Math.min(st.step || 0, C.length - 1)), t = C[i];
        const rows = t.rows.map((r) => '<tr class="' + (t.mark === r.id ? 'hit' : '') + (t.show && !t.show.includes(r.id) ? ' dim' : '') + '"><td>' + r.id + '</td><td>' + h.esc(r.title) + '</td><td>' + r.price + '</td><td>' + r.stock + '</td></tr>').join('');
        return '<div class="pair ns-pair"><div class="pane left"><div class="pane-heading"><span>products.controller.ts</span><span>ШАГ ' + (i + 1) + ' / ' + C.length + '</span></div>' + h.codeWindow(CODE, { active: t.line, caption: 'products.controller.ts' }) + h.stepButtons(i, C.length) + '</div>'
          + '<div class="pane right"><div class="cr-req"><span class="caps">запрос</span><b>' + h.esc(t.req) + '</b></div>'
          + '<div class="mem-step">' + h.rich(t.say) + h.term(t.term) + '</div>'
          + '<div class="cr-table"><span class="caps">данные в сервисе</span><table><thead><tr><th>id</th><th>title</th><th>price</th><th>stock</th></tr></thead><tbody>' + rows + '</tbody></table></div>'
          + '<div class="ns-res' + (t.err ? ' err' : '') + '"><span class="caps">ответ</span><b>' + h.esc(t.res) + '</b></div></div></div>';
      },
    },

    slides: [
      { self: 'Тема урока: полный CRUD. Шесть маршрутов ресурса, PUT и PATCH, параметры через pipes, список страницами и вложенные маршруты.\n\nНа обложке пять умений: в конце урока проверьте по ним себя.',
        type: 'cover', section: 'Начало', minutes: 1, notes: 'Прочитайте вслух пять пунктов. Урок плотный: следите за временем, тема страниц короткая.' },
      { self: 'Разминка по уроку NestJS #1: ParseIntPipe делает из строки число. Если в адресе не число, он отвечает 400 сам.\n\nСегодня pipes будет больше.',
        type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>ParseIntPipe</em>', lead: 'Урок NestJS #1.', minutes: 2,
        code: '@Get(":id")\nfindOne(@Param("id", ParseIntPipe) id: number) {}\n\n// GET /menu/abc', question: 'Что ответит сервер?',
        choices: ['400: «abc» не число', '404', '200 и пустой ответ', '500'], correct: 0,
        explain: 'ParseIntPipe проверяет до метода: «abc» не число, ответ 400. В сам метод запрос не дойдёт.', notes: 'Голосование.' },
      { self: 'Разминка по уроку Node #3: после удаления в ответе нечего возвращать, поэтому код 204 без тела.\n\nСегодня коды ответа для всех шести действий.',
        type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>REST</em>', lead: 'Урок Node #3: коды ответа.', minutes: 2,
        code: 'DELETE /orders/5', question: 'Какой код после успешного удаления?', choices: ['204', '200', '201', '404'], correct: 0,
        explain: '204 No Content: удалили, в ответе пусто. 201 для создания, 404 если такого не было.', notes: 'Голосование.' },
      { self: 'CRUD похож на работу склада: товары на полках, и с ними делают шесть действий по накладной. Кладовщик отвечает, получилось или нет.\n\nВ REST путь называет товар, метод говорит действие, код ответа сообщает результат.\n\nЛистайте шаги кнопкой «Следующий шаг».',
        type: 'scene', demo: 'main', id: 'life', tag: 'без кода', section: 'Идея', title: 'CRUD: <em>склад и накладные</em>', lead: 'Шесть действий с ресурсом.',
        minutes: 2, notes: 'Без кода. Спросите: «что ответит кладовщик, если товара нет?» Такого нет: 404.' },
      { self: 'У ресурса шесть действий. Путь это существительное во множественном числе: /products. Что сделать, говорит метод. Чем кончилось, говорит код.\n\n200 прочитали, 201 создали, 204 удалили. 400 данные не те, 404 записи нет, 409 мешают другие данные.',
        id: 'rest', focus: [[1, 2], [3, 6], [8, 9]], type: 'theory', tag: 'тема 1 из 5', section: 'Маршруты', title: 'Ресурс и <em>шесть действий</em>',
        lead: 'Путь, метод и код.', minutes: 3, lang: 'sh',
        code: 'GET    /products          список      200\nGET    /products/7        один        200 · 404\nPOST   /products          создать     201 · 400\nPUT    /products/7        заменить    200 · 400 · 404\nPATCH  /products/7        изменить    200 · 404\nDELETE /products/7        удалить     204 · 404\n\n# путь: существительное во множественном числе\n# действие: метод HTTP',
        items: [['Чтение', 'GET списка и одного: 200 или 404.', 'read — чтение'], ['Изменения', 'POST 201, PUT и PATCH 200, DELETE 204.', 'write — запись'], ['Путь и метод', 'Путь называет ресурс, метод действие.', 'resource — ресурс']],
        notes: '409 Conflict: запрос верный, но мешают другие данные. Например, имя занято или в категории есть товары.' },
      { self: 'Проверьте себя: каким кодом ответить на PATCH, который успешно поменял цену?', type: 'quiz', vote: true, tag: 'проверка', section: 'Маршруты',
        title: 'Код <em>изменения</em>', lead: 'PATCH прошёл.', minutes: 2, question: 'Какой код после успешного PATCH?',
        choices: ['200 и изменённая запись', '201', '204', '409'], correct: 0,
        explain: 'Изменение отвечает 200 и возвращает обновлённую запись. 201 только для создания, 204 для удаления без тела.', notes: 'Голосование.' },
      { self: 'Пройдите по шагам шесть запросов к складу: что пришло, что стало с данными и какой код ответа вернулся.', type: 'crud', tag: 'карта', section: 'Маршруты', title: 'Запрос → <em>данные</em> → ответ', lead: 'Нажимайте «Следующий шаг»: как каждый метод меняет данные.', minutes: 3, steps: C.length, notes: 'Главное: PUT — всё целиком, PATCH — часть, DELETE — 204 без тела.' },
      { self: 'Проверьте себя до объяснения: на PUT /products/7 пришло только { "price": 90 }. Что сделать серверу?', type: 'quiz', vote: true,
        tag: 'как думаете', section: 'PUT и PATCH', title: 'PUT <em>с одним полем</em>', lead: 'PUT /products/7', minutes: 2,
        code: 'PUT /products/7\n{ "price": 90 }', question: 'Что сделать серверу?',
        choices: ['400: PUT требует объект целиком', 'Поменять только цену', 'Удалить остальные поля молча', '404'], correct: 0,
        explain: 'PUT заменяет запись целиком: без всех полей это ошибка 400. Чтобы поменять одно поле, есть PATCH.', notes: 'Голосование до объяснения.' },
      { self: 'PUT заменяет запись целиком: присылают объект со всеми полями. Не хватает поля: 400.\n\nPATCH меняет часть: присылают только то, что меняют.\n\nid берут из адреса, а не из тела: id из тела отбрасывают.',
        id: 'putpatch', focus: [[1, 7], [9, 14], [12, 12]], type: 'theory', tag: 'тема 2 из 5', section: 'PUT и PATCH', title: 'Заменить <em>или</em> изменить',
        lead: 'Целиком или только присланное.', minutes: 2, file: 'products.controller.ts',
        code: '@Put(":id")      // всё целиком\nreplace(@Param("id", ParseIntPipe) id: number,\n        @Body() body: Partial<Product>) {\n  if (!body.title || body.stock === undefined)\n    throw new BadRequestException("Нужны все поля");\n  return this.service.replace(id, body);\n}\n\n@Patch(":id")    // только присланное\nupdate(@Param("id", ParseIntPipe) id: number,\n       @Body() body: Partial<Product>) {\n  const { id: _skip, ...changes } = body;\n  return this.service.update(id, changes);\n}',
        items: [['PUT', 'Объект целиком. Нет поля: 400.', 'replace — замена'], ['PATCH', 'Только то, что меняют.', 'partial update — частичное изменение'], ['id не меняем', 'id из адреса, из тела отбрасываем.', 'immutable id — неизменный id']],
        notes: 'Связь с JS #20: const { id, ...changes } убирает id из тела.' },
      { self: 'Попробуйте сами: изменить у товара только присланные поля, не трогая id.', type: 'try', tag: 'пропуски', section: 'PUT и PATCH',
        title: 'Измените <em>часть</em>', lead: 'Скажите, что вписать вместо ___. Потом откроем решение.', minutes: 2,
        code: [['задача', '// изменить товар:\n//   только присланные поля\n//   id из тела не берём']], file: 'products.controller.ts',
        task: 'Что вписать вместо каждого ___?',
        how: '@___(":id")\nupdate(@Param("id", ParseIntPipe) id: number,\n       @Body() body: Partial<Product>) {\n  const { id: _skip, ___changes } = body;\n  return this.service.update(id, changes);\n}',
        answer: '@Patch(":id")\nupdate(@Param("id", ParseIntPipe) id: number,\n       @Body() body: Partial<Product>) {\n  const { id: _skip, ...changes } = body;\n  return this.service.update(id, changes);\n}',
        lines: [['@Patch', 'изменить только часть.'], ['...changes', 'все поля тела, кроме id.']],
        notes: 'Доп. вопрос: «а @Put?» Тогда проверяем, что пришли все поля.' },
      { self: 'Проверьте себя до объяснения: пришёл GET /products без ?page. Что будет в page?', type: 'quiz', vote: true, tag: 'как думаете', section: 'Pipes',
        title: 'Без <em>?page</em>', lead: 'GET /products', minutes: 2, code: '@Query("page", new DefaultValuePipe(1), ParseIntPipe)\npage: number',
        question: 'Что в page?', choices: ['1', 'undefined', 'NaN', '400'], correct: 0,
        explain: 'Pipes работают по очереди: DefaultValuePipe подставил 1, ParseIntPipe проверил число. Без первого ParseIntPipe ответил бы 400.',
        notes: 'Голосование до объяснения.' },
      { self: 'Pipes проверяют и превращают параметр по очереди, слева направо. DefaultValuePipe подставляет значение, если параметра нет.\n\nParseEnumPipe пропускает только значения из enum, иначе 400.\n\nParseBoolPipe с optional: true делает из "true" значение true, а без параметра оставляет undefined.',
        id: 'pipes', focus: [[3, 4], [5, 7], [8, 9]], type: 'theory', tag: 'тема 3 из 5', section: 'Pipes', title: 'Pipes <em>по очереди</em>',
        lead: 'Подставить, проверить, превратить.', minutes: 3, file: 'products.controller.ts',
        code: '@Get()\nfindAll(\n  @Query("page", new DefaultValuePipe(1), ParseIntPipe)\n  page: number,\n  @Query("sort", new DefaultValuePipe(Sort.Id),\n                 new ParseEnumPipe(Sort))\n  sort: Sort,\n  @Query("inStock", new ParseBoolPipe({ optional: true }))\n  inStock?: boolean,\n) {}\n\n// enum Sort: "id" | "price" | "-price"',
        items: [['DefaultValuePipe', 'Нет параметра: подставит значение.', 'default value — значение по умолчанию'], ['ParseEnumPipe', 'Только значения из enum, иначе 400.', 'enum — перечисление'], ['optional: true', 'Нет параметра: undefined без ошибки.', 'optional — необязательный']],
        notes: 'Порядок pipes важен: сначала значение по умолчанию, потом проверка.' },
      { self: 'Проверьте себя: пришёл GET /products?sort=color. Что получит клиент?', type: 'quiz', vote: true, tag: 'проверка', section: 'Pipes',
        title: 'Какой <em>ответ</em>?', lead: '?sort=color', minutes: 2,
        code: '@Query("sort", new DefaultValuePipe(Sort.Id),\n               new ParseEnumPipe(Sort)) sort: Sort\n\n// GET /products?sort=color',
        question: 'Что получит клиент?', choices: ['400: такого значения нет в enum', '200, сортировка по id', '404', '500'], correct: 0,
        explain: 'sort пришёл, значит значение по умолчанию не нужно. ParseEnumPipe не нашёл color в Sort и ответил 400.', notes: 'Голосование.' },
      { self: 'Проверьте себя до объяснения: список нужен страницами и с фильтром. Что делать сначала?', type: 'quiz', vote: true, tag: 'как думаете',
        section: 'Страницы', title: 'Что <em>сначала</em>?', lead: 'Фильтр, сортировка и страница.', minutes: 2, question: 'В каком порядке?',
        choices: ['Фильтр, сортировка, страница', 'Страница, потом фильтр', 'Неважно', 'Только сортировка'], correct: 0,
        explain: 'Если сначала взять страницу, фильтр и сортировка сработают только на ней. Страница всегда последняя.', notes: 'Голосование до объяснения.' },
      { self: 'Список отдают в три шага: фильтр, сортировка копии ([...list], потому что sort меняет массив), срез нужной страницы.\n\nВ ответе не только товары: total, page и pages, чтобы фронтенд нарисовал кнопки страниц.',
        id: 'paging', focus: [[3, 4], [5, 5], [6, 11]], type: 'theory', tag: 'тема 4 из 5', section: 'Страницы', title: 'Список <em>страницами</em>',
        lead: 'Фильтр, сортировка, страница.', minutes: 2, file: 'products.service.ts',
        code: 'findAll(q: ListQuery) {\n  let list = this.products;\n  if (q.category) list = list.filter(…);   // 1. фильтр\n  const sorted = [...list].sort(…);        // 2. сортировка\n  const start = (q.page - 1) * q.limit;    // 3. страница\n  return {\n    items: sorted.slice(start, start + q.limit),\n    total: sorted.length,\n    page: q.page,\n    pages: Math.ceil(sorted.length / q.limit),\n  };\n}\n// GET /products?page=2&limit=3',
        items: [['Порядок', 'Фильтр, сортировка, страница.', 'pipeline — цепочка'], ['Начало страницы', '(page − 1) × limit.', 'offset — сдвиг'], ['Ответ', 'items, total, page, pages для кнопок.', 'paginated response — ответ страницами']],
        notes: 'Связь с JS #13: sort меняет исходный массив, поэтому копия.' },
      { self: 'Попробуйте сами: вычислите начало страницы и возьмите её товары.', type: 'try', tag: 'пропуски', section: 'Страницы',
        title: 'Возьмите <em>страницу</em>', lead: 'Скажите, что вписать вместо ___. Потом откроем решение.', minutes: 2,
        code: [['задача', '// страница page, по limit штук:\n//   page = 2, limit = 3:\n//   товары с 3-го по 5-й (с нуля)']], file: 'products.service.ts',
        task: 'Что вписать вместо каждого ___?', how: 'const start = (q.page - 1) * ___;\nconst items = sorted.___(start, start + q.limit);',
        answer: 'const start = (q.page - 1) * q.limit;\nconst items = sorted.slice(start, start + q.limit);',
        lines: [['(page − 1) * limit', 'сколько товаров пропустить.'], ['slice', 'кусок массива, исходный не меняется.']],
        notes: 'Доп. вопрос: «сколько всего страниц?» Math.ceil(total / limit).' },
      { self: 'Проверьте себя до объяснения: маршрут :id стоит выше маршрута stats. Пришёл GET /categories/stats. Что ответит сервер?', type: 'quiz', vote: true,
        tag: 'как думаете', section: 'Вложенные', title: 'Порядок <em>маршрутов</em>', lead: ':id выше stats.', minutes: 2,
        code: '@Get(":id")\nfindOne(@Param("id", ParseIntPipe) id: number) {}\n\n@Get("stats")\nstats() {}\n\n// GET /categories/stats',
        question: 'Что ответит сервер?', choices: ['400: «stats» не число', '200 и статистика', '404', '500'], correct: 0,
        explain: 'Маршруты проверяются сверху вниз. :id подходит к любому слову, и ParseIntPipe не смог сделать число из «stats». Маршрут-слово ставят выше :id.',
        notes: 'Голосование до объяснения.' },
      { self: 'Связь в адресе: /categories/1/products это товары категории 1. categoryId берут из :id адреса, а не из тела.\n\nМаршрут-слово (stats) ставят выше :id, иначе :id перехватит его.\n\nДва контроллера (категории и товары) могут работать с одним сервисом: оба в providers одного модуля.',
        id: 'nested', focus: [[4, 5], [3, 3], [11, 12]], type: 'theory', tag: 'тема 5 из 5', section: 'Вложенные', title: 'Вложенные <em>маршруты</em>',
        lead: 'Связь в адресе.', minutes: 2, file: 'categories.controller.ts',
        code: '@Controller("categories")\nexport class CategoriesController {\n  @Get("stats") stats() {}               // слово выше\n  @Get(":id") findOne(…) {}\n  @Get(":id/products") products(…) {}    // товары категории\n  @Post(":id/products") add(…) {}   // categoryId из :id\n}\n\n@Controller("products")\nexport class ProductsController {\n  @Delete(":id") @HttpCode(204) remove(…) {}\n}\n// два контроллера, один CatalogService',
        items: [['Связь в адресе', '/categories/1/products: товары категории 1.', 'nested route — вложенный маршрут'], ['Слово выше :id', 'Иначе :id перехватит stats.', 'route order — порядок маршрутов'], ['Один сервис', 'Оба контроллера в одном модуле.', 'shared provider — общий сервис']],
        notes: 'Связь с Node #3: порядок маршрутов важен и там.' },
      { self: 'Проверьте себя: товар добавляют в категорию 3 запросом POST /categories/3/products. Откуда взять categoryId?', type: 'quiz', vote: true,
        tag: 'проверка', section: 'Вложенные', title: 'Откуда <em>categoryId</em>?', lead: 'POST /categories/3/products', minutes: 2,
        question: 'Откуда взять categoryId?', choices: ['Из адреса, :id', 'Из тела', 'Из ?строки', 'Из заголовка'], correct: 0,
        explain: 'Категория уже названа в адресе. Если взять её из тела, клиент может прислать другую, и данные разойдутся.', notes: 'Голосование.' },
      { self: 'Типичные ошибки. Прочитайте, что хотели и что получилось, и ответьте на вопрос до того, как откроете исправление.', type: 'bugs', tag: 'отладка',
        section: 'Ошибки', title: 'Почему <em>не так</em>?', lead: 'Сначала смотрим код ответа и порядок маршрутов.', minutes: 3,
        notes: 'Каждый раз спрашивайте: «какой маршрут сработал? какой pipe ответил?»' },
      { type: 'type', tag: 'на время', section: 'Практика', title: 'Печатаем <em>код</em>', lead: 'Код из тем урока: наберите его сами и сравните с прошлым разом.', minutes: 5, self: "Нажмите на код и печатайте прямо по нему, пока идёт время. Ещё не набранное — бледное, набранное верно — ярким цветом, ошибка — красным. Раскладка — английская. Отступы в начале строк можно не ставить. Результат — знаков в минуту: в следующий раз сравните с собой.", notes: 'Выберите время на код (− и +) и нажмите «Старт» — у всех пойдёт время; самим печатать не нужно. Под кодом видно, кто сколько набрал. «Закончить» — остановить раньше, «Следующий код» — дальше. Цель — привычка печатать код быстро, а не соревнование: результат каждый видит только свой.' },
      { self: 'В классе эту практику каждый делает сам, шаг за шагом, а преподаватель помогает. Сделайте так же.\n\nСкачайте ZIP, распакуйте и откройте папку в VS Code. В терминале: npm install (один раз), потом npm run start:dev. Во втором терминале npm run check:api.',
        type: 'practice', practice: 'joint', tag: 'каждый сам', section: 'Практика', title: 'Практика: <em>склад магазина</em>',
        lead: 'Страницы, сортировка, фильтры, PUT, PATCH, DELETE 204.', minutes: 35, notes: 'Каждый делает сам по шагам ТЗ, вы ходите по классу и помогаете; где многие застряли, покажите шаг на экране. Сценарий: teacher/JOINT-GUIDE.md.' },
      { self: 'Проверьте себя: это те же пункты, что были на обложке. Получится сделать каждый без подсказки? Если не уверены, нажмите «К слайду» и вернитесь к теме.\n\nПотом пройдите тест урока. Дальше самостоятельная работа и домашнее задание.',
        type: 'end', section: 'Итог', minutes: 3, notes: 'Откройте пункты по одному: группа говорит своими словами, вы открываете главное. Потом тест урока.' },
      { self: 'Весь урок на одном экране. Если какая-то строка непонятна, вернитесь к слайду с этой темой (кнопка «Слайды» внизу справа или клавиша G).',
        type: 'summary', part: 'concepts', tag: 'шпаргалка', section: 'Итог', title: 'Весь урок <em>на одном экране</em>',
        lead: 'Сфотографируйте или скачайте: она есть в архиве.', minutes: 1, notes: 'Не читайте: покажите и скажите, что она есть в архиве (SUMMARY.md).' },
      { self: 'Дополнительное задание: библиотека. То же на книгах: страницы по две, enum, фильтры и полный CRUD.\n\nПосле каждого шага проверяйте запросом. В конце npm run check:api.',
        type: 'practice', practice: 'solo', tag: 'по желанию', section: 'Практика', title: 'Дополнительно: <em>библиотека</em>',
        lead: 'Страницы по 2, enum, фильтры, полный CRUD.', minutes: 15, notes: 'Для тех, кто сделал практику урока раньше. Не успели: по желанию дома.' },
    ],

    bugs: [
      { title: 'PUT стёр поля', problem: 'PUT прислал только цену — название осталось старым, а ждали 400.', ask: 'Что обещает PUT?', bad: 'replace(id, body) {\n  Object.assign(product, body);\n}\n// PUT { price } → title остался старым,\n// а должен был быть 400', good: 'if (!body.title || body.stock === undefined)\n  throw new BadRequestException(…);', why: 'PUT обещает замену целиком — без всех полей это ошибка клиента.' },
      { title: 'stock 0 — «нет поля»', problem: 'Хотели поставить остаток 0, а сервер отвечает 400 «нет поля».', ask: 'Что проверяет условие !body.stock?', bad: 'if (!body.stock) throw …\n// PUT { …, stock: 0 } → 400', good: 'if (body.stock === undefined) throw …', why: '0 — falsy. Проверяйте именно undefined.' },
      { title: 'ParseIntPipe на пустом', problem: 'Хотели страницу 1 по умолчанию, а GET /products отвечает 400.', ask: 'В каком порядке работают pipes?', bad: '@Query("page", ParseIntPipe,\n  new DefaultValuePipe(1))\n// GET /products → 400', good: '@Query("page",\n  new DefaultValuePipe(1), ParseIntPipe)', why: 'Pipes работают слева направо: сначала подставить, потом проверить.' },
      { title: 'Сортировка испортила данные', problem: 'Хотели отсортированный список, а порядок в «базе» тоже поменялся.', ask: 'Что sort делает с массивом?', bad: 'const sorted = this.products.sort(…);\n// порядок в «базе» поменялся', good: 'const sorted = [...this.products].sort(…);', why: 'sort меняет исходный массив — сортируем копию.' },
      { title: 'DELETE вернул тело', problem: 'Удалили товар — сервер ответил 200 с телом, а фронтенд ждёт 204.', ask: 'Что принято отвечать на удаление?', bad: '@Delete(":id")\nremove(…) { return { ok: true }; }\n// 200, а фронтенд ждёт 204', good: '@Delete(":id")\n@HttpCode(204)\nremove(…) { this.service.remove(id); }', why: 'Договорённость: удалили — 204 без тела.' },
      { title: 'categoryId из тела', problem: 'Хотели добавить товар в категорию из адреса, а берём categoryId из тела.', ask: 'Откуда брать категорию?', bad: '@Post(":id/products")\nadd(@Body() body) {\n  return this.s.add(body.categoryId, body);\n}', good: 'add(@Param("id", ParseIntPipe) id: number,\n    @Body() body) {\n  return this.s.add(id, body);\n}', why: 'Категория уже указана в адресе — её и берём.' },
    ],

    practice: {
      joint: {
        title: 'Склад магазина', files: 'src/TASK.ts',
        tasks: [
          ['Страницы', 'DefaultValuePipe', 'page'],
          ['Лимит', 'limit', 'pages'],
          ['Сортировка', 'ParseEnumPipe', 'enum'],
          ['Фильтры', 'ParseBoolPipe', 'optional'],
          ['Один', 'проверка', '404'],
          ['Создать', 'строже', '400'],
          ['PUT', 'целиком', 'НОВОЕ'],
          ['PATCH · DELETE', 'часть · 204', 'НОВОЕ'],
        ],
      },
      solo: {
        title: 'Библиотека', files: 'src/TASK.ts',
        tasks: [
          ['Страницы', 'по 2', 'page'],
          ['Сортировка', '-year', 'enum'],
          ['Фильтры', 'author', 'available'],
          ['Один', 'есть', '404'],
          ['Добавить', 'год', '400'],
          ['PUT', 'целиком', 'available'],
          ['PATCH', 'часть', 'id'],
          ['Удалить', 'дважды', '204 · 404'],
        ],
      },
    },

    glossary: [
      ['Ресурс', 'resource', '«ресурс»', '/products'],
      ['Создать · прочитать · изменить · удалить', 'CRUD', '«крад»', 'POST GET PATCH DELETE'],
      ['Заменить целиком', 'PUT', '«пут»', '@Put(":id")'],
      ['Изменить часть', 'PATCH', '«патч»', '@Patch(":id")'],
      ['Нет содержимого', 'No Content', '«ноу контент»', '204'],
      ['Конфликт', 'Conflict', '«конфликт»', '409'],
      ['Постраничный вывод', 'pagination', '«пагинация»', '?page&limit'],
      ['Значение по умолчанию', 'default value', '«дефолт»', 'DefaultValuePipe'],
      ['Перечисление', 'enum', '«енам»', 'ParseEnumPipe'],
      ['Необязательный', 'optional', '«опшнл»', '{ optional: true }'],
      ['Вложенный маршрут', 'nested route', '«нестед роут»', '/categories/:id/products'],
      ['Параметр пути', 'path param', '«пас парам»', '@Param("id")'],
      ['Строка запроса', 'query string', '«квери»', '@Query("page")'],
      ['Тело запроса', 'request body', '«боди»', '@Body()'],
    ],

    summary: [
      ['REST', 'resource', ['`/products` — существительное.', 'Метод — действие: GET, POST, PUT, PATCH, DELETE.', 'Код — результат.']],
      ['PUT и PATCH', 'update', ['PUT — объект целиком, нет поля → 400.', 'PATCH — только присланное.', 'id — из адреса.']],
      ['Pipes', 'pipes', ['Слева направо: `DefaultValuePipe` → `ParseIntPipe`.', '`new ParseEnumPipe(Sort)` — только из enum.', '`ParseBoolPipe({ optional: true })`.']],
      ['Страницы', 'pagination', ['Фильтр → сортировка (копия) → slice.', '`{ items, total, page, pages }`.', '`?page=2&limit=3`.']],
      ['Вложенные', 'nested', ['`@Get(":id/products")`.', 'categoryId — из адреса.', 'Два контроллера — один сервис.']],
      ['Коды', 'status', ['200 · 201 сам · `@HttpCode(204)`.', '400 данные · 404 нет записи.', '409 — мешают другие данные.']],
    ],
    exceptions: [
      'PUT без всех полей — 400, иначе часть данных пропадёт.',
      'stock: 0 — тоже значение: проверяйте === undefined, а не !stock.',
      'DefaultValuePipe — раньше ParseIntPipe, иначе пустой параметр даст 400.',
      'ParseEnumPipe не пустит значение не из enum — 400 до вызова метода.',
      'Без { optional: true } ParseBoolPipe требует параметр всегда.',
      'sort меняет массив — сортируйте копию [...list].',
      'DELETE с @HttpCode(204) ничего не возвращает.',
      'id не меняем через PATCH — берём из адреса.',
      'Слова (stats) — выше :id и :id/products.',
      '409 — запрос верный, но мешают данные: slug занят, есть товары.',
    ],
  };
})();
