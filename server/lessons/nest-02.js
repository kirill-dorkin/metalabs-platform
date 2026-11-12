/* NestJS #2. Контроллеры и маршруты: полный CRUD */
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
    track: 'nest', n: 2, title: 'Контроллеры и маршруты: полный CRUD',
    methods: ['Get', 'Post', 'Put', 'Patch', 'Delete', 'HttpCode', 'Param', 'Query', 'Body', 'ParseIntPipe', 'DefaultValuePipe', 'ParseBoolPipe', 'ParseEnumPipe', 'NotFoundException', 'BadRequestException', 'ConflictException'],
    materials: {
      joint: { title: 'Вместе: склад магазина', files: ['src/TASK.ts', 'src/products/products.controller.ts', 'src/products/products.service.ts', 'src/check.ts', 'package.json'] },
      solo: { title: 'Самостоятельно: библиотека', files: ['src/TASK.ts', 'src/books/books.controller.ts', 'src/books/books.service.ts', 'src/check.ts', 'package.json'] },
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
      h1: 'Полный<br><span>CRUD</span>',
      sub: 'Шесть маршрутов на каждый ресурс: список страницами, один, создать, заменить, изменить, удалить. И правильный код ответа на каждый случай.',
      pills: ['@Put · @Patch', '204', 'DefaultValuePipe', 'ParseEnumPipe', '?page&limit', '/:id/products'],
      console: [['POST', '201', 'number'], ['PUT', 'всё целиком', 'string'], ['PATCH', 'только часть', 'string'], ['DELETE', '204', 'number']],
      input: '@Patch(":id")',
      caption: 'nestjs',
    },
    end: {
      h1: 'Ресурс —<br><em>шесть маршрутов.</em>',
      p: 'Список отдаём страницами, параметры проверяют pipes, PUT заменяет целиком, PATCH — часть, DELETE отвечает 204. Вложенный адрес показывает связь: товары категории. Ошибки — исключениями с нужным кодом.',
      tags: ['@Get() · ?page&limit', '@Put(":id") — целиком', '@Patch(":id") — часть', '@Delete(":id") @HttpCode(204)', 'new ParseEnumPipe(Sort)'],
      next: 'внедрение зависимостей и модули.',
    },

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

    guess: {
      main: {
        prompt: 'какой код?', cols: 4,
        items: [['POST создал товар', '201', 'number'], ['DELETE удалил', '204', 'number'], ['GET /products/99', '404', 'error'], ['?page=abc', '400', 'error'],
          ['slug уже занят', '409', 'error'], ['PATCH { price }', '200', 'number'], ['PUT без половины полей', '400', 'error'], ['?sort=color при enum', '400', 'error']],
      },
    },

    slides: [
      { type: 'cover', section: 'Начало', minutes: 1, notes: 'NestJS #2. На уроке 1 сделали первые маршруты. Сегодня — полный набор для ресурса и правильные коды. План: 5 — разминка, 30 — теория и схема, 35 — вместе, 15 — сами, 5 — итог.' },
      { type: 'quiz', tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>порядок</em>', lead: 'Урок 1.', minutes: 2,
        code: '@Get(":id")\nfindOne(@Param("id", ParseIntPipe) id: number) {}\n\n@Get("stats")\nstats() {}\n\n// GET /categories/stats → ?', question: 'Что ответит сервер?', choices: ['200 и статистика', '400 — «stats» не число', '404', '500'], correct: 1,
        explain: 'Маршруты сверяются сверху вниз. «stats» подошёл под :id, а ParseIntPipe не пустил слово. Слова — выше :id.', notes: 'Сегодня будет вложенный маршрут — порядок снова важен.' },
      { type: 'theory', tag: 'REST', section: 'Маршруты', title: 'Ресурс и <em>шесть действий</em>', lead: 'Одинаковые адреса для любого ресурса — товары, книги, категории.', minutes: 4,
        code: 'GET    /products          список      200\nGET    /products/7        один        200 · 404\nPOST   /products          создать     201 · 400\nPUT    /products/7        заменить    200 · 400 · 404\nPATCH  /products/7        изменить    200 · 404\nDELETE /products/7        удалить     204 · 404\n\n// адрес — существительное во множественном числе,\n// действие — метод HTTP',
        items: [['Ресурс', 'Существительное: /products, /books. Не /getProducts.', 'resource'], ['Метод — действие', 'GET читает, POST создаёт, PUT/PATCH меняют, DELETE удаляет.', 'HTTP method'], ['Код — результат', '2xx — успех, 4xx — ошибка клиента.', 'status code']],
        notes: 'Это договорённость REST: по адресу и методу любой разработчик понимает, что делает маршрут.' },
      { type: 'crud', tag: 'карта', section: 'Маршруты', title: 'Запрос → <em>данные</em> → ответ', lead: 'Нажимайте «Следующий шаг»: как каждый метод меняет данные.', minutes: 6, steps: C.length, notes: 'Главное: PUT — всё целиком, PATCH — часть, DELETE — 204 без тела.' },
      { type: 'theory', tag: 'PUT и PATCH', section: 'Маршруты', title: 'Заменить <em>или</em> изменить', lead: 'Оба меняют запись, но по-разному.', minutes: 4,
        code: '@Put(":id")      // всё целиком\nreplace(@Param("id", ParseIntPipe) id: number,\n        @Body() body: Partial<Product>) {\n  if (!body.title || body.stock === undefined)\n    throw new BadRequestException("Нужны все поля");\n  return this.service.replace(id, body);\n}\n\n@Patch(":id")    // только присланное\nupdate(@Param("id", ParseIntPipe) id: number,\n       @Body() body: Partial<Product>) {\n  const { id: _skip, ...changes } = body;\n  return this.service.update(id, changes);\n}',
        items: [['PUT', 'Присылают объект целиком. Нет поля — 400.', 'replace'], ['PATCH', 'Присылают только то, что меняют.', 'partial update'], ['id не меняем', 'id берём из адреса, а не из тела.', 'immutable id']],
        notes: 'stock = 0 — валидное значение, поэтому проверяем === undefined, а не !stock.' },
      { type: 'theory', tag: 'pipes', section: 'Параметры', title: 'Pipes <em>по очереди</em>', lead: 'Значение проходит pipes слева направо.', minutes: 5,
        code: '@Get()\nfindAll(\n  @Query("page", new DefaultValuePipe(1), ParseIntPipe)\n  page: number,\n  @Query("sort", new DefaultValuePipe(Sort.Id),\n                 new ParseEnumPipe(Sort))\n  sort: Sort,\n  @Query("inStock", new ParseBoolPipe({ optional: true }))\n  inStock?: boolean,\n) {}\n\nenum Sort { Id = "id", Price = "price", PriceDesc = "-price" }',
        items: [['DefaultValuePipe', 'Нет параметра — подставит значение.', 'default value'], ['ParseEnumPipe', 'Только значения из enum, иначе 400.', 'enum'], ['optional: true', 'Нет параметра — undefined без ошибки.', 'optional']],
        notes: 'Порядок: сначала DefaultValuePipe, потом Parse… — иначе ParseIntPipe упадёт на пустом.' },
      { type: 'theory', tag: 'страницы', section: 'Параметры', title: 'Список <em>страницами</em>', lead: 'Тысячу товаров не отдают одним ответом.', minutes: 4,
        code: 'findAll(q: ListQuery) {\n  let list = this.products;\n  if (q.category) list = list.filter(…);   // 1. фильтр\n  const sorted = [...list].sort(…);        // 2. сортировка\n  const start = (q.page - 1) * q.limit;    // 3. страница\n  return {\n    items: sorted.slice(start, start + q.limit),\n    total: sorted.length,\n    page: q.page,\n    pages: Math.ceil(sorted.length / q.limit),\n  };\n}\n// GET /products?page=2&limit=3',
        items: [['Порядок', 'Фильтр → сортировка → страница.', 'pipeline'], ['Копия', 'sort меняет массив — сортируем [...list].', 'immutability'], ['Ответ', 'items + total + page + pages — фронтенду для кнопок.', 'paginated response']],
        notes: 'В React #15 useQuery с ключом ["products", page] — это как раз такой API.' },
      { type: 'quiz', tag: 'проверка', section: 'Параметры', title: 'Какой <em>ответ</em>?', lead: 'enum Sort { Id = "id", Price = "price" }.', minutes: 2,
        code: '@Get()\nfindAll(\n  @Query("sort", new DefaultValuePipe(Sort.Id),\n                 new ParseEnumPipe(Sort)) sort: Sort,\n) {}\n\n// GET /products?sort=color', question: 'Что получит клиент?', choices: ['200, сортировка по id', '400 — значения нет в enum', '404', '500'], correct: 1,
        explain: 'ParseEnumPipe пропускает только значения из enum. Метод контроллера даже не вызывается.', notes: '' },
      { type: 'theory', tag: 'вложенные', section: 'Связи', title: 'Вложенные <em>маршруты</em>', lead: 'Адрес показывает связь: товары ЭТОЙ категории.', minutes: 4,
        code: '@Controller("categories")\nexport class CategoriesController {\n  @Get("stats") stats() {}               // слово — выше\n  @Get(":id") findOne(…) {}\n  @Get(":id/products") products(…) {}    // товары категории\n  @Post(":id/products") addProduct(…) {} // categoryId из адреса\n}\n\n@Controller("products")\nexport class ProductsController {\n  @Delete(":id") @HttpCode(204) remove(…) {}\n}\n// два контроллера — один CatalogService',
        items: [['Связь в адресе', '/categories/1/products — товары категории 1.', 'nested route'], ['id из адреса', 'categoryId берём из :id, не из тела.', 'path param'], ['Один сервис', 'Оба контроллера в providers одного модуля.', 'shared provider']],
        notes: 'Глубже двух уровней не вкладываем: /products/6 — у товара свой адрес.' },
      { type: 'theory', tag: 'коды', section: 'Связи', title: 'Правильный <em>код</em>', lead: 'Код — первое, что смотрит фронтенд.', minutes: 3,
        code: '// успех\nreturn product;                    // 200\n@Post() → return created;          // 201 сам\n@Delete() @HttpCode(204)           // 204 без тела\n\n// ошибки клиента\nthrow new BadRequestException(…);  // 400 данные не те\nthrow new NotFoundException(…);    // 404 нет записи\nthrow new ConflictException(…);    // 409 конфликт\n\n// 409 — «нельзя из-за других данных»:\n// slug занят, в категории есть товары',
        items: [['200 · 201 · 204', 'Прочитали · создали · удалили.', '2xx'], ['400 · 404', 'Не те данные · нет записи.', '4xx'], ['409', 'Запрос верный, но мешают другие данные.', 'Conflict']],
        notes: 'Спросите: удалить категорию с товарами — это 400 или 409? (409: запрос нормальный, мешают данные.)' },
      { type: 'guess', tag: 'игра', section: 'Закрепление', title: 'Какой <em>код</em>?', lead: 'Ученик отвечает — кликните по карточке.', minutes: 4, notes: 'Главные: 201, 204, 409.' },
      { type: 'bugs', tag: 'отладка', section: 'Ошибки', title: 'Почему <em>не так</em>?', lead: 'Ошибки CRUD-контроллеров.', minutes: 4, notes: 'Каждый баг — реальная жалоба фронтендера.' },
      { type: 'practice', practice: 'joint', tag: 'вместе', section: 'Практика', title: 'Вместе: <em>склад магазина</em>', lead: 'Страницы, сортировка, фильтры, PUT, PATCH, DELETE 204.', minutes: 35, notes: 'Сценарий — teacher/JOINT-GUIDE.md.' },
      { type: 'practice', practice: 'solo', tag: 'сами', section: 'Практика', title: 'Самостоятельно: <em>библиотека</em>', lead: 'То же на книгах: страницы по 2, enum, фильтры, полный CRUD.', minutes: 15, notes: 'Подглядывать в склад можно.' },
      { type: 'glossary', tag: 'словарь', section: 'Итог', title: 'Словарь <em>разработчика</em>', lead: 'Как это называют в документации, на собеседованиях и в команде.', minutes: 3, notes: 'Вы говорите русский термин — группа хором английский.' },
      { type: 'summary', part: 'concepts', tag: 'шпаргалка 1/2', section: 'Итог', title: 'Шпаргалка: <em>главное</em>', lead: 'Весь урок на одном экране.', minutes: 3, notes: 'Пусть сфотографируют или скачают.' },
      { type: 'summary', part: 'exceptions', tag: 'шпаргалка 2/2', section: 'Итог', title: 'Шпаргалка: <em>ловушки</em>', lead: 'Именно эти случаи дают ошибки в домашке.', minutes: 2, notes: 'Спросите 2–3 пункта: «почему так?»' },
      { type: 'end', section: 'Итог', minutes: 1, notes: 'Домашнее задание: CRUD категорий.' },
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
