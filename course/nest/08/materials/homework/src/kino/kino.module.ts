// «Кинотека»: пути внизу готовы, вы пишете класс KinoService по ТЗ (src/TASK.ts).
// Дошли до метода: замените строку throw new NotImplementedException своим кодом.
import {
  Body, ConflictException, Controller, DefaultValuePipe, Delete, Get, Headers, HttpCode, Injectable, Module, NotFoundException,
  Param, ParseIntPipe, Post, Query,
} from "@nestjs/common";
import { NotImplementedException } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { PrismaService } from "../prisma/prisma.service";

type MovieData = { title: string; year: number; genre: string };
type ReviewData = { author: string; rating: number; text: string };

@Injectable()
export class KinoService {
  // ШАГ 1: здесь constructor

  async createMovie(data: MovieData) {
    throw new NotImplementedException("Шаг 1");
  }

  async movies(page: number, limit: number, genre?: string) {
    throw new NotImplementedException("Шаг 2");
  }

  async addReview(movieId: number, data: ReviewData) {
    throw new NotImplementedException("Шаг 3");
  }

  async movie(id: number) {
    throw new NotImplementedException("Шаг 4");
  }

  async addFavorite(user: string, movieId: number) {
    throw new NotImplementedException("Шаг 5");
  }

  async favorites(user: string) {
    throw new NotImplementedException("Шаг 5");
  }

  async removeMovie(id: number) {
    throw new NotImplementedException("Шаг 6");
  }

  async top() {
    throw new NotImplementedException("Шаг 7");
  }

  // ── БОНУС (по желанию) ──

  async rating(movieId: number) {
    throw new NotImplementedException("Бонус");
  }

  async stats() {
    throw new NotImplementedException("Бонус");
  }
}

// Пути: готово, НЕ трогаем
@Controller()
export class KinoController {
  constructor(private readonly kino: KinoService) {}
  @Post("movies") createMovie(@Body() body: MovieData) { return this.kino.createMovie(body); }
  @Get("movies") movies(
    @Query("page", new DefaultValuePipe(1), ParseIntPipe) page: number,
    @Query("limit", new DefaultValuePipe(2), ParseIntPipe) limit: number,
    @Query("genre") genre?: string,
  ) { return this.kino.movies(page, limit, genre); }
  @Get("movies/:id") movie(@Param("id", ParseIntPipe) id: number) { return this.kino.movie(id); }
  @Delete("movies/:id") @HttpCode(204) removeMovie(@Param("id", ParseIntPipe) id: number) { return this.kino.removeMovie(id); }
  @Post("movies/:id/reviews") addReview(@Param("id", ParseIntPipe) id: number, @Body() body: ReviewData) { return this.kino.addReview(id, body); }
  @Get("movies/:id/rating") rating(@Param("id", ParseIntPipe) id: number) { return this.kino.rating(id); }
  @Post("favorites/:movieId") addFavorite(@Headers("x-user") user: string, @Param("movieId", ParseIntPipe) id: number) { return this.kino.addFavorite(user, id); }
  @Get("favorites") favorites(@Headers("x-user") user: string) { return this.kino.favorites(user); }
  @Get("top") top() { return this.kino.top(); }
  @Get("stats") stats() { return this.kino.stats(); }
}

@Module({ controllers: [KinoController], providers: [KinoService] })
export class KinoModule {}
