// Читать — всем, менять — с ключом x-api-key. @Public() — без ключа.
import { CanActivate, ExecutionContext, ForbiddenException, Injectable, UnauthorizedException } from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { Request } from "express";
import { IS_PUBLIC } from "./public.decorator";

@Injectable()
export class ApiKeyGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}
  canActivate(context: ExecutionContext): boolean {
    if (this.reflector.getAllAndOverride<boolean>(IS_PUBLIC, [context.getHandler(), context.getClass()])) return true;
    const req = context.switchToHttp().getRequest<Request>();
    if (req.method === "GET") return true;
    const key = req.headers["x-api-key"];
    if (!key) throw new UnauthorizedException("Нужен ключ API");
    if (key !== "team-secret") throw new ForbiddenException("Неверный ключ API");
    return true;
  }
}
