// Ловит ВСЁ: HttpException — как есть, остальное — 500 без подробностей + запись в журнал
import { ArgumentsHost, Catch, ExceptionFilter, HttpException, Injectable } from "@nestjs/common";
import { Request, Response } from "express";
import { ErrorsService } from "./errors.service";

@Catch()
@Injectable()
export class AllExceptionsFilter implements ExceptionFilter {
  constructor(private readonly errors: ErrorsService) {}
  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const req = ctx.getRequest<Request>();
    let status = 500;
    let message = "Ошибка сервера";
    if (exception instanceof HttpException) {
      status = exception.getStatus();
      const body = exception.getResponse() as string | { message: string | string[] };
      message = typeof body === "string" ? body : Array.isArray(body.message) ? body.message.join("; ") : body.message;
    } else {
      this.errors.add(req.method + " " + req.url + " — " + (exception instanceof Error ? exception.message : String(exception)));
    }
    ctx.getResponse<Response>().status(status).json({ error: { status, message, path: req.url } });
  }
}
