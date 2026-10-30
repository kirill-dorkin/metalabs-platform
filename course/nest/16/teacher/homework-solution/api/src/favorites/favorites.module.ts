// Избранное: у каждого своё. Пользователь — только из токена
import { ConflictException, Controller, Delete, Get, HttpCode, Injectable, Module, Param, ParseIntPipe, Post } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { CurrentUser, TokenUser } from "../auth/current-user.decorator";
import { MoviesModule, MoviesService } from "../movies/movies.module";
import { PrismaService } from "../prisma/prisma.service";

@Injectable()
export class FavoritesService {
  constructor(private readonly prisma: PrismaService, private readonly movies: MoviesService) {}

  async list(userId: number) {
    const rows = await this.prisma.favorite.findMany({ where: { userId }, include: { movie: true }, orderBy: { movieId: "asc" } });
    return rows.map((r) => r.movie);
  }

  async add(userId: number, movieId: number) {
    await this.movies.one(movieId);
    try {
      await this.prisma.favorite.create({ data: { userId, movieId } });
    } catch (e) {
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") throw new ConflictException("Уже в избранном");
      throw e;
    }
    return { count: await this.prisma.favorite.count({ where: { userId } }) };
  }

  async remove(userId: number, movieId: number) {
    await this.prisma.favorite.deleteMany({ where: { userId, movieId } });
  }
}

@Controller("favorites")
export class FavoritesController {
  constructor(private readonly favorites: FavoritesService) {}
  @Get() list(@CurrentUser() user: TokenUser) { return this.favorites.list(user.sub); }
  @Post(":movieId") add(@CurrentUser() user: TokenUser, @Param("movieId", ParseIntPipe) id: number) { return this.favorites.add(user.sub, id); }
  @Delete(":movieId") @HttpCode(204) remove(@CurrentUser() user: TokenUser, @Param("movieId", ParseIntPipe) id: number) { return this.favorites.remove(user.sub, id); }
}

@Module({ imports: [MoviesModule], controllers: [FavoritesController], providers: [FavoritesService] })
export class FavoritesModule {}
