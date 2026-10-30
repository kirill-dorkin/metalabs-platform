import { Body, ConflictException, Controller, Get, Injectable, Module, NotFoundException, Param, ParseIntPipe, Patch, Post, Query } from "@nestjs/common";
import { ApiTags } from "@nestjs/swagger";
import { RegisterDto } from "./dto/register.dto";
import { UpdateProfileDto } from "./dto/update-profile.dto";
import { UsersQueryDto } from "./dto/users-query.dto";

type User = RegisterDto & { id: number };

@Injectable()
export class UsersService {
  private users: User[] = [];

  // наружу — без пароля
  private view({ password, ...rest }: User) { return rest; }

  findAll(q: UsersQueryDto) {
    const list = q.minAge !== undefined ? this.users.filter((u) => (u.age ?? 0) >= q.minAge!) : this.users;
    return list.map((u) => this.view(u));
  }

  register(dto: RegisterDto) {
    if (this.users.some((u) => u.email === dto.email)) throw new ConflictException("Email " + dto.email + " уже занят");
    const user = { id: this.users.length + 1, ...dto };
    this.users.push(user);
    return this.view(user);
  }

  update(id: number, dto: UpdateProfileDto) {
    const user = this.users.find((u) => u.id === id);
    if (!user) throw new NotFoundException("Нет пользователя " + id);
    return this.view(Object.assign(user, dto));
  }
}

@ApiTags("users")
@Controller("users")
export class UsersController {
  constructor(private readonly users: UsersService) {}
  @Get() findAll(@Query() q: UsersQueryDto) { return this.users.findAll(q); }
  @Post() register(@Body() dto: RegisterDto) { return this.users.register(dto); }
  @Patch(":id") update(@Param("id", ParseIntPipe) id: number, @Body() dto: UpdateProfileDto) { return this.users.update(id, dto); }
}

@Module({ controllers: [UsersController], providers: [UsersService] })
export class UsersModule {}
