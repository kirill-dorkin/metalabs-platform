// Что принимаем от гостя. Цен здесь НЕТ: их знает только сервер
import { Transform, Type } from "class-transformer";
import { ArrayMaxSize, ArrayMinSize, IsArray, IsIn, IsInt, IsOptional, IsString, Length, Matches, Max, MaxLength, Min, ValidateIf, ValidateNested } from "class-validator";

const trim = () => Transform(({ value }) => (typeof value === "string" ? value.trim() : value));

export class CustomerDto {
  @trim() @IsString() @Length(2, 40, { message: "Имя: от 2 до 40 символов" }) name: string;
  @trim() @IsString() @Matches(/^\+?[\d\s()-]{9,20}$/, { message: "Телефон: минимум 9 цифр" }) phone: string;
}

export class ItemDto {
  @IsInt() @Min(1) productId: number;
  @IsInt() @Min(1, { message: "Количество: от 1" }) @Max(20, { message: "Количество: не больше 20" }) qty: number;
}

export class CreateOrderDto {
  @ValidateNested() @Type(() => CustomerDto) customer: CustomerDto;
  @IsIn(["pickup", "delivery"], { message: "delivery: pickup или delivery" }) delivery: "pickup" | "delivery";
  // адрес обязателен только для доставки
  @ValidateIf((o: CreateOrderDto) => o.delivery === "delivery") @trim() @IsString({ message: "Адрес: нужен для доставки" }) @Length(5, 120, { message: "Адрес для доставки: от 5 символов" }) address?: string;
  @IsOptional() @trim() @IsString() @MaxLength(200) comment?: string;
  @IsArray() @ArrayMinSize(1, { message: "Корзина пуста" }) @ArrayMaxSize(20) @ValidateNested({ each: true }) @Type(() => ItemDto) items: ItemDto[];
}
// ═══ ЭТАП 4 · ДОСКА

export const STATUSES = ["new", "cooking", "ready", "done", "canceled"] as const;
export type OrderStatus = (typeof STATUSES)[number];

export class StatusDto {
  @IsIn(STATUSES, { message: "status: " + STATUSES.join(", ") }) status: OrderStatus;
}
// ═══ /4
