import { Controller, Get, Module } from "@nestjs/common";
import { CommonModule } from "./common/common.module";
import { MoviesModule } from "./movies/movies.module";
import { ReviewsModule } from "./reviews/reviews.module";

@Controller()
export class AppController {
  @Get("health") health() { return { status: "ok", name: "Кинотека API" }; }
}

@Module({ imports: [CommonModule, MoviesModule, ReviewsModule], controllers: [AppController] })
export class AppModule {}
