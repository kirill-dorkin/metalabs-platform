// Избранное — у каждого пользователя своё
import { ConflictException, Controller, Delete, Get, HttpCode, Injectable, Module, Param, ParseIntPipe, Post, UseGuards } from "@nestjs/common";
import { ApiHeader, ApiTags } from "@nestjs/swagger";
import { Public } from "../common/public.decorator";
import { User, UserGuard } from "../common/user";
import { MoviesModule } from "../movies/movies.module";
import { MoviesService } from "../movies/movies.service";

@Injectable()
export class FavoritesService {
  private byUser = new Map<string, number[]>();
  constructor(private readonly movies: MoviesService) {}

  list(user: string) { return (this.byUser.get(user) ?? []).map((id) => this.movies.findOne(id)); }

  add(user: string, movieId: number) {
    this.movies.findOne(movieId);
    const ids = this.byUser.get(user) ?? [];
    if (ids.includes(movieId)) throw new ConflictException("Уже в избранном");
    this.byUser.set(user, [...ids, movieId]);
    return { user, count: ids.length + 1 };
  }

  remove(user: string, movieId: number) {
    this.byUser.set(user, (this.byUser.get(user) ?? []).filter((id) => id !== movieId));
  }

  total() { return [...this.byUser.values()].reduce((s, ids) => s + ids.length, 0); }
}

@ApiTags("favorites")
@ApiHeader({ name: "x-user", required: true })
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
