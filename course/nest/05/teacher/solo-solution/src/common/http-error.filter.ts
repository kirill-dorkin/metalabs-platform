// Exception filter — последний: единый формат ошибок
import { ArgumentsHost, Catch, ExceptionFilter, HttpException } from "@nestjs/common";
import { Request, Response } from "express";

@Catch(HttpException)
export class HttpErrorFilter implements ExceptionFilter {
  catch(exception: HttpException, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const req = ctx.getRequest<Request>();
    const status = exception.getStatus();
    const body = exception.getResponse() as string | { message: string | string[] };
    const message = typeof body === "string" ? body : Array.isArray(body.message) ? body.message.join("; ") : body.message;
    ctx.getResponse<Response>().status(status).json({ error: { status, message, path: req.url } });
  }
}
