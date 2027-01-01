// «Кинотека» в базе: решение домашнего задания.
import {
  Body, ConflictException, Controller, DefaultValuePipe, Delete, Get, Headers, HttpCode, Injectable, Module, NotFoundException,
  Param, ParseIntPipe, Post, Query,
} from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { PrismaService } from "../prisma/prisma.service";

type MovieData = { title: string; year: number; genre: string };
type ReviewData = { author: string; rating: number; text: string };

// у ошибки Prisma есть код: сравниваем его с нужным
function hasCode(e: unknown, code: string) {
  return e instanceof Prisma.PrismaClientKnownRequestError && e.code === code;
}

@Injectable()
export class KinoService {
  constructor(private readonly prisma: PrismaService) {}

  async createMovie(data: MovieData) {
    return await this.prisma.movie.create({ data });
  }

  async movies(page: number, limit: number, genre?: string) {
    const where = { genre };
    const items = await this.prisma.movie.findMany({
      where,
      orderBy: { id: "asc" },
      skip: (page - 1) * limit,
      take: limit,
    });
    const total = await this.prisma.movie.count({ where });
    return { items, total, page, pages: Math.max(1, Math.ceil(total / limit)) };
  }

  async addReview(movieId: number, data: ReviewData) {
    try {
      return await this.prisma.review.create({ data: { ...data, movieId } });
    } catch (e) {
      if (hasCode(e, "P2003")) throw new NotFoundException("Нет фильма " + movieId);
      throw e;
    }
  }

  async movie(id: number) {
    const movie = await this.prisma.movie.findUnique({
      where: { id },
      include: { reviews: { orderBy: { id: "desc" } } },
    });
    if (!movie) throw new NotFoundException("Нет фильма " + id);
    return movie;
  }

  async addFavorite(user: string, movieId: number) {
    try {
      await this.prisma.favorite.create({ data: { user, movieId } });
    } catch (e) {
      if (hasCode(e, "P2002")) throw new ConflictException("Уже в избранном");
      if (hasCode(e, "P2003")) throw new NotFoundException("Нет фильма " + movieId);
      throw e;
    }
    const count = await this.prisma.favorite.count({ where: { user } });
    return { user, count };
  }

  async favorites(user: string) {
    return await this.prisma.favorite.findMany({
      where: { user },
      orderBy: { id: "asc" },
      include: { movie: true },
    });
  }

  async removeMovie(id: number) {
    try {
      await this.prisma.movie.delete({ where: { id } });
    } catch (e) {
      if (hasCode(e, "P2025")) throw new NotFoundException("Нет фильма " + id);
      throw e;
    }
  }

  async top() {
    const movies = await this.prisma.movie.findMany({
      orderBy: { year: "asc" },
      include: { _count: { select: { favorites: true } } },
    });
    return movies
      .map((m) => ({ title: m.title, year: m.year, favorites: m._count.favorites }))
      .filter((m) => m.favorites > 0)
      .sort((a, b) => b.favorites - a.favorites);
  }

  // ── БОНУС (по желанию) ──

  async rating(movieId: number) {
    const r = await this.prisma.review.aggregate({
      where: { movieId },
      _avg: { rating: true },
      _count: true,
    });
    const avg = r._avg.rating;
    return { movieId, count: r._count, avg: avg === null ? null : Math.round(avg * 10) / 10 };
  }

  async stats() {
    const [movies, reviews, favorites] = await this.prisma.$transaction([
      this.prisma.movie.count(),
      this.prisma.review.count(),
      this.prisma.favorite.count(),
    ]);
    return { movies, reviews, favorites };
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
