// Фича «Отзывы»: свой модуль, берёт фильмы у MoviesModule
import { Body, Controller, Delete, Get, HttpCode, Injectable, Module, NotFoundException, Param, ParseIntPipe, Post } from "@nestjs/common";
import { ApiSecurity, ApiTags } from "@nestjs/swagger";
import { MoviesModule } from "../movies/movies.module";
import { MoviesService } from "../movies/movies.service";
import { CreateReviewDto } from "./dto/create-review.dto";

type Review = CreateReviewDto & { id: number; movieId: number };

@Injectable()
export class ReviewsService {
  private reviews: Review[] = [];
  private nextId = 1;
  constructor(private readonly movies: MoviesService) {}

  of(movieId: number) {
    this.movies.findOne(movieId);
    return this.reviews.filter((r) => r.movieId === movieId);
  }

  add(movieId: number, dto: CreateReviewDto) {
    this.movies.findOne(movieId);
    const review = { id: this.nextId++, movieId, ...dto };
    this.reviews.push(review);
    return review;
  }

  rating(movieId: number) {
    const list = this.of(movieId);
    const avg = list.length ? Math.round((list.reduce((s, r) => s + r.rating, 0) / list.length) * 10) / 10 : null;
    return { movieId, count: list.length, avg };
  }

  all() { return this.reviews; }

  remove(id: number) {
    if (!this.reviews.some((r) => r.id === id)) throw new NotFoundException("Нет отзыва " + id);
    this.reviews = this.reviews.filter((r) => r.id !== id);
  }
}

@ApiTags("reviews")
@Controller()
export class ReviewsController {
  constructor(private readonly reviews: ReviewsService) {}
  @Get("movies/:id/reviews") of(@Param("id", ParseIntPipe) id: number) { return this.reviews.of(id); }
  @Get("movies/:id/rating") rating(@Param("id", ParseIntPipe) id: number) { return this.reviews.rating(id); }
  @ApiSecurity("key") @Post("movies/:id/reviews") add(@Param("id", ParseIntPipe) id: number, @Body() dto: CreateReviewDto) { return this.reviews.add(id, dto); }
  @ApiSecurity("key") @Delete("reviews/:id") @HttpCode(204) remove(@Param("id", ParseIntPipe) id: number) { this.reviews.remove(id); }
}

@Module({ imports: [MoviesModule], controllers: [ReviewsController], providers: [ReviewsService], exports: [ReviewsService] })
export class ReviewsModule {}
