import { Controller, Get, Module } from "@nestjs/common";
import { APP_GUARD } from "@nestjs/core";
import { Throttle, ThrottlerGuard, ThrottlerModule } from "@nestjs/throttler";
import { AvatarModule } from "./avatar/avatar.module";

@Controller()
export class AppController {
  @Get() home() { return { name: "Аватары API" }; }

  // строже общего лимита: 3 раза в минуту
  @Throttle({ default: { limit: 3, ttl: 60_000 } })
  @Get("ping") ping() { return "pong"; }
}

@Module({
  imports: [ThrottlerModule.forRoot([{ ttl: 60_000, limit: 100 }]), AvatarModule],
  controllers: [AppController],
  providers: [{ provide: APP_GUARD, useClass: ThrottlerGuard }],
})
export class AppModule {}
