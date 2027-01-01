// Middleware: записать каждый запрос к /notes
import { Injectable, NestMiddleware } from "@nestjs/common";
import { LogService } from "./log.service";

@Injectable()
export class LoggerMiddleware implements NestMiddleware {
  constructor(private readonly log: LogService) {}
  use(req: any, res: any, next: () => void) {
    this.log.add(req.method + " " + req.originalUrl);
    next();
  }
}
