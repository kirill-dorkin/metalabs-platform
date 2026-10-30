// Свой декоратор параметра: @User() user: string — имя из заголовка x-user
import { createParamDecorator, ExecutionContext } from "@nestjs/common";
import { Request } from "express";

export const User = createParamDecorator((_data: unknown, context: ExecutionContext) => {
  const req = context.switchToHttp().getRequest<Request>();
  return String(req.headers["x-user"]);
});
