// @CurrentUser() — данные из проверенного токена: { sub, email }
import { createParamDecorator, ExecutionContext } from "@nestjs/common";

export type TokenUser = { sub: number; email: string };

export const CurrentUser = createParamDecorator((_data: unknown, context: ExecutionContext): TokenUser =>
  context.switchToHttp().getRequest().user);
