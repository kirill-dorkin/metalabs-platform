// Отзывы: читать — всем, писать — кто вошёл (один на фильм), удалить — автор или admin
import { Body, ConflictException, Controller, Delete, ForbiddenException, Get, HttpCode, Injectable, Module, NotFoundException, Param, ParseIntPipe, Post } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { IsInt, IsString, Length, Max, Min } from "class-validator";
import { CurrentUser, TokenUser } from "../auth/current-user.decorator";
import { Public } from "../auth/public.decorator";
import { MoviesModule, MoviesService } from "../movies/movies.module";
import { PrismaService } from "../prisma/prisma.service";

export class ReviewDto {
  @IsString() @Length(2, 500, { message: "$property: от 2 до 500 символов" }) text: string;
  @IsInt() @Min(1, { message: "$property: от 1 до 5" }) @Max(5, { message: "$property: от 1 до 5" }) rating: number;
}

@Injectable()
export class ReviewsService {
  constructor(private readonly prisma: PrismaService, private readonly movies: MoviesService) {}

  // страница фильма одним запросом: фильм, средняя оценка и отзывы с именами
  async forMovie(movieId: number) {
    const movie = await this.movies.one(movieId); // 404 «Нет фильма» — из MoviesService
    const items = await this.prisma.review.findMany({
      where: { movieId }, orderBy: { id: "asc" },
      select: { id: true, text: true, rating: true, userId: true, user: { select: { name: true } } },
    });
    const avg = items.length ? Math.round((items.reduce((s, r) => s + r.rating, 0) / items.length) * 10) / 10 : null;
    return { movie, avg, items };
  }

  async create(user: TokenUser, movieId: number, dto: ReviewDto) {
    await this.movies.one(movieId);
    try {
      return await this.prisma.review.create({ data: { ...dto, movieId, userId: user.sub } });
    } catch (e) {
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") throw new ConflictException("Вы уже написали отзыв");
      throw e;
    }
  }

  async remove(user: TokenUser, id: number) {
    const review = await this.prisma.review.findUnique({ where: { id } });
    if (!review) throw new NotFoundException("Нет отзыва " + id);
    if (review.userId !== user.sub && user.role !== "admin") throw new ForbiddenException("Чужой отзыв");
    await this.prisma.review.delete({ where: { id } });
  }
}

@Controller()
export class ReviewsController {
  constructor(private readonly reviews: ReviewsService) {}
  @Public() @Get("movies/:id/reviews") forMovie(@Param("id", ParseIntPipe) id: number) { return this.reviews.forMovie(id); }
  @Post("movies/:id/reviews") create(@CurrentUser() user: TokenUser, @Param("id", ParseIntPipe) id: number, @Body() dto: ReviewDto) { return this.reviews.create(user, id, dto); }
  @Delete("reviews/:id") @HttpCode(204) remove(@CurrentUser() user: TokenUser, @Param("id", ParseIntPipe) id: number) { return this.reviews.remove(user, id); }
}

@Module({ imports: [MoviesModule], controllers: [ReviewsController], providers: [ReviewsService] })
export class ReviewsModule {}
