import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { IsInt, IsOptional, IsString, Length, Max, Min } from "class-validator";

// бланк нового рекорда: что можно прислать и по каким правилам
export class CreateRecordDto {
  // ▸ 3
  @ApiProperty({ example: "Айбек" })
  @IsString()
  @Length(2, 12, { message: "$property: от 2 до 12 букв" })
  nick: string;

  @ApiProperty({ example: 295 })
  @IsInt()
  @Min(0)
  @Max(500, { message: "$property: не больше 500" })
  score: number;
  // ◂

  // ▸ 4
  @ApiPropertyOptional()
  @IsOptional()
  @Length(3, 40)
  motto?: string;
  // ◂
}
