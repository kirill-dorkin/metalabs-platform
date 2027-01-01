import { ApiProperty } from "@nestjs/swagger";
import { IsEnum, IsInt, IsString, Length, Max, Min } from "class-validator";
import { Genre } from "../seed";

export class CreateMovieDto {
  @ApiProperty({ example: "Белый пароход" })
  @IsString() @Length(1, 80, { message: "$property: от 1 до 80 символов" })
  title: string;

  @ApiProperty({ example: 1976 })
  @IsInt({ message: "$property: целое число" }) @Min(1900, { message: "$property: от 1900" }) @Max(2030, { message: "$property: до 2030" })
  year: number;

  @ApiProperty({ enum: Genre })
  @IsEnum(Genre, { message: "$property: drama, comedy, cartoon или scifi" })
  genre: Genre;
}
