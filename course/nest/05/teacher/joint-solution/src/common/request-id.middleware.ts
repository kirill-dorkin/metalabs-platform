// Middleware — первым: номер запроса в заголовок ответа
import { Injectable, NestMiddleware } from "@nestjs/common";
import { NextFunction, Request, Response } from "express";
import { TraceService } from "./trace.service";

@Injectable()
export class RequestIdMiddleware implements NestMiddleware {
  constructor(private readonly trace: TraceService) {}
  use(req: Request, res: Response, next: NextFunction) {
    const id = this.trace.start();
    this.trace.add("middleware");
    res.setHeader("X-Request-Id", String(id));
    next();
  }
}
