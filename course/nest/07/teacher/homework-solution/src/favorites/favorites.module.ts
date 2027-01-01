// Избранное — у каждого пользователя своё
import { ConflictException, Controller, Delete, Get, HttpCode, Injectable, Module, Param, ParseIntPipe, Post, UseGuards } from "@nestjs/common";
import { ApiSecurity, ApiTags } from "@nestjs/swagger";
import { Public } from "../common/public.decorator";
import { User } from "../common/user.decorator";
import { UserGuard } from "../common/user.guard";
import { MoviesModule } from "../movies/movies.module";
import { MoviesService } from "../movies/movies.service";

@Injectable()
export class FavoritesService {
  private byUser = new Map<string, number[]>();
  constructor(private readonly movies: MoviesService) {}

  // идём по каталогу, а не по номерам: убранный фильм выпадает из списка сам
  list(user: string) {
    const ids = this.byUser.get(user) ?? [];
    return this.movies.all().filter((m) => ids.includes(m.id));
  }

  add(user: string, movieId: number) {
    this.movies.findOne(movieId);
    const ids = this.byUser.get(user) ?? [];
    if (ids.includes(movieId)) throw new ConflictException("Уже в избранном");
    this.byUser.set(user, [...ids, movieId]);
    return { user, count: this.list(user).length };
  }

  remove(user: string, movieId: number) {
    this.byUser.set(user, (this.byUser.get(user) ?? []).filter((id) => id !== movieId));
  }

  total() { return [...this.byUser.keys()].reduce((sum, user) => sum + this.list(user).length, 0); }
}

@ApiTags("favorites")
@ApiSecurity("user")
@Public()
@UseGuards(UserGuard)
@Controller("favorites")
export class FavoritesController {
  constructor(private readonly favorites: FavoritesService) {}
  @Get() list(@User() user: string) { return this.favorites.list(user); }
  @Post(":movieId") add(@User() user: string, @Param("movieId", ParseIntPipe) id: number) { return this.favorites.add(user, id); }
  @Delete(":movieId") @HttpCode(204) remove(@User() user: string, @Param("movieId", ParseIntPipe) id: number) { this.favorites.remove(user, id); }
}

@Module({ imports: [MoviesModule], controllers: [FavoritesController], providers: [FavoritesService], exports: [FavoritesService] })
export class FavoritesModule {}
