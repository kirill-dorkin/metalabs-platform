import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { ROLES } from "./roles.decorator";

// второй охранник: какая у вас роль?
@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext) {
    // ▸ 3
    const need = this.reflector.getAllAndOverride<string[]>(ROLES,
      [context.getHandler(), context.getClass()]);
    if (!need) return true;
    const { user } = context.switchToHttp().getRequest();
    if (!need.includes(user.role))
      throw new ForbiddenException("Сюда пускают: " + need.join(", "));
    // ◂
    return true;
  }
}
