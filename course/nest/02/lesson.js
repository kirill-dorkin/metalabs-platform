/* NestJS #2. Контроллеры и маршруты: полный CRUD
   Переделан 27.11 ночью по образцу TypeScript #1 и порядку слайдов docs/STANDARD.md §2.6.0: цели и главное для итога, две разминки
   голосованием, «без кода» шаблоном движка (склад и накладные), у каждой темы вопрос до объяснения и действие после.
   Свой вид «запрос, данные, ответ» оставлен в теме REST; коды ответа вошли в неё же. 01.01: вместо набора кода проект «Челленджи друзей» (project/), домашнее по программе docs/PRACTICE.md.
   Практика: PUT, PATCH и DELETE раньше фильтров (те «если успели»); в дополнительном страницы готовы, новое: книги автора и выдача (409).
   23.12 (Кирилл: «темы понятно разбирались даже для новичка… с картинкой, что бы ясно было»): у каждой темы настоящий код,
   который пишут в практике и ДЗ (без «…»), тема по 3 минуты; «без кода» стал заявкой на склад (полка, заявка, ответ, запрос);
   enum объяснён (в TypeScript его не проходили); из карты запросов убран шаг «PUT с одним полем», чтобы не выдать ответ
   следующего вопроса; вопрос «Код изменения» снят: вопрос «PUT с одним полем» служит действием темы 1 и вопросом темы 2.
   Проверка 23.12: тема 1 на 3 минуты; проверки тем 3 и 5 больше не повторяют слайд перед ними (что получит метод от трёх pipes;
   категория из тела), проверка темы 5 необязательная (тема прямо перед практикой); в pipes строки sort рядом с enum. */
