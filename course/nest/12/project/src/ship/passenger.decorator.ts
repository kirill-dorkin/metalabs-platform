// @Passenger() отдаёт данные из билета: их положил в req.user охранник TicketGuard
import { createParamDecorator, ExecutionContext } from "@nestjs/common";

export type TicketData = { sub: number; name: string };

export const Passenger = createParamDecorator(
  (_: unknown, ctx: ExecutionContext): TicketData => ctx.switchToHttp().getRequest().user);
