// Админка: только роль admin. Себя не трогаем — иначе можно остаться без админов
import { BadRequestException, Body, Controller, Delete, Get, HttpCode, Injectable, Module, NotFoundException, Param, ParseIntPipe, Patch, Post } from "@nestjs/common";
import { IsIn } from "class-validator";
import { PUBLIC } from "../auth/auth.module";
import { CurrentUser, TokenUser } from "../auth/current-user.decorator";
import { Roles } from "../auth/roles.decorator";
import { PrismaService } from "../prisma/prisma.service";

export class RoleDto {
  @IsIn(["user", "admin"], { message: "$property: user или admin" }) role: "user" | "admin";
}

const VIEW = { ...PUBLIC, banned: true };

@Injectable()
export class AdminService {
  constructor(private readonly prisma: PrismaService) {}

  users() { return this.prisma.user.findMany({ select: VIEW, orderBy: { id: "asc" } }); }

  private async other(me: TokenUser, id: number, what: string) {
    if (id === me.sub) throw new BadRequestException("Нельзя " + what + " себя");
    if (!(await this.prisma.user.findUnique({ where: { id } }))) throw new NotFoundException("Нет пользователя " + id);
  }

  async setRole(me: TokenUser, id: number, role: string) {
    if (id === me.sub) throw new BadRequestException("Нельзя менять свою роль");
    await this.other(me, id, "менять");
    return this.prisma.user.update({ where: { id }, data: { role }, select: VIEW });
  }

  async setBanned(me: TokenUser, id: number, banned: boolean) {
    await this.other(me, id, "заблокировать");
    await this.prisma.user.update({ where: { id }, data: { banned } });
  }

  async remove(me: TokenUser, id: number) {
    await this.other(me, id, "удалить");
    await this.prisma.user.delete({ where: { id } }); // заметки — каскадом
  }

  async stats() {
    const [users, admins, banned, notes] = await this.prisma.$transaction([
      this.prisma.user.count(),
      this.prisma.user.count({ where: { role: "admin" } }),
      this.prisma.user.count({ where: { banned: true } }),
      this.prisma.note.count(),
    ]);
    return { users, admins, banned, notes };
  }
}

@Roles("admin")
@Controller("admin")
export class AdminController {
  constructor(private readonly admin: AdminService) {}
  @Get("users") users() { return this.admin.users(); }
  @Get("stats") stats() { return this.admin.stats(); }
  @Patch("users/:id/role") setRole(@CurrentUser() me: TokenUser, @Param("id", ParseIntPipe) id: number, @Body() dto: RoleDto) { return this.admin.setRole(me, id, dto.role); }
  @Post("users/:id/ban") @HttpCode(204) ban(@CurrentUser() me: TokenUser, @Param("id", ParseIntPipe) id: number) { return this.admin.setBanned(me, id, true); }
  @Post("users/:id/unban") @HttpCode(204) unban(@CurrentUser() me: TokenUser, @Param("id", ParseIntPipe) id: number) { return this.admin.setBanned(me, id, false); }
  @Delete("users/:id") @HttpCode(204) remove(@CurrentUser() me: TokenUser, @Param("id", ParseIntPipe) id: number) { return this.admin.remove(me, id); }
}

@Module({ controllers: [AdminController], providers: [AdminService] })
export class AdminModule {}
