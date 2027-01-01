// Пользователи «Кинотеки»: решение по ТЗ (src/TASK.ts)
import { randomUUID } from "node:crypto";
import {
  Body, ConflictException, Controller, Get, HttpCode, HttpException, Injectable, Module,
  NotFoundException, Param, ParseIntPipe, Patch, Post, UnauthorizedException,
} from "@nestjs/common";
import { Prisma } from "@prisma/client";
import * as bcrypt from "bcryptjs";
import { Transform } from "class-transformer";
import { IsEmail, IsOptional, IsString, Length, Matches, MinLength } from "class-validator";
import { PrismaService } from "../prisma/prisma.service";

// email всегда в одном виде: без пробелов по краям, маленькими буквами
const normalize = () => Transform(({ value }) => (typeof value === "string" ? value.trim().toLowerCase() : value));
const strong = () => Matches(/(?=.*\p{L})(?=.*\d)/u, { message: "$property: нужны буквы и цифры" });

export class RegisterDto {
  @normalize() @IsEmail({}, { message: "$property: неверный email" }) email: string;
  @IsString() @Length(2, 40) name: string;
  @IsString() @MinLength(8, { message: "$property: минимум 8 символов" }) @strong() password: string;
}
export class LoginDto {
  @normalize() @IsEmail() email: string;
  @IsString() password: string;
}
export class ProfileDto {
  @IsOptional() @IsString() @Length(2, 40) name?: string;
}
export class EmailDto {
  @IsString() password: string;
  @normalize() @IsEmail({}, { message: "$property: неверный email" }) email: string;
}

const PUBLIC = { id: true, email: true, name: true, createdAt: true };
const MAX_FAILS = 5;
const TOO_MANY = "Слишком много попыток. Подождите 15 минут";

function emailTaken(e: unknown): never {
  if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") throw new ConflictException("Email уже занят");
  throw e;
}

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  async register(dto: RegisterDto) {
    try {
      const passwordHash = await bcrypt.hash(dto.password, 10);
      return await this.prisma.user.create({
        data: { email: dto.email, name: dto.name, passwordHash },
        select: PUBLIC,
      });
    } catch (e) {
      emailTaken(e);
    }
  }

  async login(dto: LoginDto) {
    const user = await this.prisma.user.findUnique({ where: { email: dto.email } });
    if (!user) throw new UnauthorizedException("Неверный email или пароль");
    if (user.lockedUntil && user.lockedUntil > new Date()) {
      throw new HttpException(TOO_MANY, 429);
    }
    if (!(await bcrypt.compare(dto.password, user.passwordHash))) {
      const fails = user.failedLogins + 1;
      if (fails >= MAX_FAILS) {
        await this.prisma.user.update({
          where: { id: user.id },
          data: { failedLogins: 0, lockedUntil: new Date(Date.now() + 15 * 60 * 1000) },
        });
        throw new HttpException(TOO_MANY, 429);
      }
      await this.prisma.user.update({ where: { id: user.id }, data: { failedLogins: fails } });
      throw new UnauthorizedException("Неверный email или пароль");
    }
    return this.prisma.user.update({
      where: { id: user.id },
      data: { failedLogins: 0, lockedUntil: null },
      select: PUBLIC,
    });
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

  async changeEmail(id: number, dto: EmailDto) {
    const user = await this.prisma.user.findUnique({ where: { id } });
    if (!user) throw new NotFoundException("Нет пользователя " + id);
    if (!(await bcrypt.compare(dto.password, user.passwordHash))) throw new UnauthorizedException("Неверный пароль");
    try {
      return await this.prisma.user.update({ where: { id }, data: { email: dto.email }, select: PUBLIC });
    } catch (e) {
      emailTaken(e);
    }
  }
}

@Controller()
export class UsersController {
  constructor(private readonly users: UsersService) {}
  @Post("auth/register") register(@Body() dto: RegisterDto) { return this.users.register(dto); }
  @Post("auth/login") @HttpCode(200) login(@Body() dto: LoginDto) { return this.users.login(dto); }
  @Get("users/:id/public") publicProfile(@Param("id", ParseIntPipe) id: number) { return this.users.publicProfile(id); }
  @Patch("users/:id") rename(@Param("id", ParseIntPipe) id: number, @Body() dto: ProfileDto) { return this.users.rename(id, dto); }
  @Patch("users/:id/email") changeEmail(@Param("id", ParseIntPipe) id: number, @Body() dto: EmailDto) { return this.users.changeEmail(id, dto); }
}

// ── БОНУС · запасной код: классы, методы и пути отдельно, чтобы не мешать обязательному ──
export class RecoveryDto {
  @IsString() password: string;
}
export class RecoverDto {
  @normalize() @IsEmail({}, { message: "$property: неверный email" }) email: string;
  @IsString() code: string;
  @IsString() @MinLength(8, { message: "$property: минимум 8 символов" }) @strong() newPassword: string;
}

@Controller()
export class RecoveryController {
  constructor(private readonly prisma: PrismaService) {}

  @Post("users/:id/recovery")
  async give(@Param("id", ParseIntPipe) id: number, @Body() dto: RecoveryDto) {
    const user = await this.prisma.user.findUnique({ where: { id } });
    if (!user) throw new NotFoundException("Нет пользователя " + id);
    if (!(await bcrypt.compare(dto.password, user.passwordHash))) throw new UnauthorizedException("Неверный пароль");
    const code = randomUUID();
    await this.prisma.user.update({ where: { id }, data: { recoveryHash: await bcrypt.hash(code, 10) } });
    return { code };
  }

  @Post("auth/recover") @HttpCode(204)
  async recover(@Body() dto: RecoverDto) {
    const user = await this.prisma.user.findUnique({ where: { email: dto.email } });
    if (!user?.recoveryHash || !(await bcrypt.compare(dto.code, user.recoveryHash))) {
      throw new UnauthorizedException("Неверный email или код");
    }
    await this.prisma.user.update({
      where: { id: user.id },
      data: { passwordHash: await bcrypt.hash(dto.newPassword, 10), recoveryHash: null, failedLogins: 0, lockedUntil: null },
    });
  }
}

@Module({ controllers: [UsersController, RecoveryController], providers: [UsersService] })
export class UsersModule {}
