// Корневой модуль. ШАГ 1: добавьте PostsModule в imports
import { Module, ValidationPipe } from "@nestjs/common";
import { APP_PIPE } from "@nestjs/core";
import { AuthModule } from "./auth/auth.module";
import { PrismaModule } from "./prisma/prisma.service";

@Module({
  imports: [PrismaModule, AuthModule],
  providers: [{ provide: APP_PIPE, useValue: new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }) }],
})
export class AppModule {}
