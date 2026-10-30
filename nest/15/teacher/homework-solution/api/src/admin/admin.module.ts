// Админка: список пользователей — только роль admin
import { Controller, Get, Injectable, Module } from "@nestjs/common";
import { PUBLIC } from "../auth/auth.module";
import { Roles } from "../auth/roles.decorator";
import { PrismaService } from "../prisma/prisma.service";

@Injectable()
export class AdminService {
  constructor(private readonly prisma: PrismaService) {}
  users() { return this.prisma.user.findMany({ select: PUBLIC, orderBy: { id: "asc" } }); }
}

@Roles("admin")
@Controller("admin/users")
export class AdminController {
  constructor(private readonly admin: AdminService) {}
  @Get() users() { return this.admin.users(); }
}

@Module({ controllers: [AdminController], providers: [AdminService] })
export class AdminModule {}
