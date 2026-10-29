// DTO входа — готовы. На шаге 3 добавим нормализацию email.
import { IsEmail, IsString, Length, MinLength } from "class-validator";

// ШАГ 3: привести email к одному виду

export class RegisterDto {
  @IsEmail({}, { message: "$property: неверный email" }) email: string;
  @IsString() @Length(2, 40, { message: "$property: от 2 до 40 символов" }) name: string;
  @IsString() @MinLength(8, { message: "$property: минимум 8 символов" }) password: string;
}

export class LoginDto {
  @IsEmail({}, { message: "$property: неверный email" }) email: string;
  @IsString() password: string;
}

export class ChangePasswordDto {
  @IsString() oldPassword: string;
  @IsString() @MinLength(8, { message: "$property: минимум 8 символов" }) newPassword: string;
}
