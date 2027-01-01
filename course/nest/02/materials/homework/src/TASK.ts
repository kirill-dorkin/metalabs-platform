// ═══════════════════════════════════════════════════════════════
//  NestJS #2 · Домашнее задание · ТЗ: CRUD категорий
//
//  Запуск: «npm install» (один раз), потом «npm start»,
//  адрес http://localhost:3000. Изменили код: Ctrl+C и снова npm start.
//  Проверка: «npm run check:api» отправит запросы и напечатает ответы.
//  Какие данные в запросах, видно в src/check.ts: шаги подписаны.
//  Проверка типов: «npm run check». Шпаргалка: SUMMARY.md.
//
//  Этот файл только ТЗ. Код пишите в папке src/catalog/:
//    маршруты категорий в categories.controller.ts,
//    маршруты товаров в products.controller.ts,
//    методы с данными в catalog.service.ts, в конце класса.
//  Готово с прошлого урока: список категорий, одна категория, создание.
//  Ещё в сервисе готовы findCategory (сам отвечает 404), slugFree (сам
//  отвечает 409), addProduct и removeProduct: вызывайте их.
//  Всё нужное из @nestjs/common уже в import. Красное имя Sort или
//  Product? Поставьте на него курсор и нажмите Ctrl и точку.
//
//  Обязательные шаги: с 1 по 7. Бонус в конце: по желанию.
// ═══════════════════════════════════════════════════════════════


// ── ШАГ 1 · УДАЛИТЬ ТОВАР ──────────────────────────────────────
// Что: DELETE /products/4 удаляет товар и отвечает 204 без тела.
//      Такого товара нет: 404. Метод removeProduct в сервисе готов.
// Как: products.controller.ts, вместо ___ впишите своё.
//        @___(":id")
//        @HttpCode(___)
//        remove(@Param("id", ParseIntPipe) id: number) {
//          this.catalog.removeProduct(___);
//        }
// Проверка: DELETE /products/4 → 204
//           DELETE /products/4 → 404 · Нет товара 4



// ── ШАГ 2 · СПИСОК ПО АЛФАВИТУ ─────────────────────────────────
// Что: GET /categories?sort=name отдаёт категории по алфавиту.
//      Без sort порядок по id. Другое слово в sort: ответ 400.
// Как: вместо ___ впишите своё.
//      catalog.service.ts, над классом:
//        export enum Sort { Id = "id", Name = ___ }
//      categories.controller.ts, готовый findAll станет таким:
//        findAll(
//          @Query("sort", new DefaultValuePipe(___), new ___(Sort))
//          sort: Sort,
//        ) {
//          return this.catalog.findCategories(sort);
//        }
//      Метод findCategories(sort: Sort) допишите сами: сортируйте
//      копию списка. sort вы писали в React #4. Числа вычитают,
//      а строки сравнивает localeCompare, например города:
//        a.city.localeCompare(b.city)
// Проверка: GET /categories?sort=name → 200 · Десерты, Напитки, Подарки, Снеки, Фрукты
//           GET /categories → 200 · Напитки, Снеки, Десерты, Фрукты, Подарки
//           GET /categories?sort=color → 400 · Validation failed (enum string is expected)



// ── ШАГ 3 · ЗАМЕНИТЬ КАТЕГОРИЮ ─────────────────────────────────
// Что: PUT /categories/4 заменяет name, slug и visible. Нет хотя бы
//      одного поля: ответ 400 с текстом
//      «PUT заменяет целиком: нужны name, slug и visible».
//      visible бывает false, и это настоящее значение.
//      Проверку полей и вызов slugFree пишите в новом методе сервиса,
//      контроллер только передаёт туда номер и тело.
//      slug занят другой категорией: ответ 409. Свой slug оставить
//      можно: передайте в slugFree и slug, и номер категории.
// Проверка: PUT /categories/4 → 200 · №4 Фрукты и ягоды /fruits · скрыта
//           PUT /categories/4 → 400 · PUT заменяет целиком: нужны name, slug и visible
//           PUT /categories/4 → 409 · Slug drinks уже занят



