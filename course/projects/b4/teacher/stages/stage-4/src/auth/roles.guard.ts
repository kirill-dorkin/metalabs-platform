// Второй глобальный guard: после JwtGuard смотрим роль из токена
import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { ROLES, type Role } from "./decorators";

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const need = this.reflector.getAllAndOverride<Role[] | undefined>(ROLES, [context.getHandler(), context.getClass()]);
    if (!need) return true; // метки нет — пускаем любого, кто вошёл
    const user = context.switchToHttp().getRequest<{ user?: { role?: Role } }>().user;
    if (!user?.role || !need.includes(user.role)) throw new ForbiddenException("Только для администратора");
    return true;
  }
}
