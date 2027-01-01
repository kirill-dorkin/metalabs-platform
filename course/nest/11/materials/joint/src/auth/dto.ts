// DTO входа готовы. На шаге 3 приведём номер билета к одному виду.
import { IsString, Length, Matches } from "class-validator";

// ШАГ 3: привести номер билета к одному виду

export class RegisterDto {
  @Matches(/^[A-Z]{2}-\d{4}$/, { message: "$property: номер вида KG-1042" }) card: string;
  @IsString() @Length(2, 40, { message: "$property: от 2 до 40 символов" }) name: string;
  @Matches(/^\d{6}$/, { message: "$property: 6 цифр" }) pin: string;
}

export class LoginDto {
  @Matches(/^[A-Z]{2}-\d{4}$/, { message: "$property: номер вида KG-1042" }) card: string;
  @IsString() pin: string;
}

export class ChangePinDto {
  @IsString() oldPin: string;
  @Matches(/^\d{6}$/, { message: "$property: 6 цифр" }) newPin: string;
}
