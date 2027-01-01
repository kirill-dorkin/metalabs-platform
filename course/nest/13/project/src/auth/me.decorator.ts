// @Me() отдаёт данные из токена: их положил в req.user охранник JwtGuard
import { createParamDecorator, ExecutionContext } from "@nestjs/common";

export type TokenPirate = { sub: number; name: string; role: string };

export const Me = createParamDecorator(
  (_: unknown, ctx: ExecutionContext): TokenPirate => ctx.switchToHttp().getRequest().user);
