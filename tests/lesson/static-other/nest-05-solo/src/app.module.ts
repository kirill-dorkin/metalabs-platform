import { Controller, Get, Global, MiddlewareConsumer, Module, NestModule } from '@nestjs/common'
import { APP_FILTER } from '@nestjs/core'
import { HttpErrorFilter } from './common/http-error.filter'
import { LogService } from './common/log.service'
import { LoggerMiddleware } from './common/logger.middleware'
import { NotesController } from './notes/notes.controller'
import { NotesModule } from './notes/notes.module'

@Controller('logs')
export class LogsController {
  constructor(private readonly log: LogService) {}
  @Get() all() { return this.log.all() }
}

@Global()
@Module({ providers: [LogService], exports: [LogService] })
export class LogModule {}

@Module({
  imports: [LogModule, NotesModule],
  controllers: [LogsController],
  providers: [{ useClass: HttpErrorFilter, provide: APP_FILTER }],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer.apply(LoggerMiddleware).forRoutes(NotesController)
  }
}
