import { Module, ValidationPipe } from "@nestjs/common";
import { APP_PIPE } from "@nestjs/core";
import { UsersModule } from "./users/users.module";

@Module({
  imports: [UsersModule],
  providers: [
    // проверка DTO для всего приложения
    { provide: APP_PIPE, useValue: new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }) },
  ],
})
export class AppModule {}
