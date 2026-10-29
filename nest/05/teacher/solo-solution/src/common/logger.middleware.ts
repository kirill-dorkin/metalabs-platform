// Middleware: записать каждый запрос к /notes
import { Injectable, NestMiddleware } from "@nestjs/common";
import { NextFunction, Request, Response } from "express";
import { LogService } from "./log.service";

@Injectable()
export class LoggerMiddleware implements NestMiddleware {
  constructor(private readonly log: LogService) {}
  use(req: Request, _res: Response, next: NextFunction) {
    this.log.add(req.method + " " + req.originalUrl);
    next();
  }
}
