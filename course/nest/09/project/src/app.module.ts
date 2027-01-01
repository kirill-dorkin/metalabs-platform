import { Module } from "@nestjs/common";
import { PageController } from "./page/page.controller";
import { ParkController } from "./park/park.controller";
import { ParkService } from "./park/park.service";
import { PrismaModule } from "./prisma/prisma.service";

@Module({
  imports: [PrismaModule],
  controllers: [PageController, ParkController],
  providers: [ParkService],
})
export class AppModule {}
