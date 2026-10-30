// Клуб — заготовка: DTO и пути готовы, сервис пишем по ТЗ (src/TASK.ts).
import { Body, Controller, Get, HttpCode, Injectable, Module, NotImplementedException, Post } from "@nestjs/common";
import { Transform } from "class-transformer";
import { IsEmail, IsString, Length, MinLength } from "class-validator";
import { PrismaService } from "../prisma/prisma.service";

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
  // пишем по ТЗ (src/TASK.ts)
  async join(dto: JoinDto): Promise<unknown> { throw new NotImplementedException("Шаг 2"); }
  async list(): Promise<unknown> { throw new NotImplementedException("Шаг 3"); }
  async login(dto: CredentialsDto): Promise<unknown> { throw new NotImplementedException("Шаг 4"); }
  async leave(dto: CredentialsDto): Promise<void> { throw new NotImplementedException("Шаг 5"); }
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
