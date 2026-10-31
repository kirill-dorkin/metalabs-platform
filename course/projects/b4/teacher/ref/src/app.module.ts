// Корневой модуль: подключаем модули приложения и общие настройки
import { Controller, Get, Module, ValidationPipe } from "@nestjs/common";
import { APP_PIPE } from "@nestjs/core";
import { PrismaModule } from "./prisma/prisma.service";
// ═══ ЭТАП 1 · МЕНЮ
import { ProductsModule } from "./products/products.module";
// ═══ /1
// ═══ ЭТАП 2 · ЗАКАЗЫ
import { OrdersModule } from "./orders/orders.module";
// ═══ /2
// ═══ ЭТАП 3 · ВХОД
import { AuthModule } from "./auth/auth.module";
import { Public } from "./auth/decorators";
// ═══ /3
// ═══ ЭТАП 5 · СТАТИСТИКА
import { StatsModule } from "./stats/stats.module";
// ═══ /5

@Controller()
class HealthController {
  // ═══ ЭТАП 3 · ВХОД
  @Public()
  // ═══ /3
  @Get("health") health() { return { status: "ok" }; }
}

@Module({
  imports: [
    PrismaModule,
    // ═══ ЭТАП 1 · МЕНЮ
    ProductsModule,
    // ═══ /1
    // ═══ ЭТАП 2 · ЗАКАЗЫ
    OrdersModule,
    // ═══ /2
    // ═══ ЭТАП 3 · ВХОД
    AuthModule,
    // ═══ /3
    // ═══ ЭТАП 5 · СТАТИСТИКА
    StatsModule,
    // ═══ /5
  ],
  controllers: [HealthController],
  // whitelist — лишние поля выкидываем, forbidNonWhitelisted — и ругаемся на них, transform — объекты DTO,
  // stopAtFirstError — по одной ошибке на поле (не «нужна строка; от 5 символов» сразу)
  providers: [{ provide: APP_PIPE, useValue: new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true, stopAtFirstError: true }) }],
})
export class AppModule {}
