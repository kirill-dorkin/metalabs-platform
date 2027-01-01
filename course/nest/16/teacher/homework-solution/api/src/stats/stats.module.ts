// БОНУС · Сводка для админа: счётчики и лучший фильм по средней оценке
import { Controller, Get, Injectable, Module } from "@nestjs/common";
import { Roles } from "../auth/roles.decorator";
import { PrismaService } from "../prisma/prisma.service";

@Injectable()
export class StatsService {
  constructor(private readonly prisma: PrismaService) {}
  async stats() {
    const [movies, reviews, users, best] = await this.prisma.$transaction([
      this.prisma.movie.count(),
      this.prisma.review.count(),
      this.prisma.user.count(),
      // средняя по каждому фильму считает база (groupBy), берём самую высокую
      this.prisma.review.groupBy({ by: ["movieId"], _avg: { rating: true }, orderBy: { _avg: { rating: "desc" } }, take: 1 }),
    ]);
    if (!best[0]) return { movies, reviews, users, top: null };
    const movie = await this.prisma.movie.findUniqueOrThrow({ where: { id: best[0].movieId } });
    return { movies, reviews, users, top: { title: movie.title, avg: Math.round((best[0]._avg?.rating ?? 0) * 10) / 10 } };
  }
}

@Roles("admin")
@Controller("stats")
export class StatsController {
  constructor(private readonly stats: StatsService) {}
  @Get() get() { return this.stats.stats(); }
}

@Module({ controllers: [StatsController], providers: [StatsService] })
export class StatsModule {}
