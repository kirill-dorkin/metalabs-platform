import { createParamDecorator } from '@nestjs/common'
import type { ExecutionContext } from '@nestjs/common'

function getUser(_: unknown, ctx: ExecutionContext) {
  const request = ctx.switchToHttp().getRequest()
  return request.headers['x-user'] as string
}
export const User = createParamDecorator(getUser)
