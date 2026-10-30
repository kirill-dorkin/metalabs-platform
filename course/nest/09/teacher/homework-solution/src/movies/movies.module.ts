import { Body, Controller, Delete, Get, HttpCode, Injectable, Module, NotFoundException, Param, ParseIntPipe, Patch, Post, Query } from "@nestjs/common";
import { PartialType } from "@nestjs/mapped-types";
import { Prisma } from "@prisma/client";
import { Type } from "class-transformer";
import { IsIn, IsInt, IsOptional, IsString, Length, Max, Min } from "class-validator";
import { PrismaService } from "../prisma/prisma.service";

const GENRES = ["drama", "comedy", "cartoon", "scifi"];

export class CreateMovieDto {
  @IsString() @Length(1, 80, { message: "$property: от 1 до 80 символов" }) title: string;
  @IsInt({ message: "$property: целое число" }) @Min(1900, { message: "$property: от 1900" }) @Max(2030, { message: "$property: до 2030" }) year: number;
  @IsIn(GENRES, { message: "$property: drama, comedy, cartoon или scifi" }) genre: string;
  @IsOptional() @IsString() @Length(0, 300) description?: string;
}
export class UpdateMovieDto extends PartialType(CreateMovieDto) {}
export class MoviesQueryDto {
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) page: number = 1;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(50) limit: number = 3;
  @IsOptional() @IsIn(GENRES) genre?: string;
  @IsOptional() @IsIn(["year", "-year"]) sort?: "year" | "-year";
}

@Injectable()
export class MoviesService {
  constructor(private readonly prisma: PrismaService) {}

  async list(q: MoviesQueryDto) {
    const where: Prisma.MovieWhereInput = { deletedAt: null, ...(q.genre ? { genre: q.genre } : {}) };
    const orderBy: Prisma.MovieOrderByWithRelationInput = q.sort ? { year: q.sort === "year" ? "asc" : "desc" } : { id: "asc" };
    const [items, total] = await this.prisma.$transaction([
      this.prisma.movie.findMany({
        where, orderBy, skip: (q.page - 1) * q.limit, take: q.limit,
        select: { id: true, title: true, year: true, _count: { select: { reviews: true } } },
      }),
      this.prisma.movie.count({ where }),
    ]);
    return { items, total, page: q.page, pages: Math.max(1, Math.ceil(total / q.limit)) };
  }

  async one(id: number) {
    const movie = await this.prisma.movie.findFirst({ where: { id, deletedAt: null } });
    if (!movie) throw new NotFoundException("Нет фильма " + id);
    return movie;
  }

  create(dto: CreateMovieDto) { return this.prisma.movie.create({ data: dto }); }

  async update(id: number, dto: UpdateMovieDto) {
    await this.one(id);
    return this.prisma.movie.update({ where: { id }, data: dto });
  }

  async remove(id: number) {
    await this.one(id);
    await this.prisma.movie.update({ where: { id }, data: { deletedAt: new Date() } });
  }

  trash() {
    return this.prisma.movie.findMany({ where: { deletedAt: { not: null } }, orderBy: { deletedAt: "desc" } });
  }

  async restore(id: number) {
    const movie = await this.prisma.movie.findFirst({ where: { id, deletedAt: { not: null } } });
    if (!movie) throw new NotFoundException("В корзине нет фильма " + id);
    return this.prisma.movie.update({ where: { id }, data: { deletedAt: null } });
  }
}

@Controller("movies")
export class MoviesController {
  constructor(private readonly movies: MoviesService) {}
  @Get() list(@Query() q: MoviesQueryDto) { return this.movies.list(q); }
  @Get("trash") trash() { return this.movies.trash(); }
  @Get(":id") one(@Param("id", ParseIntPipe) id: number) { return this.movies.one(id); }
  @Post() create(@Body() dto: CreateMovieDto) { return this.movies.create(dto); }
  @Patch(":id") update(@Param("id", ParseIntPipe) id: number, @Body() dto: UpdateMovieDto) { return this.movies.update(id, dto); }
  @Delete(":id") @HttpCode(204) remove(@Param("id", ParseIntPipe) id: number) { return this.movies.remove(id); }
  @Post(":id/restore") restore(@Param("id", ParseIntPipe) id: number) { return this.movies.restore(id); }
}

@Module({ controllers: [MoviesController], providers: [MoviesService] })
export class MoviesModule {}
