import { Module } from "@nestjs/common";
import { APP_GUARD } from "@nestjs/core";
import { ThrottlerGuard, ThrottlerModule } from "@nestjs/throttler";
import { FriendsController } from "./friends/friends.controller";
import { PageController } from "./page/page.controller";
import { WallController } from "./wall/wall.controller";
import { WallService } from "./wall/wall.service";

@Module({
  // ThrottlerGuard считает запросы: не больше 100 в минуту на каждый маршрут
  imports: [ThrottlerModule.forRoot([{ ttl: 60_000, limit: 100 }])],
  controllers: [PageController, WallController, FriendsController],
  providers: [WallService, { provide: APP_GUARD, useClass: ThrottlerGuard }],
})
export class AppModule {}
