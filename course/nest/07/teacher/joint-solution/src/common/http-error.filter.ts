// Один формат ошибок для всей команды: { error: { status, message, path } }
import { ArgumentsHost, Catch, ExceptionFilter, HttpException } from "@nestjs/common";
import { Request, Response } from "express";

@Catch()
export class HttpErrorFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const req = ctx.getRequest<Request>();
    let status = 500;
    let message = "Ошибка сервера";
    if (exception instanceof HttpException) {
      status = exception.getStatus();
      const body: any = exception.getResponse();
      message = Array.isArray(body.message) ? body.message.join("; ") : exception.message;
    }
    ctx.getResponse<Response>().status(status).json({ error: { status, message, path: req.url } });
  }
}
