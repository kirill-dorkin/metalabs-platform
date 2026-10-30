import { Body, Controller, Get, Module, Param, ParseIntPipe, Post, Query } from "@nestjs/common";
import { ApiSecurity, ApiTags } from "@nestjs/swagger";
import { CreateMovieDto } from "./dto/create-movie.dto";
import { MoviesQueryDto } from "./dto/movies-query.dto";
import { MoviesService } from "./movies.service";

@ApiTags("movies")
@Controller("movies")
export class MoviesController {
  constructor(private readonly movies: MoviesService) {}
  @Get() findAll(@Query() q: MoviesQueryDto) { return this.movies.findAll(q); }
  @Get(":id") findOne(@Param("id", ParseIntPipe) id: number) { return this.movies.findOne(id); }
  @ApiSecurity("key") @Post() create(@Body() dto: CreateMovieDto) { return this.movies.create(dto); }
}

@Module({ controllers: [MoviesController], providers: [MoviesService], exports: [MoviesService] })
export class MoviesModule {}
