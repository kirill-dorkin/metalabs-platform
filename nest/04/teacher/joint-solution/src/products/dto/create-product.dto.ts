// Что можно прислать при создании товара — и как это проверить
import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { IsEnum, IsInt, IsOptional, IsString, Length, Min } from "class-validator";

export enum Category { Drinks = "drinks", Snacks = "snacks", Desserts = "desserts" }

export class CreateProductDto {
  @ApiProperty({ example: "Вафли" })
  @IsString({ message: "$property: строка" })
  @Length(2, 40, { message: "$property: от 2 до 40 символов" })
  title: string;

  @ApiProperty({ example: 95 })
  @IsInt({ message: "$property: целое число" })
  @Min(1, { message: "$property: больше 0" })
  price: number;

  @ApiProperty({ enum: Category })
  @IsEnum(Category, { message: "$property: drinks, snacks или desserts" })
  category: Category;

  @ApiPropertyOptional({ example: 10 })
  @IsOptional()
  @IsInt({ message: "$property: целое число" })
  @Min(0, { message: "$property: не меньше 0" })
  stock?: number;
}
