import { Module } from "@nestjs/common";
import { LikesController } from "./likes.controller";
import { QuotesService } from "./quotes.service";
// ▸ 2
import { QuotesController } from "./quotes.controller";

@Module({
  controllers: [QuotesController, LikesController],
  providers: [QuotesService],
})
// ◂
export class QuotesModule {}
