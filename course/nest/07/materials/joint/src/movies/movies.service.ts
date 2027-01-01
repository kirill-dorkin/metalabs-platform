// Список фильмов со страницами готов. Допишите findOne (шаг 3) и create (шаг 4).
import { Injectable } from "@nestjs/common";
import { CreateMovieDto } from "./dto/create-movie.dto";
import { MoviesQueryDto } from "./dto/movies-query.dto";
import { MOVIES } from "./seed";

export type Movie = CreateMovieDto & { id: number };

@Injectable()
export class MoviesService {
  private movies: Movie[] = MOVIES.map((m) => ({ ...m }));

  findAll(q: MoviesQueryDto) {
    let list = this.movies;
    if (q.genre) list = list.filter((m) => m.genre === q.genre);
    if (q.q) list = list.filter((m) => m.title.toLowerCase().includes(q.q!.toLowerCase()));
    const start = (q.page - 1) * q.limit;
    return { items: list.slice(start, start + q.limit), total: list.length, page: q.page, pages: Math.max(1, Math.ceil(list.length / q.limit)) };
  }
}
