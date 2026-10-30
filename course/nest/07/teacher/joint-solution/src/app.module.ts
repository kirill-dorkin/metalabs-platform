import { Controller, Get, Module } from "@nestjs/common";
import { CommonModule } from "./common/common.module";
import { MoviesModule } from "./movies/movies.module";

@Controller()
export class AppController {
  @Get("health") health() { return { status: "ok", name: "Кинотека API" }; }
}

@Module({ imports: [CommonModule, MoviesModule], controllers: [AppController] })
export class AppModule {}
