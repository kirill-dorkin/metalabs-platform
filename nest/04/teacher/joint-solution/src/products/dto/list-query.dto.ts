// Строка запроса: ?page=2&limit=2&category=drinks
import { ApiPropertyOptional } from "@nestjs/swagger";
import { Type } from "class-transformer";
import { IsEnum, IsInt, IsOptional, Max, Min } from "class-validator";
import { Category } from "./create-product.dto";

export class ListQueryDto {
  @ApiPropertyOptional({ default: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: "$property: целое число" })
  @Min(1, { message: "$property: от 1" })
  page: number = 1;

  @ApiPropertyOptional({ default: 3 })
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: "$property: целое число" })
  @Min(1, { message: "$property: от 1 до 20" })
  @Max(20, { message: "$property: от 1 до 20" })
  limit: number = 3;

  @ApiPropertyOptional({ enum: Category })
  @IsOptional()
  @IsEnum(Category, { message: "$property: drinks, snacks или desserts" })
  category?: Category;
}
