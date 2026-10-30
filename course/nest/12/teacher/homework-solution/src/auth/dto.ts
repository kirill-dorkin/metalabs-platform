import { Transform } from "class-transformer";
import { IsEmail, IsString, Length, MinLength } from "class-validator";

// email приводим к одному виду: « Aiperi@Mail.kg » → «aiperi@mail.kg»
const normalize = () => Transform(({ value }) => (typeof value === "string" ? value.trim().toLowerCase() : value));

export class RegisterDto {
  @normalize() @IsEmail({}, { message: "$property: неверный email" }) email: string;
  @IsString() @Length(2, 40, { message: "$property: от 2 до 40 символов" }) name: string;
  @IsString() @MinLength(8, { message: "$property: минимум 8 символов" }) password: string;
}

export class LoginDto {
  @normalize() @IsEmail({}, { message: "$property: неверный email" }) email: string;
  @IsString() password: string;
}

export class ChangePasswordDto {
  @IsString() oldPassword: string;
  @IsString() @MinLength(8, { message: "$property: минимум 8 символов" }) newPassword: string;
}

export class RefreshDto {
  @IsString() refreshToken: string;
}

export class ProfileDto {
  @IsString() @Length(2, 40, { message: "$property: от 2 до 40 символов" }) name: string;
}
