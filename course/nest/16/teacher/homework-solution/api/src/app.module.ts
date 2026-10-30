import { Module } from "@nestjs/common";
import { AuthModule } from "./auth/auth.module";
import { FavoritesModule } from "./favorites/favorites.module";
import { MoviesModule } from "./movies/movies.module";
import { PrismaModule } from "./prisma/prisma.service";
import { ReviewsModule } from "./reviews/reviews.module";
import { StatsModule } from "./stats/stats.module";

@Module({ imports: [PrismaModule, AuthModule, MoviesModule, ReviewsModule, FavoritesModule, StatsModule] })
export class AppModule {}
