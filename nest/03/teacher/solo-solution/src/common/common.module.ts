import { Controller, Get, Global, Module } from "@nestjs/common";
import { config, SCHOOL_CONFIG } from "../config";
import { LoggerService } from "./logger.service";

@Controller("logs")
export class LogsController {
  constructor(private readonly logger: LoggerService) {}
  @Get() all() { return this.logger.all(); }
}

@Global()
@Module({
  controllers: [LogsController],
  providers: [LoggerService, { provide: SCHOOL_CONFIG, useValue: config }],
  exports: [LoggerService, SCHOOL_CONFIG],
})
export class CommonModule {}
