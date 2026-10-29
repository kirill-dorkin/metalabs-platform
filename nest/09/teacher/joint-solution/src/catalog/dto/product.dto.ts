// Вход API — DTO из урока 4
import { PartialType } from "@nestjs/mapped-types";
import { Type } from "class-transformer";
import { IsInt, IsOptional, IsString, Length, Max, Min } from "class-validator";

export class CreateProductDto {
  @IsString() @Length(2, 40, { message: "$property: от 2 до 40 символов" }) title: string;
  @IsOptional() @IsString() @Length(0, 200) description?: string;
  @IsInt({ message: "$property: целое число" }) @Min(1, { message: "$property: больше 0" }) price: number;
  @IsOptional() @IsInt() @Min(0) stock?: number;
  @IsInt({ message: "$property: целое число" }) categoryId: number;
}

export class UpdateProductDto extends PartialType(CreateProductDto) {}

export class ListQueryDto {
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) page: number = 1;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(20) limit: number = 3;
  @IsOptional() @IsString() q?: string;
}
