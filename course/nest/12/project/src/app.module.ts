import { Module } from "@nestjs/common";
import { JwtModule } from "@nestjs/jwt";
import { randomBytes } from "node:crypto";
import { PageController } from "./page/page.controller";
import { PrismaModule } from "./prisma/prisma.service";
import { ShipController } from "./ship/ship.controller";
import { TICKET_TIME } from "./ship/ship";
import { ShipService } from "./ship/ship.service";

@Module({
  imports: [
    PrismaModule,
    JwtModule.register({
      global: true,
      // каждый запуск сервера это новый рейс, и секрет новый: старые билеты больше не подходят.
      // На настоящем сайте секрет постоянный и лежит в .env: process.env.JWT_SECRET
      secret: randomBytes(32).toString("hex"),
      signOptions: { expiresIn: TICKET_TIME },
    }),
  ],
  controllers: [PageController, ShipController],
  providers: [ShipService],
})
export class AppModule {}
