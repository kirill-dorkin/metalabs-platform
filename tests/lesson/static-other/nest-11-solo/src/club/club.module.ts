import { Body, ConflictException, Controller, ForbiddenException, Get, HttpCode, Injectable, Module, Post, UnauthorizedException } from '@nestjs/common'
import { compare, hash } from 'bcryptjs'
import { Transform } from 'class-transformer'
import { IsEmail, IsString, Length, MinLength } from 'class-validator'
import { PrismaService } from '../prisma/prisma.service'

const normalize = () => Transform(({ value }) => (typeof value === 'string' ? value.trim().toLowerCase() : value))

export class JoinDto {
  @normalize() @IsEmail({}, { message: '$property: неверный email' }) email: string
  @IsString() @Length(2, 40) name: string
  @IsString() @MinLength(8, { message: '$property: минимум 8 символов' }) password: string
  @IsString() inviteCode: string
}
export class CredentialsDto {
  @normalize() @IsEmail() email: string
  @IsString() password: string
}

const PUBLIC = { id: true, email: true, name: true, role: true }

@Injectable()
export class ClubService {
  private static readonly INVITE = 'METALABS-2026'
  constructor(private readonly prisma: PrismaService) {}

  join = async ({ inviteCode, email, name, password }: JoinDto) => {
    if (inviteCode !== ClubService.INVITE) {
      throw new ForbiddenException('Неверный код приглашения')
    }
    const people = await this.prisma.member.count()
    let role = 'member'
    if (people === 0) role = 'admin'
    const passwordHash = await hash(password, 10)
    try {
      const member = await this.prisma.member.create({ select: PUBLIC, data: { email, name, role, passwordHash } })
      return member
    } catch (e: any) {
      throw e.code === 'P2002' ? new ConflictException('Email уже занят') : e
    }
  }

  list = () => this.prisma.member.findMany({ select: PUBLIC })

  async login(dto: CredentialsDto) {
    const { passwordHash, createdAt, ...open } = await this.check(dto)
    return open
  }

  async leave(dto: CredentialsDto) {
    const { id } = await this.check(dto)
    await this.prisma.member.delete({ where: { id } })
  }

  private async check({ email, password }: CredentialsDto) {
    const member = await this.prisma.member.findUnique({ where: { email } })
    if (member && (await compare(password, member.passwordHash))) return member
    throw new UnauthorizedException('Неверный email или пароль')
  }
}

@Controller()
export class ClubController {
  constructor(private readonly club: ClubService) {}
  @Post('auth/register') join(@Body() dto: JoinDto) { return this.club.join(dto) }
  @Post('auth/login') @HttpCode(200) login(@Body() dto: CredentialsDto) { return this.club.login(dto) }
  @Post('auth/delete-account') @HttpCode(204) async leave(@Body() dto: CredentialsDto) { await this.club.leave(dto) }
  @Get('members') list() { return this.club.list() }
}

@Module({ controllers: [ClubController], providers: [ClubService] })
export class ClubModule {}
