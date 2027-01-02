import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from "@nestjs/common";

// Заправлять автомат может только мастер: у него ключ в заголовке x-api-key
@Injectable()
export class MasterGuard implements CanActivate {
  canActivate(context: ExecutionContext) {
    const request = context.switchToHttp().getRequest();
    if (request.headers["x-api-key"] !== "holod") throw new UnauthorizedException("Вы не мастер");
    return true;
  }
}
