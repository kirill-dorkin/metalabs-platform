// Guard — пускать или нет. Читать можно всем, менять — только с ключом
import { CanActivate, ExecutionContext, ForbiddenException, Injectable, UnauthorizedException } from "@nestjs/common";
import { Request } from "express";
import { TraceService } from "./trace.service";

@Injectable()
export class ApiKeyGuard implements CanActivate {
  constructor(private readonly trace: TraceService) {}
  canActivate(context: ExecutionContext): boolean {
    this.trace.add("guard");
    const req = context.switchToHttp().getRequest<Request>();
    if (req.method === "GET") return true;
    const key = req.headers["x-api-key"];
    if (!key) throw new UnauthorizedException("Нужен ключ API");
    if (key !== "secret") throw new ForbiddenException("Неверный ключ API");
    return true;
  }
}
