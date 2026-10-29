import { Controller, Get, Module } from "@nestjs/common";
import { CommonModule } from "./common/common.module";
import { FavoritesModule } from "./favorites/favorites.module";
import { MoviesModule } from "./movies/movies.module";
import { ReviewsModule } from "./reviews/reviews.module";
import { StatsModule } from "./stats/stats.module";

@Controller()
export class AppController {
  @Get("health") health() { return { status: "ok", name: "Кинотека API" }; }
}

@Module({ imports: [CommonModule, MoviesModule, ReviewsModule, FavoritesModule, StatsModule], controllers: [AppController] })
export class AppModule {}
