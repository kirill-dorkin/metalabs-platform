// Корневой модуль: подключаем модули приложения и общие настройки
import { Controller, Get, Module, ValidationPipe } from "@nestjs/common";
import { APP_PIPE } from "@nestjs/core";
import { PrismaModule } from "./prisma/prisma.service";

@Controller()
class HealthController {
  @Get("health") health() { return { status: "ok" }; }
}

@Module({
  imports: [
    PrismaModule,
  ],
  controllers: [HealthController],
  // whitelist — лишние поля выкидываем, forbidNonWhitelisted — и ругаемся на них, transform — объекты DTO,
  // stopAtFirstError — по одной ошибке на поле (не «нужна строка; от 5 символов» сразу)
  providers: [{ provide: APP_PIPE, useValue: new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true, stopAtFirstError: true }) }],
})
export class AppModule {}
