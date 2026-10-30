// Фильмы — заготовка с урока 8. Дорабатываем по ТЗ (src/TASK.ts).
import { Body, Controller, Get, Injectable, Module, NotFoundException, Param, ParseIntPipe, Post } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";

@Injectable()
export class MoviesService {
  constructor(private readonly prisma: PrismaService) {}

  list() { return this.prisma.movie.findMany({ orderBy: { id: "asc" } }); }

  async one(id: number) {
    const movie = await this.prisma.movie.findUnique({ where: { id } });
    if (!movie) throw new NotFoundException("Нет фильма " + id);
    return movie;
  }

  create(data: any) { return this.prisma.movie.create({ data }); }
}

@Controller("movies")
export class MoviesController {
  constructor(private readonly movies: MoviesService) {}
  @Get() list() { return this.movies.list(); }
  @Get(":id") one(@Param("id", ParseIntPipe) id: number) { return this.movies.one(id); }
  @Post() create(@Body() body: any) { return this.movies.create(body); }
}

@Module({ controllers: [MoviesController], providers: [MoviesService] })
export class MoviesModule {}
