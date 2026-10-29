// Вход с урока 11: проверяет пароль и возвращает профиль. Токенов пока нет — добавляем по ТЗ (src/TASK.ts).
import { Body, ConflictException, Controller, Get, HttpCode, Injectable, Module, Post, UnauthorizedException } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import * as bcrypt from "bcryptjs";
import { PrismaService } from "../prisma/prisma.service";
import { LoginDto, RegisterDto } from "./dto";

const PUBLIC = { id: true, email: true, name: true } satisfies Prisma.UserSelect;

@Injectable()
export class AuthService {
  constructor(private readonly prisma: PrismaService) {}

  async register(dto: RegisterDto) {
    try {
      return await this.prisma.user.create({ data: { email: dto.email, name: dto.name, passwordHash: await bcrypt.hash(dto.password, 10) }, select: PUBLIC });
    } catch (e) {
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") throw new ConflictException("Email уже занят");
      throw e;
    }
  }

  async login(dto: LoginDto) {
    const user = await this.prisma.user.findUnique({ where: { email: dto.email } });
    if (!user || !(await bcrypt.compare(dto.password, user.passwordHash))) throw new UnauthorizedException("Неверный email или пароль");
    return this.prisma.user.findUniqueOrThrow({ where: { id: user.id }, select: PUBLIC }); // ШАГ 1: вернуть токен
  }
}

@Controller()
export class AuthController {
  constructor(private readonly auth: AuthService) {}
  @Get("health") health() { return { status: "ok" }; }
  @Post("auth/register") register(@Body() dto: RegisterDto) { return this.auth.register(dto); }
  @Post("auth/login") @HttpCode(200) login(@Body() dto: LoginDto) { return this.auth.login(dto); }
}

@Module({ controllers: [AuthController], providers: [AuthService] })
export class AuthModule {}
