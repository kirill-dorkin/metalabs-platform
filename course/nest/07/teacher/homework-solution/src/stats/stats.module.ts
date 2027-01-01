// БОНУС · сводка для главной страницы сайта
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
    // отзывы считаем по фильмам каталога: отзывы на убранные фильмы не попадают
    const rated = this.movies.all().map((m) => ({ title: m.title, ...this.reviews.rating(m.id) }));
    const best = [...rated].sort((a, b) => (b.avg ?? 0) - (a.avg ?? 0))[0];
    return {
      movies: rated.length,
      reviews: rated.reduce((sum, m) => sum + m.count, 0),
      favorites: this.favorites.total(),
      topRated: best?.avg ? best.title : null,
    };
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
