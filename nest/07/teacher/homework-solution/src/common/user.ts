// Кто пользуется: заголовок x-user. Guard проверяет, @User() достаёт.
import { CanActivate, createParamDecorator, ExecutionContext, Injectable, UnauthorizedException } from "@nestjs/common";
import { Request } from "express";

@Injectable()
export class UserGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    if (!context.switchToHttp().getRequest<Request>().headers["x-user"]) throw new UnauthorizedException("Представьтесь: заголовок x-user");
    return true;
  }
}

export const User = createParamDecorator((_data: unknown, context: ExecutionContext) =>
  String(context.switchToHttp().getRequest<Request>().headers["x-user"]));
