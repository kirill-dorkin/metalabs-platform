// Свой декоратор параметра: @User() user: string — имя из заголовка x-user
import { createParamDecorator, ExecutionContext } from "@nestjs/common";

export const User = createParamDecorator((_data: unknown, context: ExecutionContext) => {
  const req = context.switchToHttp().getRequest();
  return String(req.headers["x-user"]);
});
