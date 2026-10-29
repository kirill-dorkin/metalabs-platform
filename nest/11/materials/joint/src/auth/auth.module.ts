import { Body, Controller, Get, HttpCode, Module, Param, ParseIntPipe, Patch, Post } from "@nestjs/common";
import { UsersService } from "../users/users.service";
import { ChangePasswordDto, LoginDto, RegisterDto } from "./dto";

@Controller()
export class AuthController {
  constructor(private readonly users: UsersService) {}

  @Post("auth/register") register(@Body() dto: RegisterDto) { return this.users.create(dto.email, dto.name, dto.password); }

  // вход ничего не создаёт — 200, а не 201. Токен выдадим на уроке 12
  @Post("auth/login") @HttpCode(200) login(@Body() dto: LoginDto) { return this.users.verify(dto.email, dto.password); }

  @Get("users/:id") one(@Param("id", ParseIntPipe) id: number) { return this.users.findOne(id); }

  @Patch("users/:id/password") @HttpCode(204)
  async changePassword(@Param("id", ParseIntPipe) id: number, @Body() dto: ChangePasswordDto) {
    await this.users.changePassword(id, dto.oldPassword, dto.newPassword);
  }
}

@Module({ controllers: [AuthController], providers: [UsersService] })
export class AuthModule {}
