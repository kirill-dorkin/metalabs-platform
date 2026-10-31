// Вход сотрудников: пароль проверили один раз — дальше кабинет ходит с токеном
import { Body, Controller, Get, HttpCode, Injectable, Module, NotFoundException, Post, UnauthorizedException } from "@nestjs/common";
import { APP_GUARD } from "@nestjs/core";
import { JwtModule, JwtService } from "@nestjs/jwt";
import { Prisma } from "@prisma/client";
import * as bcrypt from "bcryptjs";
import { Transform } from "class-transformer";
import { IsEmail, IsString } from "class-validator";
import { PrismaService } from "../prisma/prisma.service";
import { CurrentUser, Public, TokenUser } from "./decorators";
import { JwtGuard } from "./jwt.guard";
import { RolesGuard } from "./roles.guard";

export class LoginDto {
  // « Admin@Zerno.kg » → «admin@zerno.kg»
  @Transform(({ value }) => (typeof value === "string" ? value.trim().toLowerCase() : value)) @IsEmail({}, { message: "Почта: неверный формат" }) email: string;
  @IsString() password: string;
}

// passwordHash наружу не отдаём никогда
const PUBLIC = { id: true, name: true, email: true, role: true } satisfies Prisma.UserSelect;

@Injectable()
export class AuthService {
  constructor(private readonly prisma: PrismaService, private readonly jwt: JwtService) {}

  async login(dto: LoginDto) {
    const user = await this.prisma.user.findUnique({ where: { email: dto.email } });
    // одна ошибка на оба случая: не подсказываем, какие почты есть в базе
    if (!user || !(await bcrypt.compare(dto.password, user.passwordHash))) throw new UnauthorizedException("Неверная почта или пароль");
    const token = await this.jwt.signAsync({ sub: user.id, role: user.role });
    return { token, user: { id: user.id, name: user.name, email: user.email, role: user.role } };
  }

  async me(id: number) {
    const user = await this.prisma.user.findUnique({ where: { id }, select: PUBLIC });
    if (!user) throw new NotFoundException("Сотрудник удалён");
    return user;
  }
}

@Controller("auth")
export class AuthController {
  constructor(private readonly auth: AuthService) {}
  @Public() @Post("login") @HttpCode(200) login(@Body() dto: LoginDto) { return this.auth.login(dto); }
  @Get("me") me(@CurrentUser() user: TokenUser) { return this.auth.me(user.sub); }
}

@Module({
  imports: [
    JwtModule.register({
      global: true,
      secret: process.env.JWT_SECRET ?? "dev-secret-change-me", // на сервере — только из окружения
      signOptions: { expiresIn: "12h" }, // смена бариста
    }),
  ],
  controllers: [AuthController],
  // порядок важен: сначала «кто вы» (JwtGuard), потом «можно ли» (RolesGuard)
  providers: [AuthService, { provide: APP_GUARD, useClass: JwtGuard }, { provide: APP_GUARD, useClass: RolesGuard }],
})
export class AuthModule {}
