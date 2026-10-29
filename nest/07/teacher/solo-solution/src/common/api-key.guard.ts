// Читать — всем, менять — с ключом x-api-key
import { CanActivate, ExecutionContext, ForbiddenException, Injectable, UnauthorizedException } from "@nestjs/common";
import { Request } from "express";

@Injectable()
export class ApiKeyGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const req = context.switchToHttp().getRequest<Request>();
    if (req.method === "GET") return true;
    const key = req.headers["x-api-key"];
    if (!key) throw new UnauthorizedException("Нужен ключ API");
    if (key !== "team-secret") throw new ForbiddenException("Неверный ключ API");
    return true;
  }
}
