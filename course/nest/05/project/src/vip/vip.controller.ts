import { CanActivate, Controller, ExecutionContext, ForbiddenException, Get, Injectable, UseGuards } from "@nestjs/common";

// сюда впишите имена своих друзей
const VIP = ["Бегимай", "Нурлан"];

// ▸ 2
@Injectable()
class VipGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const req = context.switchToHttp().getRequest();
    if (VIP.includes(req.query.name)) return true;
    throw new ForbiddenException("Вас нет в списке гостей");
  }
}

@UseGuards(VipGuard)
// ◂
@Controller("vip")
export class VipController {
  @Get()
  room() {
    return { room: "VIP-комната", tonight: "Ночное кино и мороженое", secret: "Фильм выбирает тот, кто пришёл первым" };
  }
}