// ── ШАГ 4 · ИЗМЕНИТЬ ЧАСТЬ ─────────────────────────────────────
// Что: PATCH /categories/4 меняет только присланные поля и отвечает
//      категорией целиком. id из тела не берите: в первом запросе
//      пришёл id 99, а номер должен остаться 4.
//      Занятый slug: ответ 409, как в шаге 3.
// Проверка: PATCH /categories/4 → 200 · №4 Фрукты и ягоды /berries · видна
//           PATCH /categories/4 → 200 · №4 Фрукты и ягоды /berries · скрыта
//           PATCH /categories/4 → 409 · Slug drinks уже занят



// ── ШАГ 5 · ТОВАРЫ КАТЕГОРИИ ───────────────────────────────────
// Что: GET /categories/1/products отдаёт товары категории страницами,
//      сначала дешёвые. Ответ: { items, total, page, pages }.
//      Без page страница 1, без limit по 2 товара.
//      pages не меньше 1, даже если товаров нет.
//      Нет такой категории: ответ 404.
// Как: categories.controller.ts, вместо ___ впишите своё.
//        @Get("___")
//        products(
//          @Param("id", ParseIntPipe) id: number,
//          @Query("page", new DefaultValuePipe(___), ParseIntPipe) page: number,
//          @Query("limit", ___, ___) limit: number,
//        ) {
//          return this.catalog.productsOf(id, page, limit);
//        }
//      Метод productsOf напишите сами: фильтр, сортировка, страница.
// Проверка: GET /categories/1/products → 200 · стр. 1/2 · Чай, Сок (из 3)
//           GET /categories/1/products?page=2 → 200 · стр. 2/2 · Кофе (из 3)
//           GET /categories/1/products?limit=3 → 200 · стр. 1/1 · Чай, Сок, Кофе (из 3)
//           GET /categories/3/products → 200 · стр. 1/1 · пусто (из 0)
//           GET /categories/9/products → 404 · Нет категории 9



// ── ШАГ 6 · ДОБАВИТЬ ТОВАР ─────────────────────────────────────
// Что: POST /categories/3/products добавляет товар в эту категорию
//      и возвращает его. Категорию берите из адреса: в первом запросе
//      в теле пришла категория 1, а товар должен попасть в третью.
//      Метод addProduct(номер категории, тело) в сервисе готов: он сам
//      проверяет title и цену (400) и категорию (404).
// Проверка: POST /categories/3/products → 201 · №6 Торт · 300 сом · кат. 3
//           POST /categories/3/products → 400 · Нужны title и цена больше 0
//           POST /categories/3/products → 400 · Нужны title и цена больше 0
//           POST /categories/9/products → 404 · Нет категории 9



// ── ШАГ 7 · УДАЛИТЬ КАТЕГОРИЮ ──────────────────────────────────
// Что: DELETE /categories/4 удаляет категорию и отвечает 204 без тела.
//      В категории есть товары: ответ 409 и сколько их, с текстом
//      «В категории есть товары: 3». Посчитать их помогут filter
//      и length (урок JavaScript #12). Нет категории: 404.
// Проверка: DELETE /categories/1 → 409 · В категории есть товары: 3
//           DELETE /categories/4 → 204
//           DELETE /categories/4 → 404 · Нет категории 4



// ── БОНУС · ФИЛЬТР И СТАТИСТИКА (по желанию) ──────────────────
// Что: GET /products?cheap=true отдаёт товары до 100 сом включительно,
//      cheap=false дороже 100. Без cheap приходят все.
//      Параметр разбирает ParseBoolPipe.
// Проверка: GET /products?cheap=true → 200 · Чай, Сок, Орехи
//           GET /products?cheap=false → 200 · Кофе, Торт
//           GET /products → 200 · Чай, Кофе, Сок, Орехи, Торт
// Что: GET /categories/stats отвечает объектом: categories это сколько
//      категорий, products это сколько товаров, empty это массив
//      названий категорий без товаров. Помогут filter и map
//      (урок JavaScript #12) и some (урок JavaScript #13).
//      Подумайте, где поставить маршрут, чтобы stats не приняли
//      за номер категории.
// Проверка: GET /categories/stats → 200 · {"categories":4,"products":5,"empty":["Подарки"]}



// ── ВОПРОСЫ (ответьте письменно здесь, в комментарии) ─────────
// 1) Чем PUT отличается от PATCH? Что будет, если в PUT прислать только name?
// 2) Почему @Get("stats") должен стоять выше @Get(":id")?
// 3) Почему товар удаляют по /products/:id, а добавляют по /categories/:id/products?
//
// Ответы:
//
