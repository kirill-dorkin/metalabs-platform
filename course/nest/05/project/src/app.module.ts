import { Module } from "@nestjs/common";
import { APP_FILTER } from "@nestjs/core";
import { ClubController } from "./club/club.controller";
import { ClubService } from "./club/club.service";
import { DoorController } from "./door/door.controller";
import { OwlFilter } from "./owl.filter";
import { VipController } from "./vip/vip.controller";

@Module({
  controllers: [DoorController, ClubController, VipController],
  providers: [
    ClubService,
    // ▸ 5
    { provide: APP_FILTER, useClass: OwlFilter },
    // ◂
  ],
})
export class AppModule {}
