// ═══════════════════════════════════════════════════════════════
//  NestJS #4 · Домашнее задание · ТЗ: DTO заказа
//
//  Запуск: «npm install» (один раз), потом «npm start»,
//  адрес http://localhost:3000. Изменили код: Ctrl+C и снова npm start.
//  Проверка: «npm run check:api» отправит запросы и напечатает ответы.
//  Строки идут в том же порядке, что и шаги. Сами запросы: src/check.ts.
//  Проверка типов: «npm run check». Шпаргалка: SUMMARY.md.
//
//  Этот файл только ТЗ. Код пишите в src/app.module.ts
//  и в папке src/orders/: новые DTO кладите в src/orders/dto/.
//  Готово: логика заказов и dto/update-status.dto.ts, образец записи DTO.
//  Сейчас тело запроса никто не проверяет: в коде стоит any.
//  Нет import? Поставьте курсор на красное имя и нажмите Ctrl и точку.
//
//  Обязательные шаги: с 1 по 6. Бонус в конце: по желанию.
//  Текст ошибки после двоеточия пишите в message, как в образце:
//  "$property: …". Вместо $property Nest подставит имя поля.
// ═══════════════════════════════════════════════════════════════


// ── ШАГ 1 · ВКЛЮЧИТЬ ПРОВЕРКУ ──────────────────────────────────
// Что: правила для статуса уже написаны, но заказу можно поставить
//      статус lost: правила никто не проверяет.
//      В app.module.ts включите ValidationPipe для всего приложения
//      через APP_PIPE. За лишнее поле сервер отвечает 400, в метод
//      приходит объект класса DTO.
// Проверка: PATCH /orders/1/status → 400 · status: new, paid, shipped или cancelled
//           PATCH /orders/1/status → 400 · property total should not exist
//           PATCH /orders/1/status → 200 · Заказ #1 · Тимур · 2 поз. · 240 сом · pickup · paid



// ── ШАГ 2 · НОВЫЙ ЗАКАЗ ────────────────────────────────────────
// Что: в dto/create-order.dto.ts опишите enum Delivery со значениями
//      pickup и courier и класс CreateOrderDto:
//        customer: строка, от 2 до 40 символов;
//        phone: строка по образцу /^\+996\d{9}$/, правило @Matches;
//        delivery: одно из значений Delivery;
//        items: массив, в нём хотя бы один товар. Тип пока any[]:
//               класс позиции опишете в шаге 4.
//      Замените any на CreateOrderDto в контроллере и в сервисе.
// Проверка: POST /orders → 201 · Заказ #2 · Бекзат · 1 поз. · 300 сом · pickup · new
//           POST /orders → 400 · customer: от 2 до 40 символов; phone: формат +996XXXXXXXXX; delivery: pickup или courier; items: хотя бы один товар
//           POST /orders → 400 · phone: формат +996XXXXXXXXX
// Подсказка: порядок ошибок такой же, как порядок полей в классе.



// ── ШАГ 3 · АДРЕС ТОЛЬКО ДЛЯ КУРЬЕРА ───────────────────────────
// Что: добавьте в CreateOrderDto поле address, от 5 до 200 символов.
//      Проверяйте его только при доставке courier (@ValidateIf).
//      При самовывозе адрес не нужен: заказ Бекзата из шага 2
//      по-прежнему проходит.
//      Сохраните адрес: сейчас метод create в сервисе его теряет.
// Проверка: POST /orders → 400 · address: нужен для курьера (от 5 символов)
//           POST /orders → 201 · Заказ #3 · Айпери · 2 поз. · 300 сом · courier · Бишкек, Токтогула 1 · new
// Подсказка: @IsString для адреса не нужен, @Length сам пропускает
//      только строки. С двумя правилами придут сразу две ошибки.



