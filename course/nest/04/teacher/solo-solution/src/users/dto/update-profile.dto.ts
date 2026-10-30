// Профиль: email и пароль здесь менять нельзя, остальное — по желанию
import { OmitType, PartialType } from "@nestjs/swagger";
import { RegisterDto } from "./register.dto";

export class UpdateProfileDto extends PartialType(OmitType(RegisterDto, ["email", "password"] as const)) {}
