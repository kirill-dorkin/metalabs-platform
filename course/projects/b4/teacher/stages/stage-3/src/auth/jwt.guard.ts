// Глобальный guard: без действительного токена — 401 (кроме @Public)
import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { JwtService, TokenExpiredError } from "@nestjs/jwt";
import { IS_PUBLIC } from "./decorators";

@Injectable()
export class JwtGuard implements CanActivate {
  constructor(private readonly jwt: JwtService, private readonly reflector: Reflector) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    if (this.reflector.getAllAndOverride<boolean>(IS_PUBLIC, [context.getHandler(), context.getClass()])) return true;
    const req = context.switchToHttp().getRequest<{ headers: { authorization?: string }; user?: unknown }>();
    const [type, token] = (req.headers.authorization ?? "").split(" ");
    if (type !== "Bearer" || !token) throw new UnauthorizedException("Нужно войти");
    try {
      req.user = await this.jwt.verifyAsync(token); // подпись и срок
    } catch (e) {
      throw new UnauthorizedException(e instanceof TokenExpiredError ? "Сессия истекла — войдите снова" : "Токен недействителен");
    }
    return true;
  }
}