// ── ШАГ 4 · КАЖДАЯ ПОЗИЦИЯ ─────────────────────────────────────
// Что: в том же файле, выше CreateOrderDto, опишите класс OrderItemDto:
//        productId: целое число, от 1;
//        qty: целое число, от 1 до 10.
//      Каждый элемент items проверяйте по этому классу.
// Проверка: POST /orders → 400 · items.0.qty: от 1 до 10; items.1.productId: больше 0; items.1.productId: целое число
//           POST /orders → 400 · items.0.qty: от 1 до 10
//           POST /orders → 400 · items.0.property price should not exist
//           POST /orders → 404 · Нет товара 99
//           POST /orders → 201 · Заказ #4 · Бекзат · 1 поз. · 600 сом · pickup · new
// Подсказка: над items нужны две пометки: проверить каждый элемент
//      и сказать, какого он класса.
//      Если у поля нарушено несколько правил, первой идёт ошибка того,
//      что ниже. Поэтому ставьте @IsInt выше @Min (и в шаге 5 тоже).



// ── ШАГ 5 · ФИЛЬТР СПИСКА ──────────────────────────────────────
// Что: GET /orders?status=paid&minTotal=300 показывает оплаченные заказы
//      на 300 сом и дороже. В dto/orders-query.dto.ts опишите класс
//      OrdersQueryDto, оба поля можно не присылать:
//        minTotal: целое число, не меньше 0;
//        status: одно из значений Status (он в update-status.dto.ts).
//      Замените any на OrdersQueryDto. Фильтр по сумме в сервисе готов,
//      фильтр по статусу допишите рядом.
// Проверка: GET /orders → 200 · 4 шт.
//           GET /orders?minTotal=600 → 200 · 1 шт.
//           GET /orders?minTotal=0 → 200 · 4 шт.
//           GET /orders?status=paid → 200 · 1 шт.
//           GET /orders?status=paid&minTotal=300 → 200 · 0 шт.
//           GET /orders?status=lost → 400 · status: new, paid, shipped или cancelled
//           GET /orders?minTotal=-5 → 400 · minTotal: не меньше 0
//           GET /orders?minTotal=много → 400 · minTotal: не меньше 0; minTotal: целое число



// ── ШАГ 6 · ИСПРАВИТЬ ЗАКАЗ ────────────────────────────────────
// Что: клиент ошибся в имени или телефоне. PATCH /orders/3 меняет только
//      то, что прислали (урок NestJS #2), и возвращает весь заказ.
//      В dto/update-order.dto.ts опишите UpdateOrderDto: возьмите из
//      CreateOrderDto только customer и phone (PickType) и сделайте
//      их необязательными (PartialType).
//      Добавьте маршрут в контроллер и метод update в сервис.
//      Заказ ищет готовый метод findOne. Если статус заказа shipped,
//      менять поздно: ответ 409 с текстом «Заказ уже отправлен»
//      (ConflictException, урок NestJS #1).
// Проверка: PATCH /orders/3 → 200 · Айпери К. · +996700123456
//           PATCH /orders/3 → 400 · phone: формат +996XXXXXXXXX
//           PATCH /orders/3 → 400 · property total should not exist
//           PATCH /orders/99 → 404 · Нет заказа 99
//           PATCH /orders/2/status → 200 · Заказ #2 · Бекзат · 1 поз. · 300 сом · pickup · shipped
//           PATCH /orders/2 → 409 · Заказ уже отправлен
// Подсказка: как записать PickType и вложить его в PartialType,
//      смотрите в SUMMARY.md, раздел «DTO из DTO».



// ── БОНУС · ДОКУМЕНТАЦИЯ (по желанию) ──────────────────────────
// Что: в swagger.ts соберите страницу /docs с заголовком «Заказы API».
//      Маршруты заказов объедините в группу orders (@ApiTags).
//      Дайте примеры (@ApiProperty) полям OrderItemDto и CreateOrderDto.
//      У items вместо примера укажите класс позиции, иначе страница
//      её не покажет: @ApiProperty({ type: [OrderItemDto] }).
//      Потом откройте http://localhost:3000/docs и отправьте заказ
//      кнопкой «Try it out».
// Проверка: GET /docs-json → 200 · OpenAPI: Заказы API · /orders, /orders/{id}, /orders/{id}/status · позиция: productId, qty



// ── ВОПРОСЫ (ответьте письменно здесь, в комментарии) ─────────
// 1) Почему «Нет товара 99» проверяет сервис, а не DTO?
// 2) Что делают whitelist и forbidNonWhitelisted? Почему без них опасно?
// 3) Зачем @Type(() => OrderItemDto) рядом с @ValidateNested?
//
// Ответы:
//
