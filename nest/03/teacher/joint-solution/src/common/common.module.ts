import { Controller, Get, Global, Module } from "@nestjs/common";
import { APP_CONFIG, config } from "../config";
import { LoggerService } from "./logger.service";

@Controller("logs")
export class LogsController {
  constructor(private readonly logger: LoggerService) {}
  @Get() all() { return this.logger.all(); }
}

// @Global — LoggerService и APP_CONFIG видны всем модулям без imports
@Global()
@Module({
  controllers: [LogsController],
  providers: [LoggerService, { provide: APP_CONFIG, useValue: config }],
  exports: [LoggerService, APP_CONFIG],
})
export class CommonModule {}
