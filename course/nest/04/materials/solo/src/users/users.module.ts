// Пользователи — заготовка без проверок. Дорабатываем по ТЗ (src/TASK.ts).
import { Body, Controller, Get, Injectable, Module, NotFoundException, Param, ParseIntPipe, Patch, Post, Query } from "@nestjs/common";

type User = { id: number; name: string; email: string; password: string; age?: number };

@Injectable()
export class UsersService {
  private users: User[] = [];

  findAll(minAge?: number) {
    return minAge !== undefined ? this.users.filter((u) => (u.age ?? 0) >= minAge) : this.users;
  }

  register(body: any) {
    const user = { id: this.users.length + 1, ...body };
    this.users.push(user);
    return user; // ⚠ вместе с паролем
  }

  update(id: number, body: any) {
    const user = this.users.find((u) => u.id === id);
    if (!user) throw new NotFoundException("Нет пользователя " + id);
    return Object.assign(user, body);
  }
}

@Controller("users")
export class UsersController {
  constructor(private readonly users: UsersService) {}
  @Get() findAll(@Query("minAge") minAge?: string) { return this.users.findAll(minAge ? Number(minAge) : undefined); }
  @Post() register(@Body() body: any) { return this.users.register(body); }
  @Patch(":id") update(@Param("id", ParseIntPipe) id: number, @Body() body: any) { return this.users.update(id, body); }
}

@Module({ controllers: [UsersController], providers: [UsersService] })
export class UsersModule {}
