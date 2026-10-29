// Регистрация: что присылает клиент
import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { IsEmail, IsInt, IsOptional, IsString, Length, Matches, Min, MinLength } from "class-validator";

export class RegisterDto {
  @ApiProperty({ example: "Айпери" })
  @IsString({ message: "$property: строка" })
  @Length(2, 30, { message: "$property: от 2 до 30 символов" })
  name: string;

  @ApiProperty({ example: "aiperi@mail.kg" })
  @IsEmail({}, { message: "$property: неверный email" })
  email: string;

  @ApiProperty({ example: "secret123" })
  @MinLength(8, { message: "$property: минимум 8 символов" })
  @Matches(/\d/, { message: "$property: нужна хотя бы одна цифра" })
  password: string;

  @ApiPropertyOptional({ example: 16 })
  @IsOptional()
  @IsInt({ message: "$property: целое число" })
  @Min(14, { message: "$property: с 14 лет" })
  age?: number;
}
