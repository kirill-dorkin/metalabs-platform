// Глобальный guard: ключ нужен везде, кроме @Public()
import { CanActivate, ExecutionContext, ForbiddenException, Injectable, UnauthorizedException } from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { Request } from "express";
import { IS_PUBLIC } from "./public.decorator";

@Injectable()
export class ApiKeyGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}
  canActivate(context: ExecutionContext): boolean {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC, [context.getHandler(), context.getClass()]);
    if (isPublic) return true;
    const key = context.switchToHttp().getRequest<Request>().headers["x-api-key"];
    if (!key) throw new UnauthorizedException("Нужен ключ API");
    if (key !== "secret") throw new ForbiddenException("Неверный ключ API");
    return true;
  }
}
