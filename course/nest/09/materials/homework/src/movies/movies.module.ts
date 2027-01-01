// Фильмы: заготовка. Дописываем по ТЗ (src/TASK.ts), шаги с 4 по 7.
import {
  Body, Controller, Delete, Get, HttpCode, Injectable, Module, NotFoundException, Param, ParseIntPipe, Patch, Post, Query,
} from "@nestjs/common";
import { PartialType } from "@nestjs/mapped-types";
import { Prisma } from "@prisma/client";
import { Type } from "class-transformer";
import { IsIn, IsInt, IsOptional, IsString, Length, Max, Min } from "class-validator";
import { PrismaService } from "../prisma/prisma.service";

const GENRES = ["drama", "comedy", "cartoon", "scifi"];

// что можно написать в адресе списка: /movies?page=2&limit=3&genre=drama&sort=-year. Готово
export class MoviesQueryDto {
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) page: number = 1;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(50) limit: number = 3;
  @IsOptional() @IsIn(GENRES) genre?: string;
  @IsOptional() @IsIn(["year", "-year"]) sort?: "year" | "-year";
}

// ШАГ 5: здесь будут CreateMovieDto и UpdateMovieDto

@Injectable()
export class MoviesService {
  constructor(private readonly prisma: PrismaService) {}

  // ШАГ 4: пока отдаёт все фильмы сразу
  async list(q: MoviesQueryDto) {
    return await this.prisma.movie.findMany({ orderBy: { id: "asc" } });
  }

  async one(id: number) {
    const movie = await this.prisma.movie.findUnique({ where: { id } });
    if (!movie) throw new NotFoundException("Нет фильма " + id);
    return movie;
  }

  // ШАГ 5: пока принимает что угодно
  async create(data: any) {
    return await this.prisma.movie.create({ data });
  }
}

@Controller("movies")
export class MoviesController {
  constructor(private readonly movies: MoviesService) {}
  @Get() list(@Query() q: MoviesQueryDto) { return this.movies.list(q); }
  @Get(":id") one(@Param("id", ParseIntPipe) id: number) { return this.movies.one(id); }
  @Post() create(@Body() body: any) { return this.movies.create(body); }
}

@Module({ controllers: [MoviesController], providers: [MoviesService] })
export class MoviesModule {}
