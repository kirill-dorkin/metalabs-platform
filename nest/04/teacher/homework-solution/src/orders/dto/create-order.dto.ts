// Заказ: покупатель, доставка и список позиций — каждая проверяется отдельно
import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { Type } from "class-transformer";
import {
  ArrayMinSize, IsArray, IsEnum, IsInt, IsOptional, IsString, Length, Matches, Max, MaxLength, Min,
  ValidateIf, ValidateNested,
} from "class-validator";

export enum Delivery { Pickup = "pickup", Courier = "courier" }

export class OrderItemDto {
  @ApiProperty({ example: 1 })
  @IsInt({ message: "$property: целое число" })
  @Min(1, { message: "$property: больше 0" })
  productId: number;

  @ApiProperty({ example: 2 })
  @IsInt({ message: "$property: целое число" })
  @Min(1, { message: "$property: от 1 до 10" })
  @Max(10, { message: "$property: от 1 до 10" })
  qty: number;
}

export class CreateOrderDto {
  @ApiProperty({ example: "Айпери" })
  @IsString({ message: "$property: строка" })
  @Length(2, 40, { message: "$property: от 2 до 40 символов" })
  customer: string;

  @ApiProperty({ example: "+996700123456" })
  @Matches(/^\+996\d{9}$/, { message: "$property: формат +996XXXXXXXXX" })
  phone: string;

  @ApiProperty({ enum: Delivery })
  @IsEnum(Delivery, { message: "$property: pickup или courier" })
  delivery: Delivery;

  // адрес нужен только курьеру
  @ApiPropertyOptional({ example: "Бишкек, Токтогула 1" })
  @ValidateIf((o) => o.delivery === Delivery.Courier)
  @Length(5, 200, { message: "$property: нужен для курьера (от 5 символов)" })
  address?: string;

  @ApiProperty({ type: [OrderItemDto] })
  @IsArray({ message: "$property: список" })
  @ArrayMinSize(1, { message: "$property: хотя бы один товар" })
  @ValidateNested({ each: true })
  @Type(() => OrderItemDto)
  items: OrderItemDto[];

  @ApiPropertyOptional({ example: "Позвонить за 10 минут" })
  @IsOptional()
  @MaxLength(100, { message: "$property: до 100 символов" })
  comment?: string;
}
