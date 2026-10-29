import { ApiPropertyOptional } from "@nestjs/swagger";
import { Type } from "class-transformer";
import { IsEnum, IsInt, IsOptional, IsString, Max, Min } from "class-validator";
import { Genre } from "../seed";

export class MoviesQueryDto {
  @ApiPropertyOptional({ default: 1 }) @IsOptional() @Type(() => Number) @IsInt() @Min(1, { message: "$property: от 1" })
  page: number = 1;

  @ApiPropertyOptional({ default: 3 }) @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(20)
  limit: number = 3;

  @ApiPropertyOptional({ enum: Genre }) @IsOptional() @IsEnum(Genre, { message: "$property: drama, comedy, cartoon или scifi" })
  genre?: Genre;

  @ApiPropertyOptional({ description: "часть названия" }) @IsOptional() @IsString()
  q?: string;
}
