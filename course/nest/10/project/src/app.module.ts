import { Module } from "@nestjs/common";
import { HallController } from "./hall/hall.controller";
import { HallService } from "./hall/hall.service";
import { PageController } from "./page/page.controller";
import { PrismaModule } from "./prisma/prisma.service";

@Module({
  imports: [PrismaModule],
  controllers: [PageController, HallController],
  providers: [HallService],
})
export class AppModule {}
