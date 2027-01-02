import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from "@nestjs/common";

// Статус заказа меняет только курьер: у него ключ в заголовке x-api-key
@Injectable()
export class CourierGuard implements CanActivate {
  canActivate(context: ExecutionContext) {
    const request = context.switchToHttp().getRequest();
    if (request.headers["x-api-key"] !== "scooter") throw new UnauthorizedException("Нужен ключ курьера");
    return true;
  }
}
