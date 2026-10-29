import { Module, ValidationPipe } from "@nestjs/common";
import { APP_PIPE } from "@nestjs/core";
import { OrdersModule } from "./orders/orders.module";

@Module({
  imports: [OrdersModule],
  providers: [
    // проверка DTO для всего приложения
    { provide: APP_PIPE, useValue: new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }) },
  ],
})
export class AppModule {}
