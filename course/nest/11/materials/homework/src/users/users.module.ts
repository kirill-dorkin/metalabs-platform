// Пользователи «Кинотеки»: заготовка. Дописываем по ТЗ (src/TASK.ts).
import {
  Body, ConflictException, Controller, Get, HttpCode, HttpException, Injectable, Module,
  NotFoundException, NotImplementedException, Param, ParseIntPipe, Patch, Post, UnauthorizedException,
} from "@nestjs/common";
import { Prisma } from "@prisma/client";
import * as bcrypt from "bcryptjs";
import { Transform } from "class-transformer";
import { IsEmail, IsOptional, IsString, Length, Matches, MinLength } from "class-validator";
import { PrismaService } from "../prisma/prisma.service";

// ШАГ 3: правила для email и пароля
export class RegisterDto {
  @IsEmail({}, { message: "$property: неверный email" }) email: string;
  @IsString() @Length(2, 40) name: string;
  @IsString() @MinLength(8, { message: "$property: минимум 8 символов" }) password: string;
}
export class LoginDto {
  @IsEmail() email: string;
  @IsString() password: string;
}
export class ProfileDto {
  @IsOptional() @IsString() @Length(2, 40) name?: string;
}
// ШАГ 7: здесь будет EmailDto

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  async register(dto: RegisterDto): Promise<unknown> {
    throw new NotImplementedException("Шаг 2");
  }

  async login(dto: LoginDto): Promise<unknown> {
    throw new NotImplementedException("Шаг 4");
  }

  async publicProfile(id: number): Promise<unknown> {
    throw new NotImplementedException("Шаг 6");
  }

  async rename(id: number, dto: ProfileDto): Promise<unknown> {
    throw new NotImplementedException("Шаг 6");
  }

  // ШАГ 7: здесь будет changeEmail
}

@Controller()
export class UsersController {
  constructor(private readonly users: UsersService) {}
  @Post("auth/register") register(@Body() dto: RegisterDto) { return this.users.register(dto); }
  @Post("auth/login") @HttpCode(200) login(@Body() dto: LoginDto) { return this.users.login(dto); }
  @Get("users/:id/public") publicProfile(@Param("id", ParseIntPipe) id: number) { return this.users.publicProfile(id); }
  @Patch("users/:id") rename(@Param("id", ParseIntPipe) id: number, @Body() dto: ProfileDto) { return this.users.rename(id, dto); }
  // ШАГ 7: здесь будет PATCH users/:id/email
}

@Module({ controllers: [UsersController], providers: [UsersService] })
export class UsersModule {}
