// ═══════════════════════════════════════════════════════════════
//  NestJS #1 · Практика урока · ТЗ: меню на NestJS
//
//  Запуск: в терминале VS Code один раз «npm install»,
//  потом «npm start» — сборка и сервер на http://localhost:3000
//  (изменили код — Ctrl+C и снова npm start).
//  Проверка: «npm run check:api» — соберёт и напечатает ответы по шагам.
//  Проверка типов: «npm run check» — 0 ошибок.
//
//  Готово: src/main.ts (запуск), src/check.ts (проверка).
//  Этот файл — только ТЗ. Код — в новых файлах:
//    src/app.module.ts, src/app.controller.ts,
//    src/menu/menu.module.ts, menu.controller.ts, menu.service.ts
//  Нет import? Поставьте курсор на красное имя и нажмите Ctrl и точку:
//  VS Code допишет строку сам. Если предложит несколько, выберите
//  "@nestjs/common". У Module первым в списке может стоять
//  "node:module": он не подходит.
// ═══════════════════════════════════════════════════════════════


// ── ШАГ 1 · КОРНЕВОЙ МОДУЛЬ И ПЕРВЫЙ КОНТРОЛЛЕР ────────────────
// Что: app.controller.ts —
//        import { Controller, Get } from "@nestjs/common";
//        @Controller()
//        export class AppController {
//          @Get()
//          hello() { return "Привет из NestJS!"; }
//        }
//      app.module.ts —
//        import { Module } from "@nestjs/common";
//        import { AppController } from "./app.controller";
//        @Module({ controllers: [AppController] })
//        export class AppModule {}
//      Пометки со знаком @ берём из пакета @nestjs/common. В следующих шагах
//      строк import в ТЗ нет: добавляйте их сами, как здесь.
// Проверка: GET / → 200 · Привет из NestJS!
// Подсказка: декоратор @Get() — это app.get("/") из Express, только над методом.



// ── ШАГ 2 · СЕРВИС С ДАННЫМИ ───────────────────────────────────
// Что: menu/menu.service.ts —
//        @Injectable()
//        export class MenuService {
//          private menu: Drink[] = [ Латте 250, Раф 280, Капучино 230 ];
//          findAll() { return this.menu; }
//        }
//      type Drink = { id: number; title: string; price: number } — там же, export.



// ── ШАГ 3 · КОНТРОЛЛЕР ПОЛУЧАЕТ СЕРВИС (внедрение) ─────────────
// Что: menu/menu.controller.ts —
//        @Controller("menu")
//        export class MenuController {
//          constructor(private readonly menuService: MenuService) {}
//          @Get() findAll() { return this.menuService.findAll(); }
//        }
//      menu/menu.module.ts — @Module({ controllers: [MenuController], providers: [MenuService] }).
//      AppModule — imports: [MenuModule].
// Проверка: GET /menu → 200 · 3 шт.
// Подсказка: new MenuService() мы не пишем — Nest создаст и передаст сам.



// ── ШАГ 4 · ОДИН НАПИТОК И 404 ─────────────────────────────────
// Что: сервис — findOne(id): нет → throw new NotFoundException("Нет напитка " + id).
//      контроллер — @Get(":id") findOne(@Param("id", ParseIntPipe) id: number).
// Проверка: GET /menu/2 → 200 · Раф
//           GET /menu/9 → 404 · Нет напитка 9



// ── ШАГ 5 · ParseIntPipe ПРОВЕРЯЕТ САМ ─────────────────────────
// Что: ничего не пишем — ParseIntPipe уже не пустит «abc».
// Проверка: GET /menu/abc → 400 · Validation failed (numeric string is expected)



// ── ШАГ 6 · СТРОКА ЗАПРОСА ─────────────────────────────────────
// Что: @Get() findAll(@Query("max") max?: string) → сервис findAll(max ? Number(max) : undefined)
//      — до этой цены.
// Проверка: GET /menu?max=250 → 200 · 2 шт.



// ── ШАГ 7 · СОЗДАТЬ ────────────────────────────────────────────
// Что: @Post() create(@Body() body: { title?: string; price?: number }) → сервис create:
//      нет title, нет price или price <= 0 → throw new BadRequestException("Нужны title и price").
//      Nest сам ответит 201 на POST.
//      В первом неверном запросе пустой title, во втором цена 0.
// Проверка: POST /menu → 201 · Флэт уайт
//           POST /menu → 400 · Нужны title и price
//           POST /menu → 400 · Нужны title и price
// Подсказка: TypeScript пишет «possibly undefined»? Сначала проверьте,
//      что цену прислали: !body.price.



// ── ШАГ 8 · 404 — УЖЕ ЕСТЬ ─────────────────────────────────────
// Что: неизвестный путь Nest обработает сам.
// Проверка: GET /nope → 404 · Cannot GET /nope
