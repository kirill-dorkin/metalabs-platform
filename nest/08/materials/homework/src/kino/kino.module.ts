// «Кинотека» — заготовка: пути готовы, запросы пишем по ТЗ (src/TASK.ts).
import {
  Body, Controller, DefaultValuePipe, Delete, Get, Headers, HttpCode, Injectable, Module, NotImplementedException,
  Param, ParseIntPipe, Post, Query,
} from "@nestjs/common";

@Injectable()
export class KinoService {
  // пишем по ТЗ (src/TASK.ts)
  async createMovie(data: { title: string; year: number; genre: string }): Promise<unknown> { throw new NotImplementedException("Шаг 2"); }
  async movies(page: number, limit: number, genre?: string): Promise<unknown> { throw new NotImplementedException("Шаг 2"); }
  async movie(id: number): Promise<unknown> { throw new NotImplementedException("Шаг 5"); }
  async addReview(movieId: number, data: { author: string; rating: number; text: string }): Promise<unknown> { throw new NotImplementedException("Шаг 3"); }
  async rating(movieId: number): Promise<unknown> { throw new NotImplementedException("Шаг 3"); }
  async addFavorite(user: string, movieId: number): Promise<unknown> { throw new NotImplementedException("Шаг 4"); }
  async favorites(user: string): Promise<unknown> { throw new NotImplementedException("Шаг 4"); }
  async removeMovie(id: number): Promise<void> { throw new NotImplementedException("Шаг 6"); }
  async stats(): Promise<unknown> { throw new NotImplementedException("Шаг 6"); }
}

@Controller()
export class KinoController {
  constructor(private readonly kino: KinoService) {}
  @Post("movies") createMovie(@Body() body: { title: string; year: number; genre: string }) { return this.kino.createMovie(body); }
  @Get("movies") movies(
    @Query("page", new DefaultValuePipe(1), ParseIntPipe) page: number,
    @Query("limit", new DefaultValuePipe(2), ParseIntPipe) limit: number,
    @Query("genre") genre?: string,
  ) { return this.kino.movies(page, limit, genre); }
  @Get("movies/:id") movie(@Param("id", ParseIntPipe) id: number) { return this.kino.movie(id); }
  @Delete("movies/:id") @HttpCode(204) removeMovie(@Param("id", ParseIntPipe) id: number) { return this.kino.removeMovie(id); }
  @Post("movies/:id/reviews") addReview(@Param("id", ParseIntPipe) id: number, @Body() body: { author: string; rating: number; text: string }) { return this.kino.addReview(id, body); }
  @Get("movies/:id/rating") rating(@Param("id", ParseIntPipe) id: number) { return this.kino.rating(id); }
  @Post("favorites/:movieId") addFavorite(@Headers("x-user") user: string, @Param("movieId", ParseIntPipe) id: number) { return this.kino.addFavorite(user, id); }
  @Get("favorites") favorites(@Headers("x-user") user: string) { return this.kino.favorites(user); }
  @Get("stats") stats() { return this.kino.stats(); }
}

@Module({ controllers: [KinoController], providers: [KinoService] })
export class KinoModule {}
