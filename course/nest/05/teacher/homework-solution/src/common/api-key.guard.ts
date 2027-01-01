// Ключ нужен везде, кроме маршрутов с меткой @Public()
import { CanActivate, ExecutionContext, ForbiddenException, Injectable, UnauthorizedException } from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { KEYS } from "./keys";

@Injectable()
export class ApiKeyGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const isPublic = this.reflector.getAllAndOverride("isPublic", [context.getHandler(), context.getClass()]);
    if (isPublic) return true;

    const key = context.switchToHttp().getRequest().headers["x-api-key"];
    if (!key) throw new UnauthorizedException("Нужен ключ API");
    const found = KEYS.find((k) => k.key === key);
    if (!found) throw new ForbiddenException("Неверный ключ API");
    if (!found.active) throw new ForbiddenException("Ключ отключён");
    return true;
  }
}
