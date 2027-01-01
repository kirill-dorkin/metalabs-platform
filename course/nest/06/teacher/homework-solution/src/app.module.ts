import { Controller, Get, Module } from "@nestjs/common";
import { APP_GUARD } from "@nestjs/core";
import { SkipThrottle, ThrottlerGuard, ThrottlerModule } from "@nestjs/throttler";
import { ProductsModule } from "./products/products.module";

@Controller()
export class AppController {
  @Get() home() { return { name: "Картинки товаров" }; }

  @SkipThrottle()
  @Get("health") health() { return { name: "Сервер работает" }; }
}

@Module({
  imports: [ThrottlerModule.forRoot([{ ttl: 60_000, limit: 60 }]), ProductsModule],
  controllers: [AppController],
  providers: [{ provide: APP_GUARD, useClass: ThrottlerGuard }],
})
export class AppModule {}
