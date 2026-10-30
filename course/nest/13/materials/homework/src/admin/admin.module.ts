// Админка: весь контроллер только для роли admin
import { Body, Controller, Get, Injectable, Module, NotFoundException, Param, ParseIntPipe, Patch } from "@nestjs/common";
import { IsIn } from "class-validator";
import { PUBLIC } from "../auth/auth.module";
import { Roles } from "../auth/roles.decorator";
import { PrismaService } from "../prisma/prisma.service";

export class RoleDto {
  @IsIn(["user", "admin"], { message: "$property: user или admin" }) role: "user" | "admin";
}

@Injectable()
export class AdminService {
  constructor(private readonly prisma: PrismaService) {}

  users() { return this.prisma.user.findMany({ select: PUBLIC, orderBy: { id: "asc" } }); }

  async setRole(id: number, role: string) {
    if (!(await this.prisma.user.findUnique({ where: { id } }))) throw new NotFoundException("Нет пользователя " + id);
    return this.prisma.user.update({ where: { id }, data: { role }, select: PUBLIC });
  }
}

@Roles("admin") // метка на классе — действует на все маршруты
@Controller("admin/users")
export class AdminController {
  constructor(private readonly admin: AdminService) {}
  @Get() users() { return this.admin.users(); }
  @Patch(":id/role") setRole(@Param("id", ParseIntPipe) id: number, @Body() dto: RoleDto) { return this.admin.setRole(id, dto.role); }
}

@Module({ controllers: [AdminController], providers: [AdminService] })
export class AdminModule {}
