import { Module, ValidationPipe } from "@nestjs/common";
import { APP_PIPE } from "@nestjs/core";
import { UsersModule } from "./users/users.module";
import { PrismaModule } from "./prisma/prisma.service";

@Module({
  imports: [PrismaModule, UsersModule],
  providers: [{ provide: APP_PIPE, useValue: new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }) }],
})
export class AppModule {}
