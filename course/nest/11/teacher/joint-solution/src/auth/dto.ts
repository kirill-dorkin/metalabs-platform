import { Transform } from "class-transformer";
import { IsString, Length, Matches } from "class-validator";

// номер билета приводим к одному виду: « kg-2077 » → «KG-2077»
const normalize = () => Transform(({ value }) => (typeof value === "string" ? value.trim().toUpperCase() : value));

export class RegisterDto {
  @normalize() @Matches(/^[A-Z]{2}-\d{4}$/, { message: "$property: номер вида KG-1042" }) card: string;
  @IsString() @Length(2, 40, { message: "$property: от 2 до 40 символов" }) name: string;
  @Matches(/^\d{6}$/, { message: "$property: 6 цифр" }) pin: string;
}

export class LoginDto {
  @normalize() @Matches(/^[A-Z]{2}-\d{4}$/, { message: "$property: номер вида KG-1042" }) card: string;
  @IsString() pin: string;
}

export class ChangePinDto {
  @IsString() oldPin: string;
  @Matches(/^\d{6}$/, { message: "$property: 6 цифр" }) newPin: string;
}
