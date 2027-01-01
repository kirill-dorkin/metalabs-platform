// Кто пользуется: без заголовка x-user дальше не пускаем
import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from "@nestjs/common";
import { Request } from "express";

@Injectable()
export class UserGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    if (!context.switchToHttp().getRequest<Request>().headers["x-user"]) throw new UnauthorizedException("Представьтесь: заголовок x-user");
    return true;
  }
}
