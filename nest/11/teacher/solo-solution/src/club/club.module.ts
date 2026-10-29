// Клуб по приглашениям: регистрация с кодом, первый — админ, удаление с подтверждением пароля
import { Body, ConflictException, Controller, ForbiddenException, Get, HttpCode, Injectable, Module, Post, UnauthorizedException } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import * as bcrypt from "bcryptjs";
import { Transform } from "class-transformer";
import { IsEmail, IsString, Length, MinLength } from "class-validator";
import { PrismaService } from "../prisma/prisma.service";

const INVITE = "METALABS-2026";
const PUBLIC = { id: true, email: true, name: true, role: true } satisfies Prisma.MemberSelect;
const normalize = () => Transform(({ value }) => (typeof value === "string" ? value.trim().toLowerCase() : value));

export class JoinDto {
  @normalize() @IsEmail({}, { message: "$property: неверный email" }) email: string;
  @IsString() @Length(2, 40) name: string;
  @IsString() @MinLength(8, { message: "$property: минимум 8 символов" }) password: string;
  @IsString() inviteCode: string;
}
export class CredentialsDto {
  @normalize() @IsEmail() email: string;
  @IsString() password: string;
}

@Injectable()
export class ClubService {
  constructor(private readonly prisma: PrismaService) {}

  async join(dto: JoinDto) {
    if (dto.inviteCode !== INVITE) throw new ForbiddenException("Неверный код приглашения");
    const role = (await this.prisma.member.count()) === 0 ? "admin" : "member"; // первый — админ
    try {
      return await this.prisma.member.create({
        data: { email: dto.email, name: dto.name, role, passwordHash: await bcrypt.hash(dto.password, 10) },
        select: PUBLIC,
      });
    } catch (e) {
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") throw new ConflictException("Email уже занят");
      throw e;
    }
  }

  list() { return this.prisma.member.findMany({ select: PUBLIC, orderBy: { id: "asc" } }); }

  private async check(dto: CredentialsDto) {
    const m = await this.prisma.member.findUnique({ where: { email: dto.email } });
    if (!m || !(await bcrypt.compare(dto.password, m.passwordHash))) throw new UnauthorizedException("Неверный email или пароль");
    return m;
  }

  async login(dto: CredentialsDto) {
    const m = await this.check(dto);
    return this.prisma.member.findUniqueOrThrow({ where: { id: m.id }, select: PUBLIC });
  }

  async leave(dto: CredentialsDto) {
    const m = await this.check(dto); // удалить аккаунт — только зная пароль
    await this.prisma.member.delete({ where: { id: m.id } });
  }
}

@Controller()
export class ClubController {
  constructor(private readonly club: ClubService) {}
  @Post("auth/register") join(@Body() dto: JoinDto) { return this.club.join(dto); }
  @Post("auth/login") @HttpCode(200) login(@Body() dto: CredentialsDto) { return this.club.login(dto); }
  @Post("auth/delete-account") @HttpCode(204) async leave(@Body() dto: CredentialsDto) { await this.club.leave(dto); }
  @Get("members") list() { return this.club.list(); }
}

@Module({ controllers: [ClubController], providers: [ClubService] })
export class ClubModule {}
