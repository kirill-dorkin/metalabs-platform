// Сводка для главной страницы фронтенда
import { Controller, Get, Injectable, Module } from "@nestjs/common";
import { ApiTags } from "@nestjs/swagger";
import { FavoritesModule, FavoritesService } from "../favorites/favorites.module";
import { MoviesModule } from "../movies/movies.module";
import { MoviesService } from "../movies/movies.service";
import { ReviewsModule, ReviewsService } from "../reviews/reviews.module";

@Injectable()
export class StatsService {
  constructor(private readonly movies: MoviesService, private readonly reviews: ReviewsService, private readonly favorites: FavoritesService) {}
  summary() {
    const reviews = this.reviews.all();
    const best = [...this.movies.all()]
      .map((m) => ({ title: m.title, avg: this.reviews.rating(m.id).avg ?? 0 }))
      .sort((a, b) => b.avg - a.avg)[0];
    return { movies: this.movies.all().length, reviews: reviews.length, favorites: this.favorites.total(), topRated: best && best.avg ? best.title : null };
  }
}

@ApiTags("stats")
@Controller("stats")
export class StatsController {
  constructor(private readonly stats: StatsService) {}
  @Get() summary() { return this.stats.summary(); }
}

@Module({ imports: [MoviesModule, ReviewsModule, FavoritesModule], controllers: [StatsController], providers: [StatsService] })
export class StatsModule {}
