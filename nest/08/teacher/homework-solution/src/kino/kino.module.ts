import {
  Body, ConflictException, Controller, DefaultValuePipe, Delete, Get, Headers, HttpCode, Injectable, Module, NotFoundException,
  Param, ParseIntPipe, Post, Query,
} from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { PrismaService } from "../prisma/prisma.service";

const isCode = (e: unknown, code: string) => e instanceof Prisma.PrismaClientKnownRequestError && e.code === code;

@Injectable()
export class KinoService {
  constructor(private readonly prisma: PrismaService) {}

  createMovie(data: { title: string; year: number; genre: string }) { return this.prisma.movie.create({ data }); }

  async movies(page: number, limit: number, genre?: string) {
    const where = genre ? { genre } : {};
    // два запроса — одним обращением к базе
    const [items, total] = await this.prisma.$transaction([
      this.prisma.movie.findMany({ where, orderBy: { id: "asc" }, skip: (page - 1) * limit, take: limit }),
      this.prisma.movie.count({ where }),
    ]);
    return { items, total, page, pages: Math.max(1, Math.ceil(total / limit)) };
  }

  async movie(id: number) {
    const movie = await this.prisma.movie.findUnique({
      where: { id },
      include: { reviews: { orderBy: { id: "asc" } }, _count: { select: { favorites: true } } },
    });
    if (!movie) throw new NotFoundException("Нет фильма " + id);
    return movie;
  }

  async addReview(movieId: number, data: { author: string; rating: number; text: string }) {
    try {
      return await this.prisma.review.create({ data: { ...data, movieId } });
    } catch (e) {
      if (isCode(e, "P2003")) throw new NotFoundException("Нет фильма " + movieId);
      throw e;
    }
  }

  async rating(movieId: number) {
    const r = await this.prisma.review.aggregate({ where: { movieId }, _avg: { rating: true }, _count: true });
    return { movieId, count: r._count, avg: r._avg.rating };
  }

  async addFavorite(user: string, movieId: number) {
    try {
      await this.prisma.favorite.create({ data: { user, movieId } });
    } catch (e) {
      if (isCode(e, "P2002")) throw new ConflictException("Уже в избранном");
      if (isCode(e, "P2003")) throw new NotFoundException("Нет фильма " + movieId);
      throw e;
    }
    return { user, count: await this.prisma.favorite.count({ where: { user } }) };
  }

  favorites(user: string) {
    return this.prisma.favorite.findMany({ where: { user }, include: { movie: true }, orderBy: { id: "asc" } });
  }

  async removeMovie(id: number) {
    try {
      await this.prisma.movie.delete({ where: { id } });
    } catch (e) {
      if (isCode(e, "P2025")) throw new NotFoundException("Нет фильма " + id);
      throw e;
    }
  }

  async stats() {
    const [movies, reviews, favorites] = await this.prisma.$transaction([
      this.prisma.movie.count(), this.prisma.review.count(), this.prisma.favorite.count(),
    ]);
    return { movies, reviews, favorites };
  }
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
