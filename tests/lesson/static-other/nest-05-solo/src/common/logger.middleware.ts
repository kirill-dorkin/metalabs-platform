import { Injectable, NestMiddleware } from '@nestjs/common'
import { NextFunction, Request, Response } from 'express'
import { LogService } from './log.service'

@Injectable()
export class LoggerMiddleware implements NestMiddleware {
  constructor(private readonly journal: LogService) {}
  use(request: Request, _response: Response, next: NextFunction) {
    this.journal.add(`${request.method} ${request.originalUrl}`)
    next()
  }
}
