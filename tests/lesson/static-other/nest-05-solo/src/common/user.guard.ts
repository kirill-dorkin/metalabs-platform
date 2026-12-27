import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common'

@Injectable()
export class UserGuard implements CanActivate {
  canActivate(ctx: ExecutionContext) {
    const { headers } = ctx.switchToHttp().getRequest()
    if (headers['x-user']) return true
    throw new UnauthorizedException('Представьтесь: заголовок x-user')
  }
}
