// @CurrentUser() — данные из проверенного токена: { sub, email, role }
import { createParamDecorator, ExecutionContext } from "@nestjs/common";

export type Role = "user" | "moderator" | "admin";
export type TokenUser = { sub: number; email: string; role: Role };

export const CurrentUser = createParamDecorator((_data: unknown, context: ExecutionContext): TokenUser =>
  context.switchToHttp().getRequest().user);
