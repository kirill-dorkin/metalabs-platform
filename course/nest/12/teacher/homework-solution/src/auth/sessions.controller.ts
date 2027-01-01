// БОНУС: где я вошёл. Чужой вход не виден и не закрывается
import { Controller, Delete, Get, HttpCode, NotFoundException, Param, ParseIntPipe } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { CurrentUser, TokenUser } from "./current-user.decorator";

@Controller("me/sessions")
export class SessionsController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  list(@CurrentUser() user: TokenUser) {
    return this.prisma.refreshToken.findMany({
      where: { userId: user.sub },
      orderBy: { id: "desc" },
      select: { id: true, createdAt: true, expiresAt: true },
    });
  }

  @Delete(":id")
  @HttpCode(204)
  async close(@Param("id", ParseIntPipe) id: number, @CurrentUser() user: TokenUser) {
    const { count } = await this.prisma.refreshToken.deleteMany({ where: { id, userId: user.sub } });
    if (count === 0) throw new NotFoundException("Нет такого входа");
  }
}
