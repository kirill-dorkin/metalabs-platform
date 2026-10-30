// Фильмы: смотреть — всем (даже без входа), добавлять и удалять — только admin
import { Body, Controller, Delete, Get, HttpCode, Injectable, Module, NotFoundException, Param, ParseIntPipe, Post } from "@nestjs/common";
import { IsIn, IsInt, IsString, Length, Max, Min } from "class-validator";
import { Public } from "../auth/public.decorator";
import { Roles } from "../auth/roles.decorator";
import { PrismaService } from "../prisma/prisma.service";

export const GENRES = ["drama", "comedy", "cartoon", "scifi"];

export class MovieDto {
  @IsString() @Length(1, 80, { message: "$property: от 1 до 80 символов" }) title: string;
  @IsInt() @Min(1900, { message: "$property: от 1900 до 2030" }) @Max(2030, { message: "$property: от 1900 до 2030" }) year: number;
  @IsIn(GENRES, { message: "$property: drama, comedy, cartoon или scifi" }) genre: string;
}

@Injectable()
export class MoviesService {
  constructor(private readonly prisma: PrismaService) {}
  list() { return this.prisma.movie.findMany({ orderBy: { id: "asc" } }); }
  async one(id: number) {
    const movie = await this.prisma.movie.findUnique({ where: { id } });
    if (!movie) throw new NotFoundException("Нет фильма " + id);
    return movie;
  }
  create(dto: MovieDto) { return this.prisma.movie.create({ data: dto }); }
  // отзывы и избранное удалятся каскадом (onDelete: Cascade в схеме)
  async remove(id: number) { await this.one(id); await this.prisma.movie.delete({ where: { id } }); }
}

@Controller("movies")
export class MoviesController {
  constructor(private readonly movies: MoviesService) {}
  @Public() @Get() list() { return this.movies.list(); }
  @Public() @Get(":id") one(@Param("id", ParseIntPipe) id: number) { return this.movies.one(id); }
  @Roles("admin") @Post() create(@Body() dto: MovieDto) { return this.movies.create(dto); }
  @Roles("admin") @Delete(":id") @HttpCode(204) remove(@Param("id", ParseIntPipe) id: number) { return this.movies.remove(id); }
}

@Module({ controllers: [MoviesController], providers: [MoviesService], exports: [MoviesService] })
export class MoviesModule {}
