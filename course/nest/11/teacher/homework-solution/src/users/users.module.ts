import {
  Body, ConflictException, Controller, Get, HttpCode, HttpException, HttpStatus, Injectable, Module, NotFoundException,
  Param, ParseIntPipe, Patch, Post, UnauthorizedException,
} from "@nestjs/common";
import { Prisma } from "@prisma/client";
import * as bcrypt from "bcryptjs";
import { Transform } from "class-transformer";
import { IsEmail, IsOptional, IsString, Length, Matches, MinLength } from "class-validator";
import { PrismaService } from "../prisma/prisma.service";

const normalize = () => Transform(({ value }) => (typeof value === "string" ? value.trim().toLowerCase() : value));
const PUBLIC = { id: true, email: true, name: true, createdAt: true } satisfies Prisma.UserSelect;
const MAX_FAILS = 5;
const LOCK_MS = 15 * 60_000;

export class RegisterDto {
  @normalize() @IsEmail({}, { message: "$property: неверный email" }) email: string;
  @IsString() @Length(2, 40) name: string;
  @IsString() @MinLength(8, { message: "$property: минимум 8 символов" })
  @Matches(/(?=.*\p{L})(?=.*\d)/u, { message: "$property: нужны буквы и цифры" })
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

  async register(dto: RegisterDto) {
    try {
      return await this.prisma.user.create({
        data: { email: dto.email, name: dto.name, passwordHash: await bcrypt.hash(dto.password, 10) },
        select: PUBLIC,
      });
    } catch (e) {
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") throw new ConflictException("Email уже занят");
      throw e;
    }
  }

  async login(dto: LoginDto) {
    const user = await this.prisma.user.findUnique({ where: { email: dto.email } });
    if (!user) throw new UnauthorizedException("Неверный email или пароль");
    if (user.lockedUntil && user.lockedUntil > new Date()) {
      throw new HttpException("Слишком много попыток. Подождите 15 минут", HttpStatus.TOO_MANY_REQUESTS);
    }
    if (!(await bcrypt.compare(dto.password, user.passwordHash))) {
      const fails = user.failedLogins + 1;
      const lock = fails >= MAX_FAILS;
      await this.prisma.user.update({
        where: { id: user.id },
        data: { failedLogins: lock ? 0 : fails, lockedUntil: lock ? new Date(Date.now() + LOCK_MS) : null },
      });
      if (lock) throw new HttpException("Слишком много попыток. Подождите 15 минут", HttpStatus.TOO_MANY_REQUESTS);
      throw new UnauthorizedException("Неверный email или пароль");
    }
    // успех — счётчик с нуля
    return this.prisma.user.update({ where: { id: user.id }, data: { failedLogins: 0, lockedUntil: null }, select: PUBLIC });
  }

  async publicProfile(id: number) {
    const user = await this.prisma.user.findUnique({ where: { id }, select: { id: true, name: true } });
    if (!user) throw new NotFoundException("Нет пользователя " + id);
    return user;
  }

  async rename(id: number, dto: ProfileDto) {
    await this.publicProfile(id);
    return this.prisma.user.update({ where: { id }, data: { name: dto.name }, select: PUBLIC });
  }

  async changePassword(id: number, dto: PasswordDto) {
    const user = await this.prisma.user.findUnique({ where: { id } });
    if (!user) throw new NotFoundException("Нет пользователя " + id);
    if (!(await bcrypt.compare(dto.oldPassword, user.passwordHash))) throw new UnauthorizedException("Старый пароль неверный");
    await this.prisma.user.update({ where: { id }, data: { passwordHash: await bcrypt.hash(dto.newPassword, 10) } });
  }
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
