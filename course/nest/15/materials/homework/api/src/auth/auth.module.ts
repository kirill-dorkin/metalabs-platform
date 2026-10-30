import { Body, ConflictException, Controller, Get, HttpCode, Injectable, Module, NotFoundException, Patch, Post, UnauthorizedException } from "@nestjs/common";
import { APP_GUARD } from "@nestjs/core";
import { JwtModule, JwtService } from "@nestjs/jwt";
import { Prisma } from "@prisma/client";
import * as bcrypt from "bcryptjs";
import { createHash, randomBytes } from "node:crypto";
import { PrismaService } from "../prisma/prisma.service";
import { CurrentUser, TokenUser } from "./current-user.decorator";
import { ChangePasswordDto, LoginDto, ProfileDto, RefreshDto, RegisterDto } from "./dto";
import { JwtGuard } from "./jwt.guard";
import { RolesGuard } from "./roles.guard";
import { Public } from "./public.decorator";

export const PUBLIC = { id: true, email: true, name: true, role: true } satisfies Prisma.UserSelect;
const REFRESH_DAYS = 7;
// refresh-токен — длинная случайная строка, угадать нельзя → хватает быстрого sha256 (bcrypt не нужен)
export const sha256 = (s: string) => createHash("sha256").update(s).digest("hex");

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

  // пара: короткий accessToken (JWT, 15 мин) + долгий refreshToken (7 дней, в базе — хэш)
  private async issue(user: { id: number; email: string; role: string }) {
    const refreshToken = randomBytes(32).toString("base64url");
    await this.prisma.refreshToken.create({
      data: { userId: user.id, tokenHash: sha256(refreshToken), expiresAt: new Date(Date.now() + REFRESH_DAYS * 86_400_000) },
    });
    return { accessToken: await this.jwt.signAsync({ sub: user.id, email: user.email, role: user.role }), refreshToken };
  }

  async login(dto: LoginDto) {
    const user = await this.prisma.user.findUnique({ where: { email: dto.email } });
    if (!user || !(await bcrypt.compare(dto.password, user.passwordHash))) throw new UnauthorizedException("Неверный email или пароль");
    return this.issue(user);
  }

  // ротация: старый refresh удаляем, выдаём новую пару. Повторно старым не войти
  async refresh(token: string) {
    const row = await this.prisma.refreshToken.findUnique({ where: { tokenHash: sha256(token) }, include: { user: true } });
    if (!row) throw new UnauthorizedException("Сессия не найдена");
    await this.prisma.refreshToken.delete({ where: { id: row.id } });
    if (row.expiresAt < new Date()) throw new UnauthorizedException("Сессия истекла");
    return this.issue(row.user);
  }

  async logout(token: string) {
    await this.prisma.refreshToken.deleteMany({ where: { tokenHash: sha256(token) } });
  }

  async me(id: number) {
    const user = await this.prisma.user.findUnique({ where: { id }, select: PUBLIC });
    if (!user) throw new NotFoundException("Пользователь удалён");
    return user;
  }

  updateMe(id: number, dto: ProfileDto) {
    return this.prisma.user.update({ where: { id }, data: { name: dto.name }, select: PUBLIC });
  }

  // новый пароль — и все входы на других устройствах закрыты
  async changePassword(id: number, dto: ChangePasswordDto) {
    const user = await this.prisma.user.findUniqueOrThrow({ where: { id } });
    if (!(await bcrypt.compare(dto.oldPassword, user.passwordHash))) throw new UnauthorizedException("Неверный пароль");
    await this.prisma.$transaction([
      this.prisma.user.update({ where: { id }, data: { passwordHash: await bcrypt.hash(dto.newPassword, 10) } }),
      this.prisma.refreshToken.deleteMany({ where: { userId: id } }),
    ]);
  }
}

@Controller()
export class AuthController {
  constructor(private readonly auth: AuthService) {}
  @Public() @Get("health") health() { return { status: "ok" }; }
  @Public() @Post("auth/register") register(@Body() dto: RegisterDto) { return this.auth.register(dto); }
  @Public() @Post("auth/login") @HttpCode(200) login(@Body() dto: LoginDto) { return this.auth.login(dto); }
  @Public() @Post("auth/refresh") @HttpCode(200) refresh(@Body() dto: RefreshDto) { return this.auth.refresh(dto.refreshToken); }
  @Public() @Post("auth/logout") @HttpCode(204) logout(@Body() dto: RefreshDto) { return this.auth.logout(dto.refreshToken); }
  @Get("me") me(@CurrentUser() user: TokenUser) { return this.auth.me(user.sub); }
  @Patch("me") updateMe(@CurrentUser() user: TokenUser, @Body() dto: ProfileDto) { return this.auth.updateMe(user.sub, dto); }
  @Post("me/password") @HttpCode(204) password(@CurrentUser() user: TokenUser, @Body() dto: ChangePasswordDto) { return this.auth.changePassword(user.sub, dto); }
}

@Module({
  imports: [
    JwtModule.register({
      global: true,
      secret: process.env.JWT_SECRET ?? "dev-secret-change-me",
      signOptions: { expiresIn: "15m" },
    }),
  ],
  controllers: [AuthController],
  providers: [AuthService, { provide: APP_GUARD, useClass: JwtGuard }, { provide: APP_GUARD, useClass: RolesGuard }],
})
export class AuthModule {}
