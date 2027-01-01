import { Module } from "@nestjs/common";
import { PageController } from "./page/page.controller";
import { PrismaModule } from "./prisma/prisma.service";
import { WallController } from "./wall/wall.controller";
import { WallService } from "./wall/wall.service";

@Module({
  imports: [PrismaModule],
  controllers: [PageController, WallController],
  providers: [WallService],
})
export class AppModule {}
