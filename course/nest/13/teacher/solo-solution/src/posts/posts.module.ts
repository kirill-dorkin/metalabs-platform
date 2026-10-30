// Посты: писать — всем, править — автору, скрыть — модератору, удалить — админу
import { Body, Controller, Delete, ForbiddenException, Get, HttpCode, Injectable, Module, NotFoundException, Param, ParseIntPipe, Patch, Post } from "@nestjs/common";
import { PartialType } from "@nestjs/mapped-types";
import { IsString, Length } from "class-validator";
import { CurrentUser, TokenUser } from "../auth/current-user.decorator";
import { Roles } from "../auth/roles.decorator";
import { PrismaService } from "../prisma/prisma.service";

export class PostDto {
  @IsString() @Length(3, 80, { message: "$property: от 3 до 80 символов" }) title: string;
  @IsString() @Length(1, 2000) text: string;
}
export class UpdatePostDto extends PartialType(PostDto) {}

@Injectable()
export class PostsService {
  constructor(private readonly prisma: PrismaService) {}

  list() { return this.prisma.post.findMany({ where: { hidden: false }, orderBy: { id: "asc" } }); }

  create(authorId: number, dto: PostDto) { return this.prisma.post.create({ data: { ...dto, authorId } }); }

  private async find(id: number) {
    const post = await this.prisma.post.findUnique({ where: { id } });
    if (!post) throw new NotFoundException("Нет поста " + id);
    return post;
  }

  // правка — только автор (даже админ не переписывает чужой текст)
  async update(user: TokenUser, id: number, dto: UpdatePostDto) {
    const post = await this.find(id);
    if (post.authorId !== user.sub) throw new ForbiddenException("Только автор");
    return this.prisma.post.update({ where: { id }, data: dto });
  }

  async hide(id: number) {
    await this.find(id);
    return this.prisma.post.update({ where: { id }, data: { hidden: true } });
  }

  async remove(id: number) {
    await this.find(id);
    await this.prisma.post.delete({ where: { id } });
  }
}

@Controller("posts")
export class PostsController {
  constructor(private readonly posts: PostsService) {}
  @Get() list() { return this.posts.list(); }
  @Post() create(@CurrentUser() user: TokenUser, @Body() dto: PostDto) { return this.posts.create(user.sub, dto); }
  @Patch(":id") update(@CurrentUser() user: TokenUser, @Param("id", ParseIntPipe) id: number, @Body() dto: UpdatePostDto) { return this.posts.update(user, id, dto); }
  @Roles("moderator", "admin") @Post(":id/hide") @HttpCode(200) hide(@Param("id", ParseIntPipe) id: number) { return this.posts.hide(id); }
  @Roles("admin") @Delete(":id") @HttpCode(204) remove(@Param("id", ParseIntPipe) id: number) { return this.posts.remove(id); }
}

@Module({ controllers: [PostsController], providers: [PostsService] })
export class PostsModule {}
