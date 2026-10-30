import { Type } from "class-transformer";
import { ArrayMinSize, IsArray, IsInt, IsString, Length, Min, ValidateNested } from "class-validator";

export class OrderItemDto {
  @IsInt() @Min(1) productId: number;
  @IsInt() @Min(1, { message: "$property: от 1" }) qty: number;
}

export class CreateOrderDto {
  @IsString() @Length(2, 40) customer: string;
  @IsArray() @ArrayMinSize(1, { message: "$property: хотя бы один товар" })
  @ValidateNested({ each: true }) @Type(() => OrderItemDto)
  items: OrderItemDto[];
}
