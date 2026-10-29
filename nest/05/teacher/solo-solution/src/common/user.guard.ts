// Guard: без заголовка x-user — не пускаем
import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from "@nestjs/common";
import { Request } from "express";

@Injectable()
export class UserGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const req = context.switchToHttp().getRequest<Request>();
    if (!req.headers["x-user"]) throw new UnauthorizedException("Представьтесь: заголовок x-user");
    return true;
  }
}
