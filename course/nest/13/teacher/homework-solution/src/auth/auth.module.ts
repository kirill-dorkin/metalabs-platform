import { Body, ConflictException, Controller, ForbiddenException, Get, HttpCode, Injectable, Module, NotFoundException, Post, UnauthorizedException } from "@nestjs/common";
import { APP_GUARD } from "@nestjs/core";
import { JwtModule, JwtService } from "@nestjs/jwt";
import { Prisma } from "@prisma/client";
import * as bcrypt from "bcryptjs";
import { PrismaService } from "../prisma/prisma.service";
import { CurrentUser, TokenUser } from "./current-user.decorator";
import { LoginDto, RegisterDto } from "./dto";
import { JwtGuard } from "./jwt.guard";
import { RolesGuard } from "./roles.guard";
import { Public } from "./public.decorator";

export const PUBLIC = { id: true, email: true, name: true, role: true } satisfies Prisma.UserSelect;

@Injectable()
export class AuthService {
  constructor(private readonly prisma: PrismaService, private readonly jwt: JwtService) {}

  async register(dto: RegisterDto) {
    try {
      return await this.prisma.user.create({ data: { email: dto.email, name: dto.name, passwordHash: await bcrypt.hash(dto.password, 10) }, select: PUBLIC });
    } catch (e) {
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") throw new ConflictException("Email уже занят");
      throw e;
    }
  }

  // пароль проверили один раз — дальше клиент ходит с токеном
  async login(dto: LoginDto) {
    const user = await this.prisma.user.findUnique({ where: { email: dto.email } });
    if (!user || !(await bcrypt.compare(dto.password, user.passwordHash))) throw new UnauthorizedException("Неверный email или пароль");
    if (user.banned) throw new ForbiddenException("Аккаунт заблокирован");
    return { accessToken: await this.jwt.signAsync({ sub: user.id, email: user.email, role: user.role }) };
  }

  async me(id: number) {
    const user = await this.prisma.user.findUnique({ where: { id }, select: PUBLIC });
    if (!user) throw new NotFoundException("Пользователь удалён");
    return user;
  }
}

@Controller()
export class AuthController {
  constructor(private readonly auth: AuthService) {}
  @Public() @Get("health") health() { return { status: "ok" }; }
  @Public() @Post("auth/register") register(@Body() dto: RegisterDto) { return this.auth.register(dto); }
  @Public() @Post("auth/login") @HttpCode(200) login(@Body() dto: LoginDto) { return this.auth.login(dto); }
  @Get("auth/me") me(@CurrentUser() user: TokenUser) { return this.auth.me(user.sub); }
}

@Module({
  imports: [
    JwtModule.register({
      global: true,
      secret: process.env.JWT_SECRET ?? "dev-secret-change-me", // в проде — только из окружения
      signOptions: { expiresIn: "15m" },
    }),
  ],
  controllers: [AuthController],
  // порядок важен: сначала «кто вы» (JwtGuard), потом «можно ли» (RolesGuard)
  providers: [AuthService, { provide: APP_GUARD, useClass: JwtGuard }, { provide: APP_GUARD, useClass: RolesGuard }],
})
export class AuthModule {}
