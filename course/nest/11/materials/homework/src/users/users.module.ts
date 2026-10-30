// Пользователи «Кинотеки» — заготовка: DTO и пути готовы, сервис пишем по ТЗ (src/TASK.ts).
import { Body, Controller, Get, HttpCode, Injectable, Module, NotImplementedException, Param, ParseIntPipe, Patch, Post } from "@nestjs/common";
import { Transform } from "class-transformer";
import { IsEmail, IsOptional, IsString, Length, Matches, MinLength } from "class-validator";
import { PrismaService } from "../prisma/prisma.service";

const normalize = () => Transform(({ value }) => (typeof value === "string" ? value.trim().toLowerCase() : value));

export class RegisterDto {
  @normalize() @IsEmail({}, { message: "$property: неверный email" }) email: string;
  @IsString() @Length(2, 40) name: string;
  @IsString() @MinLength(8, { message: "$property: минимум 8 символов" })
  // ШАГ 2: правило «буквы и цифры»
  password: string;
}
export class LoginDto {
  @normalize() @IsEmail() email: string;
  @IsString() password: string;
}
export class ProfileDto {
  @IsOptional() @IsString() @Length(2, 40) name?: string;
}
export class PasswordDto {
  @IsString() oldPassword: string;
  @IsString() @MinLength(8) @Matches(/(?=.*\p{L})(?=.*\d)/u, { message: "$property: нужны буквы и цифры" }) newPassword: string;
}

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}
  // пишем по ТЗ (src/TASK.ts)
  async register(dto: RegisterDto): Promise<unknown> { throw new NotImplementedException("Шаг 2"); }
  async login(dto: LoginDto): Promise<unknown> { throw new NotImplementedException("Шаг 3"); }
  async publicProfile(id: number): Promise<unknown> { throw new NotImplementedException("Шаг 5"); }
  async rename(id: number, dto: ProfileDto): Promise<unknown> { throw new NotImplementedException("Шаг 5"); }
  async changePassword(id: number, dto: PasswordDto): Promise<void> { throw new NotImplementedException("Шаг 5"); }
}

@Controller()
export class UsersController {
  constructor(private readonly users: UsersService) {}
  @Post("auth/register") register(@Body() dto: RegisterDto) { return this.users.register(dto); }
  @Post("auth/login") @HttpCode(200) login(@Body() dto: LoginDto) { return this.users.login(dto); }
  @Get("users/:id/public") publicProfile(@Param("id", ParseIntPipe) id: number) { return this.users.publicProfile(id); }
  @Patch("users/:id") rename(@Param("id", ParseIntPipe) id: number, @Body() dto: ProfileDto) { return this.users.rename(id, dto); }
  @Patch("users/:id/password") @HttpCode(204) async password(@Param("id", ParseIntPipe) id: number, @Body() dto: PasswordDto) { await this.users.changePassword(id, dto); }
}

@Module({ controllers: [UsersController], providers: [UsersService] })
export class UsersModule {}
