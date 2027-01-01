import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from "@nestjs/common";

// сова у двери: пускает в клуб по паролю из адреса, /club?word=…
@Injectable()
export class PasswordGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const req = context.switchToHttp().getRequest();
    // ▸ 1
    if (req.query.word !== "самса")
      throw new UnauthorizedException("Назовите пароль. Его едят!");
    // ◂
    return true;
  }
}
