import { IsString, Length } from "class-validator";

export class TicketDto {
  @IsString() @Length(1, 14, { message: "Имя: от 1 до 14 букв" }) name: string;
}
