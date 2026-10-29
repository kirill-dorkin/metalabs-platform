// Корневой модуль — готов.
import { Module, ValidationPipe } from "@nestjs/common";
import { APP_PIPE } from "@nestjs/core";
import { AuthModule } from "./auth/auth.module";
import { NotesModule } from "./notes/notes.module";
import { PrismaModule } from "./prisma/prisma.service";

@Module({
  imports: [PrismaModule, AuthModule, NotesModule],
  providers: [{ provide: APP_PIPE, useValue: new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }) }],
})
export class AppModule {}
