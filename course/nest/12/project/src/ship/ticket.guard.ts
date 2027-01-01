import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";

// охрана у трапа: смотрит билет перед каждым запросом к окнам
@Injectable()
export class TicketGuard implements CanActivate {
  constructor(private readonly jwt: JwtService) {}

  async canActivate(ctx: ExecutionContext) {
    const req = ctx.switchToHttp().getRequest();
    // ▸ 2
    const [type, ticket] = (req.headers.authorization ?? "").split(" ");
    if (type !== "Bearer" || !ticket)
      throw new UnauthorizedException("Покажите билет");
    // ◂
    // ▸ 3
    try {
      req.user = await this.jwt.verifyAsync(ticket);
    } catch {
      throw new UnauthorizedException("Билет поддельный или старый");
    }
    // ◂
    return true;
  }
}
