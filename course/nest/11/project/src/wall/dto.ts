import { Transform } from "class-transformer";
import { IsIn, IsString, Length, Matches, MinLength } from "class-validator";
import { COLORS } from "./paint";

// кто пишет: ник и секретное слово. Эти поля есть и у новой надписи, и у исправления
export class AuthorDto {
  // ▸ 4
  @Transform(({ value }) =>
    typeof value === "string" ? value.trim().toLowerCase() : value)
  // ◂
  @IsString() @Length(2, 14, { message: "Ник: от 2 до 14 знаков" }) nick: string;
  @IsString() word: string;
}

export class NewTagDto extends AuthorDto {
  @MinLength(8, { message: "Слово: от 8 знаков" })
  @Matches(/(?=.*\p{L})(?=.*\d)/u, { message: "Слово: нужны буквы и цифры" })
  word: string;
  @IsString() @Length(1, 28, { message: "Надпись: от 1 до 28 знаков" }) text: string;
  @IsIn(COLORS, { message: "Такой краски нет" }) color: string;
}

export class RepaintDto extends AuthorDto {
  @IsString() @Length(1, 28, { message: "Надпись: от 1 до 28 знаков" }) text: string;
}
