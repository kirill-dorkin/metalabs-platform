import { Injectable, NotFoundException } from "@nestjs/common";
import { CreateMovieDto } from "./dto/create-movie.dto";
import { MoviesQueryDto } from "./dto/movies-query.dto";
import { MOVIES } from "./seed";

export type Movie = CreateMovieDto & { id: number };

@Injectable()
export class MoviesService {
  private nextId = 6;
  private movies: Movie[] = MOVIES.map((m) => ({ ...m }));

  findAll(q: MoviesQueryDto) {
    let list = this.movies;
    if (q.genre) list = list.filter((m) => m.genre === q.genre);
    if (q.q) list = list.filter((m) => m.title.toLowerCase().includes(q.q!.toLowerCase()));
    const start = (q.page - 1) * q.limit;
    return { items: list.slice(start, start + q.limit), total: list.length, page: q.page, pages: Math.max(1, Math.ceil(list.length / q.limit)) };
  }

  findOne(id: number) {
    const movie = this.movies.find((m) => m.id === id);
    if (!movie) throw new NotFoundException("Нет фильма " + id);
    return movie;
  }

  create(dto: CreateMovieDto) {
    const movie = { id: this.nextId++, ...dto };
    this.movies.push(movie);
    return movie;
  }
}
