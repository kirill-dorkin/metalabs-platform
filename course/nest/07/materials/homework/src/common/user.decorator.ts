// Готовый файл. @User() user: string в методе контроллера даёт имя из заголовка x-user.
// Есть ли имя в запросе, он не проверяет.
import { createParamDecorator, ExecutionContext } from "@nestjs/common";

export const User = createParamDecorator((_data: unknown, context: ExecutionContext) =>
  context.switchToHttp().getRequest().headers["x-user"]);
