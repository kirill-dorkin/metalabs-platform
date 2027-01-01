import { Module } from "@nestjs/common";
import { APP_GUARD } from "@nestjs/core";
import { JwtModule } from "@nestjs/jwt";
import { randomBytes } from "node:crypto";
import { JwtGuard } from "./auth/jwt.guard";
import { RolesGuard } from "./auth/roles.guard";
import { PageController } from "./page/page.controller";
import { PrismaModule } from "./prisma/prisma.service";
import { ShipController } from "./ship/ship.controller";
import { ShipService } from "./ship/ship.service";

@Module({
  imports: [
    PrismaModule,
    JwtModule.register({
      global: true,
      // для игры: новый секрет при каждом запуске, старые токены перестают работать.
      // На настоящем сайте секрет постоянный и лежит в .env: process.env.JWT_SECRET
      secret: randomBytes(32).toString("hex"),
      signOptions: { expiresIn: "2h" },
    }),
  ],
  controllers: [PageController, ShipController],
  providers: [
    ShipService,
    // порядок важен: сначала «кто вы», потом «какая роль»
    { provide: APP_GUARD, useClass: JwtGuard },
    { provide: APP_GUARD, useClass: RolesGuard },
  ],
})
export class AppModule {}
