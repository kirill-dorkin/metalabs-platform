import { Type } from "class-transformer";
import { ArrayMinSize, IsArray, IsInt, IsString, Length, Min, ValidateNested } from "class-validator";

export class GuestDto {
  @IsString() @Length(1, 20, { message: "Имя: от 1 до 20 букв" }) name: string;
}

export class BookingDto {
  @IsInt() tableId: number;
  @IsArray() @ArrayMinSize(1, { message: "Впишите хотя бы одно имя" })
  @ValidateNested({ each: true }) @Type(() => GuestDto)
  guests: GuestDto[];
  @IsInt() @Min(0, { message: "Тортов не меньше нуля" }) cakes: number;
}

export class MoveDto {
  @IsInt() tableId: number;
}
