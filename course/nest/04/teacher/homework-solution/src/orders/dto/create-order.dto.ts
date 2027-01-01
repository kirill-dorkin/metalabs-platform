// Заказ: покупатель, доставка и список позиций, каждая проверяется отдельно
/* бонус */ import { ApiProperty } from "@nestjs/swagger";
import { Type } from "class-transformer";
import { ArrayMinSize, IsArray, IsEnum, IsInt, IsString, Length, Matches, Max, Min, ValidateIf, ValidateNested } from "class-validator";

export enum Delivery { Pickup = "pickup", Courier = "courier" }

export class OrderItemDto {
  /* бонус */ @ApiProperty({ example: 1 })
  @IsInt({ message: "$property: целое число" })
  @Min(1, { message: "$property: больше 0" })
  productId: number;

  /* бонус */ @ApiProperty({ example: 2 })
  @IsInt({ message: "$property: целое число" })
  @Min(1, { message: "$property: от 1 до 10" })
  @Max(10, { message: "$property: от 1 до 10" })
  qty: number;
}

export class CreateOrderDto {
  /* бонус */ @ApiProperty({ example: "Айпери" })
  @IsString()
  @Length(2, 40, { message: "$property: от 2 до 40 символов" })
  customer: string;

  /* бонус */ @ApiProperty({ example: "+996700123456" })
  @Matches(/^\+996\d{9}$/, { message: "$property: формат +996XXXXXXXXX" })
  phone: string;

  /* бонус */ @ApiProperty({ example: "courier" })
  @IsEnum(Delivery, { message: "$property: pickup или courier" })
  delivery: Delivery;

  // адрес нужен только курьеру
  /* бонус */ @ApiProperty({ example: "Бишкек, Токтогула 1" })
  @ValidateIf((o) => o.delivery === Delivery.Courier)
  @Length(5, 200, { message: "$property: нужен для курьера (от 5 символов)" })
  address?: string;

  /* бонус */ @ApiProperty({ type: [OrderItemDto] })
  @IsArray()
  @ArrayMinSize(1, { message: "$property: хотя бы один товар" })
  @ValidateNested({ each: true })
  @Type(() => OrderItemDto)
  items: OrderItemDto[];
}
