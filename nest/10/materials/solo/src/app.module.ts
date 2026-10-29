import { Module, ValidationPipe } from "@nestjs/common";
import { APP_PIPE } from "@nestjs/core";
import { EventsModule } from "./events/events.module";
import { PrismaModule } from "./prisma/prisma.service";

@Module({
  imports: [PrismaModule, EventsModule],
  providers: [{ provide: APP_PIPE, useValue: new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }) }],
})
export class AppModule {}
