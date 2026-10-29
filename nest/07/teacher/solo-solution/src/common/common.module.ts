// Каркас команды: проверка DTO, формат ошибок и ключ — для всех модулей сразу
import { Module, ValidationPipe } from "@nestjs/common";
import { APP_FILTER, APP_GUARD, APP_PIPE } from "@nestjs/core";
import { ApiKeyGuard } from "./api-key.guard";
import { HttpErrorFilter } from "./http-error.filter";

@Module({
  providers: [
    { provide: APP_PIPE, useValue: new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }) },
    { provide: APP_FILTER, useClass: HttpErrorFilter },
    { provide: APP_GUARD, useClass: ApiKeyGuard },
  ],
})
export class CommonModule {}
