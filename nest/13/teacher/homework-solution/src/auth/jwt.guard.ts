// Глобальный guard: токен проверен → берём СВЕЖИЕ данные пользователя из базы
// (роль поменяли, аккаунт заблокировали или удалили — действует сразу, без нового входа)
import { CanActivate, ExecutionContext, ForbiddenException, Injectable, UnauthorizedException } from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { JwtService, TokenExpiredError } from "@nestjs/jwt";
import { PrismaService } from "../prisma/prisma.service";
import { TokenUser } from "./current-user.decorator";
import { IS_PUBLIC } from "./public.decorator";

@Injectable()
export class JwtGuard implements CanActivate {
  constructor(private readonly jwt: JwtService, private readonly reflector: Reflector, private readonly prisma: PrismaService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    if (this.reflector.getAllAndOverride<boolean>(IS_PUBLIC, [context.getHandler(), context.getClass()])) return true;
    const req = context.switchToHttp().getRequest<{ headers: { authorization?: string }; user?: TokenUser }>();
    const [type, token] = (req.headers.authorization ?? "").split(" ");
    if (type !== "Bearer" || !token) throw new UnauthorizedException("Нужен токен");
    let payload: TokenUser;
    try {
      payload = await this.jwt.verifyAsync<TokenUser>(token);
    } catch (e) {
      throw new UnauthorizedException(e instanceof TokenExpiredError ? "Токен истёк" : "Токен недействителен");
    }
    const user = await this.prisma.user.findUnique({ where: { id: payload.sub }, select: { id: true, email: true, role: true, banned: true } });
    if (!user) throw new UnauthorizedException("Пользователь не найден");
    if (user.banned) throw new ForbiddenException("Аккаунт заблокирован");
    req.user = { sub: user.id, email: user.email, role: user.role as TokenUser["role"] };
    return true;
  }
}