(() => {
  // каркас контроллера: тема 1 и карта запросов (строки 3–8 — шесть маршрутов)
  const CODE = '@Controller("products")                     // путь /products\nexport class ProductsController {\n  @Get() findAll() {}                       // список   → 200\n  @Get(":id") findOne() {}                  // один     → 200\n  @Post() create() {}                       // создать  → 201\n  @Put(":id") replace() {}                  // заменить → 200\n  @Patch(":id") update() {}                 // изменить → 200\n  @Delete(":id") @HttpCode(204) remove() {} // удалить  → 204\n}';
  const R = (id, title, price, stock) => ({ id, title, price, stock });
  const BASE = [R(1, 'Чай', 60, 40), R(2, 'Кофе', 120, 0), R(3, 'Сок', 90, 12)];
  // req — запрос; line — строка кода; rows — таблица после запроса; mark — какая строка изменилась
  const C = [
    { req: 'GET /products', line: [3], rows: BASE, res: '200 · [Чай, Кофе, Сок]',
      say: 'GET без id отдаёт весь список. Данные при чтении не меняются.', term: 'GET — чтение' },
    { req: 'GET /products/2', line: [4], rows: BASE, mark: 2, res: '200 · { id: 2, title: "Кофе", price: 120, stock: 0 }',
      say: 'С id в адресе читаем один товар: `/products/2` это товар номер 2.', term: 'path param — параметр пути' },
    { req: 'POST /products  { "title": "Вафли", "price": 95 }', line: [5], rows: [...BASE, R(4, 'Вафли', 95, 0)], mark: 4, res: '201 · { id: 4, title: "Вафли", price: 95, stock: 0 }',
      say: 'POST создаёт товар. id выдаёт сервер, stock не прислали: сервис поставил 0. Код 201 Nest ставит сам.', term: '201 Created — создано' },
    { req: 'PUT /products/4  { "title": "Вафли шок.", "price": 110, "stock": 15 }', line: [6], rows: [...BASE, R(4, 'Вафли шок.', 110, 15)], mark: 4, res: '200 · товар 4 заменён целиком',
      say: 'PUT присылает все поля, и товар заменяют целиком.', term: 'PUT — замена' },
    { req: 'PATCH /products/4  { "stock": 0 }', line: [7], rows: [...BASE, R(4, 'Вафли шок.', 110, 0)], mark: 4, res: '200 · у товара 4 изменён только stock',
      say: 'PATCH присылает только то, что меняют. Название и цена остались прежними.', term: 'PATCH — частичное изменение' },
    { req: 'DELETE /products/4', line: [8], rows: BASE, res: '204 · без тела',
      say: 'Товар удалён. Ответ 204 No Content: всё получилось, а показывать нечего.', term: '204 No Content — нет содержимого' },
    { req: 'GET /products/4', line: [4], rows: BASE, err: true, res: '404 · Нет товара 4',
      say: 'Товара 4 больше нет: сервис бросает NotFoundException, и Nest отвечает 404.', term: '404 Not Found — не найдено' },
  ];

  window.LESSON = {
    track: 'nest', n: 2, title: 'Контроллеры и маршруты: полный CRUD', standard: 2,
    methods: ['Get', 'Post', 'Put', 'Patch', 'Delete', 'HttpCode', 'Param', 'Query', 'Body', 'ParseIntPipe', 'DefaultValuePipe', 'ParseBoolPipe', 'ParseEnumPipe', 'NotFoundException', 'BadRequestException', 'ConflictException'],
    materials: {
      joint: { title: 'Практика: склад магазина', files: ['src/TASK.ts', 'src/products/products.controller.ts', 'src/products/products.service.ts', 'src/check.ts', 'package.json'] },
      solo: { title: 'Дополнительно: библиотека', files: ['src/TASK.ts', 'src/books/books.controller.ts', 'src/books/authors.controller.ts', 'src/books/books.service.ts', 'src/check.ts', 'package.json'] },
      homework: { title: 'Домашнее задание: CRUD категорий', files: ['src/TASK.ts', 'src/catalog/catalog.service.ts', 'src/catalog/categories.controller.ts', 'src/catalog/products.controller.ts', 'src/check.ts', 'package.json'] },
    },
    platform: {
      homework: `«CRUD категорий»

Каталог магазина: категории и товары в них. Вы удаляете товар с кодом 204, сортируете список по алфавиту, заменяете категорию (PUT) и меняете её часть (PATCH), отдаёте товары категории страницами, добавляете товар в категорию и не даёте удалить категорию, в которой есть товары (409). Контроллеров два, сервис один.

Как делать:
1. Скачайте homework.zip и распакуйте. Откройте папку в VS Code.
2. В терминале один раз: npm install
3. Запуск: npm start, адрес http://localhost:3000 (после изменений Ctrl+C и снова npm start).
4. Проверка: npm run check:api. Сравните строки с «Проверка:» в src/TASK.ts.
5. Проверка типов: npm run check, должно быть 0 ошибок.

Что нужно сделать (7 шагов):
• DELETE /products/:id с кодом 204;
• список категорий с сортировкой: enum и ParseEnumPipe;
• PUT (все поля) и PATCH (только присланные), занятый slug (409);
• GET /categories/:id/products со страницами;
• POST /categories/:id/products: категория из адреса;
• DELETE /categories/:id: 204, а если есть товары, 409.

В шагах с новой темой есть «Как» с пропусками, остальное вы пишете сами. В конце есть бонус по желанию: фильтр по цене и статистика.

В конце TASK.ts письменно ответьте на 3 вопроса.
Если что-то забыли: презентация урока или шпаргалка SUMMARY.md в архиве.`,
    },

    cover: {
      goals: [
        // третье значение — главное по теме одной строкой: его учитель открывает в итоге урока (docs/STANDARD.md §2.6.3)
        ['Описать ресурс шестью маршрутами REST', 'rest', 'Существительное в пути, действие методом, результат кодом'],
        ['Отличить замену PUT от изменения PATCH', 'putpatch', 'PUT присылает объект целиком, PATCH только то, что меняют'],
        ['Разобрать параметры запроса через pipes', 'pipes', 'Pipes работают слева направо: подставить значение, потом проверить'],
        ['Отдать список страницами', 'paging', 'Фильтр, сортировка копии, срез; в ответе items и total'],
        ['Сделать вложенный маршрут', 'nested', 'В `/categories/1/products` категорию берут из адреса, а не из тела'],
      ],
    },
    end: {
      next: 'NestJS #3: внедрение зависимостей и модули.',
    },

    // «Без кода» (шаблон движка scene): товары на полке, заявка кладовщику, его ответ и тот же разговор запросом HTTP.
    // Склад взят потому, что практика урока тоже склад магазина: те же чай, кофе и сок, тот же товар номер 2
    scene: { main: { steps: [
      { art: 'cells', title: 'СКЛАД', items: ['1 чай', '2 кофе', '3 сок'], nums: false, mark: 1, label: 'Полка товаров',
        say: 'Склад это ресурс: много однотипных товаров, у каждого свой номер. По номеру находят один товар.' },
      { art: 'form', title: 'ЗАЯВКА', rows: [['Что сделать', 'изменить'], ['Товар №', '2'], ['Новый остаток', '12']], edit: 1, label: 'Заявка кладовщику',
        say: 'Кладовщику дают заявку: что сделать, с каким товаром и какие данные. Действий всего четыре: добавить, показать, изменить, убрать.' },
      { art: 'sign', text: 'ГОТОВО', label: 'Ответ кладовщика',
        say: 'Кладовщик отвечает коротко: «готово», «такого товара нет» или «заявка заполнена неверно».' },
      { art: 'editor', label: 'Запрос HTTP', ok: true, lines: ['PATCH /products/2', '{ "stock": 12 }'], bad: [1, 0, 17], tip: '200 OK: готово',
        say: 'Сервер так же: метод говорит действие, путь называет товар, тело несёт данные, код ответа сообщает результат.' },
    ], sum: 'Запрос: метод, путь и данные. Ответ: код результата.', term: 'CRUD — создать, прочитать, изменить, удалить' } },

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
        type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>ParseIntPipe</em>', lead: 'Урок NestJS #1.', minutes: 2, file: 'menu.controller.ts',
        code: '@Get(":id")\nfindOne(@Param("id", ParseIntPipe) id: number) {}\n\n// GET /menu/abc', question: 'Что ответит сервер?',
        choices: ['400: «abc» не число', '404', '200 и пустой ответ', '500'], correct: 0,
        explain: 'ParseIntPipe проверяет до метода: «abc» не число, ответ 400. В сам метод запрос не дойдёт.', notes: 'Голосование.' },
      { self: 'Разминка по уроку Node #3: после удаления в ответе нечего возвращать, поэтому код 204 без тела.\n\nСегодня коды ответа для всех шести действий.',
        type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>REST</em>', lead: 'Урок Node #3: коды ответа.', minutes: 2,
        file: 'запрос', code: 'DELETE /orders/5', question: 'Какой код после успешного удаления?', choices: ['204', '200', '201', '404'], correct: 0,
        explain: '204 No Content: удалили, в ответе пусто. 201 для создания, 404 если такого не было.', notes: 'Голосование.' },
      { self: 'Как устроена работа с данными на сервере, покажем на складе.\n\nНа полке товары, у каждого свой номер. Кладовщику дают заявку: что сделать, с каким товаром и какие данные. Он отвечает коротко: готово, такого нет или заявка неверная.\n\nЗапрос к серверу устроен так же: метод это действие, путь это товар, тело это данные, код ответа это результат.\n\nЛистайте шаги кнопкой «Следующий шаг».',
        type: 'scene', demo: 'main', id: 'life', tag: 'без кода', section: 'Идея', title: 'Запрос к ресурсу: <em>действие, адрес, ответ</em>', lead: 'Склад: полка, заявка и ответ кладовщика.',
        minutes: 2, notes: 'Без кода. На шаге «Ответ» спросите: «что ответит кладовщик, если товара номер 9 нет?» Такого товара нет: на сервере это 404. «А если в заявке не написали товар?» Заявка неверная: 400. На последнем шаге покажите пальцем: PATCH это «изменить», /products/2 это «товар 2», { "stock": 12 } это «новый остаток».' },
      { self: 'Проверьте себя до объяснения. На складе заявка говорила «что сделать» и «с каким товаром». В контроллере то же: декоратор метода и путь.\n\nКакой запрос вызовет метод remove?', type: 'quiz', vote: true,
        tag: 'как думаете', section: 'Маршруты', title: 'Какой запрос <em>удалит товар</em>?', lead: 'Путь собирается из двух декораторов.', minutes: 2, file: 'products.controller.ts',
        code: '@Controller("products")\nexport class ProductsController {\n  @Delete(":id")\n  remove(@Param("id", ParseIntPipe) id: number) {}\n}',
        question: 'Какой запрос вызовет remove для товара 7?', choices: ['DELETE /products/7', 'DELETE /remove/7', 'GET /products/7/delete', 'POST /products/remove/7'], correct: 0,
        explain: 'Метод запроса задаёт `@Delete`, путь складывается из `"products"` и `":id"`. Имя метода remove в адрес не входит.',
        notes: 'Голосование до объяснения. Частая ошибка: думают, что имя метода (remove) попадает в адрес. Не попадает: адрес собирают только декораторы.' },
      { self: 'Контроллер ресурса это шесть маршрутов. В NestJS #1 вы уже писали @Get, @Post, @Patch и @Delete. Сегодня добавится @Put.\n\nПуть складывается из двух частей: @Controller("products") и ":id" дают /products/7. Ресурс называют существительным во множественном числе.\n\nЧитают методом GET: без id весь список, с id одну запись. Меняют четырьмя методами, и у каждого свой код успеха: POST 201, PUT и PATCH 200, DELETE 204.\n\nОшибки общие: 400 данные не те, 404 записи с таким id нет, 409 запрос верный, но мешают другие данные: например, в категории ещё есть товары, и удалить её нельзя.',
        id: 'rest', focus: [[1, 2], [3, 4], [5, 8]], type: 'theory', tag: 'тема 1 из 5', section: 'Маршруты', title: 'Ресурс и <em>шесть действий</em>',
        lead: 'Каркас контроллера.', minutes: 3, file: 'products.controller.ts',
        code: CODE,
        items: [['Путь', '`"products"` и `":id"` дают `/products/7`.', 'resource — ресурс'],
          ['Чтение', 'Список или одна запись. Нет записи: 404.', 'read — чтение'],
          ['Изменения', 'Создать 201, изменить 200, удалить 204.', 'status code — код ответа']],
        notes: 'Начните со знакомого: «какие декораторы были в NestJS #1?» (@Get, @Post, @Patch, @Delete). Новый сегодня один: @Put. Спросите: «какой адрес у метода remove?» Ответ: DELETE /products/7. 409 Conflict напомните устно: запрос верный, но мешают другие данные, например имя занято.' },
      { self: 'Пройдите по шагам семь запросов к складу: какая строка контроллера сработала, что стало с данными и какой код ответа вернулся.', type: 'crud', tag: 'карта', section: 'Маршруты', title: 'Запрос → <em>данные</em> → ответ', lead: 'Нажимайте «Следующий шаг»: как каждый метод меняет данные.', minutes: 2, steps: C.length,
        notes: 'Темп быстрый: шаги чтения покажите сразу, а на PUT, PATCH, DELETE и последнем GET спросите до нажатия: «какая строка кода сработает? какой код ответа?» Главное: GET данные не меняет, PATCH меняет одно поле, DELETE отвечает 204 без тела.' },
      { self: 'Проверьте себя до объяснения: на PUT /products/7 пришло только { "price": 90 }. Что сделать серверу?\n\nЭто вопрос и по карте запросов: на ней PUT присылал все поля.', type: 'quiz', vote: true,
        tag: 'как думаете', section: 'PUT и PATCH', title: 'PUT <em>с одним полем</em>', lead: 'PUT /products/7', minutes: 2, file: 'запрос',
        code: 'PUT /products/7\n{ "price": 90 }', question: 'Что сделать серверу?',
        choices: ['400: PUT требует объект целиком', 'Поменять только цену', 'Записать цену, а остальные поля стереть', '404'], correct: 0,
        explain: 'PUT заменяет запись целиком: без всех полей это ошибка 400. Чтобы поменять одно поле, есть PATCH.', notes: 'Голосование до объяснения. Это и проверка карты запросов: на ней PUT присылал все три поля.' },
      { self: 'PUT заменяет запись целиком, поэтому сначала проверяем, что пришли все поля. Нет хотя бы одного: 400. Проверяем именно === undefined: stock 0 тоже настоящее значение, а !stock приняло бы его за пустое.\n\nPATCH меняет часть: присылают только то, что меняют.\n\nid берут из адреса. Если клиент прислал id в теле, его отбрасывают: запись с номером 7 не должна стать записью 8. Запись { id: _skip, ...changes } из JavaScript #20: id уходит в переменную _skip, её не используют, а в changes попадает всё остальное.',
        id: 'putpatch', focus: [[4, 6], [9, 13], [12, 12]], type: 'theory', tag: 'тема 2 из 5', section: 'PUT и PATCH', title: 'Заменить <em>или</em> изменить',
        lead: 'PUT: все поля. PATCH: присланные.', minutes: 3, file: 'products.controller.ts',
        code: '@Put(":id")                         // заменить целиком\nreplace(@Param("id", ParseIntPipe) id: number,\n        @Body() body: Partial<Product>) {\n  const { title, price, stock } = body;\n  if (title === undefined || price === undefined || stock === undefined)\n    throw new BadRequestException("PUT: нужны title, price и stock");\n  return this.products.replace(id, { title, price, stock });\n}\n@Patch(":id")                       // изменить часть\nupdate(@Param("id", ParseIntPipe) id: number,\n       @Body() body: Partial<Product>) {\n  const { id: _skip, ...changes } = body;\n  return this.products.update(id, changes);\n}',
        items: [['PUT', 'Нет поля: 400. Проверка `=== undefined`.', 'replace — замена'],
          ['PATCH', 'Меняем только присланные поля.', 'partial update — частичное изменение'],
          ['id из адреса', '`...changes`: всё, кроме id.', 'rest — остаток объекта']],
        notes: 'Спросите: «почему не !stock?» Потому что 0 ложное значение: товар с нулевым остатком получил бы 400. Связь с JavaScript #20: { id, ...changes } убирает id из тела. В практике у товара есть ещё category: там PUT проверяет четыре поля.' },
      { self: 'Попробуйте сами: в библиотеке книга меняется по PATCH. Впишите декоратор и запись, которая соберёт все поля тела, кроме id.', type: 'try', tag: 'пропуски', section: 'PUT и PATCH',
        title: 'Измените <em>часть</em>', lead: 'Скажите, что вписать вместо ___. Потом откроем решение.', minutes: 2,
        code: [['задача', '// запрос: PATCH /books/3\n// тело: { "available": false }\n// меняем только присланные поля\n// id из тела не берём']], file: 'books.controller.ts',
        task: 'Что вписать вместо каждого ___?',
        how: '@___(":id")\nupdate(@Param("id", ParseIntPipe) id: number,\n       @Body() body: Partial<Book>) {\n  const { id: _skip, ___changes } = body;\n  return this.books.update(id, changes);\n}',
        answer: '@Patch(":id")\nupdate(@Param("id", ParseIntPipe) id: number,\n       @Body() body: Partial<Book>) {\n  const { id: _skip, ...changes } = body;\n  return this.books.update(id, changes);\n}',
        lines: [['@Patch', 'изменить только часть.'], ['...changes', 'все поля тела, кроме id.']],
        notes: 'Доп. вопрос: «а если бы это был @Put?» Тогда сначала проверяем, что пришли все поля, иначе 400.' },
      { self: 'Проверьте себя до объяснения. В NestJS #1 ParseIntPipe делал число из :id. Теперь pipe (обработчик параметра) стоит у ?page, и их два подряд.\n\nПришёл GET /products без ?page. Что будет в page?', type: 'quiz', vote: true, tag: 'как думаете', section: 'Pipes',
        title: 'Без <em>?page</em>', lead: 'Два pipe подряд у одного параметра.', minutes: 2, file: 'products.controller.ts', code: '@Query("page", new DefaultValuePipe(1), ParseIntPipe)\npage: number\n\n// GET /products',
        question: 'Что в page?', choices: ['1', 'undefined', 'NaN', '400'], correct: 0,
        explain: 'Pipes работают по очереди: DefaultValuePipe подставил 1, ParseIntPipe проверил число. Без первого ParseIntPipe ответил бы 400.',
        notes: 'Голосование до объяснения. Напомните: pipe это обработчик, через который параметр проходит до метода.' },
      { self: 'Pipe это обработчик параметра: он проверяет и превращает значение до того, как вызовется метод. Pipes идут по очереди, слева направо.\n\npage: DefaultValuePipe подставляет 1, если ?page нет, потом ParseIntPipe делает число.\n\nenum (перечисление) это список разрешённых значений с именами, строка 1. Минус в "-price" значит обратный порядок: от дорогих к дешёвым. ParseEnumPipe пропускает только значения из Sort, на другое отвечает 400.\n\nParseBoolPipe делает из "true" значение true. С optional: true параметр можно не присылать: будет undefined.\n\nВ адресе всё строки. Метод получает уже готовые значения: page число 2, inStock значение true.',
        id: 'pipes', focus: [[7, 8], [1, 6], [9, 10]], type: 'theory', tag: 'тема 3 из 5', section: 'Pipes', title: 'Pipes <em>по очереди</em>',
        lead: 'GET /products?page=2&sort=-price&inStock=true', minutes: 3, file: 'products.controller.ts',
        code: 'enum Sort { Id = "id", Price = "price", PriceDesc = "-price" }\n\n@Get()\nfindAll(\n  @Query("sort", new DefaultValuePipe(Sort.Id), new ParseEnumPipe(Sort))\n  sort: Sort,\n  @Query("page", new DefaultValuePipe(1), ParseIntPipe)\n  page: number,\n  @Query("inStock", new ParseBoolPipe({ optional: true }))\n  inStock?: boolean,\n) {\n  return { page, sort, inStock };\n  // → { page: 2, sort: "-price", inStock: true }\n}',
        items: [['По очереди', 'Нет `?page`: подставили 1, проверили.', 'pipe — обработчик параметра'],
          ['Из списка', '`enum Sort` в строке 1, `sort` в строках 5–6. Другое: 400.', 'enum — перечисление'],
          ['Необязательный', 'Нет параметра: `undefined`, без ошибки.', 'optional — необязательный']],
        notes: 'enum в TypeScript ещё не проходили: покажите строку 1. Sort.Price это то же, что "price", но опечатку в имени Sort.Prise редактор подчеркнёт. Спросите: «что придёт в sort без ?sort?» Ответ: "id".' },
      { self: 'Проверьте себя: пришёл GET /products?sort=-price. page и inStock не прислали. Что получит метод?', type: 'quiz', vote: true, tag: 'проверка', section: 'Pipes',
        title: 'Что получит <em>метод</em>?', lead: 'GET /products?sort=-price', minutes: 2, file: 'products.controller.ts',
        code: 'findAll(\n  @Query("page", new DefaultValuePipe(1), ParseIntPipe)\n  page: number,\n  @Query("sort", new DefaultValuePipe(Sort.Id), new ParseEnumPipe(Sort))\n  sort: Sort,\n  @Query("inStock", new ParseBoolPipe({ optional: true }))\n  inStock?: boolean,\n) { return { page, sort, inStock }; }\n\n// GET /products?sort=-price',
        question: 'Что вернёт метод?', choices: ['{ page: 1, sort: "-price", inStock: undefined }', '{ page: 1, sort: "-price", inStock: false }', '{ page: 1, sort: "id", inStock: undefined }', '400: нет ?page'], correct: 0,
        explain: 'page нет: DefaultValuePipe подставил 1. sort пришёл, и "-price" есть в Sort. inStock нет, и optional: true пропускает пустое: undefined.',
        notes: 'Голосование. Частая ошибка: inStock false. Но false придёт только из ?inStock=false, а здесь параметра нет. Доп. вопрос: «а ?sort=color?» Ответ: 400, Nest пишет «Validation failed (enum string is expected)».' },
      { self: 'Проверьте себя до объяснения: список нужен страницами и с фильтром. Что делать сначала?', type: 'quiz', vote: true, tag: 'как думаете',
        section: 'Страницы', title: 'Что <em>сначала</em>?', lead: 'Фильтр, сортировка и страница.', minutes: 2, question: 'В каком порядке?',
        choices: ['Фильтр, сортировка, страница', 'Страница, потом фильтр', 'Неважно', 'Только сортировка'], correct: 0,
        explain: 'Если сначала взять страницу, фильтр и сортировка сработают только на ней. Страница всегда последняя.', notes: 'Голосование до объяснения. Пример: в магазине 6 товаров, 2 напитка. Взяли первую страницу из 3 товаров, потом фильтр: напитков на ней может не оказаться.' },
      { self: 'Список отдают в три шага. Сначала фильтр: оставить только нужную категорию. Потом сортировка копии: sort меняет исходный массив, поэтому сортируем [...list]. Последним срез нужной страницы.\n\nНачало страницы: (page − 1) × limit. Страница 2 по 3 товара: пропустить 3, взять 3.\n\nВ ответе не только товары: total, page и pages, чтобы фронтенд нарисовал кнопки страниц.',
        id: 'paging', focus: [[2, 3], [4, 4], [5, 11]], type: 'theory', tag: 'тема 4 из 5', section: 'Страницы', title: 'Список <em>страницами</em>',
        lead: 'Сервис: страница page по limit товаров.', minutes: 3, file: 'products.service.ts',
        code: 'findAll(page: number, limit: number, category?: string) {\n  let list = this.products;\n  if (category) list = list.filter((p) => p.category === category);\n  const sorted = [...list].sort((a, b) => a.price - b.price);\n  const start = (page - 1) * limit;\n  return {\n    items: sorted.slice(start, start + limit),\n    total: sorted.length,\n    page,\n    pages: Math.ceil(sorted.length / limit),\n  };\n}',
        items: [['Сначала фильтр', 'Нужная категория до сортировки.', 'filter — фильтр'],
          ['Сортируем копию', '`sort` меняет массив: берём `[...list]`.', 'copy — копия'],
          ['Срез страницы', 'Пропустить `(page − 1) × limit`, взять `limit`.', 'pagination — постраничный вывод']],
        notes: 'Посчитайте с классом на доске: 6 товаров, limit 3. Страница 2: start = 3, slice(3, 6), pages = 2. Связь с React #4: sort меняет исходный массив, поэтому сортируют копию.' },
      { self: 'Попробуйте сами: вычислите начало страницы и возьмите её товары.', type: 'try', tag: 'пропуски', section: 'Страницы',
        title: 'Возьмите <em>страницу</em>', lead: 'Скажите, что вписать вместо ___. Потом откроем решение.', minutes: 2,
        code: [['задача', '// страница page, по limit штук\n// page = 3, limit = 2:\n//   пропустить 4 товара, взять 2\n//   места в массиве 4 и 5 (счёт с нуля)']], file: 'products.service.ts',
        task: 'Что вписать вместо каждого ___?', how: 'const start = (page - 1) * ___;\nconst items = sorted.___(start, ___);',
        answer: 'const start = (page - 1) * limit;\nconst items = sorted.slice(start, start + limit);',
        lines: [['(page − 1) * limit', 'сколько товаров пропустить: (3 − 1) × 2 = 4.'], ['slice(start, start + limit)', 'slice(4, 6): места 4 и 5, конец 6 не входит. Исходный массив не меняется.']],
        notes: 'Доп. вопрос: «сколько всего страниц при 7 товарах по 3?» Math.ceil(7 / 3) = 3.' },
      { self: 'Проверьте себя до объяснения: маршрут :id стоит выше маршрута stats. Пришёл GET /categories/stats. Что ответит сервер?', type: 'quiz', vote: true,
        tag: 'как думаете', section: 'Вложенные', title: 'Порядок <em>маршрутов</em>', lead: ':id выше stats.', minutes: 2, file: 'categories.controller.ts',
        code: '@Get(":id")\nfindOne(@Param("id", ParseIntPipe) id: number) {}\n\n@Get("stats")\nstats() {}\n\n// GET /categories/stats',
        question: 'Что ответит сервер?', choices: ['400: «stats» не число', '200 и статистика', '404', '500'], correct: 0,
        explain: 'Маршруты проверяются сверху вниз. :id подходит к любому слову, и ParseIntPipe не смог сделать число из «stats». Маршрут-слово ставят выше :id.',
        notes: 'Голосование до объяснения. В бонусе домашнего задания есть /categories/stats: этот случай там встретится.' },
      { self: 'Вложенный маршрут показывает связь прямо в адресе: /categories/1/products это товары категории 1.\n\nНомер категории берут из адреса через @Param, как обычный :id. Из тела его не берут: клиент мог бы прислать другую категорию, и адрес с данными разошлись бы.\n\nВ домашнем задании два контроллера, категории и товары. Оба получают один CatalogService в constructor, строка 3.\n\nМаршрут-слово вроде stats ставят выше :id, это было на прошлом слайде.',
        id: 'nested', focus: [[5, 8], [10, 13], [3, 3]], type: 'theory', tag: 'тема 5 из 5', section: 'Вложенные', title: 'Вложенные <em>маршруты</em>',
        lead: 'Связь прямо в адресе.', minutes: 3, file: 'categories.controller.ts',
        code: '@Controller("categories")\nexport class CategoriesController {\n  constructor(private readonly catalog: CatalogService) {}\n\n  @Get(":id/products")            // GET /categories/1/products\n  products(@Param("id", ParseIntPipe) id: number) {\n    return this.catalog.productsOf(id);\n  }\n\n  @Post(":id/products")           // POST /categories/1/products\n  add(@Param("id", ParseIntPipe) id: number, @Body() body: Partial<Product>) {\n    return this.catalog.addProduct(id, body);\n  }\n}',
        items: [['В адресе', '`":id/products"`: товары одной категории.', 'nested route — вложенный маршрут'],
          ['Категория из адреса', '`@Param("id")`, не `body.categoryId`.', 'path param — параметр пути'],
          ['Один сервис', 'Общий `CatalogService` в constructor.', 'shared provider — общий сервис']],
        notes: 'Спросите: «какой адрес у метода add?» Ответ: POST /categories/1/products. Порядок маршрутов был в прошлом вопросе: stats выше :id.' },
      { self: 'Проверьте себя: в этом коде категорию берут из тела. Пришёл POST /categories/3/products с телом { "title": "Сыр", "categoryId": 5 }. В какую категорию попадёт товар?', type: 'quiz', vote: true,
        tag: 'проверка', section: 'Вложенные', title: 'В какую <em>категорию</em>?', lead: 'POST /categories/3/products', minutes: 2, optional: true, file: 'categories.controller.ts',
        code: '@Post(":id/products")\nadd(@Body() body: Partial<Product> & { categoryId: number }) {\n  return this.catalog.addProduct(body.categoryId, body);\n}\n\n// POST /categories/3/products\n// { "title": "Сыр", "categoryId": 5 }',
        question: 'В какую категорию попадёт товар?', choices: ['В категорию 5', 'В категорию 3', '400: номера разные', '404'], correct: 0,
        explain: 'Код берёт body.categoryId, а там 5. Адрес обещал категорию 3, данные с адресом разошлись. Поэтому категорию берут из адреса: @Param("id", ParseIntPipe).',
        notes: 'Голосование. Слайд показывается, если осталось время: тема прямо перед практикой. Многие ответят 3, потому что так в адресе. Спросите: «где в коде @Param?» Его нет, адрес код не читает.' },
      { self: 'Типичные ошибки. Прочитайте, что хотели и что получилось, и ответьте на вопрос до того, как откроете исправление.', type: 'bugs', tag: 'отладка',
        section: 'Ошибки', title: 'Почему <em>не так</em>?', lead: 'Сначала смотрим код ответа и порядок маршрутов.', minutes: 2,
        notes: 'Каждый раз спрашивайте: «какой маршрут сработал? какой pipe ответил?»' },
      { type: 'type', project: 'Челленджи друзей', tag: 'проект урока', section: 'Практика', title: 'Проект <em>«Челленджи друзей»</em>', lead: 'Печатаете маршруты, и сервер ведёт счёт: кто что выполнил.', minutes: 14, self: 'Нажмите «Собрать проект»: код печатают поверх бледного образца, а ответы сервера видны рядом после каждого шага. Ответы записаны с настоящего запуска. В конце проект можно скачать, вписать своих друзей и их челленджи и запустить у себя.', notes: 'Каждый печатает в своём темпе. На слайде видно, сколько собрал каждый. Ждать всех не нужно: не успели, продолжат дома с того же места. После третьего шага спросите: «почему done сравниваем с undefined, а не пишем !done?» Потому что false это настоящее значение. После пятого: «откуда сервер узнал, чей счёт показать?» Из адреса: /players/2/challenges.' },
      { self: 'В классе эту практику каждый делает сам, шаг за шагом, а преподаватель помогает. Сделайте так же.\n\nСкачайте ZIP, распакуйте и откройте папку в VS Code. В терминале: npm install (один раз), потом npm start. Во втором терминале npm run check:api.\n\nГлавное: шаги с 1 по 7. Шаги 8 и 9 делайте, если успели.',
        type: 'practice', practice: 'joint', tag: 'каждый сам', section: 'Практика', title: 'Практика: <em>склад магазина</em>',
        lead: 'Страницы, сортировка, PUT, PATCH, DELETE 204. Успели: фильтры.', minutes: 26, notes: 'Главное: шаги с 1 по 7, фильтры и строгое создание для тех, кто успел. Каждый делает сам по шагам ТЗ, вы ходите по классу и помогаете; где многие застряли, покажите шаг на экране. Сценарий: teacher/JOINT-GUIDE.md.' },
      { self: 'Проверьте себя: это те же пункты, что были на обложке. Получится сделать каждый без подсказки? Если не уверены, нажмите «К слайду» и вернитесь к теме.\n\nДальше самостоятельная работа. Домашнее задание ждёт в кабинете.',
        type: 'end', section: 'Итог', minutes: 3, notes: 'Откройте пункты по одному: группа говорит своими словами, вы открываете главное.' },
      { self: 'Весь урок на одном экране. Если какая-то строка непонятна, вернитесь к слайду с этой темой (кнопка «Слайды» внизу справа или клавиша G).',
        type: 'summary', part: 'concepts', tag: 'шпаргалка', section: 'Итог', title: 'Весь урок <em>на одном экране</em>',
        lead: 'Сфотографируйте или скачайте: она есть в архиве.', minutes: 1, notes: 'Не читайте: покажите и скажите, что она есть в архиве (SUMMARY.md).' },
      { self: 'Дополнительное задание: библиотека. Страницы и сортировка уже готовы. Вы добавляете поиск по фамилии, книги автора по вложенному адресу, выдачу книги с ответом 409 и полный CRUD.\n\nПосле каждого шага проверяйте запросом. В конце npm run check:api.',
        type: 'practice', practice: 'solo', tag: 'по желанию', section: 'Практика', title: 'Дополнительно: <em>библиотека</em>',
        lead: 'Фильтры, вложенный маршрут, 409, полный CRUD.', minutes: 15, notes: 'Для тех, кто сделал практику урока раньше. Не успели: по желанию дома.' },
    ],

    bugs: [
      { title: 'PUT принял одно поле', file: 'products.service.ts', problem: 'PUT прислал только цену, сервер ответил 200 и поменял её, а ждали 400.', ask: 'Что обещает PUT?', bad: 'replace(id: number, body: Partial<Product>) {\n  const product = this.findOne(id);\n  Object.assign(product, body);\n  return product;\n}\n// PUT { "price": 90 } → 200, а ждали 400', good: 'const { title, price, stock } = body;\nif (title === undefined || price === undefined\n    || stock === undefined)\n  throw new BadRequestException("PUT: нужны все поля");', why: 'PUT обещает замену целиком: без всех полей это ошибка клиента, 400.' },
      { title: 'stock 0 принят за «нет поля»', file: 'products.controller.ts', problem: 'Хотели поставить остаток 0, а сервер отвечает 400 «нет поля».', ask: 'Что проверяет условие !body.stock?', bad: 'if (!body.stock)\n  throw new BadRequestException("Нет stock");\n// PUT { ..., "stock": 0 } → 400', good: 'if (body.stock === undefined)\n  throw new BadRequestException("Нет stock");', why: '0 ложное значение: `!0` даёт true. Проверяйте именно `=== undefined`.' },
      { title: 'ParseIntPipe на пустом', file: 'products.controller.ts', problem: 'Хотели страницу 1 по умолчанию, а GET /products отвечает 400.', ask: 'В каком порядке работают pipes?', bad: '@Query("page", ParseIntPipe,\n  new DefaultValuePipe(1))\n// GET /products → 400', good: '@Query("page",\n  new DefaultValuePipe(1), ParseIntPipe)', why: 'Pipes работают слева направо: сначала подставить, потом проверить.' },
      { title: 'Сортировка испортила данные', file: 'products.service.ts', problem: 'Хотели отсортированный список, а порядок в «базе» тоже поменялся.', ask: 'Что sort делает с массивом?', bad: 'const sorted = this.products\n  .sort((a, b) => a.price - b.price);\n// порядок в «базе» поменялся', good: 'const sorted = [...this.products]\n  .sort((a, b) => a.price - b.price);', why: 'sort меняет исходный массив, поэтому сортируем копию.' },
      { title: 'DELETE вернул тело', file: 'products.controller.ts', problem: 'Удалили товар, сервер ответил 200 с телом, а фронтенд ждёт 204.', ask: 'Что принято отвечать на удаление?', bad: '@Delete(":id")\nremove(@Param("id", ParseIntPipe) id: number) {\n  this.products.remove(id);\n  return { ok: true };\n}\n// 200, а фронтенд ждёт 204', good: '@Delete(":id")\n@HttpCode(204)\nremove(@Param("id", ParseIntPipe) id: number) {\n  this.products.remove(id);\n}', why: 'Договорённость REST: после удаления 204 без тела.' },
      { title: 'categoryId из тела', file: 'categories.controller.ts', problem: 'Хотели добавить товар в категорию из адреса, а берём categoryId из тела.', ask: 'Откуда брать категорию?', bad: '@Post(":id/products")\nadd(@Body() body: Partial<Product> & { categoryId: number }) {\n  return this.catalog.addProduct(body.categoryId, body);\n}', good: '@Post(":id/products")\nadd(@Param("id", ParseIntPipe) id: number,\n    @Body() body: Partial<Product>) {\n  return this.catalog.addProduct(id, body);\n}', why: 'Категория уже указана в адресе, её и берём.' },
    ],

    practice: {
      joint: {
        title: 'Склад магазина', files: 'src/TASK.ts',
        tasks: [
          ['Страницы', 'DefaultValuePipe', 'page'],
          ['Лимит', 'limit', 'pages'],
          ['Сортировка', 'ParseEnumPipe', 'enum'],
          ['Уже есть', 'один и новый', '404 · 201'],
          ['PUT', 'целиком', 'НОВОЕ'],
          ['PATCH · DELETE', 'часть · 204', 'НОВОЕ'],
          ['Фильтры', 'ParseBoolPipe', 'если успели'],
          ['Создать', 'строже', 'если успели'],
        ],
      },
      solo: {
        title: 'Библиотека', files: 'src/TASK.ts',
        tasks: [
          ['Фильтры', 'author', 'available'],
          ['Один', 'есть', '404'],
          ['Книги автора', 'вложенный', '404'],
          ['Выдать', 'loans', '409'],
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
      ['REST', 'resource', ['Путь `/products`: ресурс во множественном числе.', 'Метод это действие: GET, POST, PUT, PATCH, DELETE.', 'Код ответа это результат.']],
      ['PUT и PATCH', 'update', ['PUT: объект целиком, нет поля → 400.', 'PATCH: только присланное.', 'id берут из адреса.']],
      ['Pipes', 'pipes', ['Слева направо: `DefaultValuePipe` → `ParseIntPipe`.', '`new ParseEnumPipe(Sort)`: только из enum.', '`ParseBoolPipe({ optional: true })`.']],
      ['Страницы', 'pagination', ['Фильтр → сортировка копии → `slice`.', '`{ items, total, page, pages }`.', '`?page=2&limit=3`.']],
      ['Вложенные', 'nested', ['`@Get(":id/products")`.', 'categoryId из адреса.', 'Слово (stats) выше `:id`.']],
      ['Коды', 'status', ['200 · 201 Nest ставит сам · `@HttpCode(204)`.', '400 данные · 404 нет записи.', '409 мешают другие данные.']],
    ],
    exceptions: [
      'PUT без всех полей: 400, иначе часть данных пропадёт.',
      'stock: 0 тоже значение: проверяйте === undefined, а не !stock.',
      'DefaultValuePipe ставят раньше ParseIntPipe, иначе пустой параметр даст 400.',
      'ParseEnumPipe не пустит значение не из enum: 400 до вызова метода.',
      'Без { optional: true } ParseBoolPipe требует параметр всегда.',
      'sort меняет массив: сортируйте копию [...list].',
      'DELETE с @HttpCode(204) ничего не возвращает.',
      'id через PATCH не меняем: берём из адреса.',
      'Слова (stats) ставят выше :id и :id/products.',
      '409: запрос верный, но мешают данные, например slug занят или в категории есть товары.',
    ],
  };
})();
