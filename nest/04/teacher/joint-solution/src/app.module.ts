import { Module, ValidationPipe } from "@nestjs/common";
import { APP_PIPE } from "@nestjs/core";
import { ProductsModule } from "./products/products.module";

@Module({
  imports: [ProductsModule],
  providers: [
    // проверка DTO для всего приложения
    { provide: APP_PIPE, useValue: new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }) },
  ],
})
export class AppModule {}
