// Дневник: записи видит и меняет только автор. Чужая запись — 404, как будто её нет
import { Body, Controller, Get, Injectable, Module, NotFoundException, Param, ParseIntPipe, Patch, Post } from "@nestjs/common";
import { PartialType } from "@nestjs/mapped-types";
import { IsInt, IsString, Length, Max, Min } from "class-validator";
import { CurrentUser, TokenUser } from "../auth/current-user.decorator";
import { PrismaService } from "../prisma/prisma.service";

export class EntryDto {
  @IsString() @Length(1, 500) text: string;
  @IsInt() @Min(1, { message: "$property: от 1 до 5" }) @Max(5, { message: "$property: от 1 до 5" }) mood: number;
}
export class UpdateEntryDto extends PartialType(EntryDto) {}

@Injectable()
export class DiaryService {
  constructor(private readonly prisma: PrismaService) {}

  list(userId: number) { return this.prisma.entry.findMany({ where: { userId }, orderBy: { id: "asc" } }); }

  create(userId: number, dto: EntryDto) { return this.prisma.entry.create({ data: { ...dto, userId } }); }

  // ищем сразу по id И владельцу — чужую не найдём вовсе
  async one(userId: number, id: number) {
    const entry = await this.prisma.entry.findFirst({ where: { id, userId } });
    if (!entry) throw new NotFoundException("Нет записи " + id);
    return entry;
  }

  async update(userId: number, id: number, dto: UpdateEntryDto) {
    await this.one(userId, id);
    return this.prisma.entry.update({ where: { id }, data: dto });
  }
}

@Controller("entries")
export class DiaryController {
  constructor(private readonly diary: DiaryService) {}
  @Get() list(@CurrentUser() user: TokenUser) { return this.diary.list(user.sub); }
  @Post() create(@CurrentUser() user: TokenUser, @Body() dto: EntryDto) { return this.diary.create(user.sub, dto); }
  @Get(":id") one(@CurrentUser() user: TokenUser, @Param("id", ParseIntPipe) id: number) { return this.diary.one(user.sub, id); }
  @Patch(":id") update(@CurrentUser() user: TokenUser, @Param("id", ParseIntPipe) id: number, @Body() dto: UpdateEntryDto) { return this.diary.update(user.sub, id, dto); }
}

@Module({ controllers: [DiaryController], providers: [DiaryService] })
export class DiaryModule {}
